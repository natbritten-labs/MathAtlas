'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { shuffledReturns } from '@/lib/finance/markets';
import { STOCK_FUND, autocorrelation, simpleReturns } from '@/lib/finance/returns';
import { Plot } from '../shared/Plot';
import { StatRow } from '../shared/controls';
import { fmt, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const RETURNS = simpleReturns(STOCK_FUND.prices);
const TIMES = STOCK_FUND.times.slice(1);
const SHUFFLED = shuffledReturns(RETURNS, 7);
const LAGS = 40;
const PERIODS = {
  all: { label: 'Whole record', from: 2003, to: 2024, name: 'from 2003 to April 2023' },
  calm: { label: '2012–2019', from: 2012, to: 2020, name: 'from 2012 to 2019' },
  crisis: { label: 'Mid-2007 to 2009', from: 2007.5, to: 2010, name: 'from mid-2007 to 2009' },
  covid: { label: '2020', from: 2020, to: 2021, name: 'in 2020' },
} as const;

/** Autocorrelation of daily returns and of their sizes: direction is hard to predict, turbulence isn't. */
export function PredictDemo() {
  const [what, setWhat] = useState<'direction' | 'size'>('direction');
  const [source, setSource] = useState<'real' | 'shuffled'>('real');
  const [period, setPeriod] = useState<keyof typeof PERIODS>('all');
  const [lag, setLag] = useState(1);
  const { from, to, name } = PERIODS[period];
  const xs = useMemo(() => {
    const base = (source === 'real' ? RETURNS : SHUFFLED).filter((_, i) => TIMES[i] >= from && TIMES[i] < to);
    return what === 'direction' ? base : base.map(Math.abs);
  }, [what, source, from, to]);
  const bars = useMemo(() => Array.from({ length: LAGS }, (_, i) => autocorrelation(xs, i + 1)), [xs]);
  const noise = 2 / Math.sqrt(xs.length);
  const now = bars[lag - 1];
  const beyond = bars.filter((b) => Math.abs(b) > noise).length;

  return (
    <DemoFrame>
      <Plot
        label={`Correlation between ${what === 'direction' ? 'a day’s return' : 'the size of a day’s move'} and the one ${plural(lag, 'day')} later, ${name}: ${fmt(now, 2)}. ${beyond} of ${LAGS} bars lie outside the range chance alone would usually give.`}
        x={[0.3, LAGS + 0.7]}
        y={[-0.4, 0.7]}
        height={290}
        xLabel="Days apart"
        yLabel={what === 'direction' ? 'Correlation between returns' : 'Correlation between sizes of moves'}
        fy={(v) => fmt(v, 1)}
        readout={false}
        legend={false}
        onPick={(v) => setLag(Math.max(1, Math.min(LAGS, Math.round(v))))}
        areas={[{ pts: [[0.3, noise], [LAGS + 0.7, noise]], base: [[0.3, -noise], [LAGS + 0.7, -noise]], color: 'rgba(148, 163, 184, 0.25)' }]}
        bars={bars.map((b, i) => ({ x0: i + 0.6, x1: i + 1.4, y1: b, color: i + 1 === lag ? FIN.option : source === 'real' ? FIN.stock : FIN.actual }))}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={fmt(now, 3)} label={`correlation ${plural(lag, 'day')} apart`} tone="orange" />
          <DemoStat value={pct(now * now, 1)} label="of one day’s variance it would explain" tone="orange" />
          <DemoStat value={`${beyond} of ${LAGS}`} label="bars outside the grey band" />
          <DemoStat value={`±${fmt(noise, 3)}`} label={`grey band: usual range by chance, ${xs.length.toLocaleString('en-US')} days`} />
        </StatRow>
        <DemoCallout>
          {source === 'shuffled' ? (
            <>In random order nothing predicts anything, and nearly all the bars fall in the grey band. About one in twenty strays outside by chance.</>
          ) : what === 'size' ? (
            <>
              Big days follow big days. {beyond > LAGS / 2 ? `${beyond} of the ${LAGS} bars stand above the grey band, so turbulence lasts for weeks.` : 'The pattern is weaker in this stretch, but still there at short gaps.'} This tells you how wide tomorrow’s
              swings may be, and not which way they will go.
            </>
          ) : period === 'calm' ? (
            <>In these quiet years one day’s return said next to nothing about the next one’s. Nearly every bar is as small as chance would make it.</>
          ) : (
            <>
              The first bar is negative: after a fall, a rise was slightly more likely, and the reverse. Even so it explains only {pct(bars[0] * bars[0], 1)} of a day’s variance, and it comes mostly from the wild days of 2008 and 2020. Look at 2012 to 2019 and
              it is gone.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <OptionGroup
            aria-label="Predict"
            value={what}
            onValueChange={setWhat}
            options={[
              { value: 'direction', label: 'Returns' },
              { value: 'size', label: 'Size of moves' },
            ]}
          />
          <OptionGroup
            aria-label="Order of days"
            value={source}
            onValueChange={setSource}
            options={[
              { value: 'real', label: 'Real order' },
              { value: 'shuffled', label: 'Shuffled' },
            ]}
          />
          <OptionGroup
            aria-label="Period"
            value={period}
            onValueChange={setPeriod}
            options={(Object.keys(PERIODS) as (keyof typeof PERIODS)[]).map((k) => ({ value: k, label: PERIODS[k].label }))}
          />
        </div>
        <LabeledSlider label="Days apart" value={lag} min={1} max={LAGS} onValueChange={setLag} tone="orange" />
        <DemoNote>Daily returns of the C Fund, a US government fund of large companies. The grey band assumes volatility is steady. Because it isn’t, chance can push real returns somewhat further than the band shows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
