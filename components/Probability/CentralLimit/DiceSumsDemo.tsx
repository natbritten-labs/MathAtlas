'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { normalPdf } from '@/lib/statistics/distributions';
import { distanceFromNormal } from '@/lib/probability/limits';
import { moments, sumDistribution } from '@/lib/probability/variance';
import { mulberry32, pick } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * Build any six-sided die by tapping its faces, then add up n of them. The distribution of the
 * total is computed exactly by convolution, and it turns bell-shaped whatever the die looks like.
 */

const FACES = [1, 2, 3, 4, 5, 6];
const PRESETS: { id: string; name: string; weights: number[] }[] = [
  { id: 'fair', name: 'Fair', weights: [1, 1, 1, 1, 1, 1] },
  { id: 'ends', name: 'Only 1 and 6', weights: [1, 0, 0, 0, 0, 1] },
  { id: 'skew', name: 'Mostly 1s', weights: [4, 1, 0, 0, 0, 1] },
  { id: 'custom', name: 'Your own', weights: [3, 0, 1, 0, 2, 4] },
];
const ROLLS = 3000;

export function DiceSumsDemo() {
  const [preset, setPreset] = useState('skew');
  const [weights, setWeights] = useState(PRESETS[2].weights);
  const [n, setN] = useState(5);
  const [seed, setSeed] = useState(1);
  const total = weights.reduce((s, w) => s + w, 0);
  const probs = useMemo(() => weights.map((w) => w / total), [weights, total]);
  const m = moments(FACES, probs);

  const dist = useMemo(() => sumDistribution(FACES, probs, n), [probs, n]);
  const gap = distanceFromNormal(dist);
  const values = Array.from({ length: 5 * n + 1 }, (_, i) => n + i);
  const exact = values.map((v) => dist.get(v) ?? 0);
  const curve = values.map((v) => normalPdf(v, n * m.mean, Math.sqrt(n) * m.sd));

  const observed = useMemo(() => {
    const rng = mulberry32(seed * 4093 + n * 7 + weights.join('').length);
    const counts = new Array(5 * n + 1).fill(0);
    for (let r = 0; r < ROLLS; r++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += 1 + pick(rng, probs);
      counts[s - n]++;
    }
    return counts.map((c) => c / ROLLS);
  }, [seed, n, probs, weights]);

  const tapFace = (i: number) => {
    const next = weights.slice();
    next[i] = (next[i] + 1) % 5;
    if (next.every((w) => w === 0)) next[i] = 1;
    setWeights(next);
    setPreset('custom');
  };

  const choose = (id: string) => {
    setPreset(id);
    setWeights(PRESETS.find((x) => x.id === id)!.weights);
  };

  let callout = `One roll of this die has mean ${fix(m.mean, 3)} and standard deviation ${fix(m.sd, 3)}. The total of ${n} independent rolls has mean ${fix(n * m.mean, 2)} and standard deviation ${fix(Math.sqrt(n) * m.sd, 2)}, and its exact distribution is the cyan outline.`;
  callout += ` Its largest gap from the bell curve with the same mean and spread is ${pct(gap, 1)}.`;
  if (n === 1) callout += ' With one die the total is just the die.';
  else if (gap < 0.05) callout += ' Even a lopsided die gives a bell-shaped total once you add enough of them.';
  if (weights.filter((w) => w > 0).length === 1) callout += ' A die with one face is not random at all, so its total has no spread and no bell.';

  return (
    <DemoFrame>
      <ChartPanel>
        <BarChart
          labels={FACES.map(String)}
          exact={probs}
          xLabel="the die: tap a face to change its weight"
          yLabel="P(face)"
          onBar={tapFace}
          height={140}
          label="The die's face probabilities. Tap a bar to change its weight."
        />
        <BarChart
          labels={values.map(String)}
          observed={observed}
          exact={exact}
          curve={m.sd > 0 ? curve : undefined}
          xLabel={`total of ${n} rolls`}
          yLabel="probability"
          label={`Distribution of the total of ${n} rolls, exact and simulated, with the normal curve.`}
        />
        <Legend
          items={[
            { colour: INK.exact, label: 'exact', outline: true },
            { colour: INK.sim, label: `${int(ROLLS)} simulated totals` },
            { colour: INK.approx, label: 'bell curve' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Die" options={PRESETS.map((x) => ({ value: x.id, label: x.name }))} value={preset} onValueChange={choose} />
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Face weights">
          {FACES.map((f, i) => (
            <ActionButton key={f} onClick={() => tapFace(i)} title={`Face ${f}: weight ${weights[i]}; click to change`}>
              {f}: {weights[i]}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="Number of dice n" value={n} min={1} max={40} step={1} onValueChange={(v) => setN(Math.round(v))} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Roll again</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(n * m.mean, 2)} label="mean of the total" tone="cyan" />
          <DemoStat value={fix(Math.sqrt(n) * m.sd, 2)} label="sd of the total" tone="cyan" />
          <DemoStat value={pct(gap, 1)} label="gap to the bell curve" tone="fuchsia" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Face weights run from 0 to 4 and wrap around. The exact distribution comes from convolving the die with itself n times. The gap is the largest difference
          between the two cumulative distributions, and part of it is unavoidable: a total can only take whole-number values.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
