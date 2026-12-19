'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { hedgeCall, hedgeErrors } from '@/lib/finance/options';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const STRIKE = 100;
const MARKET = { spot: 100, rate: 0.04, vol: 0.25, years: 0.5 };
/** Trading days in six months, and rebalancing schedules that divide them evenly enough. */
const TIMES = [1, 2, 3, 6, 13, 26, 42, 63, 126, 252];
const NAMES: Record<number, string> = { 1: 'never after the start', 2: 'once, halfway', 6: 'about monthly', 13: 'every two weeks', 26: 'weekly', 126: 'daily', 252: 'twice a day' };
const RUNS = 400;

/** Sell a call, hedge it with delta shares, and see what is left, once and over many histories. */
export function HedgeDemo() {
  const [k, setK] = useState(5);
  const [realised, setRealised] = useState(0.25);
  const [cost, setCost] = useState(0);
  const [drift, setDrift] = useState(0.08);
  const [seed, setSeed] = useState(4);
  const n = TIMES[k];
  const run = useMemo(() => hedgeCall(MARKET, STRIKE, n, { realised, cost, drift, seed }), [n, realised, cost, drift, seed]);
  const many = useMemo(() => hedgeErrors(MARKET, STRIKE, n, RUNS, { realised, cost, drift, seed: 5 }), [n, realised, cost, drift]);
  const range = 15;
  const bins = useMemo(() => {
    const width = 1;
    const b = Array.from({ length: (2 * range) / width }, (_, i) => ({ x0: -range + i * width, x1: -range + (i + 1) * width, y1: 0 }));
    for (const e of many.errors) b[Math.max(0, Math.min(b.length - 1, Math.floor((e + range) / width)))].y1++;
    return b;
  }, [many]);
  const top = Math.max(...run.steps.flatMap((s) => [s.hedge, s.option]), 10) * 1.1;
  const low = Math.min(0, ...run.steps.map((s) => s.hedge)) * 1.1;
  const spots = run.steps.map((s) => s.spot);
  const month = (t: number) => t * 12;
  const signed = (v: number) => `${v >= 0 ? '+' : ''}${money(v, 2)}`;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`One history: the hedge ends ${signed(run.error)} away from what the call’s buyer is owed.`}
          x={[0, 6]}
          y={[low, top]}
          xLabel="Months since selling the call"
          yLabel="Hedge and call, value"
          fy={moneyTick}
          readX={(v) => `month ${v.toFixed(1)}`}
          readY={(v) => money(v, 2)}
          lines={[
            { pts: run.steps.map((s) => [month(s.t), s.option] as [number, number]), color: FIN.option, label: 'the call you owe', width: 2.8 },
            { pts: run.steps.map((s) => [month(s.t), s.hedge] as [number, number]), color: FIN.cash, label: 'your hedge', width: 1.8 },
          ]}
        />
        <Plot
          label={`Shares held through the same history, between ${Math.min(...run.steps.map((s) => s.shares)).toFixed(2)} and ${Math.max(...run.steps.map((s) => s.shares)).toFixed(2)}.`}
          x={[0, 6]}
          y={[0, 1.02]}
          xLabel="Months since selling the call"
          yLabel="Shares held in the hedge"
          readout={false}
          legend
          lines={[
            {
              pts: run.steps.flatMap((s, i) => (i + 1 < run.steps.length ? ([[month(s.t), s.shares], [month(run.steps[i + 1].t), s.shares]] as [number, number][]) : [])),
              color: FIN.stock,
              label: `share ended at ${money(spots[spots.length - 1])}`,
              width: 2,
            },
          ]}
        />
      </div>
      <Plot
        label={`What was left over in ${RUNS} histories: average ${signed(many.mean)}, spread ${money(many.sd, 2)}.`}
        x={[-range, range]}
        y={[0, Math.max(...bins.map((b) => b.y1)) * 1.12]}
        height={210}
        xLabel={`Left over after paying the buyer, in ${RUNS} histories`}
        yLabel="Histories"
        fx={moneyTick}
        readout={false}
        bars={bins.map((b) => ({ ...b, color: b.x0 >= 0 ? 'rgba(52, 211, 153, 0.8)' : 'rgba(251, 113, 133, 0.8)' }))}
        vRules={[{ at: Math.max(-range, Math.min(range, run.error)), color: FIN.model, label: 'this history' }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(run.steps[0].option, 2)} label="price you were paid for the call" tone="orange" />
          <DemoStat value={signed(run.error)} label="left over in this history" tone={run.error >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={signed(many.mean)} label="average left over" tone={many.mean >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={money(many.sd, 2)} label="typical size of the error around it" tone="amber" />
        </StatRow>
        <DemoCallout>
          {n === 1 ? (
            <>You bought {run.steps[0].shares.toFixed(2)} shares at the start and never touched them. The result is a wide spread of gains and losses. Adjust more often and watch the bars draw together.</>
          ) : Math.abs(realised - MARKET.vol) >= 0.03 ? (
            <>
              You priced the call for a volatility of 25% and the share delivered {pct(realised, 0)}. The hedge {many.mean < 0 ? 'loses' : 'gains'} {money(Math.abs(many.mean), 2)} on average, however often you adjust it. In practice an option trade is a bet on volatility,
              not on direction.
            </>
          ) : cost > 0 && n > 42 ? (
            <>Each trade costs money, and {n} rounds of them add up: the average is now {signed(many.mean)}. Less frequent trading costs less and leaves larger errors. The theory assumes trading is free.</>
          ) : (
            <>
              Adjusting {n === 2 ? 'once' : `${n - 1} times`} leaves an error of about {money(many.sd, 2)}. Four times as many adjustments roughly halve it. With continuous trading it would vanish, which is why the price is certain even though the share isn’t. Change the share’s average growth and nothing
              much happens.
            </>
          )}
        </DemoCallout>
        <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Another history</ActionButton>
        <ControlGrid columns={2}>
          <LabeledSlider label="How often the hedge is adjusted" value={k} displayValue={NAMES[n] ?? plural(n - 1, 'time')} min={0} max={TIMES.length - 1} onValueChange={setK} tone="emerald" />
          <RateSlider label="Volatility the share really has" value={realised} onValue={setRealised} min={0.05} max={0.6} step={0.01} digits={0} tone="orange" />
          <RateSlider label="Cost of trading, share of each trade" value={cost} onValue={setCost} max={0.01} step={0.0005} tone="rose" />
          <RateSlider label="Average growth of the share a year" value={drift} onValue={setDrift} min={-0.3} max={0.5} step={0.01} digits={0} />
        </ControlGrid>
        <DemoNote>You sell a six-month call with a {money(STRIKE)} strike on a {money(MARKET.spot)} share at its Black–Scholes price for 25% volatility, and hold delta shares against it, borrowing at 4%. The end bars gather everything beyond {money(range)} either way. Invented histories from the model’s own assumptions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
