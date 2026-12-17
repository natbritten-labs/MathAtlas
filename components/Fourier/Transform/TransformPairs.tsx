'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { closedForm, linspace, maxDeviation, numericTransform, pulse, pulseSupport, type PulseKind } from '@/lib/fourier/transform';

/**
 * Transform pairs computed numerically and laid over their closed forms. The width slider shows
 * the reciprocal spreading: narrow in time is wide in frequency.
 */

const PAIRS: { value: PulseKind; label: string; formula: string }[] = [
  { value: 'box', label: 'Box ↔ sinc', formula: 'box of half-width a  ↔  2 sin(aω)/ω' },
  { value: 'gaussian', label: 'Gaussian ↔ Gaussian', formula: 'e^(−t²/2σ²)  ↔  σ√(2π) e^(−σ²ω²/2)' },
  { value: 'exponential', label: 'Exponential ↔ Lorentzian', formula: 'e^(−|t|/τ)  ↔  2τ/(1 + τ²ω²)' },
  { value: 'triangle', label: 'Triangle ↔ sinc²', formula: 'triangle of half-width a  ↔  a·(sin(aω/2)/(aω/2))²' },
  { value: 'one-sided', label: 'One-sided decay ↔ 1/(1 + iωτ)', formula: 'e^(−t/τ) for t > 0  ↔  τ/(1 + iτω)' },
];
const OMEGA_MAX = 12;
const T_MAX = 6;

export function TransformPairs() {
  const [kind, setKind] = useState<PulseKind>('gaussian');
  const [w, setW] = useState(1);
  const f = useMemo(() => pulse(kind, w), [kind, w]);
  const F = useMemo(() => closedForm(kind, w), [kind, w]);
  const omegas = useMemo(() => linspace(-OMEGA_MAX, OMEGA_MAX, 241), []);
  const numeric = useMemo(() => {
    const L = Math.min(pulseSupport(kind, w), 400);
    return numericTransform(f, omegas, kind === 'one-sided' ? 0 : -L, L, 6000);
  }, [f, kind, w, omegas]);
  const exact = useMemo(() => Array.from(omegas, F), [omegas, F]);
  const err = maxDeviation(numeric, exact);
  const pair = PAIRS.find((p) => p.value === kind)!;
  const F0 = F(0).re;

  const tf = makeFrame(270, 200, [-T_MAX, T_MAX], [-0.15, 1.2], { left: 30, bottom: 24, right: 8 });
  const lo = kind === 'box' ? -0.3 * F0 : kind === 'one-sided' ? -0.6 * F0 : -0.08 * F0;
  const wf = makeFrame(270, 200, [-OMEGA_MAX, OMEGA_MAX], [lo, 1.12 * F0], { left: 34, bottom: 24, right: 8 });

  // Where the transform first falls to half its peak: a frequency width.
  let halfWidth = NaN;
  for (let i = 0; i < 4000; i++) {
    const om = (i * 60) / 4000 / Math.max(0.05, w);
    if (Math.hypot(F(om).re, F(om).im) < F0 / 2) {
      halfWidth = om;
      break;
    }
  }

  let message: string;
  if (kind === 'box')
    message = `A box of half-width ${fmt(w, 2)} transforms to a sinc whose first zero is at ω = π/${fmt(w, 2)} = ${fmt(Math.PI / w, 2)}. The jumps at the edges need high frequencies, so the sinc’s ripples fall off only like 1/ω.`;
  else if (kind === 'gaussian')
    message = `The Gaussian is the one shape that keeps its form: width σ = ${fmt(w, 2)} in time becomes width 1/σ = ${fmt(1 / w, 2)} in frequency. Squeeze one and the other spreads by the same factor.`;
  else if (kind === 'exponential')
    message = `The sharp peak of e^(−|t|/τ) at t = 0 needs high frequencies, so its transform, a Lorentzian, has heavy tails falling like 1/ω². This is the shape of a spectral line from a decaying oscillation.`;
  else if (kind === 'triangle')
    message = `A triangle is a box convolved with itself, so its transform is the sinc squared, falling like 1/ω²: one fewer jump, one more power of decay.`;
  else
    message = `A pulse that is not symmetric has a complex transform. The real part (blue) is a Lorentzian, the imaginary part (amber) is odd. Together they are τ/(1 + iτω): the response of a simple RC circuit.`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <svg viewBox={`0 0 ${tf.width} ${tf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The pulse in time">
          <Axes frame={tf} xLabel="t" />
          <path d={functionPath(f, tf, 900)} fill="none" stroke={INK.signal} strokeWidth={2.2} />
          <text x={tf.left + 6} y={tf.top + 10} fontSize={11} fill={INK.signal}>
            f(t)
          </text>
        </svg>
        <svg viewBox={`0 0 ${wf.width} ${wf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The numerical transform over the closed form">
          <Axes frame={wf} formatY={(v) => fmt(v, Math.abs(v) < 10 ? 1 : 0)} />
          {/* On the tick row, past the last tick, where the transform's tail cannot cover it. */}
          <text x={wf.right} y={wf.bottom + 13} fontSize={10} fill={INK.dim} textAnchor="end">
            ω
          </text>
          <path d={linePath(omegas, numeric.map((z) => z.re), wf)} fill="none" stroke={INK.spectrum} strokeWidth={3} strokeOpacity={0.75} />
          {kind === 'one-sided' && <path d={linePath(omegas, numeric.map((z) => z.im), wf)} fill="none" stroke={INK.approx} strokeWidth={3} strokeOpacity={0.75} />}
          <path d={linePath(omegas, exact.map((z) => z.re), wf)} fill="none" stroke={INK.exact} strokeWidth={1.4} strokeDasharray="5 4" />
          {kind === 'one-sided' && <path d={linePath(omegas, exact.map((z) => z.im), wf)} fill="none" stroke={INK.exact} strokeWidth={1.4} strokeDasharray="5 4" />}
          <text x={wf.left + 6} y={wf.top + 10} fontSize={11} fill={INK.spectrum}>
            F(ω) computed
          </text>
          <text x={wf.left + 6} y={wf.top + 24} fontSize={11} fill={INK.exact}>
            closed form
          </text>
        </svg>
      </div>
      <DemoControls>
        <p className="text-center font-serif text-sm text-foreground">
          <MathText>{pair.formula}</MathText>
        </p>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(F0, 3)} label="F(0), the area under f" />
          <DemoStat value={fmt(halfWidth, 2)} label="ω where |F| falls to half" />
          <DemoStat value={err.toExponential(1)} label="largest gap, computed vs closed form" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Transform pair" options={PAIRS} value={kind} onValueChange={setKind} />
        <LabeledSlider label="width in time (a, σ or τ)" value={w} min={0.2} max={3} step={0.05} displayValue={fmt(w, 2)} onValueChange={setW} />
        <DemoNote>
          The computed curve is F(ω) = ∫ f(t)e<sup>−iωt</sup> dt by the trapezoid rule on 6,000 intervals covering the pulse, evaluated at 241 frequencies. It is drawn
          thick so the dashed closed form shows on top. Jumps (the box, the start of the one-sided decay) limit the accuracy to about the step size.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
