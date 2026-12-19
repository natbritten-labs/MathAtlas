'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { growthFactor, savingsPath, simpleFactor } from '@/lib/finance/time-value';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, NumberField, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

/** Simple against compound interest, with optional yearly saving, on a linear or log scale. */
export function GrowthDemo() {
  const [principal, setPrincipal] = useState(1000);
  const [rate, setRate] = useState(0.06);
  const [years, setYears] = useState(40);
  const [yearly, setYearly] = useState(0);
  const [scale, setScale] = useState<'linear' | 'log'>('linear');

  const path = savingsPath(principal, rate, years, yearly);
  const compound = path[years];
  const paidIn = principal + yearly * years;
  const simple = principal * simpleFactor(rate, years) + yearly * (years + (rate * years * (years - 1)) / 2);
  const onInterest = compound - simple;
  const simpleAt = (t: number) => principal * simpleFactor(rate, t) + yearly * (t + (rate * t * (t - 1)) / 2);
  const line = yearly === 0 ? sample((t) => principal * growthFactor(rate, t), 0, years) : path.map((v, t) => [t, v] as [number, number]);
  const steps = Array.from({ length: years + 1 }, (_, t) => t);

  return (
    <DemoFrame>
      <Plot
        label={`${money(principal)} at ${pct(rate, 2)} for ${years} years: ${money(compound)} with compound interest and ${money(simple)} with simple interest.`}
        x={[0, years]}
        y={[scale === 'log' ? principal * 0.9 : 0, Math.max(compound * 1.05, principal * 1.1)]}
        logY={scale === 'log'}
        xLabel="Years"
        yLabel="Balance"
        fy={moneyTick}
        readY={(v) => money(v)}
        readX={(v) => `year ${v.toFixed(1)}`}
        lines={[
          { pts: line, color: FIN.cash, label: 'compound interest', width: 2.8 },
          { pts: steps.map((t) => [t, simpleAt(t)] as [number, number]), color: FIN.interest, label: 'simple interest' },
          { pts: steps.map((t) => [t, principal + yearly * t] as [number, number]), color: FIN.actual, label: 'money you put in', dash: true },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(compound)} label={`balance after ${plural(years, 'year')}`} tone="emerald" />
          <DemoStat value={money(paidIn)} label="you put in" />
          <DemoStat value={money(simple - paidIn)} label="interest on what you put in" tone="orange" />
          <DemoStat value={money(onInterest)} label="interest on interest" tone="emerald" />
        </StatRow>
        <DemoCallout>
          {rate === 0 ? (
            <>With no interest the three lines are one. Raise the rate and they separate.</>
          ) : onInterest > simple - paidIn ? (
            <>
              Interest earned on earlier interest ({money(onInterest)}) is now more than all the interest earned on your own money ({money(simple - paidIn)}).{' '}
              {scale === 'log' ? 'On this log scale, steady compounding from a single deposit is a straight line.' : 'Most of the curve’s height comes from its last years.'}
            </>
          ) : (
            <>
              After {plural(years, 'year')} at {pct(rate, 2)}, interest on interest is still the smaller part: {money(onInterest)} against {money(simple - paidIn)} on your own money. Add years or raise the rate until it
              takes over.
            </>
          )}
        </DemoCallout>
        <ControlGrid>
          <NumberField label="Starting sum" unit="$" value={principal} min={1} max={1000000} onValue={setPrincipal} />
          <RateSlider label="Interest rate a year" value={rate} onValue={setRate} max={0.15} tone="violet" />
          <LabeledSlider label="Years" value={years} min={1} max={60} onValueChange={setYears} />
          <LabeledSlider label="Added at the end of each year" value={yearly} displayValue={money(yearly)} min={0} max={5000} step={50} onValueChange={setYearly} />
          <OptionGroup aria-label="Vertical scale" value={scale} onValueChange={setScale} options={[{ value: 'linear', label: 'Linear scale' }, { value: 'log', label: 'Log scale' }]} className="self-end" />
        </ControlGrid>
      </DemoControls>
    </DemoFrame>
  );
}
