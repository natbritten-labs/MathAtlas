'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { blackScholes, impliedVolatility, payoff, type OptionKind } from '@/lib/finance/options';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, NumberField, RateSlider, StatRow } from '../shared/controls';
import { fmt, money, moneyTick, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const STRIKE = 100;
const LO = 50;
const HI = 150;

/** The Black–Scholes value against the share price, its slope delta, and the volatility a price implies. */
export function BlackScholesDemo() {
  const [kind, setKind] = useState<OptionKind>('call');
  const [spot, setSpot] = useState(100);
  const [vol, setVol] = useState(0.25);
  const [months, setMonths] = useState(6);
  const [rate, setRate] = useState(0.04);
  const [quote, setQuote] = useState(10);
  const market = { spot, rate, vol, years: months / 12 };
  const g = blackScholes(kind, market, STRIKE);
  const curve = (years: number) => sample((s) => blackScholes(kind, { spot: s, rate, vol, years }, STRIKE).price, LO, HI, 120);
  const implied = impliedVolatility(kind, { spot, rate, years: months / 12 }, STRIKE, quote);
  const now = payoff(kind, spot, STRIKE);
  const reach = 22;

  return (
    <DemoFrame>
      <Plot
        label={`A ${kind} with strike ${money(STRIKE)} and ${months} months left is worth ${money(g.price, 2)} when the share costs ${money(spot)}. Its delta is ${fmt(g.delta, 2)}.`}
        x={[LO, HI]}
        y={[0, 60]}
        height={320}
        xLabel="Share price now"
        yLabel={`Value of the ${kind} now`}
        fx={moneyTick}
        fy={moneyTick}
        readX={(v) => money(v)}
        readY={(v) => money(v, 2)}
        onPick={(v) => setSpot(Math.round(v))}
        lines={[
          { pts: [[LO, payoff(kind, LO, STRIKE)], [STRIKE, 0], [HI, payoff(kind, HI, STRIKE)]], color: FIN.actual, dash: true, label: 'on the last day', width: 1.6 },
          { pts: curve(months / 24), color: FIN.option, label: 'with half the time left', width: 1.4, opacity: 0.6 },
          { pts: curve(months / 12), color: FIN.option, label: 'now', width: 2.8 },
          { pts: [[spot - reach, g.price - reach * g.delta], [spot + reach, g.price + reach * g.delta]], color: FIN.cash, width: 1.8, label: `slope ${fmt(g.delta, 2)}` },
        ]}
        points={[{ x: spot, y: g.price, color: FIN.option, r: 6 }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(g.price, 2)} label="Black–Scholes value" tone="orange" />
          <DemoStat value={fmt(g.delta, 3)} label="delta: shares in the copy" tone="emerald" />
          <DemoStat value={money(g.theta / 365, 3)} label="change in value with each day that passes" tone="rose" />
          <DemoStat value={money(g.vega / 100, 2)} label="gain per point of extra volatility" />
        </StatRow>
        <DemoCallout>
          {g.price < now - 0.005 ? (
            <>This put is worth less than using it today would bring, {money(now, 2)}. That can happen because it can only be used on the last day, and the money would earn interest now. An American put would never sell for less.</>
          ) : vol <= 0.06 ? (
            <>With hardly any volatility the future is almost certain, so there is little value in having a choice. Raise the volatility and the curve lifts off its corner.</>
          ) : (
            <>
              Used today the option would bring {money(now, 2)}. The other {money(g.price - now, 2)} is the value of waiting with a choice in hand. More volatility raises it, because the holder gains from big moves one way and is protected from the other. How fast you
              expect the share to grow appears nowhere.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Kind of option"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'call', label: 'Call', tone: 'orange' },
            { value: 'put', label: 'Put', tone: 'orange' },
          ]}
        />
        <ControlGrid columns={2}>
          <LabeledSlider label="Share price" value={spot} displayValue={money(spot)} min={LO} max={HI} onValueChange={setSpot} />
          <RateSlider label="Volatility a year" value={vol} onValue={setVol} min={0.01} max={1} step={0.01} digits={0} tone="orange" />
          <LabeledSlider label="Months left" value={months} min={1} max={36} onValueChange={setMonths} tone="amber" />
          <RateSlider label="Interest rate a year" value={rate} onValue={setRate} max={0.12} step={0.005} digits={1} tone="violet" />
        </ControlGrid>
        <div className="grid items-end gap-x-5 gap-y-3 border-t pt-4 sm:grid-cols-2">
          <NumberField label={`Run it backwards: the market price of this ${kind}`} unit="$" value={quote} min={0.01} max={150} onValue={setQuote} />
          <p className="text-sm">
            {implied === null ? (
              <>No volatility gives that price. It lies outside what any {kind} on this share could cost without a sure profit for someone.</>
            ) : (
              <>
                implies a volatility of <span className="font-mono font-bold text-module">{pct(implied, 1)}</span>
              </>
            )}
          </p>
        </div>
        <DemoNote>European options with a {money(STRIKE)} strike on a share that pays no dividend.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
