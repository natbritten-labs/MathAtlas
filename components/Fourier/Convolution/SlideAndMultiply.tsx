'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { closedFormConvolution, shape, slideAt, type ShapeKind } from '@/lib/fourier/convolution';
import { linspace } from '@/lib/fourier/transform';

/**
 * Convolution as a sliding window: flip g, slide it to t, multiply by f pointwise, and the area
 * of the product is (f ∗ g)(t). The lower chart traces that area as t moves, and shows the
 * closed form where one exists.
 */

const SHAPES: { value: ShapeKind; label: string }[] = [
  { value: 'box', label: 'Box' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'gaussian', label: 'Gaussian' },
  { value: 'decay', label: 'Decay' },
  { value: 'spikes', label: 'Two spikes' },
];
const RANGE: [number, number] = [-3.5, 3.5];

export function SlideAndMultiply() {
  const ref = useRef<HTMLDivElement>(null);
  const [fKind, setFKind] = useState<ShapeKind>('box');
  const [gKind, setGKind] = useState<ShapeKind>('box');
  const [t, setT] = useState(-0.6);
  const [running, setRunning] = useState(false);

  useLoop(ref, running, (dt) => setT((v) => (v + dt * 0.9 > 3 ? -3 : v + dt * 0.9)));

  const f = useMemo(() => shape(fKind), [fKind]);
  const g = useMemo(() => shape(gKind), [gKind]);
  const taus = useMemo(() => linspace(RANGE[0] - 1.5, RANGE[1] + 1.5, 1601), []);
  const now = slideAt(f, g, t, taus);
  // The value at the current shift on a much finer grid, so jumps (the box) cost little accuracy.
  const fine = useMemo(() => linspace(RANGE[0] - 1.5, RANGE[1] + 1.5, 40001), []);
  const value = useMemo(() => slideAt(f, g, t, fine).integral, [f, g, t, fine]);
  const ts = useMemo(() => linspace(-3, 3, 241), []);
  const curve = useMemo(() => ts.map((s) => slideAt(f, g, s, taus).integral), [f, g, ts, taus]);
  const exact = closedFormConvolution(fKind, gKind) ?? closedFormConvolution(gKind, fKind);
  const area = (h: (x: number) => number) => slideAt(h, () => 1, 0, taus).integral;
  const areaF = area(f);
  const areaG = area(g);
  const areaConv = curve.reduce((s, v, i) => (i ? s + ((v + curve[i - 1]) / 2) * (ts[i] - ts[i - 1]) : 0), 0);

  const top = makeFrame(560, 190, RANGE, [-0.15, 1.25], { left: 34, bottom: 24 });
  let maxC = 0.2;
  for (const v of curve) maxC = Math.max(maxC, v);
  const bottom = makeFrame(560, 170, RANGE, [-0.05 * maxC, 1.15 * maxC], { left: 34, bottom: 24 });
  const traced = ts.filter((s) => s <= t);
  // The integration grid runs past the view; drop those points so the flipped g stays inside the chart.
  const inView = useMemo(() => taus.map((v) => (v < RANGE[0] || v > RANGE[1] ? NaN : v)), [taus]);

  // Product region as a filled path.
  let fill = '';
  for (let i = 0; i < taus.length; i++) fill += `${i ? 'L' : 'M'}${top.x(Math.max(RANGE[0], Math.min(RANGE[1], taus[i]))).toFixed(1)},${top.y(now.product[i]).toFixed(1)}`;
  fill += `L${top.x(RANGE[1])},${top.y(0)}L${top.x(RANGE[0])},${top.y(0)}Z`;

  let message: string;
  if (Math.abs(value) < 1e-4) message = `At t = ${fmt(t, 2)} the flipped amber copy of g does not overlap f at all, so the product is zero and so is (f ∗ g)(t). Slide it in.`;
  else if (fKind === 'spikes' || gKind === 'spikes')
    message = `Convolving with two narrow spikes lays down two copies of the other shape, one at each spike and scaled by its height: this is an echo. The output is (f ∗ g)(${fmt(t, 2)}) = ${fmt(value, 3)}.`;
  else if (fKind === 'box' && gKind === 'box')
    message = `The overlap of two unit boxes is a rectangle whose width grows linearly and then shrinks: the convolution is a triangle. Here the shaded area is ${fmt(value, 3)}, and the triangle formula gives ${fmt(exact ? exact(t) : NaN, 3)}.`;
  else if (fKind === 'gaussian' && gKind === 'gaussian')
    message = `Two Gaussians of width 0.25 convolve to a Gaussian of width 0.25·√2: widths add in quadrature, as variances of independent random errors do.`;
  else if (fKind === 'decay' || gKind === 'decay')
    message = `The decay is not symmetric, so flipping it matters: the output lags behind and trails off, the way a system with memory responds. Here (f ∗ g)(${fmt(t, 2)}) = ${fmt(value, 3)}.`;
  else message = `The shaded area under the product is (f ∗ g)(${fmt(t, 2)}) = ${fmt(value, 3)}. Convolution smooths: the result is smoother than either input.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <svg viewBox={`0 0 ${top.width} ${top.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="f, the flipped and shifted g, and their product shaded">
          <path d={fill} fill={INK.highlight} opacity={0.22} />
          <Axes frame={top} xLabel="τ" />
          <path d={functionPath(f, top, 900)} fill="none" stroke={INK.signal} strokeWidth={2.2} />
          <path d={linePath(inView, now.flipped, top)} fill="none" stroke={INK.approx} strokeWidth={2.2} />
          <line x1={top.x(t)} x2={top.x(t)} y1={top.top} y2={top.bottom} stroke={INK.highlight} strokeDasharray="3 4" strokeOpacity={0.6} />
          <text x={top.left + 6} y={top.top + 10} fontSize={11} fill={INK.signal}>
            f(τ)
          </text>
          <text x={top.left + 40} y={top.top + 10} fontSize={11} fill={INK.approx}>
            g(t − τ)
          </text>
          <text x={top.left + 100} y={top.top + 10} fontSize={11} fill={INK.highlight}>
            product
          </text>
        </svg>
        <svg viewBox={`0 0 ${bottom.width} ${bottom.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The convolution traced as t moves">
          <Axes frame={bottom} />
          {/* On the tick row, clear of the curves that run along zero. */}
          <text x={bottom.right} y={bottom.bottom + 13} fontSize={10} fill={INK.dim} textAnchor="end">
            t
          </text>
          <path d={linePath(ts, curve, bottom)} fill="none" stroke={INK.spectrum} strokeOpacity={0.25} strokeWidth={1.5} />
          {exact && <path d={functionPath(exact, bottom, 400)} fill="none" stroke={INK.exact} strokeWidth={1.3} strokeDasharray="5 4" />}
          <path d={linePath(traced, curve.slice(0, traced.length), bottom)} fill="none" stroke={INK.spectrum} strokeWidth={2.4} />
          <circle cx={bottom.x(t)} cy={bottom.y(value)} r={5} fill={INK.highlight} />
          <text x={bottom.left + 6} y={bottom.top + 10} fontSize={11} fill={INK.spectrum}>
            (f ∗ g)(t)
          </text>
          {exact && (
            <text x={bottom.left + 70} y={bottom.top + 10} fontSize={11} fill={INK.exact}>
              closed form
            </text>
          )}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(value, 3)} label={`(f ∗ g)(${fmt(t, 2)})`} />
          <DemoStat value={fmt(areaF * areaG, 3)} label={`area of f × area of g, ${fmt(areaF, 3)} × ${fmt(areaG, 3)}`} />
          <DemoStat value={fmt(areaConv, 3)} label="area of f ∗ g (they agree)" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">f</p>
            <OptionGroup aria-label="f" options={SHAPES} value={fKind} onValueChange={setFKind} />
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">g</p>
            <OptionGroup aria-label="g" options={SHAPES} value={gKind} onValueChange={setGKind} />
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[200px] flex-1" label="shift t" value={t} min={-3} max={3} step={0.01} displayValue={fmt(t, 2)} onValueChange={setT} />
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Slide'}</ActionButton>
        </div>
        <DemoNote>
          Products are integrated by the trapezoid rule: 40,001 points for the value at the current shift, 1,601 for the traced curve. The area of a convolution is the product of the areas, a quick check that the
          integration is right.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
