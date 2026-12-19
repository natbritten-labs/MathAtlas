'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { oneStep, payoff, type OptionKind } from '@/lib/finance/options';
import { HALO, Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { fmt, money, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const SPOT = 100;

/** One step, two outcomes: shares and a loan that copy an option exactly, so its price is theirs. */
export function OneStepDemo() {
  const [up, setUp] = useState(0.2);
  const [down, setDown] = useState(-0.1);
  const [rate, setRate] = useState(0.02);
  const [strike, setStrike] = useState(100);
  const [kind, setKind] = useState<OptionKind>('call');
  const [chance, setChance] = useState(0.7);
  const u = 1 + up;
  const d = 1 + down;
  const pu = payoff(kind, SPOT * u, strike);
  const pd = payoff(kind, SPOT * d, strike);
  const { shares, cash, price, q } = oneStep(SPOT, u, d, 1 + rate, pu, pd);
  const ok = rate > down && rate < up;
  const guess = (chance * pu + (1 - chance) * pd) / (1 + rate);
  const debt = cash * (1 + rate);
  const su = shares * SPOT * u;
  const sd = shares * SPOT * d;
  const n = (v: number) => money(Math.abs(v) < 0.005 ? 0 : v, 2);

  return (
    <DemoFrame>
      <Plot
        label={`The share goes from ${money(SPOT)} to ${n(SPOT * u)} or ${n(SPOT * d)}. The ${kind} pays ${n(pu)} or ${n(pd)} ${ok ? `and is worth ${n(price)} today` : 'and has no fair price at this interest rate'}.`}
        x={[-0.35, 1.5]}
        y={[40, 165]}
        height={250}
        xTicks={[0, 1]}
        yTicks={[]}
        left={14}
        fx={(v) => (v === 0 ? 'today' : 'in one period')}
        readout={false}
        lines={[
          { pts: [[0, SPOT], [1, SPOT * u]], color: FIN.stock, width: 2.4 },
          { pts: [[0, SPOT], [1, SPOT * d]], color: FIN.stock, width: 2.4 },
        ]}
        points={[
          { x: 0, y: SPOT, color: FIN.stock, r: 6 },
          { x: 1, y: SPOT * u, color: FIN.stock, r: 6 },
          { x: 1, y: SPOT * d, color: FIN.stock, r: 6 },
        ]}
      >
        {({ sx, sy }) => (
          <g fontSize={12} style={HALO}>
            <text x={sx(0)} y={sy(SPOT) - 12} textAnchor="middle" fill={FIN.stock}>
              {money(SPOT)}
            </text>
            <text x={sx(0)} y={sy(SPOT) + 22} textAnchor="middle" fill={FIN.option}>
              {kind} {ok ? n(price) : '?'}
            </text>
            {[
              [SPOT * u, pu],
              [SPOT * d, pd],
            ].map(([s, v], i) => (
              <g key={i}>
                <text x={sx(1) + 11} y={sy(s) - 2} fill={FIN.stock}>
                  {n(s)}
                </text>
                <text x={sx(1) + 11} y={sy(s) + 13} fill={FIN.option}>
                  pays {n(v)}
                </text>
              </g>
            ))}
          </g>
        )}
      </Plot>
      <DemoControls>
        <StatRow>
          <DemoStat value={ok ? n(price) : 'none'} label={`the only fair price of the ${kind}`} tone="orange" />
          <DemoStat value={fmt(shares, 3)} label={shares < 0 ? 'shares (negative: borrowed and sold)' : 'shares to hold'} />
          <DemoStat value={n(Math.abs(cash))} label={cash < 0 ? 'to borrow' : 'to lend'} tone="emerald" />
          <DemoStat value={ok ? pct(q, 1) : '–'} label="“risk-neutral” chance of going up" tone="amber" />
        </StatRow>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
            <thead className="font-sans text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-normal">If the share goes</th>
                <th className="font-normal">shares</th>
                <th className="font-normal">loan</th>
                <th className="font-normal">copy</th>
                <th className="font-normal">{kind}</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['up', su, pu],
                ['down', sd, pd],
              ].map(([name, s, v]) => (
                <tr key={name as string} className="border-t">
                  <td className="py-1.5 text-left font-sans">{name}</td>
                  <td>{n(s as number)}</td>
                  <td>{n(debt)}</td>
                  <td className="font-bold">{n((s as number) + debt)}</td>
                  <td className="font-bold">{n(v as number)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {!ok ? (
            <>The interest rate has to lie between the two returns. Otherwise either the share or the loan is better in both cases, and everyone would sell one to buy the other.</>
          ) : pu === 0 && pd === 0 ? (
            <>This {kind} pays nothing either way, so it is worth nothing.</>
          ) : (
            <>
              The copy costs {n(price)} and pays exactly what the {kind} pays, up or down. So the {kind} must cost {n(price)} too. You think the share will rise with probability {pct(chance, 0)}? {Math.abs(guess - price) < 0.005
                ? `That gives ${n(guess)} as well, but only by coincidence.`
                : `That would suggest ${n(guess)}, but anyone ${guess > price ? 'buying' : 'selling'} at that price hands a sure profit to whoever takes the other side and trades the copy against it.`}{' '} Move the probability: the price doesn’t react.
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
        <ControlGrid>
          <RateSlider label="Share rises by" value={up} onValue={setUp} min={0.05} max={0.6} step={0.01} digits={0} />
          <RateSlider label="or falls by" value={-down} onValue={(v) => setDown(-v)} min={0.05} max={0.5} step={0.01} digits={0} />
          <RateSlider label="Interest over the period" value={rate} onValue={setRate} max={0.1} step={0.005} digits={1} tone="violet" />
          <LabeledSlider label="Strike" value={strike} displayValue={money(strike)} min={60} max={140} step={5} onValueChange={setStrike} tone="amber" />
          <LabeledSlider label="Your own chance of a rise" value={chance} displayValue={pct(chance, 0)} min={0} max={1} step={0.05} onValueChange={(v) => setChance(+v.toFixed(2))} tone="emerald" />
        </ControlGrid>
        <DemoNote>A negative loan is money you owe at the end.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
