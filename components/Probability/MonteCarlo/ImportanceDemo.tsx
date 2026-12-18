'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INTEGRANDS, importanceEstimate, importanceVariance } from '@/lib/probability/monte-carlo';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * Importance sampling. To estimate the area under f on [0, 1], sample x from a density g that puts
 * more points where f is large, and average f(x)/g(x). The answer is unbiased for any g; the
 * variance depends on how well g matches f. Here g(x) = (k + 1)xᵏ.
 */

const N = 1000;

export function ImportanceDemo() {
  const [id, setId] = useState('power');
  const [k, setK] = useState(0);
  const [seed, setSeed] = useState(1);
  const it = INTEGRANDS.find((x) => x.id === id)!;

  const plain = useMemo(() => importanceEstimate(mulberry32(seed * 97 + id.length), it.f, 0, N), [seed, it, id]);
  const smart = useMemo(() => importanceEstimate(mulberry32(seed * 89 + id.length + k), it.f, k, N), [seed, it, k, id]);
  const varPlain = useMemo(() => importanceVariance(it.f, it.exact, 0), [it]);
  const varSmart = useMemo(() => importanceVariance(it.f, it.exact, k), [it, k]);
  const perfect = varSmart <= 1e-9 * Math.max(varPlain, 1e-12);
  const gain = perfect ? Infinity : varPlain / varSmart;

  const xs = Array.from({ length: 201 }, (_, i) => i / 200);
  const fMax = Math.max(...xs.map(it.f));
  const gMax = k + 1;
  const scale = fMax / gMax;

  let callout = `The exact area is ${fix(it.exact, 6)}. Plain Monte Carlo with ${int(N)} uniform points gives ${fix(plain.estimate, 5)} ± ${fix(plain.standardError, 5)}.`;
  if (k === 0) callout += ' Raise k to put more sample points towards x = 1.';
  else {
    callout += ` Sampling from g(x) = ${k + 1}x${k > 1 ? `^${k}` : ''} and averaging f/g gives ${fix(smart.estimate, 5)} ± ${fix(smart.standardError, 5)}.`;
    callout += perfect
      ? ' Here g is exactly proportional to f, so f/g is the same at every point and each sample gives the exact answer: zero variance. That is the ideal, and it is only possible because the answer was built into g.'
      : gain >= 1
        ? ` The variance per point is ${fix(gain, 1)} times smaller, so this is worth ${fix(gain, 1)} times as many uniform points.`
        : ` The variance per point is ${fix(1 / gain, 1)} times larger: g puts too little weight where f still matters, and the rare points there get huge weights.`;
  }

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[
            { points: xs.map((x) => [x, it.f(x)] as [number, number]), colour: INK.sim, width: 2.2 },
            { points: xs.map((x) => [x, (k + 1) * Math.pow(x, k) * scale] as [number, number]), colour: INK.exact, width: 1.8, dash: '5 4' },
          ]}
          xDomain={[0, 1]}
          yDomain={[0, fMax * 1.1]}
          xLabel="x"
          yLabel="f(x)"
          label="The integrand f and the sampling density g, scaled to the same height."
        />
        <Legend
          items={[
            { colour: INK.sim, label: `f(x) = ${it.name}` },
            { colour: INK.exact, label: 'sampling density g, scaled' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Integrand" options={INTEGRANDS.map((x) => ({ value: x.id, label: x.name }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Sampling density g(x) = (k + 1)xᵏ, k" value={k} min={0} max={12} step={1} onValueChange={(v) => setK(Math.round(v))} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New samples</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(plain.standardError, 5)} label="error, uniform points" />
          <DemoStat value={fix(smart.standardError, 5)} label={`error, k = ${k}`} />
          <DemoStat value={Number.isFinite(gain) ? `× ${fix(gain, 1)}` : '∞'} label="variance reduction, exact" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Errors are standard errors from the {int(N)} samples; the variance reduction is computed exactly by numerical integration. The ideal g is proportional to
          f itself, which would give zero variance, but needs the answer to build.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
