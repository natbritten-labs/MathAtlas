'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { linkedDiceSum, moments, sampleLinkedDice, type Linking } from '@/lib/probability/variance';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * Variance of a sum. Independent dice: variances add, so n dice have variance n · 35/12 and the
 * spread grows like √n. Dice that always agree: the sum is n times one die, variance n² · 35/12.
 * Dice paired off to show opposite faces: each pair sums to 7, and the variance collapses.
 */

const LINKS: { value: Linking; label: string }[] = [
  { value: 'independent', label: 'Independent' },
  { value: 'copies', label: 'All the same face' },
  { value: 'opposites', label: 'Paired opposite faces' },
];

const ROLLS = 5000;

export function SumsDemo() {
  const [n, setN] = useState(4);
  const [linking, setLinking] = useState<Linking>('independent');
  const [seed, setSeed] = useState(1);
  const dist = useMemo(() => linkedDiceSum(n, linking), [n, linking]);
  const m = moments([...dist.keys()], [...dist.values()]);
  const labels = Array.from({ length: 5 * n + 1 }, (_, i) => String(n + i));
  const exact = labels.map((l) => dist.get(Number(l)) ?? 0);
  const observed = useMemo(() => {
    const rng = mulberry32(seed * 3 + n * 17 + linking.length);
    const c = new Array(5 * n + 1).fill(0);
    for (let i = 0; i < ROLLS; i++) c[sampleLinkedDice(rng, n, linking) - n]++;
    return c.map((x) => x / ROLLS);
  }, [seed, n, linking]);
  const one = 35 / 12;

  let callout: string;
  if (linking === 'independent')
    callout = `Each die has variance 35/12 ≈ ${fix(one, 3)}. For independent dice the variances add: ${n} × 35/12 = ${fix(m.variance, 2)}, so the standard deviation is ${fix(m.sd, 2)}. The total spreads out like √n, while its range grows like n, so relative to its range the sum gets more concentrated.`;
  else if (linking === 'copies')
    callout = `All ${n} dice show the same face, so the sum is ${n} times one die and its variance is ${n}² × 35/12 = ${fix(m.variance, 1)}. Perfectly correlated parts add their standard deviations, not their variances.`;
  else
    callout =
      n % 2 === 0
        ? `Each pair shows x and 7 − x, so every pair adds to 7 and the total is always ${7 * (n / 2)}: variance 0. The covariance term −2 · 35/12 per pair cancels the variances exactly.`
        : `The pairs always add to 7, so all the spread comes from the one unpaired die: variance 35/12 ≈ ${fix(one, 2)}.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <BarChart
          labels={labels}
          observed={observed}
          exact={exact}
          xLabel={`sum of ${n} dice`}
          yLabel="probability"
          label={`Distribution of the sum of ${n} dice: exact and from ${ROLLS} rolls.`}
        />
        <Legend
          items={[
            { colour: INK.sim, label: `${int(ROLLS)} simulated rolls` },
            { colour: INK.exact, label: 'exact', outline: true },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="How the dice are linked" options={LINKS} value={linking} onValueChange={setLinking} />
        <LabeledSlider label="Dice" value={n} min={1} max={20} onValueChange={(v) => setN(Math.round(v))} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Roll again</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(m.mean, 2)} label="mean" />
          <DemoStat value={fix(m.variance, 2)} label="variance" tone="cyan" />
          <DemoStat value={fix(m.sd, 2)} label="standard deviation" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>In every case the mean is 3.5 per die: expectations add regardless. Only the variance depends on how the dice are linked, through Var(X + Y) = Var X + Var Y + 2 Cov(X, Y).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
