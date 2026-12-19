'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { activeArithmetic, afterFees } from '@/lib/finance/portfolio';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const START = 10000;

/** Before costs, active money as a whole earns the market's return. What costs do after that. */
export function IndexFundsDemo() {
  const [market, setMarket] = useState(0.06);
  const [share, setShare] = useState(0.5);
  const [low, setLow] = useState(0.001);
  const [high, setHigh] = useState(0.006);
  const [years, setYears] = useState(40);
  const a = activeArithmetic(market, share, low, high);
  const end = (fee: number) => START * afterFees(market, fee, years);
  const gross = end(0);
  const lost = (fee: number) => gross - end(fee);

  return (
    <DemoFrame>
      <Plot
        label={`${money(START)} at ${pct(market, 1)} a year for ${years} years: ${money(end(low))} after a fee of ${pct(low, 2)}, ${money(end(high))} after a fee of ${pct(high, 2)}.`}
        x={[0, years]}
        y={[0, Math.max(gross, START) * 1.06]}
        height={300}
        left={56}
        xLabel="Years"
        yLabel={`Value of ${money(START)}`}
        fy={moneyTick}
        readX={(v) => `year ${v.toFixed(1)}`}
        readY={(v) => money(v)}
        areas={[{ pts: sample((t) => START * afterFees(market, low, t), 0, years, 80), base: sample((t) => START * afterFees(market, high, t), 0, years, 80), color: 'rgba(251, 113, 133, 0.25)' }]}
        lines={[
          { pts: sample((t) => START * afterFees(market, 0, t), 0, years, 80), color: FIN.model, dash: true, label: 'no costs' },
          { pts: sample((t) => START * afterFees(market, low, t), 0, years, 80), color: FIN.stock, label: 'index fund', width: 2.8 },
          { pts: sample((t) => START * afterFees(market, high, t), 0, years, 80), color: FIN.option, label: 'average active dollar', width: 2.8 },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={share < 1 ? pct(a.activeGross, 2) : '–'} label="all active money, before costs" tone="orange" />
          <DemoStat value={share < 1 ? pct(a.active, 2) : '–'} label="after costs" tone="orange" />
          <DemoStat value={pct(a.passive, 2)} label="index funds, after costs" />
          <DemoStat value={money(Math.abs(end(low) - end(high)))} label={`gap after ${plural(years, 'year')}`} tone="rose" />
        </StatRow>
        <DemoCallout>
          {share >= 1 ? (
            <>If every dollar were indexed there would be no active money to average, and nobody trading on news to keep prices sensible.</>
          ) : share <= 0 ? (
            <>With no index funds, active money is the whole market, so on average it earns exactly the market’s return, less costs.</>
          ) : high > low ? (
            <>
              Change the share that is indexed as much as you like: active money still earns {pct(a.activeGross, 1)} before costs, because the market’s return is the average of the two and index funds already earn it. After costs the active average falls behind, and
              over {plural(years, 'year')} its fees leave each {money(START)} worth {money(lost(high))} less than the market alone would have.
            </>
          ) : (
            <>If active management cost no more than indexing, the average active dollar would do just as well. The argument is about costs, not about skill.</>
          )}
        </DemoCallout>
        <ControlGrid>
          <LabeledSlider label="Share of the market that is indexed" value={share} displayValue={pct(share, 0)} min={0} max={1} step={0.05} onValueChange={(v) => setShare(+v.toFixed(2))} />
          <RateSlider label="Market return a year, before costs" value={market} onValue={setMarket} max={0.12} step={0.005} digits={1} tone="amber" />
          <LabeledSlider label="Years" value={years} min={1} max={50} onValueChange={setYears} />
          <RateSlider label="Index fund cost a year" value={low} onValue={setLow} max={0.02} step={0.0005} />
          <RateSlider label="Active fund cost a year" value={high} onValue={setHigh} max={0.02} step={0.0005} tone="orange" />
        </ControlGrid>
        <DemoNote>The starting costs are close to the US averages Morningstar reported for 2024, weighted by the money in each fund: 0.11% for index funds and 0.59% for active ones. The return is an example, not a forecast.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
