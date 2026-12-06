'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { NATURAL_UNEMPLOYMENT_Q } from '@/lib/macroeconomics/data/national-accounts';
import { UNEMPLOYMENT_Q } from '@/lib/macroeconomics/data/labour';
import { sacrificeRatio } from '@/lib/macroeconomics/credibility';
import { inflation4q, type InflationMeasure } from '@/lib/macroeconomics/policy';
import { endYear, formatDate } from '@/lib/macroeconomics/series';
import { fmt } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * What does it cost to bring inflation down? The sacrifice ratio divides
 * the extra unemployment (point-years above the natural rate) by the fall
 * in inflation. Pick a disinflation, or drag the window anywhere.
 */

// the last quarter with unemployment and both inflation measures published
const END = Math.floor(Math.min(...[UNEMPLOYMENT_Q, inflation4q('cpi'), inflation4q('corePce')].map(endYear)) * 4) / 4 - 0.25;
const EPISODES = [
  { label: 'Volcker, 1980–85', from: 1980, to: 1985 },
  { label: '1990–94', from: 1990.75, to: 1994.75 },
  { label: '2022–25', from: 2022.5, to: 2025.5 },
];

export function SacrificeRatio() {
  const [from, setFrom] = useState(1980);
  const [to, setTo] = useState(1985);
  const [measure, setMeasure] = useState<InflationMeasure>('cpi');
  const a = Math.min(from, to - 1);
  const s = sacrificeRatio(a, to, measure);
  const lines = useMemo(
    () => [
      { pts: seriesPts(inflation4q(measure), 1960), color: ECON.inflation, label: 'inflation, 4 quarters', width: 2 },
      { pts: seriesPts(UNEMPLOYMENT_Q, 1960), color: ECON.unemployment, label: 'unemployment', width: 2 },
      { pts: seriesPts(NATURAL_UNEMPLOYMENT_Q, 1960), color: 'rgba(251,191,36,0.55)', label: 'CBO natural rate', dash: [5, 4] },
    ],
    [measure]
  );

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[1960, END + 0.25]}
        yRange={[-2, 16]}
        yLabel="Percent"
        recessions={4}
        bands={[{ start: a, end: to, color: 'rgba(253,230,138,0.16)' }]}
        hoverLabel={(x) => formatDate(Math.floor(x * 4) / 4, 4)}
        onPick={(x) => {
          const q = Math.round(x * 4) / 4;
          if (Math.abs(q - a) < Math.abs(q - to)) setFrom(q);
          else setTo(q);
        }}
        height={300}
        ariaLabel={`Inflation and unemployment since 1960, with the window ${formatDate(a, 4)} to ${formatDate(to, 4)} highlighted.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(s.inflationStart, 1)}% → ${fmt(s.inflationEnd, 1)}%`} label="inflation, start → end" tone="rose" />
          <DemoStat value={`${fmt(s.pointYears, 1)}`} label="point-years of extra unemployment" tone="amber" />
          <DemoStat value={Number.isFinite(s.ratio) ? fmt(s.ratio, 2) : '–'} label="sacrifice ratio" tone="violet" />
          <DemoStat value={`${fmt(s.fall, 1)} pts`} label="fall in inflation" tone="rose" />
        </div>
        <DemoCallout>
          {!Number.isFinite(s.ratio)
            ? `Inflation did not fall from ${formatDate(a, 4)} to ${formatDate(to, 4)}, so there is no disinflation to price. Pick an episode.`
            : s.pointYears <= 0.2
              ? `A nearly free disinflation: inflation fell ${fmt(s.fall, 1)} points while unemployment stayed ${s.pointYears < 0 ? 'below' : 'near'} its natural rate. ${a >= 2022 ? 'After 2022 supply chains healed and expectations stayed anchored, so the Fed brought inflation down without the recession most forecasters expected.' : ''}`
              : `Bringing inflation down ${fmt(s.fall, 1)} points cost ${fmt(s.pointYears, 1)} point-years of extra unemployment: a ratio of ${fmt(s.ratio, 1)}. ${a < 1986 && a >= 1979 ? 'Laurence Ball (1994), measuring in lost output rather than unemployment, found typical ratios between about 1 and 3 across OECD disinflations. Credibility mattered: the Fed under Volcker had to earn it with years of high rates.' : ''}`}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-2">
          {EPISODES.map((e) => (
            <ActionButton key={e.label} onClick={() => (setFrom(e.from), setTo(e.to))}>
              {e.label}
            </ActionButton>
          ))}
          <OptionGroup
            aria-label="Inflation measure"
            value={measure}
            onValueChange={setMeasure}
            options={[
              { value: 'cpi', label: 'CPI' },
              { value: 'corePce', label: 'Core PCE' },
            ]}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Window starts" value={from} displayValue={formatDate(a, 4)} min={1960} max={END - 1} step={0.25} onValueChange={setFrom} tone="amber" />
          <LabeledSlider label="Window ends" value={to} displayValue={formatDate(to, 4)} min={1961} max={END} step={0.25} onValueChange={setTo} tone="amber" />
        </div>
        <DemoNote>
          Ratio = Σ (unemployment − CBO natural rate) ÷ 4, over the window’s quarters, divided by the fall in four-quarter inflation.
          Sources: BLS (UNRATE, CPIAUCSL), BEA (PCEPILFE), CBO (NROU), via FRED. Click the chart to move the nearer edge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
