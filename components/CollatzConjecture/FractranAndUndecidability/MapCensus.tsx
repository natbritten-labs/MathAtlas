'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { advanceCensus, censusRunning, qnPlusC, startCensus, type Census } from '@/lib/collatz/generalised';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { INK } from '../shared/palette';

/**
 * The generalised Collatz problem asks, for a map g, whether every positive start reaches 1:
 * for all n there is an i with gⁱ(n) = 1. A search can settle one direction only. A start that
 * falls into a cycle avoiding 1 refutes it for certain; starts that reach 1 only confirm it so
 * far; a start that runs away is undecided. The page runs that search on twenty small maps,
 * n/2 on even n and (an + b)/2 on odd n, and sorts them by verdict.
 */

const AS = [1, 3, 5, 7];
const BS = [-3, -1, 1, 3, 5];
const STEP_CAP = 2000;

type Verdict = 'holds so far' | 'fails' | 'undecided';

interface Sweep {
  censuses: Census[];
  index: number;
}

function sweepRunning(s: Sweep): boolean {
  return s.index < s.censuses.length;
}

function advanceSweep(s: Sweep): Sweep {
  const c = s.censuses[s.index];
  if (!c) return s;
  advanceCensus(c, 400);
  if (!censusRunning(c)) s.index++;
  return s;
}

function verdictOf(c: Census): { verdict: Verdict; witness: string } {
  const done = c.next - c.from;
  // A start that ends in a cycle avoiding 1 is a counterexample (or one whose cycle 1 is not on).
  for (let i = 0; i < done; i++) {
    const o = c.outcome[i];
    if (o >= 0 && !c.cycles[o].values.some((v) => v === BigInt(1))) return { verdict: 'fails', witness: `${c.from + i} falls into the cycle through ${c.cycles[o].min}` };
  }
  if (c.escaped + c.capped > 0) {
    for (let i = 0; i < done; i++) if (c.outcome[i] < 0) return { verdict: 'undecided', witness: `${c.from + i} passed 10¹² without repeating` };
  }
  return { verdict: 'holds so far', witness: done ? `all ${done} starts reach 1` : 'not started' };
}

const COLOUR: Record<Verdict, string> = { 'holds so far': INK.holds, fails: INK.fails, undecided: INK.open };

export function MapCensus() {
  const ref = useRef<HTMLDivElement>(null);
  const [N, setN] = useState(500);
  const maps = useMemo(() => AS.flatMap((a) => BS.map((b) => ({ a, b, map: qnPlusC(a, b) }))), []);
  const start = useMemo<Sweep>(() => ({ censuses: maps.map((m) => startCensus(m.map, 1, N, { maxSteps: STEP_CAP, maxValue: 1e12 })), index: 0 }), [maps, N]);
  const advance = useCallback((s: Sweep) => advanceSweep(s), []);
  const sweep = usePausableRun(ref, start, advance, sweepRunning);
  const rows = maps.map((m, i) => ({ ...m, census: sweep.censuses[i], ...verdictOf(sweep.censuses[i]) }));
  const counts = { 'holds so far': 0, fails: 0, undecided: 0 } as Record<Verdict, number>;
  rows.forEach((r) => counts[r.verdict]++);
  const running = sweepRunning(sweep);

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {rows.map((r) => (
            <div key={`${r.a},${r.b}`} className="rounded-md border p-2 text-xs" style={{ borderColor: COLOUR[r.verdict] }}>
              <div className="font-mono" style={{ color: COLOUR[r.verdict] }}>
                ({r.a === 1 ? '' : r.a}n {r.b < 0 ? '−' : '+'} {Math.abs(r.b)})/2
              </div>
              <div style={{ color: INK.dim }}>{r.verdict}</div>
              <div className="[overflow-wrap:anywhere]" style={{ color: INK.dim }}>
                {r.witness}
              </div>
            </div>
          ))}
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Test starts 1 to N" value={N} min={10} max={5000} step={10} displayValue={N.toLocaleString('en-US')} onValueChange={(v) => setN(Math.round(v))} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={counts['holds so far']} label="Hold so far" tone="emerald" />
          <DemoStat value={counts.fails} label="Refuted" tone="rose" />
          <DemoStat value={counts.undecided} label={running ? 'Undecided (running)' : 'Undecided'} tone="violet" />
        </div>
        <DemoCallout>
          {`For each map the question is “for every n, is there an i with gⁱ(n) = 1?”, a statement of the form for all, there exists. Searching settles only part of it. ${counts.fails} ${counts.fails === 1 ? 'map is' : 'maps are'} refuted for certain: a start falls into a cycle that misses 1, and no larger N can undo that. ${counts['holds so far']} ${counts['holds so far'] === 1 ? 'holds' : 'hold'} for every start up to ${N}, which proves nothing about larger starts. ${counts.undecided} ${counts.undecided === 1 ? 'is' : 'are'} undecided: some start ran past 10¹² and might return or not. Kurtz and Simon proved that no algorithm can sort every such map correctly; the problem is Π⁰₂-complete, as hard as deciding whether a program halts on every input.`}
        </DemoCallout>
        <DemoNote>
          The twenty maps send n to n/2 when n is even and to (an + b)/2 when n is odd, with a in {'{'}1, 3, 5, 7{'}'} and b in {'{'}−3, −1, 1, 3, 5{'}'}. Each start runs until
          a value repeats, passes 10¹², or takes {STEP_CAP} steps. (3n + 1)/2 is the Collatz map itself.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
