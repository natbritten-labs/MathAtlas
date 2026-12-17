'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CONTROL_TABLE, type Control } from '@/lib/computers/cpu';
import { runSingle } from '@/lib/computers/phases';
import { OPCODES, type InstrClass } from '@/lib/computers/riscv-isa';
import { DatapathDiagram } from '../shared/DatapathDiagram';
import { INK } from '../shared/palette';

/**
 * The control unit as a lookup table: the 7-bit opcode selects one row, and the row's entries
 * are the control signals that steer the datapath. Pick an instruction to see its row, and the
 * datapath lit by those signals as the instruction runs.
 */

const EXAMPLES: { cls: InstrClass; ins: string; why: string }[] = [
  { cls: 'op', ins: 'add a0, t1, t2', why: 'Register–register arithmetic: both operands come from registers (BSel = rs2) and the ALU result is written back.' },
  { cls: 'op-imm', ins: 'addi a0, t1, 5', why: 'The same as add except that B comes from the immediate generator (ImmSel = I, BSel = imm).' },
  { cls: 'load', ins: 'lw a0, 4(t0)', why: 'The ALU adds base and offset to make an address; MemRead fetches the word and WBSel = mem sends it to the register file.' },
  { cls: 'store', ins: 'sw t1, 8(t0)', why: 'Address computed like a load, but MemWrite stores rs2 and RegWrite is 0: a store changes memory, not registers. The immediate is split differently (S-type).' },
  { cls: 'branch', ins: 'beq t1, t2, 16', why: 'The ALU compares the two registers; Branch lets the comparison choose between PC + 4 and the target. Nothing is written.' },
  { cls: 'jal', ins: 'jal ra, 12', why: 'ASel = pc: the ALU adds the PC and the immediate to make the target, and WBSel = pc4 saves the return address.' },
  { cls: 'jalr', ins: 'jalr ra, 0(s0)', why: 'Like jal, but the target is a register plus an offset, which is how a function returns to whoever called it.' },
  { cls: 'lui', ins: 'lui a0, 0x12345', why: 'ASel = zero: the ALU adds 0 to the upper immediate, putting 20 bits into the top of the register.' },
  { cls: 'auipc', ins: 'auipc a0, 1', why: 'Adds an upper immediate to the PC: a building block for reaching addresses relative to the code.' },
  { cls: 'system', ins: 'ebreak', why: 'Environment calls and breakpoints hand control to the environment; no datapath signal is set.' },
];

const SIGNALS: (keyof Control)[] = ['RegWrite', 'ImmSel', 'ASel', 'BSel', 'MemRead', 'MemWrite', 'WBSel', 'Branch', 'Jump'];

const cellText = (v: Control[keyof Control]) => (v === true ? '1' : v === false ? '0' : v);

export function ControlTableDemo() {
  const [cls, setCls] = useState<InstrClass>('load');
  const ex = EXAMPLES.find((e) => e.cls === cls)!;
  const { record } = useMemo(() => runSingle(ex.ins), [ex]);
  const row = CONTROL_TABLE[cls];
  const opcode = OPCODES[cls].toString(2).padStart(7, '0');
  const on = SIGNALS.filter((s) => row[s] === true).length;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="overflow-x-auto">
          <table className="font-mono text-[11px]" aria-label="The control table">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-1 text-left">opcode</th>
                <th className="px-1 text-left">class</th>
                {SIGNALS.map((s) => (
                  <th key={s} className="px-1">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map((e) => {
                const here = e.cls === cls;
                const c = CONTROL_TABLE[e.cls];
                return (
                  <tr
                    key={e.cls}
                    onClick={() => setCls(e.cls)}
                    className="cursor-pointer"
                    style={{ background: here ? 'rgba(192, 132, 252, 0.22)' : undefined, color: here ? INK.text : INK.dim }}
                  >
                    <td className="px-1">{OPCODES[e.cls].toString(2).padStart(7, '0')}</td>
                    <td className="px-1">{e.cls}</td>
                    {SIGNALS.map((s) => (
                      <td key={s} className="px-1 text-center" style={{ color: c[s] === true ? INK.one : undefined }}>
                        {cellText(c[s])}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DatapathDiagram record={record} label={`The datapath for ${ex.ins}`} />
        <dl className="grid grid-cols-3 gap-x-3 gap-y-1 font-mono text-xs sm:grid-cols-5" aria-label={`Control signals for ${ex.ins}`}>
          {SIGNALS.map((s) => (
            <div key={s} className="flex justify-between gap-2">
              <dt style={{ color: INK.dim }}>{s}</dt>
              <dd style={{ color: row[s] === true ? INK.one : INK.text }}>{cellText(row[s])}</dd>
            </div>
          ))}
        </dl>
      </div>
      <DemoControls>
        <OptionGroup<InstrClass> aria-label="Instruction" value={cls} onValueChange={setCls} options={EXAMPLES.map((e) => ({ value: e.cls, label: <span className="font-mono">{e.ins}</span> }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={opcode} label="opcode bits 6 … 0" />
          <DemoStat value={record?.aluOp ?? '–'} label="ALU operation" />
          <DemoStat value={on} label="one-bit signals on" />
        </div>
        <DemoCallout>
          <span className="font-mono">{ex.ins}</span> has opcode {opcode}, which selects the <strong>{cls}</strong> row. {ex.why}
          {record?.aluOp && cls !== 'system' ? ` The ALU does ${record.aluOp}: for arithmetic and branches a second small table picks the operation from funct3 and funct7, while loads, stores, jumps and upper immediates always add.` : ''}
        </DemoCallout>
        <DemoNote>Tap a row or choose an instruction. The whole control unit is this table: ten rows of nine signals, which a chip builds as a small block of gates.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
