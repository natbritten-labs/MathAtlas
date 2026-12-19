'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { discountFactor, internalRates, npv } from '@/lib/finance/time-value';
import { Plot, sample } from '../shared/Plot';
import { NumberField, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const PRESETS: { name: string; flows: number[]; rate: number }[] = [
  { name: 'Buy a machine', flows: [-1000, 300, 300, 300, 300, 300], rate: 0.08 },
  { name: 'Plant a forest', flows: [-400, 0, 0, 0, 0, 700], rate: 0.08 },
  { name: 'Dig a quarry, then restore it', flows: [-1000, 1050, 1050, 0, 0, -1210], rate: 0.08 },
  { name: 'Borrow, then repay', flows: [1000, -250, -250, -250, -250, -250], rate: 0.08 },
];
const MAX_RATE = 0.6;

/** Editable yearly cash flows, their present values, and net present value against the rate. */
export function ProjectDemo() {
  const [flows, setFlows] = useState(PRESETS[0].flows);
  const [rate, setRate] = useState(PRESETS[0].rate);
  const value = npv(rate, flows);
  const plain = flows.reduce((a, b) => a + b, 0);
  const roots = internalRates(flows, -0.5, 3);
  const shown = roots.filter((r) => r >= 0 && r <= MAX_RATE);
  const curve = sample((r) => npv(r, flows), 0, MAX_RATE, 200);
  const top = Math.max(1, ...curve.map(([, v]) => Math.abs(v)), Math.abs(value));
  const peak = Math.max(1, ...flows.map(Math.abs));
  const signChanges = flows.filter((f) => f !== 0).reduce((n, f, i, a) => n + (i > 0 && f < 0 !== a[i - 1] < 0 ? 1 : 0), 0);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`Cash flows by year: ${flows.map((f) => money(f)).join(', ')}, with their present values.`}
          x={[-0.5, flows.length - 0.5]}
          y={[-peak * 1.12, peak * 1.12]}
          xLabel="Year"
          yLabel="Cash flow (pale) and value today"
          xTicks={flows.map((_, i) => i)}
          fy={moneyTick}
          readout={false}
          legend={false}
          bars={flows.flatMap((f, t) => [
            { x0: t - 0.38, x1: t + 0.38, y1: f, color: f >= 0 ? 'rgba(52, 211, 153, 0.25)' : 'rgba(251, 113, 133, 0.25)' },
            { x0: t - 0.22, x1: t + 0.22, y1: f * discountFactor(rate, t), color: f >= 0 ? FIN.cash : FIN.loss },
          ])}
        />
        <Plot
          label={`Net present value against the discount rate: ${money(value)} at ${pct(rate, 1)}.`}
          x={[0, MAX_RATE]}
          y={[-top * 1.1, top * 1.1]}
          xLabel="Discount rate"
          yLabel="Net present value"
          fx={(v) => `${Math.round(v * 100)}%`}
          fy={moneyTick}
          readX={(v) => pct(v, 1)}
          readY={(v) => money(v)}
          onPick={(v) => setRate(Math.round(v * 200) / 200)}
          legend={false}
          lines={[{ pts: curve, color: FIN.model, label: 'net present value', width: 2.6 }]}
          vRules={[{ at: rate, color: FIN.dim, label: pct(rate, 1) }]}
          points={[...shown.map((r) => ({ x: r, y: 0, color: FIN.option, hollow: true, label: pct(r, 1) })), { x: rate, y: value, color: FIN.model }]}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={money(value)} label={`net present value at ${pct(rate, 1)}`} tone={value >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={money(plain)} label="plain sum, ignoring time" />
          <DemoStat value={roots.length ? roots.map((r) => pct(r, 1)).join(', ') : 'none'} label={roots.length > 1 ? 'internal rates of return' : 'internal rate of return'} tone="orange" />
          <DemoStat value={signChanges} label="changes of sign in the cash flows" />
        </StatRow>
        <DemoCallout>
          {flows.every((f) => f === 0) ? (
            <>There are no cash flows, so the value is zero at every rate. Enter some amounts or pick an example.</>
          ) : roots.length > 1 ? (
            <>
              These cash flows have {roots.length} internal rates of return, {roots.map((r) => pct(r, 1)).join(' and ')}, so “the” rate of return means nothing. The net present value still gives one clear answer at each
              discount rate: {money(value)} at {pct(rate, 1)}.
            </>
          ) : roots.length === 0 ? (
            <>No discount rate between −50% and 300% makes this worth zero, so no internal rate of return was found. Its net present value at {pct(rate, 1)} is {money(value)}.</>
          ) : value >= 0 ? (
            <>
              At {pct(rate, 1)} the money coming in is worth {money(value)} more today than the money going out. The value crosses zero at {pct(roots[0], 1)}, the internal rate of return
              {npv(roots[0] + 0.01, flows) > 0 ? ', and is higher at rates above it, as a loan is for the borrower' : ''}.
            </>
          ) : (
            <>
              At {pct(rate, 1)} this loses {money(-value)} in today’s money{plain > 0 ? `, even though the plain sum is ${money(plain)}` : ''}. It breaks even at {pct(roots[0], 1)}, its internal rate of return.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => { setFlows(p.flows); setRate(p.rate); }}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {flows.map((f, t) => (
            <NumberField key={t} label={t === 0 ? 'Today' : `Year ${t}`} unit="$" value={f} min={-100000} max={100000} onValue={(v) => setFlows((fs) => fs.map((x, i) => (i === t ? v : x)))} />
          ))}
        </div>
        <RateSlider label="Discount rate" value={rate} onValue={setRate} max={MAX_RATE} step={0.005} digits={1} tone="violet" />
        <DemoNote>Negative amounts are money paid out. Hollow orange rings mark internal rates of return between 0% and 60%; the search covers −50% to 300%.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
