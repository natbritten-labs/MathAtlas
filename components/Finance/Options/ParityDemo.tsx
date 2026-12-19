'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { blackScholes, parityGap, payoff } from '@/lib/finance/options';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick } from '../shared/format';
import { FIN } from '../shared/palette';

const SPOT = 100;
const YEARS = 1;
const LO = 40;
const HI = 160;

/** Call plus cash against put plus share: the same at expiry, so they must cost the same today. */
export function ParityDemo() {
  const [strike, setStrike] = useState(100);
  const [rate, setRate] = useState(0.04);
  const fair = (k: number, r: number) => ({
    call: Math.round(blackScholes('call', { spot: SPOT, rate: r, vol: 0.25, years: YEARS }, k).price * 10) / 10,
    put: Math.round(blackScholes('put', { spot: SPOT, rate: r, vol: 0.25, years: YEARS }, k).price * 10) / 10,
  });
  const [call, setCall] = useState(fair(100, 0.04).call);
  const [put, setPut] = useState(4);
  const [end, setEnd] = useState(80);
  const [side, setSide] = useState<'left' | 'right'>('left');
  const { callSide, putSide, gap } = parityGap(call, put, SPOT, strike, rate, YEARS);
  const pv = strike * Math.exp(-rate * YEARS);
  const matched = Math.abs(gap) < 0.06;
  const parityPut = Math.round((put + gap) * 10) / 10;
  const c = payoff('call', end, strike);
  const p = payoff('put', end, strike);
  const xs = [LO, strike, HI];
  const left = side === 'left';
  const cheap = gap > 0 ? 'put and the share' : 'call and the cash';
  const dear = gap > 0 ? 'call and the cash' : 'put and the share';

  return (
    <DemoFrame>
      <Plot
        label={`At expiry both packages are worth the larger of the share price and ${money(strike)}. With the share at ${money(end)} each is worth ${money(Math.max(end, strike))}.`}
        x={[LO, HI]}
        y={[0, 180]}
        height={300}
        xLabel="Share price on the last day"
        yLabel="Value of the package on the last day"
        fx={moneyTick}
        fy={moneyTick}
        readout={false}
        onPick={(v) => setEnd(Math.round(v))}
        areas={
          left
            ? [
                { pts: xs.map((s) => [s, strike] as [number, number]), color: 'rgba(52, 211, 153, 0.35)' },
                { pts: xs.map((s) => [s, strike + payoff('call', s, strike)] as [number, number]), base: xs.map((s) => [s, strike] as [number, number]), color: 'rgba(251, 146, 60, 0.45)' },
              ]
            : [
                { pts: xs.map((s) => [s, s] as [number, number]), color: 'rgba(192, 132, 252, 0.35)' },
                { pts: xs.map((s) => [s, s + payoff('put', s, strike)] as [number, number]), base: xs.map((s) => [s, s] as [number, number]), color: 'rgba(244, 114, 182, 0.5)' },
              ]
        }
        lines={[
          { pts: [], color: left ? FIN.cash : FIN.stock, label: left ? `${money(strike)} in cash` : 'one share' },
          { pts: [], color: left ? FIN.option : FIN.pink, label: left ? 'one call' : 'one put' },
          { pts: xs.map((s) => [s, Math.max(s, strike)] as [number, number]), color: FIN.model, label: 'together', width: 2.6 },
        ]}
        points={[{ x: end, y: Math.max(end, strike), color: FIN.model, r: 6, label: money(Math.max(end, strike)) }]}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Package"
          value={side}
          onValueChange={setSide}
          options={[
            { value: 'left', label: 'Call + cash' },
            { value: 'right', label: 'Put + share' },
          ]}
        />
        <StatRow>
          <DemoStat value={money(callSide, 2)} label="call + cash, cost today" tone="orange" />
          <DemoStat value={money(putSide, 2)} label="put + share, cost today" />
          <DemoStat value={matched ? 'none' : money(Math.abs(gap), 2)} label="risk-free profit on offer" tone={matched ? 'emerald' : 'rose'} />
          <DemoStat value={money(pv, 2)} label={`cash that grows to ${money(strike)}`} tone="emerald" />
        </StatRow>
        <DemoCallout>
          {matched ? (
            <>The two packages cost the same, as they must. Know any three of the call, the put, the share and the interest rate, and you know the fourth.</>
          ) : (
            <>
              Both packages end up worth the same, yet one costs {money(Math.abs(gap), 2)} more. Sell the {dear}, buy the {cheap}, and pocket {money(Math.abs(gap), 2)} now. At expiry you receive {money(Math.max(end, strike))} from one and owe{' '}
              {money(Math.max(end, strike))} on the other, wherever the share ends. People doing this push the prices back into line.
            </>
          )}
        </DemoCallout>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
            <caption className="pb-1 text-left font-sans text-xs text-muted-foreground">If the share ends at {money(end)}</caption>
            <tbody>
              <tr className="border-t">
                <td className="py-1.5 text-left font-sans">Call + cash</td>
                <td>
                  {money(c)} + {money(strike)}
                </td>
                <td className="font-bold">{money(c + strike)}</td>
              </tr>
              <tr className="border-t">
                <td className="py-1.5 text-left font-sans">Put + share</td>
                <td>
                  {money(p)} + {money(end)}
                </td>
                <td className="font-bold">{money(p + end)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ControlGrid>
          <LabeledSlider label="Price of the call" value={call} displayValue={money(call, 2)} min={0} max={50} step={0.1} onValueChange={(v) => setCall(+v.toFixed(1))} tone="orange" />
          <LabeledSlider label="Price of the put" value={put} displayValue={money(put, 2)} min={0} max={80} step={0.1} onValueChange={(v) => setPut(+v.toFixed(1))} tone="fuchsia" />
          <LabeledSlider label="Strike of both" value={strike} displayValue={money(strike)} min={70} max={130} step={5} onValueChange={setStrike} tone="amber" />
          <RateSlider label="Interest rate a year" value={rate} onValue={setRate} max={0.12} step={0.005} digits={1} tone="violet" />
          <LabeledSlider label="Share price at expiry" value={end} displayValue={money(end)} min={LO} max={HI} onValueChange={setEnd} />
        </ControlGrid>
        <ActionButton onClick={() => setPut(Math.max(0, parityPut))} disabled={matched || parityPut < 0}>
          Move the put to the price parity gives
        </ActionButton>
        {parityPut < 0 && <p className="text-sm">No price of the put can restore parity here. The call costs less than the share minus the discounted strike, so the call itself is too cheap.</p>}
        <DemoNote>The share costs {money(SPOT)}, pays no dividend, and the options can only be used after exactly one year.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
