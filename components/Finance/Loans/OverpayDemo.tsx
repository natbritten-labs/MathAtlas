'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { amortise, monthlyPayment, totalInterest, type LoanMonth } from '@/lib/finance/time-value';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, yearsMonths } from '../shared/format';
import { FIN } from '../shared/palette';

const PRINCIPAL = 300000;
const YEARS = 30;
const MONTHS = YEARS * 12;

const balances = (s: readonly LoanMonth[]): [number, number][] => [[0, PRINCIPAL], ...s.map((m, i) => [(i + 1) / 12, m.balance] as [number, number])];

/** The same loan with and without extra payments. */
export function OverpayDemo() {
  const [rate, setRate] = useState(0.06);
  const [extra, setExtra] = useState(200);
  const [lump, setLump] = useState(0);
  const [lumpYear, setLumpYear] = useState(5);
  const plain = useMemo(() => amortise(PRINCIPAL, rate, MONTHS), [rate]);
  const faster = useMemo(() => amortise(PRINCIPAL, rate, MONTHS, { extra, lump, lumpMonth: lumpYear * 12 }), [rate, extra, lump, lumpYear]);
  const payment = monthlyPayment(PRINCIPAL, rate, MONTHS);
  const saved = totalInterest(plain) - totalInterest(faster);
  const sooner = plain.length - faster.length;
  // What was really paid on top, less the last payments that were never needed in full.
  const paidExtra = extra * faster.length + (faster.length >= lumpYear * 12 ? lump : 0);
  const nothing = extra === 0 && lump === 0;

  return (
    <DemoFrame>
      <Plot
        label={`A ${money(PRINCIPAL)} loan over ${YEARS} years. With the extra payments it is cleared ${yearsMonths(sooner)} sooner.`}
        x={[0, YEARS]}
        y={[0, PRINCIPAL * 1.05]}
        xLabel="Years since borrowing"
        yLabel="Still owed"
        fy={moneyTick}
        readX={(v) => `year ${v.toFixed(1)}`}
        readY={(v) => money(v)}
        areas={[{ pts: balances(plain), base: balances(plain).map(([t], i) => [t, i <= faster.length ? (i === 0 ? PRINCIPAL : faster[i - 1].balance) : 0] as [number, number]), color: 'rgba(52, 211, 153, 0.18)' }]}
        lines={[
          { pts: balances(plain), color: FIN.model, label: 'payments as agreed', dash: true },
          { pts: balances(faster), color: FIN.bond, label: 'with the extra payments', width: 2.8 },
        ]}
        points={[{ x: faster.length / 12, y: 0, color: FIN.cash, label: nothing ? undefined : 'cleared' }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(payment, 2)} label="agreed payment a month" />
          <DemoStat value={money(saved)} label="less interest paid" tone="emerald" />
          <DemoStat value={sooner > 0 ? yearsMonths(sooner) : 'no change'} label="cleared sooner by" tone="emerald" />
          <DemoStat value={yearsMonths(faster.length)} label="until the loan is gone" tone="cyan" />
        </StatRow>
        <DemoCallout>
          {nothing ? (
            <>Add something to each payment, or one lump sum, and the solid line drops below the dashed one.</>
          ) : rate === 0 ? (
            <>With no interest, paying early clears the loan sooner but saves nothing.</>
          ) : lump > 0 && extra === 0 ? (
            <>
              One payment of {money(lump)} after {yearsMonths(lumpYear * 12)} saves {money(saved)} of interest, {(saved / lump).toFixed(1)} times the sum itself. Make the same payment later and it saves less, because it has fewer years of
              interest left to cancel.
            </>
          ) : (
            <>
              About {money(paidExtra)} paid early saves {money(saved)} of interest and ends the loan {yearsMonths(sooner)} sooner. Every extra dollar does the same thing as a deposit earning {pct(rate, 2)} until the loan ends, because it
              cancels interest at that rate.
            </>
          )}
        </DemoCallout>
        <ControlGrid columns={2}>
          <LabeledSlider label="Extra every month" value={extra} displayValue={money(extra)} min={0} max={2000} step={25} onValueChange={setExtra} tone="emerald" />
          <RateSlider label="Interest rate a year" value={rate} onValue={setRate} tone="orange" />
          <LabeledSlider label="One lump sum" value={lump} displayValue={money(lump)} min={0} max={100000} step={1000} onValueChange={setLump} tone="emerald" />
          <LabeledSlider label="Lump sum paid after" value={lumpYear} displayValue={yearsMonths(lumpYear * 12)} min={1} max={29} onValueChange={setLumpYear} />
        </ControlGrid>
        <DemoNote>A {money(PRINCIPAL)} loan over {YEARS} years. Some lenders charge for early repayment, which is left out here, and so is what the extra money could have earned elsewhere.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
