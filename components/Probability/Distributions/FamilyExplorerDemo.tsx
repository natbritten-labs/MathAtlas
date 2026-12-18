'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { DEFAULT_PARAMS, FAMILIES, getFamily, validParams, type FamilyId, type Params } from '@/lib/probability/distributions';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * Seven standard distributions with their parameters on sliders. The cyan shape is the exact
 * probability function or density; the amber bars are a histogram of draws from the family's
 * sampler, so the two can be compared at every setting.
 */

const DRAWS = 4000;
const BINS = 40;

export function FamilyExplorerDemo() {
  const [id, setId] = useState<FamilyId>('binomial');
  const [params, setParams] = useState<Params>(DEFAULT_PARAMS);
  const [view, setView] = useState<'f' | 'cdf'>('f');
  const [seed, setSeed] = useState(1);
  const fam = getFamily(id);
  const q = useMemo(() => validParams(fam, params), [fam, params]);
  const [lo, hi] = fam.range(q);

  const draws = useMemo(() => {
    const rng = mulberry32(seed * 7919 + id.length * 31);
    return Array.from({ length: DRAWS }, () => fam.sample(rng, q));
  }, [seed, fam, q, id]);

  const sampleMean = draws.reduce((s, v) => s + v, 0) / DRAWS;
  const sampleVar = draws.reduce((s, v) => s + (v - sampleMean) ** 2, 0) / (DRAWS - 1);
  const mean = fam.mean(q);
  const variance = fam.variance(q);

  const set = (key: keyof Params, v: number) => setParams((old) => validParams(fam, { ...old, [key]: v }));

  let chart: React.ReactNode;
  if (fam.discrete) {
    const ks: number[] = [];
    // Trim long binomial ranges to where the probability is.
    const sd = Math.sqrt(variance);
    const kLo = id === 'binomial' ? Math.max(lo, Math.floor(mean - 5 * sd - 1)) : lo;
    const kHi = id === 'binomial' ? Math.min(hi, Math.ceil(mean + 5 * sd + 1)) : hi;
    for (let k = Math.ceil(kLo); k <= Math.floor(kHi); k++) ks.push(k);
    const counts = new Map<number, number>();
    for (const d of draws) counts.set(d, (counts.get(d) ?? 0) + 1);
    let cum = 0;
    const observed = ks.map((k) => {
      const share = (counts.get(k) ?? 0) / DRAWS;
      cum += share;
      return view === 'f' ? share : cum;
    });
    const exact = ks.map((k) => (view === 'f' ? fam.f(k, q) : fam.cdf(k, q)));
    chart = (
      <BarChart
        labels={ks.map(String)}
        observed={observed}
        exact={exact}
        yMax={view === 'cdf' ? 1.05 : undefined}
        xLabel="k"
        yLabel={view === 'f' ? 'P(X = k)' : 'P(X ≤ k)'}
        label={`${fam.name} distribution: exact ${view === 'f' ? 'probabilities' : 'cumulative probabilities'} against ${DRAWS} draws.`}
      />
    );
  } else {
    const width = (hi - lo) / BINS;
    const hist = new Array(BINS).fill(0);
    for (const d of draws) {
      const b = Math.floor((d - lo) / width);
      if (b >= 0 && b < BINS) hist[b]++;
    }
    let cum = draws.filter((d) => d < lo).length;
    const histPts: [number, number][] = [];
    hist.forEach((c, b) => {
      const x0 = lo + b * width;
      if (view === 'f') {
        const hgt = c / DRAWS / width;
        histPts.push([x0, hgt], [x0 + width, hgt]);
      } else {
        cum += c;
        histPts.push([x0 + width, cum / DRAWS]);
      }
    });
    const xs = Array.from({ length: 241 }, (_, i) => lo + ((hi - lo) * i) / 240);
    const exactPts = xs.map((x) => [x, view === 'f' ? fam.f(x, q) : fam.cdf(x, q)] as [number, number]);
    const top = view === 'cdf' ? 1.05 : Math.max(...exactPts.map((p) => p[1]), ...histPts.map((p) => p[1])) * 1.1;
    chart = (
      <LineChart
        series={[
          { points: histPts, colour: INK.sim, width: 1.6 },
          { points: exactPts, colour: INK.exact, width: 2.2 },
        ]}
        xDomain={[lo, hi]}
        yDomain={[0, top]}
        xLabel="x"
        yLabel={view === 'f' ? 'density f(x)' : 'P(X ≤ x)'}
        label={`${fam.name} distribution: exact ${view === 'f' ? 'density' : 'cumulative distribution'} against a histogram of ${DRAWS} draws.`}
      />
    );
  }

  const blurb: Record<FamilyId, string> = {
    bernoulli: 'One trial that succeeds with probability p. Every other family here is built from it or is a limit of it.',
    binomial: 'The number of successes in n independent Bernoulli trials.',
    geometric: 'The number of trials up to and including the first success.',
    poisson: 'Counts of rare events: the limit of a binomial with many trials and a small chance each, keeping n·p = λ.',
    uniform: 'Every value in [a, b] equally likely: the continuous version of a fair die.',
    exponential: 'The waiting time between events that arrive at rate λ, with no memory of how long you have waited.',
    normal: 'The bell curve, the limit of sums and averages in the central limit theorem.',
  };

  const callout = `${blurb[id]} Exact mean ${fix(mean, 3)} and variance ${fix(variance, 3)}; the ${int(DRAWS)} draws have mean ${fix(sampleMean, 3)} and variance ${fix(sampleVar, 3)}.`;

  return (
    <DemoFrame>
      <ChartPanel>
        {chart}
        <Legend
          items={[
            { colour: INK.exact, label: fam.discrete ? 'exact probability' : 'exact density', outline: fam.discrete },
            { colour: INK.sim, label: `${int(DRAWS)} draws` },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Family" options={FAMILIES.map((f) => ({ value: f.id, label: f.name }))} value={id} onValueChange={setId} />
        <p className="font-mono text-sm text-muted-foreground">
          <MathText>{fam.formula}</MathText>
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {fam.params.map((s) => (
            <LabeledSlider
              key={s.key}
              label={s.label}
              value={q[s.key]}
              min={s.min}
              max={s.max}
              step={s.step}
              displayValue={s.step >= 1 ? String(q[s.key]) : q[s.key].toFixed(s.step < 0.1 ? 2 : 1)}
              onValueChange={(v) => set(s.key, v)}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="View"
            options={[
              { value: 'f', label: fam.discrete ? 'Probabilities' : 'Density' },
              { value: 'cdf', label: 'Cumulative' },
            ]}
            value={view}
            onValueChange={setView}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New draws</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fix(mean, 3)} label="exact mean" tone="cyan" />
          <DemoStat value={fix(sampleMean, 3)} label="sample mean" />
          <DemoStat value={fix(variance, 3)} label="exact variance" tone="cyan" />
          <DemoStat value={fix(sampleVar, 3)} label="sample variance" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Sample variance divides by n − 1. For continuous families the amber line is a histogram scaled to have area 1, so it is comparable with the density.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
