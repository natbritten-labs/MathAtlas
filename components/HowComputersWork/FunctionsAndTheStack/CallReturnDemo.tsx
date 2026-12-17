'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CALL_TWICE, CallTracker, NESTED_SAVED, NESTED_UNSAVED, type CallEvent } from '@/lib/computers/callstack';
import type { Machine } from '@/lib/computers/cpu';
import { RegisterTable, labelsByAddress, useMachine } from '../shared/machine';
import { INK } from '../shared/palette';
import { num } from '../shared/format';
import { CodeArcs, type Jump } from './CodeArcs';

/**
 * Call and return on the simulator. "call f" is jal ra, f: it saves the address of the next
 * instruction in ra and jumps. "ret" is jalr zero, 0(ra): it jumps to whatever ra holds. Step
 * through and watch the arcs; the third program shows what happens when a function that calls
 * another forgets to save ra.
 */

type Which = 'twice' | 'saved' | 'unsaved';

const PROGRAMS: Record<Which, { label: string; source: string }> = {
  twice: { label: 'One function, two callers', source: CALL_TWICE },
  saved: { label: 'A call inside a call', source: NESTED_SAVED },
  unsaved: { label: 'Forgetting to save ra', source: NESTED_UNSAVED },
};

const hex = (a: number) => `0x${(a >>> 0).toString(16).padStart(4, '0')}`;

export function CallReturnDemo() {
  const [which, setWhich] = useState<Which>('twice');
  const ref = useRef<HTMLDivElement>(null);
  const track = useRef<{
    machine: Machine | null;
    tracker: CallTracker;
    last: CallEvent | null;
  }>({ machine: null, tracker: new CallTracker(new Map()), last: null });
  const machineRef = useRef<Machine | null>(null);
  const ctl = useMachine(PROGRAMS[which].source, ref, (r) => {
    const t = ensure(machineRef.current!);
    const e = t.tracker.observe(r, machineRef.current!.regs[2], machineRef.current!.regs[10]);
    if (e) t.last = e;
  });
  const labels = labelsByAddress(ctl.program);
  function ensure(m: Machine) {
    if (track.current.machine !== m)
      track.current = {
        machine: m,
        tracker: new CallTracker(labels),
        last: null,
      };
    return track.current;
  }
  machineRef.current = ctl.machine;
  const { tracker, last } = ensure(ctl.machine);
  const m = ctl.machine;
  const ra = m.regs[1];
  const jump: Jump | null = last
    ? {
        from: last.pc,
        to: last.target,
        kind: last.kind === 'call' ? 'call' : last.mismatched ? 'bad' : 'return',
      }
    : null;
  const justJumped = !!last && ctl.last?.pc === last.pc;

  let callout: React.ReactNode;
  if (m.error) callout = <>The machine stopped: {m.error}.</>;
  else if (m.halted)
    callout = (
      <>
        Finished with a0 = <strong>{num(m.regs[10])}</strong> after {m.steps} instructions: {tracker.calls} calls, {tracker.returns} returns, and every return went back to the
        instruction after its own call.
      </>
    );
  else if (ctl.outOfSteps || (tracker.mismatches > 0 && !justJumped))
    callout = (
      <>
        The program will never finish. The inner <code>call triple</code> put a new return address in ra, so the outer <code>ret</code> jumped back to{' '}
        <strong style={{ color: INK.fault }}>{hex(ra)}</strong>, inside <code>plus_one_triple</code> itself, and every pass round adds 1 and returns there again.{' '}
        {tracker.mismatches} return
        {tracker.mismatches === 1 ? '' : 's'} so far went somewhere other than where their call came from.
      </>
    );
  else if (!last)
    callout = (
      <>
        Step to the first <code>call</code>. It is the instruction <code>jal ra, …</code>: it writes the address of the next instruction into ra and jumps. The function knows
        nothing about who called it; ra is the only thread back.
      </>
    );
  else if (last.kind === 'call')
    callout = (
      <>
        <code>call {last.frame.name}</code> at {hex(last.frame.callPc)} set ra = <strong style={{ color: INK.one }}>{hex(last.frame.returnAddress)}</strong>, the instruction after
        it, and jumped to {last.frame.name} at {hex(last.target)} with a0 = {last.frame.arg}.
        {tracker.frames.length > 1 && ' This call overwrote the ra of the call still in progress: only a copy saved on the stack can bring it back.'}
      </>
    );
  else if (last.mismatched)
    callout = (
      <>
        <code>ret</code> jumped to ra = <strong style={{ color: INK.fault }}>{hex(last.target)}</strong>, but the call to {last.frame.name} came from {hex(last.frame.callPc)} and
        should return to {hex(last.frame.returnAddress)}. The inner call overwrote ra and nobody saved the old value.
      </>
    );
  else
    callout = (
      <>
        <code>ret</code> is <code>jalr zero, 0(ra)</code>: jump to the address in ra, {hex(last.target)}, the line after the call that entered {last.frame.name}. a0 carries the
        result back: {num(m.regs[10])}.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="p-3" style={{ background: INK.background }}>
        <CodeArcs program={ctl.program} pc={m.halted ? null : m.pc} ra={ra !== 0 ? ra : null} jump={jump} label="The program with the last call or return drawn as an arc" />
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Program"
          value={which}
          onValueChange={setWhich}
          options={(Object.keys(PROGRAMS) as Which[]).map((w) => ({
            value: w,
            label: PROGRAMS[w].label,
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={ctl.step} disabled={m.halted}>
            Step
          </ActionButton>
          <ActionButton onClick={ctl.running ? ctl.stop : ctl.run} disabled={m.halted}>
            {ctl.running ? 'Stop' : 'Run'}
          </ActionButton>
          <ActionButton onClick={ctl.reset}>Reset</ActionButton>
        </div>
        <RegisterTable regs={m.regs} written={ctl.last?.writeback?.rd ?? null} mode="hex" only={[1, 2, 10, 5]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={tracker.frames.length} label="calls in progress" />
          <DemoStat value={tracker.calls} label="calls made" />
          <DemoStat value={m.steps} label="instructions run" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Purple arc: the last call. Yellow arc: the last return. Rose: a return that went astray. Run stops itself after 200,000 instructions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
