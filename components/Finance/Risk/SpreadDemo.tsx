'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { lognormalHorizon, lognormalReturns, wealthPath } from '@/lib/finance/returns';
import { Plot, type PlotLine } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const times = (v: number) => (v >= 100 ? `${Math.round(v)}×` : `${+v.toPrecision(3)}×`);

/** The spread of outcomes over time in a lognormal model, as wealth or as a yearly rate. */
export function SpreadDemo() {
  const [mu, setMu] = useState(0.06);
  const [sigma, setSigma] = useState(0.17);
  const [years, setYears] = useState(20);
  const [view, setView] = useState<'wealth' | 'rate'>('wealth');
  const [seed, setSeed] = useState(1);
  const bands = useMemo(() => Array.from({ length: years * 2 }, (_, i) => ({ t: (i + 1) / 2, ...lognormalHorizon(mu, sigma, (i + 1) / 2) })), [mu, sigma, years]);
  const paths = useMemo(() => Array.from({ length: 6 }, (_, k) => wealthPath(lognormalReturns(mu, sigma, years, seed * 100 + k))), [mu, sigma, years, seed]);
  const end = lognormalHorizon(mu, sigma, years);
  const firstLoss = lognormalHorizon(mu, sigma, 1).loss;
  const [p5, , median, , p95] = end.quantiles;
  const wealth = view === 'wealth';
  const show = (v: number, t: number) => (wealth ? v : Math.pow(v, 1 / t) - 1);
  const from = wealth ? [] : bands.filter((b) => b.t >= 1);
  const rows = wealth ? [{ t: 0, quantiles: [1, 1, 1, 1, 1], mean: 1 }, ...bands] : from;
  const line = (k: number) => rows.map((b) => [b.t, show(b.quantiles[k], b.t)] as [number, number]);
  const ys = rows.flatMap((b) => b.quantiles.map((q) => show(q, b.t)));
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const lines: PlotLine[] = [
    ...paths.map((p) => ({ pts: p.map((v, t) => [t, show(v, t)] as [number, number]).filter(([t]) => wealth || t >= 1), color: FIN.actual, width: 1, opacity: 0.45 })),
    { pts: line(2), color: FIN.stock, label: 'half do better, half worse', width: 2.8 },
    ...(wealth ? [{ pts: rows.map((b) => [b.t, b.mean] as [number, number]), color: FIN.model, label: 'average outcome', dash: true }] : []),
  ];
  const half = (Math.pow(p95, 1 / years) - Math.pow(p5, 1 / years)) / 2;

  return (
    <DemoFrame>
      <Plot
        label={`After ${years} years, nine outcomes in ten lie between ${times(p5)} and ${times(p95)} the starting sum, with a median of ${times(median)}.`}
        x={[wealth ? 0 : 1, Math.max(years, 2)]}
        y={wealth ? [Math.min(0.5, lo * 0.85), hi * 1.15] : [lo - 0.02, hi + 0.02]}
        logY={wealth}
        height={310}
        xLabel="Years held"
        yLabel={wealth ? 'Wealth, as a multiple of the start' : 'Growth a year since the start'}
        fy={wealth ? times : (v) => pct(v, 0)}
        readX={(v) => `year ${v.toFixed(1)}`}
        readY={wealth ? times : (v) => pct(v, 1)}
        areas={[
          { pts: line(4), base: line(0), color: 'rgba(192, 132, 252, 0.16)' },
          { pts: line(3), base: line(1), color: 'rgba(192, 132, 252, 0.22)' },
        ]}
        lines={lines}
        hRules={[{ at: wealth ? 1 : 0, color: FIN.loss, label: 'no gain' }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={times(median)} label={`median after ${plural(years, 'year')}`} />
          <DemoStat value={times(end.mean)} label="average of all outcomes" tone="amber" />
          <DemoStat value={pct(end.loss, 1)} label="chance of ending with less than you started" tone="rose" />
          <DemoStat value={`${times(p5)} to ${times(p95)}`} label="where nine in ten end up" />
        </StatRow>
        <DemoCallout>
          {sigma === 0 ? (
            <>With no volatility there is one outcome and no risk. Add some.</>
          ) : wealth ? (
            <>
              {end.loss < firstLoss - 0.0005 ? 'With these inputs a loss grows less likely with time' : end.loss > firstLoss + 0.0005 ? 'With these inputs a loss grows more likely with time' : 'With these inputs time leaves the chance of a loss where it was'}: {pct(firstLoss, 0)} after one year, {pct(end.loss, end.loss < 0.01 ? 1 : 0)} after {years}. The fan keeps opening. The luckiest one in twenty now have at least{' '}
              {(p95 / p5).toFixed(1)} times as much as the unluckiest one in twenty.
            </>
          ) : (
            <>
              As a yearly rate, the spread narrows: after {plural(years, 'year')} nine in ten outcomes are within about {pct(half, 1)} of the middle. Switch back to wealth, though, and the same outcomes are further apart than ever.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Show"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'wealth', label: 'Wealth' },
              { value: 'rate', label: 'Yearly rate' },
            ]}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Six new histories</ActionButton>
        </div>
        <ControlGrid>
          <RateSlider label="Average return a year" value={mu} onValue={setMu} max={0.15} step={0.005} digits={1} tone="amber" />
          <RateSlider label="Volatility a year" value={sigma} onValue={setSigma} max={0.6} step={0.01} digits={0} />
          <LabeledSlider label="Years held" value={years} min={2} max={40} onValueChange={setYears} />
        </ControlGrid>
        <DemoNote>A model in which yearly returns are independent and their logarithms follow a bell curve. The dark band holds half of outcomes, the pale one nine in ten. The inputs are yours, not forecasts.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
