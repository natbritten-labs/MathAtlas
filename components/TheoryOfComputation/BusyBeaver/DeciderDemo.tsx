'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { ANTIHYDRA_CODE, CHAMPIONS, parseMachine } from '@/lib/collatz/turing';
import { BUSY_BEAVER_STEPS, HaltDecider, randomMachine, statesOf } from '@/lib/computation/bb-decide';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';
import { SpaceTime } from './SpaceTime';

/**
 * Knowing S(n) decides halting for n-state machines: run the machine S(n) steps; if it has not
 * halted, it never will. Type a machine or draw a random one with up to five states and the page
 * decides it, in chunks for five states (up to 47,176,870 steps). For six states it cannot. A run
 * that provably repeats itself shifted along the tape (often one walking off into blank tape) is
 * stopped early with that proof, which keeps the tape small.
 */

const fmt = (v: number) => v.toLocaleString('en-US');

export function DeciderDemo({ chunk = 2_000_000, seed0 = 1 }: { chunk?: number; seed0?: number }) {
  const [code, setCode] = useState(CHAMPIONS.find((c) => c.id === 'bb4')!.code);
  const [seed, setSeed] = useState(seed0);
  const parsed = useMemo(() => {
    const n = statesOf(code);
    if (n === null) return { n: null, error: 'write a machine as groups of six characters per state, like 1RB1LB_1LA1RZ' };
    try {
      parseMachine(code);
    } catch (e) {
      return { n: null, error: (e as Error).message };
    }
    if (n > 6) return { n: null, error: 'at most 6 states here' };
    return { n, error: null as string | null };
  }, [code]);
  const run = useRef<HaltDecider | null>(null);
  const [, setVersion] = useState(0);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const bound = parsed.n !== null ? BUSY_BEAVER_STEPS[parsed.n] : undefined;
  // Six-state machines have no known bound: run them, but only up to the five-state bound's length.
  const limit = bound ?? BUSY_BEAVER_STEPS[5];

  const reset = (next?: string) => {
    run.current = null;
    setRunning(false);
    if (next !== undefined) setCode(next);
    setVersion((v) => v + 1);
  };

  useChunkLoop(box, running, () => {
    const r = run.current;
    if (!r) return false;
    r.run(Math.min(chunk, limit - r.steps));
    setVersion((v) => v + 1);
    if (r.finished || r.steps >= limit) {
      setRunning(false);
      return false;
    }
    return true;
  });

  const start = () => {
    if (parsed.n === null) return;
    // A missing rule halts; counted as a step, as the busy beaver convention does, it is the rule 1RZ.
    if (!run.current) run.current = new HaltDecider(parseMachine(code.replace(/---/g, '1RZ')));
    setRunning(true);
  };

  const r = run.current;
  const steps = r?.steps ?? 0;
  const halted = r?.halted ?? false;
  const cycles = r?.neverHalts ?? false;
  const finished = r !== null && (halted || cycles || steps >= limit);
  const haltSteps = steps;

  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  let callout: string;
  if (parsed.error) callout = 'Fix the machine above.';
  else if (!r) callout = `A ${parsed.n}-state machine. ${bound ? `Since S(${parsed.n}) = ${fmt(bound)}, running it ${fmt(bound)} steps decides whether it ever halts.` : 'No bound is known for six states, so no number of steps decides this.'} Press Decide.`;
  else if (!finished) callout = `Running: ${fmt(steps)} of ${fmt(limit)} steps.`;
  else if (halted) {
    tone = 'emerald';
    callout = `Halts, after ${fmt(haltSteps)} steps${bound && haltSteps === bound ? `: exactly S(${parsed.n}), so this is a champion` : ''}.`;
  } else if (cycles) {
    tone = 'rose';
    callout = `Never halts, proved after ${fmt(steps)} steps: the machine reached a new cell in the same state, with the same stretch of tape behind it that it has looked at since an earlier such moment, and blank tape ahead. From here it repeats itself, shifted along the tape, for ever.${bound ? ` No need to run all ${fmt(bound)} steps.` : ' No busy beaver bound was needed.'}`;
  } else if (bound) {
    tone = 'rose';
    callout = `Still running after S(${parsed.n}) = ${fmt(bound)} steps, so it never halts: if it did, it would beat every ${parsed.n}-state machine that halts. The page has decided a halting question by knowing one number.`;
  } else {
    tone = 'orange';
    callout = `Still running after ${fmt(steps)} steps, and that settles nothing: six-state machines can halt far later. ${code === ANTIHYDRA_CODE ? 'This is Antihydra, whose halting is a Collatz-like open problem.' : ''}`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        {parsed.n !== null && <SpaceTime code={code} maxRows={80} label={`The first 80 steps of ${code}.`} />}
        <p className="text-xs" style={{ color: INK.dim }}>
          The first 80 steps, for a look at what the machine does.
        </p>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${Math.min(100, (100 * steps) / limit)}%`, background: halted ? INK.accept : finished ? (bound || cycles ? INK.reject : INK.open) : INK.machine }} />
        </div>
      </div>
      <DemoControls>
        <WordField label="Machine (bbchallenge notation, up to 6 states)" value={code} onChange={(t) => reset(t.trim())} error={parsed.error} />
        <div className="flex flex-wrap gap-2">
          {[3, 4, 5].map((n) => (
            <ActionButton
              key={n}
              onClick={() => {
                reset(randomMachine(n, seed * 7 + n));
                setSeed((s) => s + 1);
              }}
            >
              Random {n}-state
            </ActionButton>
          ))}
          <ActionButton onClick={() => reset(CHAMPIONS.find((c) => c.id === 'bb5')!.code)}>BB(5) champion</ActionButton>
          <ActionButton onClick={() => reset(ANTIHYDRA_CODE)}>Antihydra</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : start())} disabled={parsed.n === null || finished}>
            {running ? 'Pause' : r ? 'Continue' : 'Decide'}
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(steps)} label="Steps run" className={WRAP_STAT} />
          <DemoStat value={bound ? fmt(bound) : 'unknown'} label={`S(${parsed.n ?? 'n'})`} tone="amber" className={WRAP_STAT} />
          <DemoStat
            value={!finished ? '—' : halted ? 'halts' : bound || cycles ? 'never halts' : 'unknown'}
            label="Verdict"
            tone={!finished ? undefined : halted ? 'emerald' : bound || cycles ? 'rose' : 'orange'}
          />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          A rule written --- is missing: the machine halts on reaching it, and the busy beaver count adds one step for it. Random machines have exactly one halting rule, 1RZ. A run that is caught repeating itself shifted along the tape is stopped early with that proof.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
