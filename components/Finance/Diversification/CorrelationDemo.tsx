'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FUND_RETURNS, fundTime, rollingCorrelation } from '@/lib/finance/portfolio';
import { correlation } from '@/lib/finance/returns';
import { Plot } from '../shared/Plot';
import { StatRow } from '../shared/controls';
import { fmt, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const PAIRS = {
  bonds: { a: 'stocks', b: 'bonds', x: 'US stocks', y: 'US bonds', label: 'US stocks and bonds', color: FIN.bond },
  international: { a: 'stocks', b: 'international', x: 'US stocks', y: 'International stocks', label: 'US and international stocks', color: FIN.pink },
  small: { a: 'stocks', b: 'small', x: 'Large companies', y: 'Smaller companies', label: 'Large and smaller companies', color: FIN.option },
} as const;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The month in which return i falls: return 0 is June 2003. */
const monthName = (i: number) => `${MONTHS[(5 + i) % 12]} ${2003 + Math.floor((5 + i) / 12)}`;
const compound = (rs: readonly number[]) => rs.reduce((p, r) => p * (1 + r), 1) - 1;

/** Correlation over a moving window: the number diversification depends on does not stay put. */
export function CorrelationDemo() {
  const [pair, setPair] = useState<keyof typeof PAIRS>('bonds');
  const [window, setWindow] = useState(24);
  const [at, setAt] = useState(FUND_RETURNS.stocks.length - 1);
  const { a, b, x: nameA, y: nameB, label, color } = PAIRS[pair];
  const A = FUND_RETURNS[a];
  const B = FUND_RETURNS[b];
  const series = useMemo(() => rollingCorrelation(A, B, window), [A, B, window]);
  const i = Math.max(window - 1, Math.min(at, A.length - 1));
  const now = series[i - window + 1][1];
  const whole = correlation(A, B);
  const xs = A.slice(i - window + 1, i + 1);
  const ys = B.slice(i - window + 1, i + 1);
  const m = Math.max(0.02, ...xs.map(Math.abs), ...ys.map(Math.abs)) * 1.1;
  const cs = series.map(([, c]) => c);
  const ra = compound(xs);
  const rb = compound(ys);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[3fr_2fr]">
        <Plot
          label={`Correlation of ${label} over ${window} months. In the window ending ${monthName(i)} it was ${fmt(now, 2)}.`}
          x={[2003.4, 2023.4]}
          y={[-1, 1]}
          height={290}
          xLabel="Window ending in"
          yLabel={`Correlation over ${window} months`}
          fx={(v) => String(Math.round(v))}
          fy={(v) => fmt(v, 1)}
          readout={false}
          legend={false}
          onPick={(t) => setAt(Math.max(window - 1, Math.min(A.length - 1, Math.round((t - fundTime(0)) * 12))))}
          lines={[{ pts: series.map(([k, c]) => [fundTime(k), c] as [number, number]), color, width: 2.4 }]}
          hRules={[{ at: whole, color: FIN.model, label: `whole record: ${fmt(whole, 2)}` }]}
          points={[{ x: fundTime(i), y: now, color, label: fmt(now, 2) }]}
        />
        <Plot
          label={`The ${window} pairs of monthly returns in the window.`}
          x={[-m, m]}
          y={[-m, m]}
          height={290}
          left={46}
          xLabel={`${nameA}, month by month`}
          yLabel={nameB}
          fx={(v) => pct(v, 0)}
          fy={(v) => pct(v, 0)}
          readout={false}
          points={xs.map((x, k) => ({ x, y: ys[k], color, r: 3.5 }))}
          vRules={[{ at: 0, color: FIN.axis }]}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={fmt(now, 2)} label={`correlation to ${monthName(i)}`} />
          <DemoStat value={`${fmt(Math.min(...cs), 2)} to ${fmt(Math.max(...cs), 2)}`} label="lowest and highest in the record" tone="amber" />
          <DemoStat value={pct(ra, 1)} label={`${nameA} over the window`} tone={ra >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={pct(rb, 1)} label={`${nameB} over the window`} tone={rb >= 0 ? 'emerald' : 'rose'} />
        </StatRow>
        <DemoCallout>
          {pair !== 'bonds' ? (
            <>These two have moved together through almost the whole record. Holding both removes some of each company’s or country’s own luck, but little of the shared risk.</>
          ) : now > 0.3 ? (
            <>Stocks and bonds were moving together in this window. A mix of the two was much less of a cushion than the calm years suggested.</>
          ) : now < -0.1 ? (
            <>Stocks and bonds tended to move in opposite directions in this window, so bonds softened the bad months. Plans built on that assumption had a hard time in 2022.</>
          ) : (
            <>Little correlation in this window: knowing one month’s return on stocks told you little about bonds. Drag along the line to find when that changed.</>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Pair of funds"
          value={pair}
          onValueChange={setPair}
          options={[
            { value: 'bonds', label: PAIRS.bonds.label, tone: 'cyan' },
            { value: 'international', label: PAIRS.international.label, tone: 'fuchsia' },
            { value: 'small', label: PAIRS.small.label, tone: 'orange' },
          ]}
        />
        <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Window ending" value={i} displayValue={monthName(i)} min={window - 1} max={A.length - 1} onValueChange={setAt} />
          <LabeledSlider label="Length of window" value={window} displayValue={`${window} months`} min={6} max={60} step={6} onValueChange={setWindow} />
        </div>
        <DemoNote>Thrift Savings Plan index funds, June 2003 to March 2023.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
