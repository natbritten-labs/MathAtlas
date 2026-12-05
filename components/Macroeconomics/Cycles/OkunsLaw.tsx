'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { UNEMPLOYMENT_M } from '@/lib/macroeconomics/data/labour';
import { okunFit, okunPoints } from '@/lib/macroeconomics/cycles';
import { fmt, signed } from '../shared/chart';
import { ScatterChart, decadeColor } from '../shared/ScatterChart';

/**
 * Okun's law on the data: each year's real GDP growth against the change in
 * the unemployment rate. Choose the years to fit and the line is
 * re-estimated live; years outside the window fade. Click a year to see how
 * far it sits from the line.
 */

const ALL = okunPoints(UNEMPLOYMENT_M, 1949, 2025);
const LAST = ALL[ALL.length - 1].year;

export function OkunsLaw() {
  const [from, setFrom] = useState(1949);
  const [to, setTo] = useState(LAST);
  const [picked, setPicked] = useState<number | null>(2009);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const inside = ALL.filter((p) => p.year >= lo && p.year <= hi);
  const fit = okunFit(inside);

  const points = useMemo(
    () =>
      ALL.map((p) => ({
        x: p.growth,
        y: p.du,
        color: decadeColor(p.year),
        label: `${p.year}: growth ${fmt(p.growth, 1)}%, unemployment ${signed(p.du, 1)}`,
        tag: [1949, 1954, 1958, 1975, 1982, 1984, 2009, 2020, 2021].includes(p.year) ? String(p.year) : undefined,
        faint: p.year < lo || p.year > hi,
        highlight: p.year === picked,
      })),
    [lo, hi, picked]
  );
  const pick = ALL.find((p) => p.year === picked);
  const predicted = pick ? fit.intercept + fit.slope * pick.growth : 0;

  return (
    <DemoFrame>
      <ScatterChart
        points={points}
        lines={[{ slope: fit.slope, intercept: fit.intercept, color: ECON.counterfactual, label: `fit ${lo}–${hi}` }]}
        xLabel="Real GDP growth (%)"
        yLabel="Change in unemployment rate (points)"
        onPick={(i) => setPicked(ALL[i].year)}
        height={330}
        ariaLabel="Okun's law: annual US real GDP growth against the change in unemployment, 1949 onward."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(fit.slope, 2)} label="points of unemployment per point of growth" tone="amber" />
          <DemoStat value={`${fmt(fit.stableGrowth, 1)}%`} label="growth that holds unemployment steady" tone="teal" />
          <DemoStat value={fmt(fit.r2, 2)} label="R² (share of variation explained)" />
          <DemoStat value={`${fit.n}`} label="years in the fit" />
        </div>
        <DemoCallout>
          Over {lo}–{hi}, each extra point of growth lowered unemployment by about {fmt(-fit.slope, 2)} points, and the economy
          needed to grow {fmt(fit.stableGrowth, 1)}% a year just to keep unemployment from rising.{' '}
          {pick
            ? `${pick.year}: growth of ${fmt(pick.growth, 1)}% predicts a change of ${signed(predicted, 1)}; the actual change was ${signed(pick.du, 1)}.${pick.year === 2020 ? ' The pandemic broke the pattern: employment fell far more than output, then snapped back.' : ''}`
            : ''}{' '}
          {lo >= 1990 ? 'Since 1990 trend growth has slowed, so the growth needed to hold unemployment steady has fallen too.' : ''}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fit from" value={from} min={1949} max={LAST - 5} step={1} onValueChange={setFrom} />
          <LabeledSlider label="Fit to" value={to} min={1954} max={LAST} step={1} onValueChange={setTo} />
        </div>
        <DemoNote>
          Annual real GDP growth (BEA, GDPCA) against the change in the annual-average unemployment rate (BLS, UNRATE). Colours
          run from blue in the 1940s to pink in the 2020s. Arthur Okun found a slope of about −0.3 in 1962 using quarterly data.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
