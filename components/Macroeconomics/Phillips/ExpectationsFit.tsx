'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { fitAugmented, phillipsPoints } from '@/lib/macroeconomics/phillips';
import { fmt } from '../shared/chart';
import { ScatterChart, decadeColor } from '../shared/ScatterChart';
import { TimeChart } from '../shared/TimeChart';

/**
 * The expectations-augmented Phillips curve, fitted live. Expected
 * inflation is a blend of last year's inflation (weight λ) and a 2% anchor.
 * Subtract it from actual inflation, plot the surprise against the
 * unemployment gap (relative to CBO's natural rate), and see which λ makes
 * the curve reappear in each era.
 */

const PTS = phillipsPoints();
const FIRST = PTS[1].year;
const LAST = PTS[PTS.length - 1].year;
const LAMBDAS = Array.from({ length: 21 }, (_, k) => k / 20);

export function ExpectationsFit() {
  const [lambda, setLambda] = useState(1);
  const [from, setFrom] = useState(1960);
  const [to, setTo] = useState(1999);
  const a = Math.min(from, to - 4);
  const fit = useMemo(() => fitAugmented(PTS, a, to, lambda), [a, to, lambda]);
  const scan = useMemo(() => LAMBDAS.map((l) => fitAugmented(PTS, a, to, l)), [a, to]);
  const bestK = scan.reduce((b, f, k) => (f.r2 > scan[b].r2 && f.slope < 0 ? k : b), 0);
  const best = LAMBDAS[bestK];

  const points = fit.points.map((p) => ({
    x: p.gap,
    y: p.surprise,
    color: decadeColor(p.year),
    label: `${p.year}: gap ${fmt(p.gap, 1)}, surprise ${fmt(p.surprise, 1)}`,
    tag: p.year % 10 === 0 ? `${p.year}` : undefined,
  }));

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr]">
        <ScatterChart
          points={points}
          lines={[{ slope: fit.slope, intercept: fit.intercept, color: ECON.counterfactual, label: `slope ${fmt(fit.slope, 2)}, r² ${fmt(fit.r2, 2)}`, from: -3, to: 5 }]}
          xRange={[-3, 5]}
          yRange={[-8, 8]}
          xLabel="Unemployment gap: u − u* (points)"
          yLabel="Inflation surprise: π − πᵉ (points)"
          height={300}
          ariaLabel={`Inflation surprises against the unemployment gap, ${a} to ${to}, with λ = ${fmt(lambda, 2)}.`}
        />
        <div className="border-t md:border-l md:border-t-0">
          <TimeChart
            lines={[{ pts: scan.map((f, k) => [LAMBDAS[k], f.r2] as [number, number]), color: ECON.counterfactual, label: 'r² of the fit', width: 2 }]}
            xRange={[0, 1]}
            yRange={[0, Math.max(0.5, Math.ceil(Math.max(...scan.map((f) => f.r2)) * 10) / 10)]}
            xLabel="λ: weight on last year’s inflation"
            yLabel="r²"
            xFormat={(v) => fmt(v, 1)}
            recessions={false}
            vLines={[
              { x: lambda, color: ECON.inflation, label: 'yours' },
              { x: best, color: ECON.money, label: Math.abs(best - lambda) > 0.15 ? 'best' : '' },
            ]}
            legend={false}
            hoverLabel={(x) => `λ = ${fmt(x, 2)}`}
            digits={2}
            onPick={(x) => setLambda(Math.round(Math.max(0, Math.min(1, x)) * 20) / 20)}
            height={300}
            ariaLabel={`How well the curve fits for each λ; the best is ${fmt(best, 2)}.`}
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(fit.slope, 2)} label="slope: inflation per point of gap" tone="amber" />
          <DemoStat value={fmt(fit.r2, 2)} label="r² with your λ" tone={fit.r2 > 0.25 ? 'emerald' : 'rose'} />
          <DemoStat value={fmt(best, 2)} label={`best λ, ${a}–${to}`} tone="emerald" />
          <DemoStat value={fmt(scan[bestK].r2, 2)} label="r² at the best λ" tone="emerald" />
        </div>
        <DemoCallout>
          {best >= 0.7
            ? `For ${a}–${to} the data prefer λ near ${fmt(best, 2)}: people expected inflation to stay where it had just been. Once that is subtracted, high unemployment does lower inflation; the curve was hidden by moving expectations, as Friedman and Phelps said.`
            : best <= 0.3
              ? `For ${a}–${to} the best fit has λ near ${fmt(best, 2)}: expectations stayed anchored close to 2% whatever happened last year. Credibility won by the Fed after Volcker means a burst of inflation no longer feeds into the next year’s expectations.${scan[bestK].r2 < 0.15 ? ` Even so, the gap explains only ${fmt(scan[bestK].r2 * 100, 0)}% of the surprises: the curve has also become very flat.` : ''}`
              : `For ${a}–${to} the best λ is ${fmt(best, 2)}: expectations were partly anchored, partly backward-looking.`}{' '}
          {Math.abs(lambda - best) > 0.3 ? `Your λ of ${fmt(lambda, 2)} fits less well; click the right chart to try others.` : ''}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setFrom(1960), setTo(1999))}>1960–1999</ActionButton>
          <ActionButton onClick={() => (setFrom(1990), setTo(LAST))}>1990–today</ActionButton>
          <ActionButton onClick={() => (setFrom(1998), setTo(2019))}>1998–2019</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Weight on last year λ" value={lambda} displayValue={fmt(lambda, 2)} min={0} max={1} step={0.05} onValueChange={setLambda} tone="rose" />
          <LabeledSlider label="From" value={from} min={FIRST} max={LAST - 4} step={1} onValueChange={setFrom} tone="amber" />
          <LabeledSlider label="To" value={to} min={FIRST + 4} max={LAST} step={1} onValueChange={setTo} tone="amber" />
        </div>
        <DemoNote>
          Expected inflation = λ × last year’s December-to-December CPI inflation + (1 − λ) × 2%. Natural rate: CBO’s noncyclical
          rate of unemployment (NROU). Sources: BLS (UNRATE, CPIAUCSL), CBO, via FRED.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
