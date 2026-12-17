'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, makeFrame } from '@/components/Fourier/shared/plot';
import { closedForm, maxDeviation, pulse, pulseSupport, scaledSeriesCoefficients, type PulseKind } from '@/lib/fourier/transform';

/**
 * From series to transform. A pulse repeated with period T has Fourier coefficients cₙ at the
 * frequencies ωₙ = 2πn/T. Scaled by T they land exactly on the curve F(ω), the Fourier transform
 * of a single pulse, and as T grows they crowd together until the sum over n becomes an
 * integral over ω. The coefficients are integrated numerically from the periodic signal; the
 * curve is the closed form.
 */

const KINDS: { value: PulseKind; label: string }[] = [
  { value: 'box', label: 'Box' },
  { value: 'gaussian', label: 'Gaussian' },
  { value: 'exponential', label: 'Two-sided exponential' },
];
const W = 1;
const OMEGA_MAX = 4 * Math.PI;
const T_VIEW = 14;

export function SeriesToTransform() {
  const [kind, setKind] = useState<PulseKind>('box');
  const [period, setPeriod] = useState(5);

  const f = useMemo(() => pulse(kind, W), [kind]);
  const F = useMemo(() => closedForm(kind, W), [kind]);
  const support = pulseSupport(kind, W);
  const nMax = Math.max(1, Math.floor((OMEGA_MAX * period) / (2 * Math.PI)));
  const series = useMemo(() => scaledSeriesCoefficients(f, period, nMax, support, 2048), [f, period, nMax, support]);
  const err = maxDeviation(
    series.coeffs,
    series.omegas.map((om) => F(om)),
  );

  // The periodic signal: sum of copies.
  const reach = Math.ceil((T_VIEW + support) / period) + 1;
  const periodic = (t: number) => {
    let s = 0;
    for (let k = -reach; k <= reach; k++) s += f(t - k * period);
    return s;
  };
  let peak = 1;
  for (let i = 0; i <= 200; i++) peak = Math.max(peak, periodic(-period / 2 + (period * i) / 200));
  const top = 1.2 * peak;
  // Room below the zero line for the 'one period' bar and its label.
  const tf = makeFrame(560, 160, [-T_VIEW, T_VIEW], [-0.38, top], { left: 34, bottom: 24 });
  const F0 = F(0).re;
  const wf = makeFrame(560, 230, [-OMEGA_MAX, OMEGA_MAX], [kind === 'box' ? -0.5 * F0 : -0.1 * F0, 1.15 * F0], { left: 40, bottom: 26 });
  const spacing = (2 * Math.PI) / period;

  let message: string;
  if (kind === 'box' && period < 2 * W)
    message = `The period ${fmt(period, 1)} is shorter than the box (width 2), so the copies overlap and add. The coefficients still land on the curve: T·cₙ = F(2πn/T) for every period, overlap or not.`;
  else if (period < 8)
    message = `With period ${fmt(period, 1)} the coefficients sit ${fmt(spacing, 2)} apart in ω. Scaled by T, every one lands on the green curve, the Fourier transform of a single pulse. Stretch the period.`;
  else
    message = `At period ${fmt(period, 1)} the dots are only ${fmt(spacing, 2)} apart: ${series.ns.length} of them on screen, tracing the curve. As T → ∞ the pulses separate completely, the dots fill in, and the sum over harmonics becomes the integral F(ω) = ∫f(t)e^(−iωt)dt.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${tf.width} ${tf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The pulse repeated with period T">
          <Axes frame={tf} xLabel="t" />
          <path d={functionPath(periodic, tf, 1400)} fill="none" stroke={INK.signal} strokeWidth={2} />
          <line x1={tf.x(-period / 2)} x2={tf.x(period / 2)} y1={tf.bottom - 6} y2={tf.bottom - 6} stroke={INK.highlight} strokeWidth={2} />
          <text x={tf.x(0)} y={tf.bottom - 10} fontSize={10} fill={INK.highlight} textAnchor="middle">
            one period
          </text>
        </svg>
        <svg viewBox={`0 0 ${wf.width} ${wf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="T times the Fourier coefficients as stems at frequencies 2πn/T, on the closed-form transform">
          <Axes frame={wf} xLabel="ω" formatX={(v) => fmt(v, 0)} />
          <path d={functionPath((om) => F(om).re, wf, 800)} fill="none" stroke={INK.exact} strokeWidth={2} strokeDasharray="6 4" />
          {series.ns.map((n, i) => {
            const om = series.omegas[i];
            const v = series.coeffs[i].re;
            return (
              <g key={n}>
                <line x1={wf.x(om)} x2={wf.x(om)} y1={wf.y(0)} y2={wf.y(v)} stroke={INK.spectrum} strokeOpacity={0.6} />
                <circle cx={wf.x(om)} cy={wf.y(v)} r={period > 20 ? 2 : 3} fill={INK.spectrum} />
              </g>
            );
          })}
          <text x={wf.right - 4} y={wf.top + 12} fontSize={11} fill={INK.exact} textAnchor="end">
            F(ω), closed form
          </text>
          <text x={wf.right - 4} y={wf.top + 26} fontSize={11} fill={INK.spectrum} textAnchor="end">
            T·cₙ at ω = 2πn/T
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(period, 1)} label="period T" />
          <DemoStat value={fmt(spacing, 3)} label="spacing 2π/T between harmonics" />
          <DemoStat value={series.ns.length} label="coefficients on screen" />
          <DemoStat value={err.toExponential(1)} label="largest |T·cₙ − F(ωₙ)|" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Pulse" options={KINDS} value={kind} onValueChange={setKind} />
        <LabeledSlider label="period T" value={period} min={1} max={40} step={0.5} displayValue={fmt(period, 1)} onValueChange={setPeriod} />
        <DemoNote>
          Each coefficient cₙ = (1/T)∫ f(t)e<sup>−2πint/T</sup> dt is integrated numerically over one period of the repeated signal (2,048 points). The green curve is
          the closed form of the transform of one pulse. All three pulses are even, so their coefficients are real.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
