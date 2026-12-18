'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { seededRng } from '@/lib/algorithms/core/random';
import { birthdayCollisionProbability, birthdayHalf } from '@/lib/data-structures/hashing';
import { INK } from '../shared/palette';

const SLOT_CHOICES = [16, 64, 365, 1000, 10_000, 100_000, 1_000_000];
const TRIALS = 200;

/** Fraction of trials in which n random keys in m slots include a collision. */
function simulate(n: number, m: number, seed: number): number {
  const rng = seededRng(seed);
  let hits = 0;
  for (let t = 0; t < TRIALS; t++) {
    const seen = new Set<number>();
    for (let i = 0; i < n; i++) {
      const s = Math.floor(rng() * m);
      if (seen.has(s)) {
        hits++;
        break;
      }
      seen.add(s);
    }
  }
  return hits / TRIALS;
}

/**
 * The birthday problem: how many keys go into m slots before two share one? Far fewer than m:
 * about 1.18√m for even odds. The curve is the exact probability; the dots are simulated.
 */
export function BirthdayDemo() {
  const [mi, setMi] = useState(2);
  const [seed, setSeed] = useState(1);
  const m = SLOT_CHOICES[mi];
  const half = useMemo(() => birthdayHalf(m), [m]);
  const maxN = Math.max(8, Math.ceil(3.2 * Math.sqrt(m)));
  const [frac, setFrac] = useState(50);
  const n = Math.max(1, Math.round((frac / 100) * maxN));
  const curve = useMemo(() => Array.from({ length: 60 }, (_, i) => Math.round(((i + 1) / 60) * maxN)).map((x) => [x, birthdayCollisionProbability(x, m)] as [number, number]), [m, maxN]);
  const sims = useMemo(() => Array.from({ length: 12 }, (_, i) => Math.round(((i + 1) / 12) * maxN)).map((x, i) => [x, simulate(x, m, seed * 97 + i)] as [number, number]), [m, maxN, seed]);
  const p = birthdayCollisionProbability(n, m);
  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <CountChart
          logX={false}
          logY={false}
          yRange={[0, 1.02]}
          xLabel="keys inserted, n"
          yLabel="chance of at least one collision"
          label="Probability of a collision against the number of keys"
          height={250}
          series={[
            { label: 'exact: 1 − (1 − 1/m)(1 − 2/m)⋯', colour: INK.theory, dashed: true, points: curve },
            { label: `simulated, ${TRIALS} trials each`, colour: INK.data, dotsOnly: true, points: sims },
            { label: 'even odds', colour: INK.special, points: [[half, 0], [half, 1]] },
            { label: 'now', colour: INK.pointer, dotsOnly: true, points: [[n, p]] },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Slots, m" value={mi} min={0} max={SLOT_CHOICES.length - 1} displayValue={m.toLocaleString()} onValueChange={setMi} />
          <LabeledSlider label="Keys, n" value={frac} min={1} max={100} displayValue={n.toLocaleString()} onValueChange={setFrac} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(p * 100).toFixed(p > 0.999 || p < 0.001 ? 2 : 1)}%`} label={`chance two of ${n.toLocaleString()} keys collide`} />
          <DemoStat value={half.toLocaleString()} label="keys for even odds" />
          <DemoStat value={`${((half / m) * 100).toPrecision(2)}%`} label="of the slots, at even odds" />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Simulate again</ActionButton>
        <DemoCallout>
          {m === 365
            ? `With 365 slots, the days of the year, ${half} keys give better than even odds of a shared slot: the birthday paradox. `
            : `With ${m.toLocaleString()} slots, only ${half.toLocaleString()} keys give even odds of a collision. `}
          There are about n²/2 pairs of keys, each colliding with chance 1/m, so collisions become likely once n²/2m nears 1: n ≈ √m, not m. A hash table must expect collisions from the
          start, and handle them.
        </DemoCallout>
        <DemoNote>For large m the even-odds point is close to 1.1774·√m, the square root of 2m ln 2.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
