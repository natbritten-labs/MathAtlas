'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { closedForm, linspace, maxDeviation, numericTransform, predictedTransform, pulse, transformed, type PropertyKind, type PulseKind } from '@/lib/fourier/transform';

/**
 * The rules that make transforms easy to use. Change the pulse (shift it, modulate it by a
 * cosine, squeeze it), transform the result numerically, and compare with what the rule
 * predicts from the original transform alone.
 */

const RULES: { value: PropertyKind; label: string }[] = [
  { value: 'shift', label: 'Shift f(t − t₀)' },
  { value: 'modulation', label: 'Modulate f(t)·cos ω₀t' },
  { value: 'scaling', label: 'Scale f(at)' },
];
const BASES: { value: PulseKind; label: string }[] = [
  { value: 'gaussian', label: 'Gaussian' },
  { value: 'triangle', label: 'Triangle' },
];
const OMEGA_MAX = 16;
const T_MAX = 5;

export function TransformRules() {
  const [rule, setRule] = useState<PropertyKind>('shift');
  const [base, setBase] = useState<PulseKind>('gaussian');
  const [shift, setShift] = useState(1.5);
  const [w0, setW0] = useState(6);
  const [scale, setScale] = useState(2);
  const p = rule === 'shift' ? shift : rule === 'modulation' ? w0 : scale;
  const width = base === 'gaussian' ? 0.6 : 1;

  const f = useMemo(() => pulse(base, width), [base, width]);
  const F = useMemo(() => closedForm(base, width), [base, width]);
  const g = useMemo(() => transformed(f, rule, p), [f, rule, p]);
  const omegas = useMemo(() => linspace(-OMEGA_MAX, OMEGA_MAX, 321), []);
  const numeric = useMemo(() => numericTransform(g, omegas, -12, 12, 8000), [g, omegas]);
  const predicted = useMemo(() => Array.from(omegas, predictedTransform(F, rule, p)), [omegas, F, rule, p]);
  const err = maxDeviation(numeric, predicted);
  const F0 = F(0).re;
  const peak = Math.max(F0, ...numeric.map((z) => Math.hypot(z.re, z.im)));

  const tf = makeFrame(560, 150, [-T_MAX, T_MAX], [-1.15, 1.2], { left: 34, bottom: 24 });
  const wf = makeFrame(560, 220, [-OMEGA_MAX, OMEGA_MAX], [-1.1 * peak, 1.1 * peak], { left: 40, bottom: 24 });
  const mags = numeric.map((z) => Math.hypot(z.re, z.im));

  let message: string;
  if (rule === 'shift')
    message = `Delaying by t₀ = ${fmt(shift, 2)} multiplies F(ω) by e^(−iωt₀). The magnitude (white) does not move at all; only the phase turns, faster at higher ω, so the real (blue) and imaginary (amber) parts oscillate under it.`;
  else if (rule === 'modulation')
    message = `Multiplying by cos(${fmt(w0, 1)}t) splits the spectrum into two half-height copies centred at ±${fmt(w0, 1)}. This is how AM radio moves a voice up to a carrier frequency.${w0 < 3 ? ' At low ω₀ the copies overlap and add.' : ''}`;
  else
    message =
      scale > 1
        ? `f(${fmt(scale, 2)}t) is ${fmt(scale, 2)} times narrower, so its transform F(ω/${fmt(scale, 2)})/${fmt(scale, 2)} is that much wider and lower. Playing a recording faster raises every frequency by the same factor.`
        : scale < 1
          ? `f(${fmt(scale, 2)}t) is stretched, so its transform squeezes and grows taller. The area under F stays 2π·f(0), so a narrower peak must be taller.`
          : 'At a = 1 nothing changes.';

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${tf.width} ${tf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The original pulse and the changed one">
          <Axes frame={tf} xLabel="t" />
          <path d={functionPath(f, tf, 600)} fill="none" stroke={INK.signal} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="4 4" />
          <path d={functionPath(g, tf, 1200)} fill="none" stroke={INK.signal} strokeWidth={2.2} />
        </svg>
        <svg viewBox={`0 0 ${wf.width} ${wf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The transform of the changed pulse, computed and predicted">
          <Axes frame={wf} xLabel="ω" formatY={(v) => fmt(v, 1)} />
          <path d={functionPath((om) => F(om).re, wf, 600)} fill="none" stroke={INK.muted} strokeWidth={1} strokeDasharray="2 4" />
          <path d={linePath(omegas, mags, wf)} fill="none" stroke={INK.text} strokeWidth={1.5} />
          <path d={linePath(omegas, numeric.map((z) => z.re), wf)} fill="none" stroke={INK.spectrum} strokeWidth={3} strokeOpacity={0.7} />
          <path d={linePath(omegas, numeric.map((z) => z.im), wf)} fill="none" stroke={INK.approx} strokeWidth={3} strokeOpacity={0.7} />
          <path d={linePath(omegas, predicted.map((z) => z.re), wf)} fill="none" stroke={INK.exact} strokeWidth={1.2} strokeDasharray="5 4" />
          <path d={linePath(omegas, predicted.map((z) => z.im), wf)} fill="none" stroke={INK.exact} strokeWidth={1.2} strokeDasharray="5 4" />
          <text x={wf.left + 6} y={wf.top + 10} fontSize={10} fill={INK.spectrum}>
            Re
          </text>
          <text x={wf.left + 26} y={wf.top + 10} fontSize={10} fill={INK.approx}>
            Im
          </text>
          <text x={wf.left + 46} y={wf.top + 10} fontSize={10} fill={INK.text}>
            |G|
          </text>
          <text x={wf.left + 72} y={wf.top + 10} fontSize={10} fill={INK.exact}>
            rule’s prediction
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(Math.max(...mags), 3)} label="peak of |G(ω)|" />
          <DemoStat value={err.toExponential(1)} label="largest gap, computed vs predicted" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Rule" options={RULES} value={rule} onValueChange={setRule} />
        <div className="grid gap-3 sm:grid-cols-2">
          {rule === 'shift' && <LabeledSlider label="shift t₀" value={shift} min={-3} max={3} step={0.05} displayValue={fmt(shift, 2)} onValueChange={setShift} />}
          {rule === 'modulation' && <LabeledSlider label="carrier ω₀" value={w0} min={0} max={12} step={0.1} displayValue={fmt(w0, 1)} onValueChange={setW0} />}
          {rule === 'scaling' && <LabeledSlider label="scale a" value={scale} min={0.25} max={4} step={0.05} displayValue={fmt(scale, 2)} onValueChange={setScale} />}
          <OptionGroup aria-label="Pulse" options={BASES} value={base} onValueChange={setBase} />
        </div>
        <DemoNote>
          The changed pulse g is transformed numerically (trapezoid rule on [−12, 12], 8,000 intervals). The prediction uses only the closed form F of the
          original pulse and the rule. The dotted grey curve is the original F(ω).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
