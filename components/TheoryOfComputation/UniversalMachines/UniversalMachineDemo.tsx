'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { bbToText, parseTM, TmError, TmRun } from '@/lib/computation/turing';
import { encodeForUniversal, SIMULATED_STEP_STATE, universalInputs, universalMachine } from '@/lib/computation/universal';
import { WordField } from '../shared/CodeField';
import { TapeView } from '../shared/TapeView';
import { INK } from '../shared/palette';

/**
 * A universal machine at work. Its rules never change; the machine it runs is written on its
 * first tape. Tape 2 is the simulated machine's tape, tape 3 its current state in unary. Beside
 * it, the same machine runs directly, one step for each step the universal machine completes,
 * so the two tapes can be compared square by square.
 */

const MACHINES = [
  { id: 'bb2', label: 'BB(2)', code: '1RB1LB_1LA1RZ' },
  { id: 'bb3', label: 'BB(3)', code: '1RB1RZ_1LB0RC_1LC1LA' },
  { id: 'bb3ones', label: 'BB(3), most ones', code: '1RB1RZ_0RC1RB_1LC1LA' },
  { id: 'bb4', label: 'BB(4)', code: '1RB1LB_1LA0LC_1RZ1LD_1RD0RA' },
] as const;

const CAP = 2_000_000;
/** Universal machine steps per frame for To the end (the champions up to BB(4) finish in the first). */
const END_SLICE = 20_000;

interface Pair {
  code: string;
  utm: TmRun;
  direct: TmRun;
  simulated: number;
}

function start(code: string): Pair | { error: string } {
  try {
    encodeForUniversal(code);
    // The direct run beside it (bbToText) names states A to H.
    if (code.trim().split('_').length > 8) return { error: 'at most 8 states here' };
    return { code, utm: new TmRun(universalMachine(), universalInputs(code)), direct: new TmRun(parseTM(bbToText(code))), simulated: 0 };
  } catch (e) {
    return { error: e instanceof TmError ? e.message : 'not a machine' };
  }
}

/** One step of the universal machine, keeping the direct run in step with it. */
function utmStep(p: Pair) {
  p.utm.step();
  if (p.utm.state === SIMULATED_STEP_STATE) {
    p.simulated++;
    p.direct.step();
  }
}

function sameTapes(p: Pair): boolean {
  for (let x = -40; x <= 40; x++) if ((p.utm.cell(1, x) === '1') !== (p.direct.cell(0, x) === '1')) return false;
  return p.utm.head(1) === p.direct.head(0);
}

export function UniversalMachineDemo() {
  const [id, setId] = useState<string>('bb2');
  const [code, setCode] = useState<string>(MACHINES[0].code);
  const pairRef = useRef<Pair | { error: string } | null>(null);
  const keyRef = useRef('');
  if (keyRef.current !== code || pairRef.current === null) {
    keyRef.current = code;
    pairRef.current = start(code);
  }
  const [, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);
  const [speed, setSpeed] = useState<'slow' | 'fast' | 'end' | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const acc = useRef(0);
  const pair = 'error' in pairRef.current ? null : pairRef.current;
  const error = pairRef.current && 'error' in pairRef.current ? pairRef.current.error : null;
  const finished = (p: Pair) => p.utm.halted || p.utm.steps >= CAP;

  useLoop(box, speed !== null && pair !== null, (dt) => {
    if (!pair) return;
    // 'end' (To the end) runs a fixed slice per frame, so a run to the step cap never freezes the page.
    acc.current += speed === 'end' ? END_SLICE : dt * (speed === 'fast' ? 4000 : 12);
    const k = Math.floor(acc.current);
    if (k <= 0) return;
    acc.current -= k;
    for (let i = 0; i < k && !finished(pair); i++) utmStep(pair);
    if (finished(pair)) setSpeed(null);
    bump();
  });

  const nextSimulated = () => {
    if (!pair) return;
    const target = pair.simulated + 1;
    while (!finished(pair) && pair.simulated < target) utmStep(pair);
    bump();
  };
  const toEnd = () => {
    if (!pair) return;
    for (let i = 0; i < END_SLICE && !finished(pair); i++) utmStep(pair);
    setSpeed(finished(pair) ? null : 'end');
    bump();
  };

  const programLength = useMemo(() => {
    try {
      return encodeForUniversal(code).length;
    } catch {
      return 0;
    }
  }, [code]);

  const snap = pair?.utm.snapshot(23);
  const dsnap = pair?.direct.snapshot(23);
  const agree = pair ? sameTapes(pair) : false;
  const ones = pair ? pair.utm.marks(1, '1') : 0;

  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  if (!pair) {
    callout = `Type a two-symbol machine in bbchallenge notation: for each state A, B, …, what to do on reading 0 and on reading 1, as write, move, next state (Z halts), with states separated by _.`;
    tone = 'rose';
  } else if (pair.utm.halted) {
    tone = agree ? 'emerald' : 'rose';
    callout = `The universal machine halted after ${pair.utm.steps.toLocaleString('en-US')} steps of its own, having carried out ${pair.simulated} steps of the machine on its tape, about ${Math.round(pair.utm.steps / Math.max(1, pair.simulated))} of its steps for each. Its second tape ${agree ? 'matches the direct run square for square' : 'differs from the direct run'}: ${ones} ones, the head in the same place.`;
  } else if (pair.utm.steps >= CAP) {
    tone = 'orange';
    callout = `Stopped at ${CAP.toLocaleString('en-US')} steps of the universal machine.`;
  } else if (pair.utm.steps === 0) {
    callout = `Tape 1 holds the machine: for each state and symbol read, | then the symbol to write, the move, and the next state as a row of x's (none means halt). Tape 3 holds the current state, >x for state A. The universal machine’s own ${universalMachine().rules.length} rules never change.`;
  } else {
    callout = `Simulated step ${pair.simulated}, the universal machine in its state “${pair.utm.state}”. It finds the right entry on tape 1 by skipping two entries for every x on tape 3 beyond the first, and one more if tape 2 shows a 1; then it writes and moves on tape 2 and copies the next state onto tape 3.`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-1 p-3" style={{ background: INK.background, color: INK.text }}>
        {pair && snap && dsnap ? (
          <>
            <div className="text-xs" style={{ color: INK.dim }}>
              universal machine, tape 1: the program
            </div>
            <TapeView cells={snap.windows[0].cells} from={snap.windows[0].from} head={snap.heads[0]} state={snap.state} colour={INK.stack} label="Tape 1 of the universal machine: the encoded program." />
            <div className="text-xs" style={{ color: INK.dim }}>
              tape 2: the simulated machine’s tape
            </div>
            <TapeView cells={snap.windows[1].cells} from={snap.windows[1].from} head={snap.heads[1]} label="Tape 2 of the universal machine: the simulated tape." />
            <div className="text-xs" style={{ color: INK.dim }}>
              tape 3: the simulated state, in unary
            </div>
            <TapeView cells={snap.windows[2].cells} from={snap.windows[2].from} head={snap.heads[2]} colour={INK.machine} label="Tape 3 of the universal machine: the simulated state in unary." />
            <div className="pt-2 text-xs" style={{ color: INK.dim }}>
              the same machine run directly, {pair.direct.steps} steps
            </div>
            <TapeView cells={dsnap.windows[0].cells} from={dsnap.windows[0].from} head={dsnap.heads[0]} state={dsnap.state} blank="0" label="The same machine run directly." />
          </>
        ) : (
          <div className="p-2 text-sm" style={{ color: INK.dim }}>
            No machine to run.
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Machine to run" options={MACHINES.map((m) => ({ value: m.id, label: m.label }))} value={id} onValueChange={(v) => { setId(v); setCode(MACHINES.find((m) => m.id === v)!.code); setSpeed(null); }} />
        <WordField label="Machine in bbchallenge notation" value={code} onChange={(t) => { setCode(t.trim()); setSpeed(null); }} error={error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { if (pair) { utmStep(pair); bump(); } }} disabled={!pair || finished(pair)}>
            One step
          </ActionButton>
          <ActionButton onClick={nextSimulated} disabled={!pair || finished(pair)}>
            One simulated step
          </ActionButton>
          <ActionButton primary onClick={() => setSpeed((s) => (s === 'slow' ? null : 'slow'))} disabled={!pair || finished(pair)}>
            {speed === 'slow' ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setSpeed((s) => (s === 'fast' ? null : 'fast'))} disabled={!pair || finished(pair)}>
            {speed === 'fast' ? 'Pause' : 'Fast'}
          </ActionButton>
          <ActionButton onClick={toEnd} disabled={!pair || finished(pair)}>
            To the end
          </ActionButton>
          <ActionButton onClick={() => { pairRef.current = start(code); setSpeed(null); bump(); }}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pair ? pair.utm.steps.toLocaleString('en-US') : '–'} label="Universal machine steps" tone="violet" />
          <DemoStat value={pair ? pair.simulated : '–'} label="Simulated steps" />
          <DemoStat value={programLength || '–'} label="Program length (cells)" />
          <DemoStat value={pair ? (agree ? 'yes' : 'no') : '–'} label="Tapes agree" tone={agree ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>The universal machine handles any two-symbol machine (up to 8 states here, so the direct run can keep up beside it), and two-symbol machines can compute anything. Runs stop at {CAP.toLocaleString('en-US')} universal steps.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
