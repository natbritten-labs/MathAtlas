'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import type { StepRecord } from '@/lib/computers/cpu';
import { FACTORIAL_RECURSIVE, SUM_ARRAY, SUM_TO_TEN } from '@/lib/computers/programs';
import { ABI_NAMES, disassemble } from '@/lib/computers/riscv-isa';
import { DatapathDiagram, DatapathValues } from '../shared/DatapathDiagram';
import { Listing, useMachine } from '../shared/machine';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * The single-cycle RV32I datapath running a real program one instruction per click. The wires the
 * instruction used are lit, the values on them are listed, and the callout says in words what
 * each part of the processor did.
 */

const PROGRAMS = [SUM_TO_TEN, SUM_ARRAY, FACTORIAL_RECURSIVE] as const;

const r = (k: number) => ABI_NAMES[k];
const hex = (v: number) => `0x${(v >>> 0).toString(16)}`;

/** One or two sentences on what the datapath did for this instruction. */
function describeStep(rec: StepRecord): string {
  const d = rec.decoded;
  if (!d) return rec.error ? `The machine stopped: ${rec.error}.` : 'Nothing ran.';
  const text = disassemble(rec.word, rec.pc);
  switch (d.def.cls) {
    case 'op':
      return `${text}: both register ports were read (${r(d.rs1)} = ${rec.rs1Value}, ${r(d.rs2)} = ${rec.rs2Value}), the ALU did ${rec.aluOp} to get ${rec.aluResult}, and the write-back multiplexer sent the ALU result to ${r(d.rd)}. Data memory sat idle.`;
    case 'op-imm':
      return `${text}: the B multiplexer chose the immediate (${rec.imm}) instead of a second register, so the ALU computed ${rec.aluA} ${rec.aluOp} ${rec.imm} = ${rec.aluResult} for ${r(d.rd)}.`;
    case 'load':
      return `${text}: the ALU added the base ${r(d.rs1)} = ${rec.aluA} and the offset ${rec.imm} to make the address ${hex(rec.memAddress ?? 0)}; data memory returned ${rec.memValue}, which the write-back multiplexer sent to ${r(d.rd)}.`;
    case 'store':
      return `${text}: the ALU computed the address ${hex(rec.memAddress ?? 0)} the same way a load does, and the second register port carried ${r(d.rs2)} = ${rec.rs2Value} straight to data memory. Nothing is written back to a register.`;
    case 'branch':
      return `${text}: the ALU compared ${rec.rs1Value} with ${rec.rs2Value} while the target adder computed PC + ${rec.imm}. The branch was ${rec.taken ? 'taken, so the PC multiplexer chose the target' : 'not taken, so the PC multiplexer chose PC + 4'}.`;
    case 'jal':
      return `${text}: the ALU added the PC and the immediate to make the jump target ${hex(rec.nextPc)}, and PC + 4 = ${hex(rec.pcPlus4)} was written to ${r(d.rd)}${d.rd === 1 ? ' as the return address' : ''}.`;
    case 'jalr':
      return `${text}: the ALU added ${r(d.rs1)} and ${rec.imm} to get the target ${hex(rec.nextPc)}${d.rd === 0 && d.rs1 === 1 ? ', which is how ret returns to the caller' : ''}.`;
    case 'lui':
    case 'auipc':
      return `${text}: the immediate generator placed the 20-bit immediate in the upper bits, giving ${rec.imm}, and the ALU added it to ${d.def.cls === 'lui' ? 'zero' : 'the PC'} for ${r(d.rd)}.`;
    case 'system':
      return rec.halted ? `${text}: an environment call asking to exit, so the machine stopped.` : `${text}: an environment call; the environment printed “${rec.printed}”.`;
  }
}

export function DatapathStepperDemo() {
  const [progId, setProgId] = useState<string>(SUM_ARRAY.id);
  const source = PROGRAMS.find((p) => p.id === progId)!.source;
  const ref = useRef<HTMLDivElement>(null);
  const m = useMachine(source, ref);
  const last = m.last;

  const stepMany = (k: number) => {
    for (let i = 0; i < k; i++) m.step();
  };

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background }}>
        <DatapathDiagram record={last} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs" style={{ color: INK.dim }}>
              Program (▶ marks the next instruction)
            </p>
            <Listing program={m.program} pc={m.machine.halted ? undefined : m.machine.pc} maxRows={28} />
          </div>
          <div>
            <p className="mb-1 text-xs" style={{ color: INK.dim }}>
              Values on the wires, last instruction
            </p>
            <DatapathValues record={last} />
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<string> aria-label="Program" value={progId} onValueChange={setProgId} options={PROGRAMS.map((p) => ({ value: p.id, label: p.title }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={m.step} disabled={m.machine.halted}>
            Step one instruction
          </ActionButton>
          <ActionButton onClick={() => stepMany(10)} disabled={m.machine.halted}>
            Step 10
          </ActionButton>
          <ActionButton onClick={m.reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={m.machine.steps} label="instructions executed" />
          <DemoStat value={hex(m.machine.pc)} label="PC" />
          <DemoStat value={num(m.machine.regs[10])} label="a0" />
        </div>
        <DemoCallout>
          {last ? describeStep(last) : `Nothing has run yet. The PC is 0, where the first instruction of “${PROGRAMS.find((p) => p.id === progId)!.title}” sits. Step to fetch it.`}
          {m.machine.halted && !m.machine.error ? ` The program has finished with a0 = ${num(m.machine.regs[10])}.` : ''}
        </DemoCallout>
        <DemoNote>
          Yellow wires carried data for this instruction; the dashed blue one is the ALU telling the PC multiplexer whether a branch is taken. The memory boxes are drawn apart
          but are one 64 KiB array holding both the program and its data.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
