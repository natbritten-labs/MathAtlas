'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { afterStreak, expectedProportionAfterStreak, flips } from '@/lib/probability/independence';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The gambler's fallacy says a tail is "due" after a run of heads. Pool every flip that follows
 * k heads in a long run of fair flips and half are heads: the coin has no memory. But average the
 * proportion within many short sequences, as studies of streaks did, and it comes out below one
 * half. That is Miller and Sanjurjo's selection bias, computed exactly here and simulated.
 */

const SEQUENCES = 4000;

export function StreakBiasDemo() {
  const [k, setK] = useState(3);
  const [n, setN] = useState(10);
  const [seed, setSeed] = useState(1);

  const pooled = useMemo(() => afterStreak(flips(mulberry32(seed * 13 + k), 200_000), k), [seed, k]);

  const perSequence = useMemo(() => {
    const rng = mulberry32(seed * 101 + k * 7 + n);
    let sum = 0;
    let used = 0;
    for (let s = 0; s < SEQUENCES; s++) {
      const r = afterStreak(flips(rng, n), k);
      if (!r.opportunities) continue;
      sum += r.heads / r.opportunities;
      used++;
    }
    return { mean: used ? sum / used : NaN, used };
  }, [seed, k, n]);

  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let m = k + 1; m <= 20; m++) pts.push([m, expectedProportionAfterStreak(m, k)]);
    return pts;
  }, [k]);
  const exact = expectedProportionAfterStreak(n, k);
  const pooledShare = pooled.opportunities ? pooled.heads / pooled.opportunities : NaN;

  let callout = `In 200,000 fair flips, ${int(pooled.opportunities)} flips came right after ${k} head${k > 1 ? 's' : ''} in a row, and ${pct(pooledShare)} of them were heads. No tail was due. `;
  if (Number.isFinite(exact) && exact > 0.5 - 1e-9)
    callout += `With sequences of only ${n} flips, the one flip that can follow a streak of ${k} is the last, so every qualifying sequence counts that single flip and the average is exactly one half. Add a flip and the bias appears.`;
  else if (Number.isFinite(exact))
    callout += `But split the flips into sequences of ${n}, work out the share of heads after a streak within each sequence, and average those shares: the exact answer is ${pct(exact)}, and the simulation gives ${pct(perSequence.mean)}. A fair coin looks as if it turns against streaks, purely because of how the shares were averaged.`;
  else callout += `Sequences of ${n} flips are too short to contain a streak of ${k} followed by another flip.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[{ points: curve, colour: INK.exact, width: 2 }]}
          xDomain={[k + 1, 20]}
          yDomain={[0, 0.6]}
          refs={[{ y: 0.5, colour: INK.event, label: 'pooled: ½' }]}
          xLabel="flips per sequence"
          yLabel="average share of heads after a streak"
          formatY={(v) => `${Math.round(v * 100)}%`}
          label={`Average within-sequence share of heads after ${k} heads, exact curve against sequence length, with the simulation.`}
        >
          {({ x, y }) =>
            Number.isFinite(perSequence.mean) ? <circle cx={x(n)} cy={y(perSequence.mean)} r={5} fill={INK.sim} stroke={INK.pick} strokeWidth={1.5} /> : null
          }
        </LineChart>
        <Legend
          items={[
            { colour: INK.exact, label: 'exact, averaged per sequence' },
            { colour: INK.sim, label: `simulated, ${int(SEQUENCES)} sequences` },
            { colour: INK.event, label: 'pooled over all flips' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Streak length k (heads in a row)"
            value={k}
            min={1}
            max={5}
            onValueChange={(v) => {
              const next = Math.round(v);
              setK(next);
              setN((m) => Math.max(m, next + 1));
            }}
          />
          <LabeledSlider label="Flips per sequence" value={n} min={k + 1} max={20} onValueChange={(v) => setN(Math.round(v))} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New flips</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(pooledShare)} label="pooled share of heads after a streak" tone="emerald" />
          <DemoStat value={pct(exact)} label="average per sequence, exact" tone="cyan" />
          <DemoStat value={pct(perSequence.mean)} label="average per sequence, simulated" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The exact value averages over all 2ⁿ equally likely sequences in which some flip follows a streak. With k = 1 and four flips it is 17/42 ≈ 40.5%.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
