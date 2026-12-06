'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { GDP_DEFLATOR_Q, NOMINAL_GDP_Q, REAL_GDP_Q } from '@/lib/macroeconomics/data/national-accounts';
import { annualAverage, valueAt } from '@/lib/macroeconomics/series';
import { fmt } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * Nominal GDP against real GDP measured in the prices of any year the reader
 * picks. Real GDP is published in chained 2017 dollars; multiplying by the
 * GDP deflator's level in another year restates it in that year's prices.
 * The two lines always cross in the base year. On a log scale, equal
 * vertical distances are equal growth rates.
 */

const DEFLATOR_A = annualAverage(GDP_DEFLATOR_Q);
const FIRST = 1947;
const LAST = Math.floor(REAL_GDP_Q.values.length / 4) + 1947 - 1;

export function NominalVsReal() {
  const [base, setBase] = useState(2017);
  const [scale, setScale] = useState<'log' | 'linear'>('log');
  const [from, setFrom] = useState(1970);

  const factor = (valueAt(DEFLATOR_A, base) ?? 100) / 100;
  const tf = (v: number | null) => (v === null || v <= 0 ? null : scale === 'log' ? Math.log10(v) : v / 1000);

  const lines = useMemo(() => {
    const nominal = seriesPts(NOMINAL_GDP_Q).map(([t, v]) => [t, tf(v)] as [number, number | null]);
    const real = seriesPts(REAL_GDP_Q).map(([t, v]) => [t, tf(v === null ? null : v * factor)] as [number, number | null]);
    return [
      { pts: nominal, color: ECON.actual, label: 'nominal GDP (current dollars)' },
      { pts: real, color: ECON.output, label: `real GDP (${base} dollars)` },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, scale]);

  const n0 = valueAt(NOMINAL_GDP_Q, from) ?? NaN;
  const n1 = valueAt(NOMINAL_GDP_Q, LAST + 0.5) ?? NaN;
  const r0 = valueAt(REAL_GDP_Q, from) ?? NaN;
  const r1 = valueAt(REAL_GDP_Q, LAST + 0.5) ?? NaN;
  const years = LAST + 0.5 - from;
  const nominalGrowth = (Math.pow(n1 / n0, 1 / years) - 1) * 100;
  const realGrowth = (Math.pow(r1 / r0, 1 / years) - 1) * 100;
  const priceGrowth = ((1 + nominalGrowth / 100) / (1 + realGrowth / 100) - 1) * 100;
  const multiple = n1 / n0;
  const realMultiple = r1 / r0;

  const fmtY = (v: number) => {
    if (scale !== 'log') return `$${fmt(v, 0)}tn`;
    const b = Math.pow(10, v);
    return b >= 1000 ? `$${fmt(b / 1000, 0)}tn` : `$${fmt(b, 0)}bn`;
  };

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[FIRST, LAST + 1]}
        yLabel={scale === 'log' ? 'Billions of dollars (log scale)' : 'Trillions of dollars'}
        yFormat={fmtY}
        yStep={scale === 'log' ? 1 : undefined}
        recessions={4}
        vLines={[
          { x: base, color: ECON.counterfactual, label: `base ${base}` },
          { x: from, color: 'rgba(226,232,240,0.5)', label: `from ${from}` },
        ]}
        onPick={(x) => setBase(Math.max(FIRST, Math.min(LAST, Math.round(x))))}
        hoverLabel={(x) => `${Math.floor(x)}`}
        ariaLabel={`Nominal and real US GDP since 1947, real GDP in ${base} dollars.`}
        height={320}
        margins={{ left: 58 }}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`×${fmt(multiple, 1)}`} label={`nominal GDP since ${from}`} />
          <DemoStat value={`×${fmt(realMultiple, 1)}`} label="real GDP (the actual extra output)" tone="teal" />
          <DemoStat value={`${fmt(realGrowth, 1)}%`} label="real growth a year" tone="teal" />
          <DemoStat value={`${fmt(priceGrowth, 1)}%`} label="inflation a year (GDP deflator)" tone="rose" />
        </div>
        <DemoCallout>
          Since {from} nominal GDP has grown {fmt(multiple, 1)}-fold, but only {fmt(realMultiple, 1)}-fold is more stuff: the rest
          is higher prices. Real GDP in {base} prices equals nominal GDP in {base}, which is why the lines cross there.
          {base < 1980 ? ' Restated in old prices, today’s output looks small in dollars, but its growth rate is identical.' : ''}
          {scale === 'log' ? ' On this log scale a straight line is steady percentage growth.' : ' On a linear scale recent changes dwarf early ones; switch to log to compare growth rates.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <LabeledSlider label="Base year for real GDP" value={base} min={FIRST} max={LAST} step={1} onValueChange={setBase} tone="amber" />
          <LabeledSlider label="Measure growth from" value={from} min={FIRST} max={LAST - 5} step={1} onValueChange={setFrom} />
          <OptionGroup
            aria-label="Vertical scale"
            value={scale}
            onValueChange={setScale}
            options={[
              { value: 'log', label: 'Log' },
              { value: 'linear', label: 'Linear' },
            ]}
          />
        </div>
        <DemoNote>
          Source: BEA, GDP, GDPC1 (chained 2017 dollars) and GDPDEF, quarterly at annual rates, via FRED. Restating chained
          dollars in another base year with the deflator is exact for the total, though chained components no longer add up.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
