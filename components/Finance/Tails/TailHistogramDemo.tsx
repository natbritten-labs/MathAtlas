'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { STOCK_FUND, SWISS_FRANC, average, kurtosis, simpleReturns, stdev } from '@/lib/finance/returns';
import { normalTwin, sigmaHistogram, tailTable } from '@/lib/finance/tails';
import { Plot } from '../shared/Plot';
import { StatRow } from '../shared/controls';
import { fmt, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const SOURCES = {
  stocks: { label: 'US stock fund', series: STOCK_FUND, returns: simpleReturns(STOCK_FUND.prices), color: 'rgba(192, 132, 252, 0.8)', years: '2003 to April 2023' },
  franc: { label: 'Swiss franc in dollars', series: SWISS_FRANC, returns: simpleReturns(SWISS_FRANC.prices), color: 'rgba(244, 114, 182, 0.8)', years: '2003 to December 2026' },
} as const;
const words = (years: number) =>
  years < 1 ? `about ${Math.max(1, Math.round(years * 250))} trading days` : years < 1e3 ? `${years < 10 ? years.toFixed(1) : Math.round(years)} years` : years < 1e6 ? `${Math.round(years / 1e3)} thousand years` : years < 1e9 ? `${Math.round(years / 1e6)} million years` : years < 1e12 ? `${Math.round(years / 1e9)} billion years` : 'longer than the age of the universe';

/** Daily moves counted in standard deviations, beside what a bell curve with the same spread expects. */
export function TailHistogramDemo() {
  const [source, setSource] = useState<'stocks' | 'franc'>('stocks');
  const [twin, setTwin] = useState<'real' | 'normal'>('real');
  const [k, setK] = useState(4);
  const [seed, setSeed] = useState(1);
  const { returns, series, color, years, label } = SOURCES[source];
  const data = useMemo(() => (twin === 'real' ? returns : normalTwin(returns, seed)), [returns, twin, seed]);
  const range = source === 'stocks' ? 12 : 24;
  const bins = useMemo(() => sigmaHistogram(data, range, source === 'stocks' ? 0.5 : 1), [data, range, source]);
  const row = tailTable(data, [k])[0];
  const m = average(data);
  const s = stdev(data);
  const worst = data.reduce((b, r, i) => (Math.abs(r - m) > Math.abs(data[b] - m) ? i : b), 0);
  const top = Math.max(...bins.map((b) => Math.max(b.count, b.expected)));
  const wait = row.expected > 0 ? data.length / row.expected / 250 : Infinity;

  return (
    <DemoFrame>
      <Plot
        label={`${data.length} daily moves of ${label}. Beyond ${k} standard deviations there are ${row.observed} days; a bell curve expects ${row.expected.toPrecision(2)}.`}
        x={[-range, range]}
        y={[0.5, top * 1.8]}
        logY
        height={320}
        xLabel="Daily move, in standard deviations from the average"
        yLabel="Days (log scale)"
        fx={(v) => fmt(v, Number.isInteger(v) ? 0 : 1)}
        fy={(v) => v.toLocaleString('en-US')}
        readout={false}
        onPick={(v) => setK(Math.max(1, Math.min(8, Math.round(Math.abs(v) * 2) / 2)))}
        bars={bins.filter((b) => b.count > 0).map((b) => ({ x0: b.from, x1: b.to, y0: 0.5, y1: b.count, color: Math.min(Math.abs(b.from), Math.abs(b.to)) >= k - 1e-9 ? 'rgba(251, 113, 133, 0.9)' : twin === 'real' ? color : 'rgba(226, 232, 240, 0.6)' }))}
        lines={[{ pts: bins.map((b) => [(b.from + b.to) / 2, Math.max(b.expected, 1e-12)] as [number, number]), color: FIN.model, label: 'what a bell curve expects', width: 2.6 }]}
        vRules={[{ at: -k, color: FIN.loss }, { at: k, color: FIN.loss }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={row.observed} label={`days beyond ${k} standard deviations`} tone="rose" />
          <DemoStat value={row.expected >= 0.01 ? fmt(row.expected, row.expected < 10 ? 2 : 0) : row.expected.toExponential(0).replace('e-', ' × 10^-')} label="expected from a bell curve" tone="amber" />
          <DemoStat value={fmt(kurtosis(data), 1)} label="kurtosis (3 for a bell curve)" />
          <DemoStat value={pct(data[worst], 1)} label={twin === 'real' ? `biggest move, ${series.dates[worst + 1]}` : 'biggest move'} tone="rose" />
        </StatRow>
        <DemoCallout>
          {twin === 'normal' ? (
            <>These are random draws from a bell curve with the same average and spread. Hardly anything lies past four standard deviations. Switch back to the real days and the sides of the chart fill up.</>
          ) : row.expected < 1 && row.observed > 0 ? (
            <>
              A bell curve would give a day beyond {k} standard deviations once in {words(wait)}. This record has {row.observed} of them. One standard deviation here is {pct(s, 2)}, so that means moves of more than {pct(k * s, 1)}.
            </>
          ) : k <= 1.5 && row.observed < row.expected ? (
            <>
              Near the middle the surprise runs the other way: {row.observed.toLocaleString('en-US')} days beyond {k}, when a bell curve expects {Math.round(row.expected).toLocaleString('en-US')}. Real markets have more very quiet days and more extreme ones, and fewer
              in between.
            </>
          ) : (
            <>
              {row.observed} days against {fmt(row.expected, 1)} expected. Move the rose lines outward and the gap becomes enormous.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OptionGroup
            aria-label="Market"
            value={source}
            onValueChange={setSource}
            options={[
              { value: 'stocks', label: SOURCES.stocks.label },
              { value: 'franc', label: SOURCES.franc.label, tone: 'fuchsia' },
            ]}
          />
          <OptionGroup
            aria-label="Days shown"
            value={twin}
            onValueChange={setTwin}
            options={[
              { value: 'real', label: 'Real days' },
              { value: 'normal', label: 'Bell-curve days' },
            ]}
          />
          {twin === 'normal' && <ActionButton onClick={() => setSeed((x) => x + 1)}>Draw again</ActionButton>}
        </div>
        <LabeledSlider label="Count days beyond" value={k} displayValue={`${k} standard deviations`} min={1} max={8} step={0.5} onValueChange={setK} tone="rose" />
        <DemoNote>
          {source === 'stocks'
            ? `Daily returns of the Thrift Savings Plan’s C Fund, which follows large US companies, ${years}.`
            : `Daily changes in the price of a Swiss franc in US dollars, ${years}, from the Federal Reserve’s H.10 release. On 15 January 2015 the Swiss National Bank stopped holding the franc down against the euro.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
