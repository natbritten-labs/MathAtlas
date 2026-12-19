'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { binomialTree, blackScholes, type OptionKind } from '@/lib/finance/options';
import { Plot } from '../shared/Plot';
import { ControlGrid, StatRow } from '../shared/controls';
import { fmt, money, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const MAX_N = 100;
const BASE = { spot: 100, rate: 0.04, years: 0.5 };

/** The binomial tree, node by node, and its price closing in on Black–Scholes as steps are added. */
export function TreeDemo() {
  const [n, setN] = useState(6);
  const [vol, setVol] = useState(0.25);
  const [strike, setStrike] = useState(100);
  const [type, setType] = useState<'call' | 'put' | 'american'>('call');
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const kind: OptionKind = type === 'call' ? 'call' : 'put';
  const american = type === 'american';
  const market = useMemo(() => ({ ...BASE, vol }), [vol]);
  const { layers, price } = useMemo(() => binomialTree(kind, market, strike, n, { american, keep: true }), [kind, american, market, strike, n]);
  const bs = blackScholes(kind, market, strike).price;
  const prices = useMemo(() => Array.from({ length: MAX_N }, (_, i) => [i + 1, binomialTree(kind, market, strike, i + 1, { american }).price] as [number, number]), [kind, american, market, strike]);
  const layer = Math.min(at[0], n);
  const ups = Math.min(at[1], layer);
  const node = layers[layer][ups];
  const last = layers[n];
  const span = last[n].spot / last[0].spot;
  const pad = Math.pow(span, 0.06);
  const r = n <= 8 ? 6 : n <= 20 ? 3.5 : 1.6;
  const ys = prices.map(([, v]) => v);
  const lo = Math.min(...ys, bs);
  const hi = Math.max(...ys, bs);
  const mid = (hi - lo) * 0.1 + 0.05;
  const early = american && layers.some((l) => l.some((x) => x.exercise));

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`A tree of ${n} steps. At step ${layer} after ${ups} rises the share is ${money(node.spot, 2)} and the option is worth ${money(node.value, 2)}.`}
          x={[-n * 0.05, n * 1.03]}
          y={[last[0].spot / pad, last[n].spot * pad]}
          logY
          height={310}
          xLabel="Steps"
          yLabel="Share price"
          xTicks={Array.from({ length: n + 1 }, (_, i) => i).filter((i) => i % Math.ceil(n / 8) === 0)}
          fy={(v) => `$${Math.round(v)}`}
          readout={false}
        >
          {({ sx, sy }) => (
            <g>
              <g stroke={FIN.axis} strokeWidth={n <= 20 ? 1 : 0.4}>
                {layers.slice(0, -1).flatMap((l, i) =>
                  l.map((x, j) => (
                    <path key={`${i}-${j}`} d={`M${sx(i + 1).toFixed(1)},${sy(layers[i + 1][j + 1].spot).toFixed(1)}L${sx(i).toFixed(1)},${sy(x.spot).toFixed(1)}L${sx(i + 1).toFixed(1)},${sy(layers[i + 1][j].spot).toFixed(1)}`} fill="none" />
                  ))
                )}
              </g>
              {layers.flatMap((l, i) =>
                l.map((x, j) => (
                  <circle
                    key={`${i}-${j}`}
                    cx={sx(i)}
                    cy={sy(x.spot)}
                    r={r}
                    fill={x.exercise ? FIN.loss : x.value > 0.005 ? FIN.option : '#475569'}
                    stroke={i === layer && j === ups ? '#f8fafc' : 'none'}
                    strokeWidth={2}
                    style={{ cursor: 'pointer' }}
                    onPointerDown={() => setAt([i, j])}
                  />
                ))
              )}
              <circle cx={sx(layer)} cy={sy(node.spot)} r={r + 4} fill="none" stroke={FIN.model} strokeWidth={2} pointerEvents="none" />
            </g>
          )}
        </Plot>
        <Plot
          label={`Tree price against the number of steps. At ${n} steps it is ${money(price, 3)}; the Black–Scholes price is ${money(bs, 3)}.`}
          x={[1, MAX_N]}
          y={[lo - mid, hi + mid]}
          height={310}
          xLabel="Number of steps"
          yLabel="Price the tree gives"
          xTicks={[1, 20, 40, 60, 80, 100]}
          fy={(v) => `$${v.toFixed(hi - lo + 2 * mid < 0.6 ? 2 : 1)}`}
          readout={false}
          onPick={(v) => setN(Math.max(1, Math.min(40, Math.round(v))))}
          lines={[{ pts: prices, color: FIN.option, label: 'tree', width: 1.6 }]}
          hRules={[{ at: bs, color: FIN.model, label: american ? 'European put (Black–Scholes)' : 'Black–Scholes' }]}
          points={[{ x: n, y: price, color: FIN.option }]}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={money(price, 3)} label={`price from ${n} ${n === 1 ? 'step' : 'steps'}`} tone="orange" />
          <DemoStat value={money(bs, 3)} label={american ? 'the same put, last day only' : 'Black–Scholes'} tone="amber" />
          <DemoStat value={money(node.value, 2)} label={`option at the ringed node, share ${money(node.spot, 2)}`} tone="orange" />
          <DemoStat value={layer === n ? '–' : fmt(node.shares, 2)} label="shares the copy holds there" />
        </StatRow>
        <DemoCallout>
          {american ? (
            early ? (
              <>Rose nodes are where using the put now beats waiting. That freedom makes it worth {money(Math.max(0, price - binomialTree(kind, market, strike, n).price), 2)} more than a put that can only be used on the last day. No formula as simple as Black–Scholes is known for it, but the tree handles it with one extra comparison at each node.</>
            ) : (
              <>With this few steps or this strike it never pays to use the put early. Raise the strike or add steps.</>
            )
          ) : n < 4 ? (
            <>A crude tree, {money(Math.abs(price - bs), 2)} away from the formula. Add steps and the zigzag on the right settles down.</>
          ) : (
            <>
              With {n} steps the tree is {money(Math.abs(price - bs), 3)} away from Black–Scholes. Every node repeats the one-step argument: the {layer === n ? 'orange end nodes pay off and the rest pay nothing' : `copy holds ${fmt(node.shares, 2)} shares at the ringed node, and changes its holding at the next`}.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Option"
          value={type}
          onValueChange={setType}
          options={[
            { value: 'call', label: 'Call', tone: 'orange' },
            { value: 'put', label: 'Put', tone: 'orange' },
            { value: 'american', label: 'American put', tone: 'rose' },
          ]}
        />
        <ControlGrid>
          <LabeledSlider label="Steps" value={n} min={1} max={40} onValueChange={setN} tone="orange" />
          <LabeledSlider label="Volatility a year" value={vol} displayValue={pct(vol, 0)} min={0.05} max={0.8} step={0.05} onValueChange={(v) => setVol(+v.toFixed(2))} />
          <LabeledSlider label="Strike" value={strike} displayValue={money(strike)} min={70} max={130} step={5} onValueChange={setStrike} tone="amber" />
          <LabeledSlider label="Ringed node: step" value={layer} min={0} max={n} onValueChange={(v) => setAt([v, Math.min(ups, v)])} />
          <LabeledSlider label="Ringed node: rises so far" value={ups} min={0} max={Math.max(1, layer)} onValueChange={(v) => setAt([layer, Math.min(v, layer)])} disabled={layer === 0} />
        </ControlGrid>
        <DemoNote>A {money(BASE.spot)} share, 4% interest, six months. Tap a node to ring it. Each step multiplies the price by e<sup>σ√Δt</sup> or divides by it, the choice made by Cox, Ross and Rubinstein in 1979.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
