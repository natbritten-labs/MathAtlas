'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { TAIL_CASES, chebyshevBound, exactTail, sampleTailCase, type TailCase } from '@/lib/probability/variance';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Chebyshev's inequality: whatever the distribution, at most 1/k² of the probability lies k or
 * more standard deviations from the mean. Compare the bound (pink) with the exact tail of several
 * distributions (cyan) and with the share of simulated draws that land that far out (amber).
 */

const SAMPLES = 20_000;

export function ChebyshevDemo() {
  const [kind, setKind] = useState<TailCase>('normal');
  const [k, setK] = useState(2);
  const [seed, setSeed] = useState(1);
  const draws = useMemo(() => {
    const rng = mulberry32(seed * 1867 + kind.length);
    return Array.from({ length: SAMPLES }, () => Math.abs(sampleTailCase(rng, kind)));
  }, [seed, kind]);
  const observed = draws.filter((x) => x >= k - 1e-12).length / SAMPLES;
  const exact = exactTail(kind, k);
  const bound = chebyshevBound(k);

  const ks = Array.from({ length: 121 }, (_, i) => 1 + (i * 3) / 120);
  const exactCurve = ks.map((x) => [x, exactTail(kind, x)] as [number, number]);
  const boundCurve = ks.map((x) => [x, chebyshevBound(x)] as [number, number]);
  const simCurve = ks.filter((_, i) => i % 6 === 0).map((x) => [x, draws.filter((d) => d >= x - 1e-12).length / SAMPLES] as [number, number]);

  let callout = `Chebyshev guarantees that at most 1/k² = ${pct(bound)} of any distribution lies ${k.toFixed(2)} or more standard deviations from its mean. For this ${TAIL_CASES.find((c) => c.id === kind)!.name.toLowerCase()} distribution the exact share is ${pct(exact, 2)}, and ${pct(observed, 2)} of ${int(SAMPLES)} draws landed there.`;
  if (kind === 'extreme') callout += ' This distribution puts all its spread at ±2σ, so at k = 2 it meets the bound exactly: the inequality cannot be improved without knowing more about the shape.';
  else if (kind === 'normal') callout += ' For a normal distribution the bound is very loose: beyond 2σ lies 4.6%, not 25%.';
  else if (kind === 'uniform' && k > Math.sqrt(3)) callout += ' A uniform distribution has nothing beyond √3 σ at all.';

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[
            { points: boundCurve, colour: INK.approx, width: 2, dash: '6 4' },
            { points: exactCurve, colour: INK.exact, width: 2 },
            { points: simCurve, colour: INK.sim, width: 1.4 },
          ]}
          xDomain={[1, 4]}
          yDomain={[0, 1]}
          xLabel="k (standard deviations from the mean)"
          yLabel="P(|X − μ| ≥ kσ)"
          formatY={(v) => `${Math.round(v * 100)}%`}
          label="Chebyshev's bound against the exact and simulated tail probabilities."
        >
          {({ x, y }) => (
            <>
              <line x1={x(k)} x2={x(k)} y1={y(0)} y2={y(1)} stroke={INK.pick} strokeDasharray="3 3" />
              <circle cx={x(k)} cy={y(exact)} r={4.5} fill={INK.exact} />
              <circle cx={x(k)} cy={y(bound)} r={4.5} fill={INK.approx} />
            </>
          )}
        </LineChart>
        <Legend
          items={[
            { colour: INK.approx, label: 'Chebyshev bound 1/k²' },
            { colour: INK.exact, label: 'exact tail' },
            { colour: INK.sim, label: 'simulated draws' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Distribution" options={TAIL_CASES.map((c) => ({ value: c.id, label: c.name }))} value={kind} onValueChange={setKind} />
        <LabeledSlider label="k" value={k} min={1} max={4} step={0.05} displayValue={k.toFixed(2)} onValueChange={setK} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New draws</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(bound)} label="bound 1/k²" tone="fuchsia" />
          <DemoStat value={pct(exact, 2)} label="exact" tone="cyan" />
          <DemoStat value={pct(observed, 2)} label="simulated" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Every distribution is standardised to mean 0 and standard deviation 1. The worst case puts probability 1/8 at each of ±2 and the rest at 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
