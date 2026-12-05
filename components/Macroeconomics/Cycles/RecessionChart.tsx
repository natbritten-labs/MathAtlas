'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { NBER_RECESSIONS } from '@/lib/macroeconomics/data/history';
import { POTENTIAL_GDP_Q, REAL_GDP_Q } from '@/lib/macroeconomics/data/national-accounts';
import { recessionDepths, recessions } from '@/lib/macroeconomics/cycles';
import { outputGap } from '@/lib/macroeconomics/policy';
import { annualizedGrowth, endYear, formatDate } from '@/lib/macroeconomics/series';
import { dollarsFromBillions, fmt } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * Real GDP since 1947 with every NBER recession shaded, three ways: the
 * level against CBO potential output (log scale), quarterly growth at an
 * annual rate, and the output gap. Pick a recession to read off its depth
 * and length.
 */

type View = 'level' | 'growth' | 'gap';
const DEPTHS = recessionDepths(REAL_GDP_Q);
const POSTWAR = NBER_RECESSIONS.filter((r) => r.peak >= '1948');
const MONTHLY = recessions(12).filter((r) => r.start >= 1948);
const GROWTH = annualizedGrowth(REAL_GDP_Q);
const GAP = outputGap();
const END = endYear(REAL_GDP_Q);

export function RecessionChart() {
  const [view, setView] = useState<View>('level');
  const [pick, setPick] = useState(POSTWAR.length - 2);

  const lines = useMemo(() => {
    if (view === 'level')
      return [
        { pts: seriesPts(REAL_GDP_Q).map(([t, v]) => [t, v === null ? null : Math.log10(v)] as [number, number | null]), color: ECON.output, label: 'real GDP', width: 2.2 },
        { pts: seriesPts(POTENTIAL_GDP_Q).map(([t, v]) => [t, v === null ? null : Math.log10(v)] as [number, number | null]), color: ECON.potential, label: 'CBO potential', dash: [5, 4] },
      ];
    if (view === 'growth') return [{ pts: seriesPts(GROWTH), color: ECON.output, label: 'growth, annual rate (%)', width: 1.6 }];
    return [{ pts: seriesPts(GAP), color: ECON.output, label: 'output gap (% of potential)' }];
  }, [view]);

  const rec = POSTWAR[pick];
  const m = MONTHLY[pick];
  const depth = DEPTHS.find((d) => Math.abs(d.start - (parseInt(rec.peakQ.slice(0, 4), 10) + (parseInt(rec.peakQ.slice(6), 10) - 1) / 4)) < 0.01);
  const months = Math.round((m.end - m.start) * 12);
  const deepest = DEPTHS.reduce((a, b) => (b.change < a.change ? b : a));

  const yFormat = view === 'level' ? (v: number) => dollarsFromBillions(Math.pow(10, v)).replace(' trillion', 'tn').replace(' billion', 'bn') : (v: number) => fmt(v, 0);

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[1947, END]}
        yRange={view === 'growth' ? [-30, 36] : undefined}
        yLabel={view === 'level' ? 'Chained 2017 dollars (log scale)' : 'Percent'}
        yFormat={yFormat}
        recessions={12}
        bands={[{ start: m.start, end: m.end, color: 'rgba(253, 230, 138, 0.22)' }]}
        hoverLabel={(x) => formatDate(Math.floor(x * 4) / 4, 4)}
        onPick={(x) => {
          let best = 0;
          MONTHLY.forEach((r, i) => {
            if (Math.abs((r.start + r.end) / 2 - x) < Math.abs((MONTHLY[best].start + MONTHLY[best].end) / 2 - x)) best = i;
          });
          setPick(best);
        }}
        height={310}
        margins={{ left: 52 }}
        ariaLabel="US real GDP since 1947 with NBER recessions shaded."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${rec.peak.slice(0, 4)}–${rec.trough.slice(2, 4)}`} label="selected recession" tone="amber" />
          <DemoStat value={`${months} months`} label="peak to trough (NBER)" />
          <DemoStat value={depth ? `${fmt(depth.change, 1)}%` : '–'} label="fall in real GDP" alarming />
          <DemoStat value={`${POSTWAR.length}`} label="recessions since 1948" tone="blue" />
        </div>
        <DemoCallout>
          {rec.peak === '2020-02'
            ? `The pandemic recession was the deepest and shortest on record: two months, with real GDP down ${fmt(deepest.change, 1)}%, and a 28% annualised fall in the second quarter of 2020.`
            : rec.peak === '2007-12'
              ? `The Great Recession lasted 18 months, the longest since the war, and real GDP fell ${depth ? fmt(-depth.change, 1) : '4'}%. Output then stayed below CBO’s estimate of potential for nearly a decade.`
              : rec.peak === '2001-03'
                ? 'The 2001 recession was so mild that real GDP barely fell at all: it never had two consecutive quarters of decline, yet the NBER called it a recession because employment and industrial production fell.'
                : `From the ${rec.peak.slice(0, 4)} peak, the NBER dated a ${months}-month recession${depth ? ` in which real GDP fell ${fmt(-depth.change, 1)}%` : ''}. Expansions since the war have averaged about five years; recessions about ten months.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-[2fr_auto] sm:items-end">
          <LabeledSlider
            label="Recession"
            value={pick}
            displayValue={`${rec.peak} → ${rec.trough}`}
            min={0}
            max={POSTWAR.length - 1}
            step={1}
            onValueChange={setPick}
            tone="amber"
          />
          <OptionGroup
            aria-label="What to plot"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'level', label: 'Level' },
              { value: 'growth', label: 'Growth' },
              { value: 'gap', label: 'Output gap' },
            ]}
          />
        </div>
        <DemoNote>
          Sources: BEA real GDP (GDPC1), CBO potential GDP (GDPPOT), and recession dates from the NBER Business Cycle Dating
          Committee (nber.org, used with attribution). The fall is measured between quarterly peaks and troughs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
