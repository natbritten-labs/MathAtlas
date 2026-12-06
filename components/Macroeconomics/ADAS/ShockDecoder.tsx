'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { shockYears, type ShockKind } from '@/lib/macroeconomics/adas';
import { fmt, signed } from '../shared/chart';
import { ScatterChart } from '../shared/ScatterChart';

/**
 * Decode real years by their signature. A demand shock moves output and
 * inflation the same way; a supply shock moves them in opposite
 * directions. Each dot is a year: the change in the output gap against the
 * change in core PCE inflation.
 */

const YEARS = shockYears();
const FIRST = YEARS[0].year;
const LAST = YEARS[YEARS.length - 1].year;
const COLORS: Record<ShockKind, string> = {
  'demand up': ECON.demand,
  'demand down': '#0ea5e9',
  'supply (adverse)': ECON.supply,
  'supply (favourable)': '#fdba74',
};
const NOTES: Record<number, string> = {
  1966: 'Vietnam War spending on top of tax cuts.',
  1974: 'The first oil shock: OPEC’s embargo quadrupled oil prices, and wage-price controls ended.',
  1975: 'Recession deepened, and inflation fell from its 1974 peak.',
  1979: 'The Iranian revolution doubled oil prices.',
  1980: 'The second oil shock, then credit controls and Volcker’s rate rises.',
  1982: 'Volcker’s disinflation: the deepest postwar recession until 2008.',
  1986: 'Oil prices collapsed.',
  1999: 'The dot-com boom: strong growth with low inflation, helped by cheap computing.',
  2009: 'The Great Recession: demand collapsed after the financial crisis.',
  2020: 'Pandemic lockdowns hit supply and demand at once.',
  2021: 'Reopening, stimulus and supply bottlenecks.',
  2022: 'Energy prices spiked after Russia invaded Ukraine, but core inflation and the gap barely moved from their 2021 highs, so this crude rule cannot settle it.',
  2023: 'Supply chains healed: inflation fell while output held up, the “immaculate disinflation”.',
};

export function ShockDecoder() {
  const [year, setYear] = useState(1974);
  const sel = YEARS.find((y) => y.year === year) ?? YEARS[0];
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const y of YEARS) c[y.kind] = (c[y.kind] ?? 0) + 1;
    return c;
  }, []);
  const demandShare = ((counts['demand up'] ?? 0) + (counts['demand down'] ?? 0)) / YEARS.length;
  const points = YEARS.map((y) => ({
    x: y.dGap,
    y: y.dPi,
    color: COLORS[y.kind],
    label: `${y.year}: gap ${signed(y.dGap, 1)}, inflation ${signed(y.dPi, 1)} → ${y.kind}`,
    tag: NOTES[y.year] ? `${y.year}` : undefined,
    highlight: y.year === year,
  }));

  return (
    <DemoFrame>
      <ScatterChart
        points={points}
        xLabel="Change in the output gap (points)"
        yLabel="Change in core PCE inflation (points)"
        legend={false}
        onPick={(i) => setYear(YEARS[i].year)}
        height={320}
        ariaLabel="Each year's change in the output gap against the change in inflation, coloured by shock type."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {(Object.keys(COLORS) as ShockKind[]).map((k) => (
            <span key={k} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[k] }} />
              {k}: {counts[k] ?? 0} years
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sel.year}`} label="selected year" tone="amber" />
          <DemoStat value={`${signed(sel.dGap, 1)}`} label="change in output gap" tone="teal" />
          <DemoStat value={`${signed(sel.dPi, 1)}`} label="change in inflation" tone="rose" />
          <DemoStat value={sel.kind} label="signature" tone={sel.kind.startsWith('demand') ? 'cyan' : 'orange'} />
        </div>
        <DemoCallout>
          {sel.year}: output gap {sel.dGap >= 0 ? 'up' : 'down'} {fmt(Math.abs(sel.dGap), 1)} points, inflation{' '}
          {sel.dPi >= 0 ? 'up' : 'down'} {fmt(Math.abs(sel.dPi), 1)}, so the signature says <strong>{sel.kind}</strong>.{' '}
          {NOTES[sel.year] ?? ''} {sel.kind.startsWith('supply') ? 'Output and inflation moved in opposite directions.' : 'Output and inflation moved together.'}{' '}
          Across {FIRST}–{LAST}, {fmt(demandShare * 100, 0)}% of years carry the demand signature. The rule is crude: inflation
          responds with a lag, so a year can carry last year’s shock.
        </DemoCallout>
        <LabeledSlider label="Year" value={year} min={FIRST} max={LAST} step={1} onValueChange={setYear} tone="amber" />
        <DemoNote>
          Output gap: BEA real GDP against CBO potential (GDPC1, GDPPOT), annual averages. Inflation: core PCE (PCEPILFE),
          fourth quarter over fourth quarter. Via FRED. Click a dot to select its year.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
