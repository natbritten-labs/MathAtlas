'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { payoff, type OptionKind } from '@/lib/finance/options';
import { Plot } from '../shared/Plot';
import { ControlGrid, StatRow } from '../shared/controls';
import { money, moneyTick, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const SPOT = 100;
const LO = 40;
const HI = 160;

/** The payoff and the profit of one option, bought or sold, against the share price at expiry. */
export function PayoffDemo() {
  const [kind, setKind] = useState<OptionKind>('call');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [strike, setStrike] = useState(105);
  const [premium, setPremium] = useState(6);
  const [spot, setSpot] = useState(120);
  const sign = side === 'buy' ? 1 : -1;
  const worth = payoff(kind, spot, strike);
  const profit = sign * (worth - premium);
  const breakEven = kind === 'call' ? strike + premium : strike - premium;
  const xs = [LO, strike, HI];
  const pay = xs.map((s) => [s, sign * payoff(kind, s, strike)] as [number, number]);
  const net = xs.map((s) => [s, sign * (payoff(kind, s, strike) - premium)] as [number, number]);
  const clamp = (v: number) => Math.max(LO, Math.min(HI, Math.round(v)));
  const used = worth > 0;
  const reach = Math.max(70, payoff(kind, kind === 'call' ? HI : LO, strike) * 1.08);

  return (
    <DemoFrame>
      <Plot
        label={`${side === 'buy' ? 'Bought' : 'Sold'} ${kind} with strike ${money(strike)} for ${money(premium)}. With the share at ${money(spot)} at expiry, the profit is ${money(profit)}.`}
        x={[LO, HI]}
        y={[-reach, reach]}
        height={310}
        xLabel="Share price on the last day"
        yLabel="Dollars, per share"
        fx={moneyTick}
        fy={moneyTick}
        readout={false}
        onPick={(v) => setSpot(clamp(v))}
        lines={[
          { pts: pay, color: FIN.model, dash: true, label: 'what changes hands at expiry' },
          { pts: net, color: FIN.option, label: 'profit, counting the price of the option', width: 2.8 },
        ]}
        vRules={[{ at: strike, color: FIN.dim, label: `strike ${money(strike)}` }]}
        points={[{ x: spot, y: profit, color: profit >= 0 ? FIN.cash : FIN.loss, r: 7, label: `${profit >= 0 ? '+' : ''}${money(profit, 2)}` }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(worth, 2)} label="the option is worth at expiry" tone="amber" />
          <DemoStat value={`${profit >= 0 ? '+' : ''}${money(profit, 2)}`} label="your profit" tone={profit >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={money(breakEven)} label="share price at which you break even" />
          <DemoStat value={side === 'buy' ? money(premium) : kind === 'call' ? 'no limit' : money(strike - premium)} label="most you can lose" tone="rose" />
        </StatRow>
        <DemoCallout>
          {side === 'buy' ? (
            used ? (
              <>
                The share ended at {money(spot)} and your {kind} lets you {kind === 'call' ? 'buy' : 'sell'} at {money(strike)}, so you use it and gain {money(worth)}.{' '}
                {profit >= 0 ? `After the ${money(premium)} you paid, that is a ${pct(profit / premium, 0)} return on your stake. The share itself moved ${pct(Math.abs(spot / SPOT - 1), 0)}.` : `It cost ${money(premium)}, so you still lose ${money(-profit)}.`}
              </>
            ) : (
              <>
                Nobody would {kind === 'call' ? 'buy' : 'sell'} at {money(strike)} when the market price is {money(spot)}. You let the option expire, and lose the {money(premium)} you paid and no more.
              </>
            )
          ) : used ? (
            <>
              The buyer uses the option and you must {kind === 'call' ? `hand over a ${money(spot)} share for ${money(strike)}` : `pay ${money(strike)} for a ${money(spot)} share`}. You keep the {money(premium)} but {profit >= 0 ? 'little else' : `lose ${money(-profit)} overall`}.{' '}
              {kind === 'call' ? 'There is no ceiling on this loss.' : ''}
            </>
          ) : (
            <>The option expires unused and you keep the {money(premium)}. That is the most a seller can ever make, in exchange for carrying the other side’s bad outcomes.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <OptionGroup
            aria-label="Kind of option"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: 'call', label: 'Call: right to buy' },
              { value: 'put', label: 'Put: right to sell' },
            ]}
          />
          <OptionGroup
            aria-label="Side"
            value={side}
            onValueChange={setSide}
            options={[
              { value: 'buy', label: 'You bought it' },
              { value: 'sell', label: 'You sold it' },
            ]}
          />
        </div>
        <ControlGrid>
          <LabeledSlider label="Share price at expiry" value={spot} displayValue={money(spot)} min={LO} max={HI} onValueChange={setSpot} />
          <LabeledSlider label="Strike price" value={strike} displayValue={money(strike)} min={60} max={140} step={5} onValueChange={setStrike} tone="amber" />
          <LabeledSlider label="Price of the option" value={premium} displayValue={money(premium)} min={1} max={30} onValueChange={setPremium} tone="orange" />
        </ControlGrid>
        <DemoNote>The share costs {money(SPOT)} when the option is sold. Interest on the option’s price is ignored.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
