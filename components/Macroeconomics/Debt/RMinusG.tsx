'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { rMinusG } from '@/lib/macroeconomics/debt';
import { fmt, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * The single most important number for debt sustainability: the interest
 * rate minus the growth rate. Here, the 10-year Treasury yield against
 * nominal GDP growth each year since 1954. For most of that time r was
 * below g.
 */

const ROWS = rMinusG();
const FIRST = ROWS[0].year;
const LAST = ROWS[ROWS.length - 1].year;

export function RMinusG() {
  const [from, setFrom] = useState(1954);
  const [to, setTo] = useState(LAST);
  const a = Math.min(from, to - 1);
  const sel = ROWS.filter((x) => x.year >= a && x.year <= to);
  const avg = sel.reduce((s, x) => s + (x.r - x.g), 0) / Math.max(1, sel.length);
  const below = sel.filter((x) => x.r < x.g).length;
  const lines = useMemo(
    () => [
      { pts: ROWS.map((x) => [x.year, x.r] as [number, number]), color: ECON.rate, label: '10-year Treasury yield r', width: 2 },
      { pts: ROWS.map((x) => [x.year, x.g] as [number, number]), color: ECON.output, label: 'nominal GDP growth g', width: 2 },
      { pts: ROWS.map((x) => [x.year, x.r - x.g] as [number, number]), color: ECON.counterfactual, label: 'r − g', width: 1.4, dash: [4, 3] },
    ],
    []
  );

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[FIRST, LAST + 1]}
        yLabel="Percent"
        includeZero
        recessions={12}
        bands={[{ start: a, end: to + 1, color: 'rgba(253,230,138,0.1)' }]}
        hoverLabel={(x) => `${Math.floor(x)}`}
        height={290}
        ariaLabel={`The 10-year Treasury yield and nominal GDP growth, ${FIRST} to ${LAST}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${signed(avg, 1)} pts`} label={`average r − g, ${a}–${to}`} tone={avg < 0 ? 'emerald' : 'rose'} />
          <DemoStat value={`${below} of ${sel.length}`} label="years with r below g" tone="emerald" />
          <DemoStat value={`${fmt(sel.at(-1)?.r ?? NaN, 1)}%`} label={`r in ${sel.at(-1)?.year ?? to}`} tone="violet" />
          <DemoStat value={`${fmt(sel.at(-1)?.g ?? NaN, 1)}%`} label={`g in ${sel.at(-1)?.year ?? to}`} tone="teal" />
        </div>
        <DemoCallout>
          {avg < 0
            ? `From ${a} to ${to} the 10-year yield averaged ${fmt(-avg, 1)} points below nominal growth, in ${below} of ${sel.length} years. When r < g, debt left alone shrinks relative to GDP: a government can run small primary deficits and still see its debt ratio settle. Try those numbers in the simulator above.`
            : `From ${a} to ${to}, r was above g by ${fmt(avg, 1)} points on average. ${a >= 1980 && to <= 2000 ? 'Volcker’s high real rates made the 1980s and early 1990s the great exception, when debt ratios rose fast.' : 'Then debt only stabilises with primary surpluses, and the larger the debt, the larger the surplus needed.'}`}{' '}
          The 10-year yield overstates what the Treasury pays when short rates are lower, and understates it when they are higher.
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setFrom(1954), setTo(LAST))}>All years</ActionButton>
          <ActionButton onClick={() => (setFrom(1981), setTo(1999))}>1981–99</ActionButton>
          <ActionButton onClick={() => (setFrom(2009), setTo(2021))}>2009–21</ActionButton>
          <ActionButton onClick={() => (setFrom(2023), setTo(LAST))}>2023–today</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="From" value={from} min={FIRST} max={LAST - 1} step={1} onValueChange={setFrom} tone="amber" />
          <LabeledSlider label="To" value={to} min={FIRST + 1} max={LAST} step={1} onValueChange={setTo} tone="amber" />
        </div>
        <DemoNote>
          Sources: Federal Reserve Board, 10-year Treasury constant-maturity yield (GS10), annual average; BEA nominal GDP (annual,
          GDPA), via FRED.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
