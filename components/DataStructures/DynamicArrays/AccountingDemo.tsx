'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { accountingFee, growthSummary, simulatePushes } from '@/lib/data-structures/dynamic-array';
import { INK } from '../shared/palette';

const FACTORS = [1.25, 1.5, 2, 2.5, 3];

/**
 * The accounting and potential methods. Each push pays a fixed fee into a bank; the bank pays for
 * copies. For doubling, the potential Φ = 2·size − capacity is the bank balance written as a
 * formula of the array's state.
 */
export function AccountingDemo() {
  const [fi, setFi] = useState(2);
  const [view, setView] = useState<'bank' | 'potential'>('bank');
  const [n, setN] = useState(200);
  const g = FACTORS[fi];
  const recs = useMemo(() => simulatePushes(n, g), [n, g]);
  const fee = accountingFee(g);
  const summary = useMemo(() => growthSummary(n, g), [n, g]);
  const minBank = recs.reduce((m, r) => Math.min(m, r.bank), Infinity);
  const potentialOk = g === 2;
  const series =
    view === 'bank'
      ? [
          { label: `bank balance with a fee of ${fee.toFixed(2)} per push`, colour: INK.data, points: recs.map((r, i) => [i + 1, r.bank] as [number, number]) },
          { label: 'cost of each push', colour: INK.itemDim, dotsOnly: true, points: recs.map((r, i) => [i + 1, r.cost] as [number, number]) },
        ]
      : [
          { label: 'potential Φ = 2·size − capacity', colour: INK.special, points: recs.map((r, i) => [i + 1, r.potential] as [number, number]) },
          { label: 'actual cost + change in Φ', colour: INK.done, points: recs.map((r, i) => [i + 1, r.amortised] as [number, number]) },
          { label: 'cost of each push', colour: INK.itemDim, dotsOnly: true, points: recs.map((r, i) => [i + 1, r.cost] as [number, number]) },
        ];
  let callout: string;
  if (view === 'bank')
    callout = `Charging every push ${fee.toFixed(2)}: 1 for its own write and ${(fee - 1).toFixed(2)} saved. Each time the array fills, the savings pay for copying it, and the balance never goes below ${Math.max(0, minBank).toFixed(1)}. So n pushes cost at most ${fee.toFixed(2)}n in total.`;
  else if (potentialOk)
    callout = 'Φ rises by 2 with each cheap push and falls back when a copy spends it. Actual cost plus the change in Φ is exactly 3 on every single push, expensive or not: the potential method turns an uneven sequence into a flat one.';
  else callout = `The potential 2·size − capacity is tuned for doubling. With growth factor ${g} it no longer balances each push to a constant (the green line wobbles); the right potential would be (g/(g − 1))·size − capacity/(g − 1), up to a constant.`;
  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <CountChart logX={false} logY={false} xLabel="push number" yLabel={view === 'bank' ? 'balance and cost' : 'potential and cost'} label="Accounting for the cost of pushes" height={260} series={series} />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Growth factor" value={fi} min={0} max={FACTORS.length - 1} displayValue={`×${g}`} onValueChange={setFi} />
          <LabeledSlider label="Pushes" value={n} min={10} max={1000} step={10} onValueChange={setN} />
        </div>
        <OptionGroup
          aria-label="Method"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'bank', label: 'Accounting: a bank' },
            { value: 'potential', label: 'Potential function' },
          ]}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={summary.copiesPerPush.toFixed(2)} label="copies per push, measured" />
          <DemoStat value={(g / (g - 1)).toFixed(2)} label="bound g/(g − 1)" />
          <DemoStat value={`${(summary.worstWaste * 100).toFixed(0)}%`} label="most memory left unused" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A smaller growth factor wastes less memory but copies more often; a larger one the reverse. Java’s ArrayList grows by 1.5; CPython’s lists by about 1.125 plus a constant;
          many C++ libraries double.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
