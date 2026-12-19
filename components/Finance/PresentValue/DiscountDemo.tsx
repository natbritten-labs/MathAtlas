'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { discountFactor } from '@/lib/finance/time-value';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, NumberField, RateSlider, StatRow } from '../shared/controls';
import { fmt, money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const HORIZON = 60;

/** What a payment `years` away is worth today, on the curves for three other rates. */
export function DiscountDemo() {
  const [amount, setAmount] = useState(1000);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(0.05);
  const value = amount * discountFactor(rate, years);
  const at = (r: number) => amount * discountFactor(r, years);
  const others = [0.02, 0.05, 0.1].filter((r) => Math.abs(r - rate) > 1e-9);

  return (
    <DemoFrame>
      <Plot
        label={`${money(amount)} paid in ${years} years is worth ${money(value)} today at ${pct(rate, 2)}.`}
        x={[0, HORIZON]}
        y={[0, amount * 1.08]}
        xLabel="Years until the payment"
        yLabel="Worth today"
        fy={moneyTick}
        readY={(v) => money(v)}
        readX={(v) => `${v.toFixed(0)} years`}
        onPick={(v) => setYears(Math.round(v))}
        areas={[{ pts: sample((t) => amount * discountFactor(rate, t), 0, years, 60), color: 'rgba(52, 211, 153, 0.12)' }]}
        lines={[
          ...others.map((r) => ({ pts: sample((t) => amount * discountFactor(r, t), 0, HORIZON), color: FIN.dim, label: `at ${pct(r, 0)}`, width: 1.2, dash: r !== 0.05 })),
          { pts: sample((t) => amount * discountFactor(rate, t), 0, HORIZON), color: FIN.cash, label: `at ${pct(rate, 2)}`, width: 2.8 },
        ]}
        vRules={[{ at: years, color: FIN.dim }]}
        points={[{ x: years, y: value, color: FIN.cash, label: money(value) }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(value, amount < 100 ? 2 : 0)} label="worth today" tone="emerald" />
          <DemoStat value={fmt(discountFactor(rate, years), 4)} label="discount factor" />
          <DemoStat value={money(at(rate + 0.01))} label="if the rate were 1 point higher" tone="rose" />
          <DemoStat value={money(at(Math.max(0, rate - 0.01)))} label={rate >= 0.01 ? 'if it were 1 point lower' : 'at a rate of zero'} />
        </StatRow>
        <DemoCallout>
          {years === 0 ? (
            <>A payment today needs no discounting. Slide the years out.</>
          ) : rate === 0 ? (
            <>At a rate of zero, waiting costs nothing and {money(amount)} is {money(amount)} whenever it comes.</>
          ) : (
            <>
              Put {money(value)} in an account at {pct(rate, 2)} now and in {plural(years, 'year')} it will be {money(amount)}. So the two are worth the same to anyone who can lend and borrow at that rate. One more point of
              interest would cut the value by {pct(1 - at(rate + 0.01) / value, 0)}
              {years >= 30 ? '; far-off money is very sensitive to the rate.' : '. Try the same with the payment 50 years away.'}
            </>
          )}
        </DemoCallout>
        <ControlGrid>
          <NumberField label="Payment" unit="$" value={amount} min={1} max={1000000} onValue={setAmount} />
          <LabeledSlider label="Years until it arrives" value={years} min={0} max={HORIZON} onValueChange={setYears} />
          <RateSlider label="Discount rate a year" value={rate} onValue={setRate} tone="violet" />
        </ControlGrid>
      </DemoControls>
    </DemoFrame>
  );
}
