'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { FEDERAL_SURPLUS_PCT_GDP_A } from '@/lib/macroeconomics/data/fiscal';
import { simulateStabilisers } from '@/lib/macroeconomics/fiscal';
import { endYear, valueAt } from '@/lib/macroeconomics/series';
import { fmt, intLabel } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * Automatic stabilisers: taxes that fall and benefits that rise when the
 * economy weakens, without anyone voting for them. The simulation hits two
 * identical economies with the same random demand shocks, one with
 * stabilisers and one without. The data view shows the federal deficit
 * widening in almost every recession since 1929.
 */

const QUARTERS = 120;
const END = endYear(FEDERAL_SURPLUS_PCT_GDP_A);
const RECESSION_SWINGS = [
  { label: '2001', from: 2000, to: 2003 },
  { label: '2008', from: 2007, to: 2009 },
  { label: '2020', from: 2019, to: 2020 },
];

export function Stabilisers() {
  const [view, setView] = useState<'sim' | 'data'>('sim');
  const [strength, setStrength] = useState(0.35);
  const [seed, setSeed] = useState(7);
  const base = { mpc: 0.7, imports: 0.1, persistence: 0.85, shockSize: 0.5, seed };
  const withS = useMemo(() => simulateStabilisers({ ...base, stabilisers: strength }, QUARTERS), [strength, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const without = useMemo(() => simulateStabilisers({ ...base, stabilisers: 0 }, QUARTERS), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const reduction = without.sd > 0 ? 1 - withS.sd / without.sd : 0;

  const simLines = [
    { pts: without.gap.map((v, q) => [q / 4, v] as [number, number]), color: ECON.muted, label: 'without stabilisers', width: 1.4 },
    { pts: withS.gap.map((v, q) => [q / 4, v] as [number, number]), color: ECON.output, label: 'with stabilisers', width: 2.2 },
    { pts: withS.deficit.map((v, q) => [q / 4, -v] as [number, number]), color: ECON.inflation, label: 'budget balance (cyclical)', width: 1, dash: [4, 3] },
  ];
  const dataLines = [{ pts: seriesPts(FEDERAL_SURPLUS_PCT_GDP_A), color: ECON.inflation, label: 'federal surplus (+) or deficit (−), % of GDP', width: 2 }];
  const swing = (a: number, b: number) => (valueAt(FEDERAL_SURPLUS_PCT_GDP_A, b) ?? 0) - (valueAt(FEDERAL_SURPLUS_PCT_GDP_A, a) ?? 0);

  return (
    <DemoFrame>
      {view === 'sim' ? (
        <TimeChart
          lines={simLines}
          xRange={[0, QUARTERS / 4]}
          yRange={[-4, 4]}
          xLabel="Years"
          yLabel="Percent of GDP"
          xFormat={intLabel}
          recessions={false}
          hoverLabel={(x) => `year ${fmt(x, 1)}`}
          height={290}
          ariaLabel={`Simulated output gaps with and without automatic stabilisers; stabilisers cut volatility by ${fmt(reduction * 100, 0)}%.`}
        />
      ) : (
        <TimeChart
          lines={dataLines}
          xRange={[1929, END]}
          yRange={[-28, 6]}
          yLabel="Percent of GDP"
          recessions={12}
          hoverLabel={(x) => `fiscal ${Math.floor(x)}`}
          height={290}
          ariaLabel="US federal surplus or deficit as a percent of GDP since 1929."
        />
      )}
      <DemoControls>
        {view === 'sim' ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={`${fmt(without.sd, 2)} → ${fmt(withS.sd, 2)}`} label="volatility of output (sd, %)" tone="teal" />
              <DemoStat value={`${fmt(reduction * 100, 0)}%`} label="smoother" tone="emerald" />
              <DemoStat value={`${fmt(without.worst, 1)} → ${fmt(withS.worst, 1)}`} label="worst slump (%)" alarming={withS.worst < -5} />
              <DemoStat value={`${fmt(without.multiplier, 2)} → ${fmt(withS.multiplier, 2)}`} label="multiplier" tone="amber" />
            </div>
            <DemoCallout>
              {strength === 0
                ? 'With no stabilisers the two economies are identical. Raise the strength to let taxes and benefits respond to the cycle.'
                : `The same shocks, but with stabilisers of ${fmt(strength, 2)} the swings in output are ${fmt(reduction * 100, 0)}% smaller. In every slump the budget (dashed rose) goes into deficit by itself, as tax receipts fall and unemployment benefits rise, cushioning spending. ${strength > 0.5 ? 'Strong stabilisers are typical of European welfare states with high tax rates.' : 'Mathias Dolls, Clemens Fuest and Andreas Peichl (Journal of Public Economics, 2012) estimated that US taxes and benefits absorb about a third of a broad income shock, against about 38% in the European Union.'}`}
            </DemoCallout>
            <div className="grid gap-3 sm:grid-cols-[2fr_auto] sm:items-end">
              <LabeledSlider label="Strength of stabilisers (tax-and-benefit response)" value={strength} displayValue={fmt(strength, 2)} min={0} max={0.7} step={0.01} onValueChange={setStrength} tone="emerald" />
              <ActionButton onClick={() => setSeed((x) => x + 1)}>New shocks</ActionButton>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {RECESSION_SWINGS.map((r) => (
                <DemoStat key={r.label} value={`${fmt(swing(r.from, r.to), 1)} pts`} label={`change in balance, ${r.from}–${r.to}`} tone="rose" />
              ))}
            </div>
            <DemoCallout>
              The deficit widens in almost every recession (the exceptions, 1945 and 1953–54, came as war spending was cut), partly by choice (stimulus) and partly automatically. In fiscal 2009 the
              deficit reached {fmt(-(valueAt(FEDERAL_SURPLUS_PCT_GDP_A, 2009) ?? 0), 1)}% of GDP; in 2020,{' '}
              {fmt(-(valueAt(FEDERAL_SURPLUS_PCT_GDP_A, 2020) ?? 0), 1)}%, the largest since 1945. The deep trough of the 1940s is the
              Second World War. Notice too the deficits outside recessions since 2016: those are structural, not cyclical.
            </DemoCallout>
          </>
        )}
        <OptionGroup
          aria-label="View"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'sim', label: 'Simulation' },
            { value: 'data', label: 'US deficit since 1929' },
          ]}
        />
        <DemoNote>
          Simulation: quarterly private demand shocks with persistence 0.85, marginal propensity to consume 0.7. Data: Office of
          Management and Budget, Historical Tables, Table 1.2 (FYFSGDA188S via FRED), fiscal years; recessions from the NBER.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
