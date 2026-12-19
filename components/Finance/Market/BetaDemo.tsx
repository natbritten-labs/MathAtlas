'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FUND_RETURNS, marketRegression } from '@/lib/finance/portfolio';
import { stdev } from '@/lib/finance/returns';
import { Plot } from '../shared/Plot';
import { StatRow } from '../shared/controls';
import { fmt, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const FUNDS = {
  small: { name: 'smaller US companies', color: FIN.option },
  international: { name: 'international stocks', color: FIN.pink },
  bonds: { name: 'US bonds', color: FIN.bond },
} as const;
const MARKET = FUND_RETURNS.stocks;
const CASH = FUND_RETURNS.cash;
const marketAbove = MARKET.map((r, i) => r - CASH[i]);

/** Beta as the slope of a fund's monthly returns against the market's, and how holding cash scales it. */
export function BetaDemo() {
  const [fund, setFund] = useState<keyof typeof FUNDS>('small');
  const [share, setShare] = useState(1);
  const { name, color } = FUNDS[fund];
  const mixed = useMemo(() => FUND_RETURNS[fund].map((r, i) => share * r + (1 - share) * CASH[i]), [fund, share]);
  const fit = marketRegression(mixed, MARKET, CASH);
  const above = mixed.map((r, i) => r - CASH[i]);
  const full = marketRegression(FUND_RETURNS[fund], MARKET, CASH).beta;
  const sd = stdev(mixed) * Math.sqrt(12);
  const y = (x: number) => fit.alpha + fit.beta * x;

  return (
    <DemoFrame>
      <Plot
        label={`${mixed.length} months of returns on ${name} against large US companies, both above cash. The fitted line has slope ${fmt(fit.beta, 2)}.`}
        x={[-0.19, 0.15]}
        y={[-0.24, 0.2]}
        height={340}
        xLabel="Large US companies: return above cash in a month"
        yLabel="Your holding: return above cash in the same month"
        fx={(v) => pct(v, 0)}
        fy={(v) => pct(v, 0)}
        readout={false}
        points={above.map((v, i) => ({ x: marketAbove[i], y: v, color, r: 2.8 }))}
        lines={[
          { pts: [[-0.19, -0.19], [0.15, 0.15]], color: FIN.actual, dash: true, width: 1.4, label: 'beta of 1' },
          { pts: [[-0.19, y(-0.19)], [0.15, y(0.15)]], color: FIN.model, width: 2.8, label: `fitted line, slope ${fmt(fit.beta, 2)}` },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={fmt(fit.beta, 2)} label="beta: the slope" tone="amber" />
          <DemoStat value={pct(fit.r2, 0)} label="of its variance is explained by the market" />
          <DemoStat value={pct(sd, 1)} label="its risk a year" tone="rose" />
          <DemoStat value={pct(fit.alpha * 12, 1)} label="alpha a year: what the line leaves over" />
        </StatRow>
        <DemoCallout>
          {share === 0 ? (
            <>All cash. Nothing you hold moves with the market, so beta is zero.</>
          ) : fund === 'bonds' && share === 1 ? (
            <>In a month when large companies fell 10%, the bond fund moved by about {pct(Math.abs(fit.beta) * 0.1, 1)} on average. Its own ups and downs had little to do with the stock market over this record.</>
          ) : share < 1 ? (
            <>
              With {pct(1 - share, 0)} in cash, beta is {pct(share, 0)} of {fmt(full, 2)}, or {fmt(fit.beta, 2)}. The beta of a mix is always the weighted average of the betas in it, unlike its volatility.
            </>
          ) : (
            <>
              For each 1% the market moved above cash, this fund moved about {fmt(fit.beta, 2)}% on average. The points scatter around the line because the market explains only {pct(fit.r2, 0)} of its variance. The rest can be diversified away.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Fund"
          value={fund}
          onValueChange={setFund}
          options={[
            { value: 'small', label: 'Smaller companies', tone: 'orange' },
            { value: 'international', label: 'International', tone: 'fuchsia' },
            { value: 'bonds', label: 'Bonds', tone: 'cyan' },
          ]}
        />
        <LabeledSlider label="Share in the fund, the rest in cash" value={share} displayValue={pct(share, 0)} min={0} max={1} step={0.05} onValueChange={(v) => setShare(+v.toFixed(2))} />
        <DemoNote>Thrift Savings Plan index funds, June 2003 to March 2023. The plan’s government securities fund stands in for cash, and its large-company fund for the market, though a true market portfolio would hold everything.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
