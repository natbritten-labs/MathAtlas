'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { STOCK_FUND, maxDrawdown, simpleReturns } from '@/lib/finance/returns';
import { marginAccount } from '@/lib/finance/tails';
import { Plot, thin } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const RETURNS = simpleReturns(STOCK_FUND.prices);
const START = 10000;
const index = (date: string) => {
  const i = STOCK_FUND.dates.findIndex((d) => d >= date);
  return i < 0 ? STOCK_FUND.dates.length - 1 : i;
};
const SPANS = {
  crash: { label: 'June 2007 to 2012', from: index('2007-06-01'), to: index('2013-01-01') },
  covid: { label: '2020', from: index('2020-01-01'), to: index('2021-01-01') },
  calm: { label: '2012 to 2017', from: index('2012-01-01'), to: index('2018-01-01') },
  all: { label: '2003 to April 2023', from: 0, to: STOCK_FUND.dates.length - 1 },
} as const;

/** Stocks bought partly with borrowed money, with margin calls that force sales on real days. */
export function LeverageDemo() {
  const [span, setSpan] = useState<keyof typeof SPANS>('crash');
  const [leverage, setLeverage] = useState(2);
  const [maintenance, setMaintenance] = useState(0.25);
  const [interest, setInterest] = useState(0.03);
  const { from, to } = SPANS[span];
  const days = useMemo(() => RETURNS.slice(from, to), [from, to]);
  const daily = interest / 252;
  const run = useMemo(() => marginAccount(days, leverage, { maintenance, interest: daily, start: START }), [days, leverage, maintenance, daily]);
  const plain = useMemo(() => marginAccount(days, 1, { start: START }), [days]);
  const toPts = (p: { equity: number }[]) => thin(p.map((v, i) => [STOCK_FUND.times[from + i], v.equity] as [number, number]), 700);
  const end = run.path[run.path.length - 1].equity;
  const plainEnd = plain.path[plain.path.length - 1].equity;
  const fall = maxDrawdown(run.path.map((p) => p.equity)).depth;
  const plainFall = maxDrawdown(plain.path.map((p) => p.equity)).depth;
  const top = run.path.reduce((a, p) => Math.max(a, p.equity), plain.path.reduce((a, p) => Math.max(a, p.equity), 0));
  const calls = run.calls;
  const t0 = STOCK_FUND.times[from];
  const t1 = STOCK_FUND.times[to];
  const trigger = leverage > 1 ? 1 - (leverage - 1) / (leverage * (1 - maintenance)) : null;

  return (
    <DemoFrame>
      <Plot
        label={`${money(START)} of your own money in US stocks at ${leverage} to 1. It ends at ${money(end)}, against ${money(plainEnd)} with no borrowing, after ${plural(calls.length, 'margin call')}.`}
        x={[t0, t1]}
        y={[0, top * 1.08]}
        height={320}
        left={56}
        xLabel="Year"
        yLabel="Your own money"
        xTicks={Array.from({ length: Math.ceil(t1) - Math.floor(t0) + 1 }, (_, i) => Math.floor(t0) + i).filter((y, _, a) => a.length < 9 || y % 5 === 0)}
        fx={(v) => String(Math.round(v))}
        fy={moneyTick}
        readX={(v) => v.toFixed(1)}
        readY={(v) => money(v)}
        lines={[
          { pts: toPts(plain.path), color: FIN.actual, label: 'no borrowing', width: 1.5 },
          { pts: toPts(run.path), color: FIN.stock, label: `${leverage} to 1`, width: 2.2 },
        ]}
        points={[
          ...calls.slice(0, 60).map((i) => ({ x: STOCK_FUND.times[from + i], y: run.path[i].equity, color: FIN.loss, r: 4.5 })),
          ...(run.wiped !== null ? [{ x: STOCK_FUND.times[from + run.wiped], y: 0, color: FIN.loss, r: 7, label: 'wiped out' }] : []),
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(end)} label="your money at the end" tone={end >= START ? 'emerald' : 'rose'} />
          <DemoStat value={money(plainEnd)} label="with no borrowing" tone={plainEnd >= START ? 'emerald' : 'rose'} />
          <DemoStat value={pct(fall, 0)} label={`deepest fall, against ${pct(plainFall, 0)} without borrowing`} tone="rose" />
          <DemoStat value={calls.length} label="margin calls" tone="rose" />
        </StatRow>
        <DemoCallout>
          {leverage === 1 ? (
            <>Nothing borrowed, so nobody can force you to sell. Raise the leverage.</>
          ) : run.wiped !== null ? (
            <>
              By {STOCK_FUND.dates[from + run.wiped]} the fall in prices had used up all of your money, and the stocks no longer covered the loan. A fall of {pct(1 / leverage, 0)} is enough to do that at {leverage} to 1. What happened to prices afterwards made no difference.
            </>
          ) : calls.length > 0 ? (
            <>
              {plural(calls.length, 'margin call')}, the first on {STOCK_FUND.dates[from + calls[0]]}. The broker sold stock after a steep fall to protect the loan, so there was less left to recover. {plainEnd >= START && end < START ? 'The unborrowed investor was back ahead by the end. You were not.' : ''}
            </>
          ) : (
            <>
              No margin call this time. {end > plainEnd ? 'Borrowing multiplied the gains, and' : 'Even so, borrowing left you behind, and'} your deepest fall was {pct(fall, 0)} against {pct(plainFall, 0)}. {trigger !== null && trigger > 0 ? `At the starting leverage, a drop of ${pct(trigger, 0)} would trigger a call.` : ''}
            </>
          )}
        </DemoCallout>
        <OptionGroup aria-label="Period" value={span} onValueChange={setSpan} options={(Object.keys(SPANS) as (keyof typeof SPANS)[]).map((k) => ({ value: k, label: SPANS[k].label }))} />
        <ControlGrid>
          <LabeledSlider label="Leverage" value={leverage} displayValue={`${leverage} to 1`} min={1} max={4} step={0.25} onValueChange={setLeverage} />
          <LabeledSlider label="Broker sells if your share falls below" value={maintenance} displayValue={maintenance === 0 ? 'never' : pct(maintenance, 0)} min={0} max={0.4} step={0.05} onValueChange={(v) => setMaintenance(+v.toFixed(2))} tone="rose" />
          <RateSlider label="Interest on the loan a year" value={interest} onValue={setInterest} max={0.12} step={0.005} digits={1} tone="orange" />
        </ControlGrid>
        <DemoNote>
          Daily returns of the Thrift Savings Plan’s C Fund. You start with {money(START)}. A call brings the account back to its starting leverage, or to what the limit allows. US brokers must require at least 25% on most stock accounts, under FINRA’s
          Rule 4210 as of 2026, and many ask for more.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
