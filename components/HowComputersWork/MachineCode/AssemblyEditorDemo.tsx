'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CodeField } from '@/components/TheoryOfComputation/shared/CodeField';
import { decode } from '@/lib/computers/riscv-isa';
import { FACTORIAL_LOOP, FIBONACCI, SUM_TO_TEN } from '@/lib/computers/programs';
import { AsmErrors, Listing, MAX_RUN_STEPS, RegisterTable, useMachine } from '../shared/machine';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * An assembly editor on the module's RISC-V machine: edit a preset or write your own program,
 * see it assembled line by line, and step or run it with the registers updating. Assembly errors
 * are listed by line; a program that never ends is stopped after a fixed number of steps.
 */

const YOUR_OWN = `# Your program. Leave the answer in a0.
# Print it with: li a7, 1 then ecall. Exit with: li a7, 10 then ecall.
    li   a0, 6
    li   t0, 7
    add  a0, a0, t0
    li   a7, 1
    ecall
    li   a7, 10
    ecall`;

const PRESETS = [
  { id: SUM_TO_TEN.id, title: SUM_TO_TEN.title, source: SUM_TO_TEN.source },
  { id: FACTORIAL_LOOP.id, title: FACTORIAL_LOOP.title, source: FACTORIAL_LOOP.source },
  { id: FIBONACCI.id, title: FIBONACCI.title, source: FIBONACCI.source },
  { id: 'own', title: 'Your own', source: YOUR_OWN },
];

export function AssemblyEditorDemo() {
  const [preset, setPreset] = useState('sum');
  const [source, setSource] = useState(SUM_TO_TEN.source);
  const ref = useRef<HTMLDivElement>(null);
  const m = useMachine(source, ref);
  const { program, machine, last } = m;

  // Show the registers the program mentions, plus a0.
  const used = useMemo(() => {
    const set = new Set<number>([10]);
    for (const w of program.text) {
      const d = decode(w);
      if (!d) continue;
      for (const k of [d.rd, d.rs1, d.rs2]) if (k) set.add(k);
    }
    return [...set].sort((a, b) => a - b);
  }, [program]);

  const errors = program.errors.length;
  let callout: React.ReactNode;
  if (errors)
    callout = (
      <>
        <strong style={{ color: INK.fault }}>
          {errors} error{errors === 1 ? '' : 's'}.
        </strong>{' '}
        The assembler reads every line and reports each problem with its line number, listed under the editor; the program cannot run until they are fixed.
      </>
    );
  else if (m.outOfSteps)
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Stopped after {MAX_RUN_STEPS.toLocaleString('en-US')} instructions</strong> without reaching an exit. Perhaps a loop never ends:
        check that its counter moves towards the branch condition. The machine itself would run for ever, and no program can decide in general whether another will stop.
      </>
    );
  else if (machine.error) callout = <>The machine stopped with an error: {machine.error}.</>;
  else if (machine.halted)
    callout = (
      <>
        Finished after {machine.steps} instructions with a0 = <strong>{num(machine.regs[10])}</strong>
        {machine.output ? `, printing “${machine.output.slice(0, 60)}”` : ''}. {program.text.length} words of machine code, {program.text.length * 4} bytes, did it.
      </>
    );
  else if (last && last.writeback && last.writeback.rd !== 0)
    callout = (
      <>
        The last instruction wrote {num(last.writeback.value)} to register x{last.writeback.rd} (it held {num(last.writeback.old)}), highlighted in green. {machine.steps} instructions so
        far; the next is marked ▶.
      </>
    );
  else if (last)
    callout = (
      <>
        {last.taken !== null ? `A branch, ${last.taken ? 'taken: the PC jumped back or ahead instead of moving on by 4' : 'not taken: the PC moved on by 4'}.` : 'That instruction changed no register.'}{' '}
        {machine.steps} instructions so far.
      </>
    );
  else callout = <>Assembled with no errors into {program.text.length} instructions. Step through it, or run it to the end.</>;

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 md:grid-cols-2" style={{ background: INK.background }}>
        <div className="space-y-2">
          <CodeField
            label="RISC-V assembly"
            value={source}
            onChange={(t) => {
              setSource(t);
              setPreset('own');
            }}
            rows={12}
          />
          <AsmErrors program={program} />
        </div>
        <div className="space-y-2">
          <p className="text-xs" style={{ color: INK.dim }}>
            Address, machine word and source
          </p>
          <Listing program={program} pc={machine.halted ? undefined : machine.pc} maxRows={24} />
          <RegisterTable regs={machine.regs} written={last?.writeback?.rd ?? null} only={used} />
          {machine.output && (
            <p className="font-mono text-xs" style={{ color: INK.good }}>
              output: {machine.output.slice(-200)}
            </p>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Program"
          value={preset}
          onValueChange={(id) => {
            setPreset(id);
            setSource(PRESETS.find((p) => p.id === id)!.source);
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.title }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={m.step} disabled={machine.halted || errors > 0 || m.running}>
            Step
          </ActionButton>
          {m.running ? <ActionButton onClick={m.stop}>Stop</ActionButton> : <ActionButton onClick={m.run} disabled={machine.halted || errors > 0}>Run</ActionButton>}
          <ActionButton onClick={m.reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={machine.steps} label="instructions run" />
          <DemoStat value={program.text.length} label="instructions in the program" />
          <DemoStat value={num(machine.regs[10])} label="a0" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Comments start with #. Pseudo-instructions such as li, mv, j and ble are expanded into real ones; the listing shows what they became. Environment calls: a7 = 1 prints
          a0, 11 prints a character, 10 exits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
