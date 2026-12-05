'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { velocityQ, velocityVsRate } from '@/lib/macroeconomics/inflation';
import { endYear, formatDate, startYear } from '@/lib/macroeconomics/series';
import { fmt } from '../shared/chart';
import { ScatterChart, decadeColor } from '../shared/ScatterChart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * The velocity of M2 (nominal GDP divided by M2) and the interest rate that
 * measures the cost of holding money. For three decades the two moved
 * together closely enough that the Fed set targets for money growth; then
 * the relationship broke.
 */

const V = velocityQ();
const FIRST = Math.ceil(startYear(V));
const LAST = Math.floor(endYear(V));
const ALL = velocityVsRate(FIRST, LAST + 1);

export function Velocity() {
  const [view, setView] = useState<'time' | 'scatter'>('scatter');
  const [from, setFrom] = useState(1960);
  const [to, setTo] = useState(1990);
  const a = Math.min(from, to - 3);
  const fitted = useMemo(() => velocityVsRate(a, to), [a, to]);
  const f = fitted.fit;

  const points = ALL.points.map((p) => ({
    x: p.rate,
    y: p.v,
    color: decadeColor(p.t),
    label: `${formatDate(p.t, 4)}: T-bill ${fmt(p.rate, 1)}%, velocity ${fmt(p.v, 2)}`,
    faint: p.t < a || p.t >= to,
  }));

  return (
    <DemoFrame>
      {view === 'scatter' ? (
        <ScatterChart
          points={points}
          lines={[{ slope: f.slope, intercept: f.intercept, color: ECON.counterfactual, label: `fit ${a}–${to}: r² = ${fmt(f.r2, 2)}`, from: 0, to: 16 }]}
          xRange={[0, 16]}
          yRange={[1, 2.4]}
          xLabel="3-month Treasury bill rate (%)"
          yLabel="Velocity of M2"
          legend="right"
          height={310}
          ariaLabel={`M2 velocity against the Treasury bill rate; the fit over ${a} to ${to} has r squared ${fmt(f.r2, 2)}.`}
        />
      ) : (
        <TimeChart
          lines={[{ pts: seriesPts(V), color: ECON.money, label: 'velocity of M2 (GDP ÷ M2)', width: 2 }]}
          xRange={[FIRST, LAST + 1]}
          yRange={[1, 2.4]}
          yLabel="Velocity"
          recessions={4}
          bands={[{ start: a, end: to, color: 'rgba(253,230,138,0.12)' }]}
          vLines={[{ x: 1993.5, color: ECON.rate, label: 'Greenspan: M2 “downgraded”' }]}
          hoverLabel={(x) => formatDate(Math.floor(x * 4) / 4, 4)}
          digits={2}
          height={310}
          ariaLabel="Velocity of M2 since 1959."
        />
      )}
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(f.r2, 2)} label={`r² of the fit, ${a}–${to}`} tone={f.r2 > 0.5 ? 'emerald' : 'rose'} />
          <DemoStat value={fmt(f.slope, 3)} label="velocity per point of interest" tone="amber" />
          <DemoStat value={`${f.n}`} label="quarters in the fit" />
          <DemoStat value={fmt(ALL.points.at(-1)!.v, 2)} label={`velocity, ${formatDate(ALL.points.at(-1)!.t, 4)}`} tone="emerald" />
        </div>
        <DemoCallout>
          {f.r2 > 0.5
            ? `From ${a} to ${to} the interest rate explains ${fmt(f.r2 * 100, 0)}% of the swings in velocity. When rates are high, cash and low-interest deposits are costly to hold, so people hold less money per dollar of spending. A stable link like this is what lets a central bank target the money supply.`
            : `From ${a} to ${to} the fit falls apart: r² is only ${fmt(f.r2, 2)}. ${to > 1995 ? 'In the 1990s money flowed into stock and bond funds outside M2, then after 2008 and in 2020 into deposits at near-zero rates, and velocity drifted far from where interest rates alone would put it.' : 'Try the windows up to 1990 for comparison.'}`}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup
            aria-label="View"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'scatter', label: 'Against the interest rate' },
              { value: 'time', label: 'Over time' },
            ]}
          />
          <ActionButton onClick={() => (setFrom(1960), setTo(1990))}>1960–1990</ActionButton>
          <ActionButton onClick={() => (setFrom(1990), setTo(LAST + 1))}>1990–today</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fit from" value={from} min={FIRST} max={LAST - 3} step={1} onValueChange={setFrom} tone="amber" />
          <LabeledSlider label="Fit to" value={to} min={FIRST + 3} max={LAST + 1} step={1} onValueChange={setTo} tone="amber" />
        </div>
        <DemoNote>
          Quarterly. Sources: BEA (GDP) and Federal Reserve Board (M2SL, TB3MS), via FRED. Points outside the fit window are
          drawn faintly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
