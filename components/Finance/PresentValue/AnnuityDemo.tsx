'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { annuityFactor, discountFactor, internalRates, perpetuityFactor } from '@/lib/finance/time-value';
import { Plot } from '../shared/Plot';
import { ControlGrid, NumberField, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

/** A lump sum now against equal yearly payments: each payment's value today, and the running total. */
export function AnnuityDemo() {
  const [payment, setPayment] = useState(50000);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(0.05);
  const [lump, setLump] = useState(600000);
  const value = payment * annuityFactor(rate, years);
  const forever = payment * perpetuityFactor(rate);
  const breakEven = internalRates([-lump, ...new Array<number>(years).fill(payment)], -0.5, 5, 1500)[0];
  const times = Array.from({ length: years }, (_, i) => i + 1);

  return (
    <DemoFrame>
      <Plot
        label={`${years} payments of ${money(payment)}: each is worth less the later it comes, and together they are worth ${money(value)} today at ${pct(rate, 2)}.`}
        x={[0, years + 1]}
        y={[0, payment * 1.1]}
        height={240}
        xLabel="Year of payment"
        yLabel="Each payment, and its value today"
        fy={moneyTick}
        readout={false}
        bars={times.flatMap((t) => [
          { x0: t - 0.42, x1: t + 0.42, y1: payment, color: 'rgba(148, 163, 184, 0.2)' },
          { x0: t - 0.42, x1: t + 0.42, y1: payment * discountFactor(rate, t), color: FIN.cash },
        ])}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(value)} label="all the payments, worth today" tone="emerald" />
          <DemoStat value={money(lump)} label="lump sum today" tone="amber" />
          <DemoStat value={money(payment * years)} label="payments simply added up" />
          <DemoStat value={rate > 0 ? money(forever) : 'no limit'} label="the same payment for ever" tone="emerald" />
        </StatRow>
        <DemoCallout>
          {Math.abs(value - lump) < lump * 0.005 ? (
            <>The two are worth the same at {pct(rate, 2)}. Someone who can earn more than that would gain by taking the lump sum; someone who can earn less, by taking the payments.</>
          ) : (
            <>
              At {pct(rate, 2)} the {value > lump ? 'payments are' : 'lump sum is'} worth {money(Math.abs(value - lump))} more.{' '}
              {breakEven === undefined ? 'No rate in the range searched makes the two equal.' : `The two are equal at ${pct(breakEven, 2)}: below that rate the payments are worth more, above it the lump sum is.`}
            </>
          )}{' '}
          {rate > 0 && years >= 30 && <>These {plural(years, 'payment')} already hold {pct(value / forever, 0)} of the value of payments that never stop.</>}
        </DemoCallout>
        <ControlGrid>
          <NumberField label="Payment a year" unit="$" value={payment} min={1} max={1000000} onValue={setPayment} />
          <NumberField label="Lump sum instead" unit="$" value={lump} min={1} max={50000000} onValue={setLump} />
          <LabeledSlider label="Number of yearly payments" value={years} min={1} max={60} onValueChange={setYears} />
          <RateSlider label="Discount rate" value={rate} onValue={setRate} tone="violet" />
        </ControlGrid>
        {breakEven !== undefined && breakEven >= 0 && breakEven <= 0.15 && (
          <ActionButton onClick={() => setRate(Math.round(breakEven * 10000) / 10000)}>Set the rate that makes them equal</ActionButton>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
