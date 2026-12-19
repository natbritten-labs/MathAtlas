'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { amortise, crossoverMonth, monthlyPayment, totalInterest } from '@/lib/finance/time-value';
import { Plot } from '../shared/Plot';
import { ControlGrid, NumberField, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, yearsMonths } from '../shared/format';
import { FIN } from '../shared/palette';

/** Every payment of a level-payment loan split into interest and principal, with the balance under it. */
export function AmortisationDemo() {
  const [principal, setPrincipal] = useState(300000);
  const [rate, setRate] = useState(0.06);
  const [years, setYears] = useState(30);
  const [picked, setPicked] = useState(60);
  const months = years * 12;
  const k = Math.min(picked, months);
  const payment = monthlyPayment(principal, rate, months);
  const schedule = useMemo(() => amortise(principal, rate, months), [principal, rate, months]);
  const now = schedule[k - 1];
  const interest = totalInterest(schedule);
  const cross = crossoverMonth(schedule);
  const at = (i: number) => (i + 1) / 12;
  const split = schedule.map((m, i) => [at(i), m.principal] as [number, number]);
  const level = schedule.map((_, i) => [at(i), payment] as [number, number]);
  const balance: [number, number][] = [[0, principal], ...schedule.map((m, i) => [at(i), m.balance] as [number, number])];
  const pick = (t: number) => setPicked(Math.max(1, Math.min(months, Math.round(t * 12))));

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`Payments of ${money(payment)} a month. In payment ${k}, ${money(now.interest)} is interest and ${money(now.principal)} pays off the loan.`}
          x={[0, years]}
          y={[0, payment * 1.12]}
          xLabel="Years since borrowing"
          yLabel="Each monthly payment"
          fy={moneyTick}
          readout={false}
          onPick={pick}
          areas={[
            { pts: split, color: 'rgba(56, 189, 248, 0.45)' },
            { pts: level, base: split, color: 'rgba(251, 146, 60, 0.45)' },
          ]}
          lines={[
            { pts: level, color: FIN.interest, label: 'interest' },
            { pts: split, color: FIN.bond, label: 'paying off the loan' },
          ]}
          vRules={[{ at: k / 12, color: FIN.dim }]}
        />
        <Plot
          label={`Balance owed over ${years} years. After payment ${k} it is ${money(now.balance)}.`}
          x={[0, years]}
          y={[0, principal * 1.05]}
          xLabel="Years since borrowing"
          yLabel="Still owed"
          fy={moneyTick}
          readout={false}
          onPick={pick}
          areas={[{ pts: balance, color: 'rgba(56, 189, 248, 0.15)' }]}
          lines={[
            { pts: balance, color: FIN.bond, label: 'balance' },
            { pts: [[0, principal], [years, 0]], color: FIN.model, label: 'if it fell evenly', dash: true },
          ]}
          points={[{ x: k / 12, y: now.balance, color: FIN.bond, label: moneyTick(Math.round(now.balance / 100) * 100) }]}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={money(payment, 2)} label="payment a month" />
          <DemoStat value={money(now.interest, 2)} label={`interest in payment ${k}`} tone="orange" />
          <DemoStat value={money(now.principal, 2)} label={`off the loan in payment ${k}`} tone="cyan" />
          <DemoStat value={money(interest)} label="interest over the whole loan" tone="orange" />
        </StatRow>
        <DemoCallout>
          {rate === 0 ? (
            <>With no interest every payment comes straight off the loan, and the balance falls in a straight line.</>
          ) : k < cross ? (
            <>
              After payment {k}, {pct(now.balance / principal, 1)} of the loan is still owed. Of this payment, {pct(now.interest / payment, 0)} is interest, because interest is charged on the whole balance.{' '}
              {cross > 1 && <>Payment {cross} is the first that is more principal than interest.</>}
            </>
          ) : (
            <>
              By payment {k} the balance is down to {pct(now.balance / principal, 1)} of the loan, so interest takes only {pct(now.interest / payment, 0)} of the payment.{' '}
              {cross > 1 ? <>The two swapped places at payment {cross}, after {yearsMonths(cross)}.</> : <>At this rate and term, principal leads from the first payment.</>}
            </>
          )}
        </DemoCallout>
        <ControlGrid>
          <NumberField label="Amount borrowed" unit="$" value={principal} min={100} max={100000000} onValue={setPrincipal} />
          <RateSlider label="Interest rate a year" value={rate} onValue={setRate} tone="orange" />
          <LabeledSlider label="Term" value={years} displayValue={`${years} years`} min={2} max={40} onValueChange={setYears} />
          <LabeledSlider label="Look at payment" value={k} min={1} max={months} onValueChange={setPicked} />
        </ControlGrid>
      </DemoControls>
    </DemoFrame>
  );
}
