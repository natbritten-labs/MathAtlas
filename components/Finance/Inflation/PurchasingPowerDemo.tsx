'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { averageInflation, CPI_ANNUAL, CPI_FIRST, CPI_LAST, cpiOf, inDollarsOf } from '@/lib/finance/inflation';
import { doublingTime } from '@/lib/finance/time-value';
import { Plot } from '../shared/Plot';
import { ControlGrid, NumberField, StatRow } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const PRESETS = [
  { name: 'From 1913 to 2024', from: 1913, to: 2024 },
  { name: 'The Depression', from: 1929, to: 1933 },
  { name: 'The 1970s', from: 1970, to: 1982 },
  { name: 'The 2010s', from: 2010, to: 2020 },
];

/** What an amount in one year is worth in another, from the US consumer price index since 1913. */
export function PurchasingPowerDemo() {
  const [amount, setAmount] = useState(100);
  const [from, setFrom] = useState(1970);
  const [to, setTo] = useState(2024);
  const worth = inDollarsOf(amount, from, to);
  const left = (amount * cpiOf(from)) / cpiOf(to);
  const rate = averageInflation(Math.min(from, to), Math.max(from, to));
  const years = Math.abs(to - from);
  const line = CPI_ANNUAL.map((c, i) => [CPI_FIRST + i, (amount * c) / cpiOf(from)] as [number, number]);
  const ys = line.map(([, v]) => v);

  return (
    <DemoFrame>
      <Plot
        label={`${money(amount, 2)} in ${from} bought what ${money(worth, 2)} bought in ${to}.`}
        x={[CPI_FIRST, CPI_LAST]}
        y={[Math.min(...ys) * 0.85, Math.max(...ys) * 1.3]}
        logY
        left={56}
        xLabel="Year"
        yLabel={`Dollars needed to match ${money(amount, Number.isInteger(amount) ? 0 : 2)} of ${from}`}
        fx={(v) => String(Math.round(v))}
        fy={moneyTick}
        readY={(v) => money(v, 2)}
        onPick={(v) => setTo(Math.round(v))}
        lines={[{ pts: line, color: FIN.inflation, label: 'same buying power', width: 2.6 }]}
        vRules={[{ at: from, color: FIN.dim, label: String(from) }]}
        points={[
          { x: from, y: amount, color: FIN.actual },
          { x: to, y: worth, color: FIN.inflation, label: `${to}: ${moneyTick(worth)}` },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(worth, 2)} label={`in ${to} buys what ${money(amount, Number.isInteger(amount) ? 0 : 2)} bought in ${from}`} tone="rose" />
          <DemoStat value={pct(rate, 2)} label="average inflation a year between them" tone="rose" />
          <DemoStat value={money(left, 2)} label={`of ${from} buying power left in a ${money(amount, Number.isInteger(amount) ? 0 : 2)} held to ${to}`} />
          <DemoStat value={rate > 0.0005 ? plural(Math.round(doublingTime(rate)), 'year') : 'never'} label="for prices to double at that rate" tone="amber" />
        </StatRow>
        <DemoCallout>
          {years === 0 ? (
            <>Pick two different years. Drag along the chart to move the second one.</>
          ) : worth === amount ? (
            <>The index was the same in {from} and {to}, so {money(amount, 2)} bought the same in both years.</>
          ) : to < from && worth > amount ? (
            <>Going back in time, {money(amount, 2)} of {from} money matches {money(worth, 2)} in {to}. Prices fell {pct(1 - amount / worth, 0)} between {to} and {from}.</>
          ) : worth < amount ? (
            <>
              {to > from ? (
                <>Prices fell between {from} and {to}, by {pct(1 - worth / amount, 0)}. Cash in a drawer gained buying power without earning a cent, and a debt fixed in dollars became harder to repay.</>
              ) : (
                <>Going back in time, {money(amount, 2)} of {from} money matches {money(worth, 2)} in {to}. Prices rose {(amount / worth).toFixed(amount / worth < 2 ? 2 : 1)}-fold between {to} and {from}, an average of {pct(rate, 1)} a year.</>
              )}
            </>
          ) : (
            <>
              Prices rose {(worth / amount).toFixed(worth / amount < 2 ? 2 : 1)}-fold in {plural(years, 'year')}. That averages {pct(rate, 1)} a year{years > 1 ? ', because price rises compound just as interest does' : ''}.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => { setFrom(p.from); setTo(p.to); }}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <ControlGrid>
          <NumberField label="Amount" unit="$" value={amount} min={0.01} max={1000000000} onValue={setAmount} />
          <LabeledSlider label="Money of the year" value={from} min={CPI_FIRST} max={CPI_LAST} onValueChange={setFrom} />
          <LabeledSlider label="Compared with" value={to} min={CPI_FIRST} max={CPI_LAST} onValueChange={setTo} tone="rose" />
        </ControlGrid>
        <DemoNote>US consumer price index for all urban consumers, yearly averages, from the Bureau of Labor Statistics. On this log scale a steady rate of inflation is a straight line.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
