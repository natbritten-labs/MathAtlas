'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { SvgMathText } from '@/components/shared/MathText';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { exactProduct, magnitudeSpectrum, samplePulse, widths, type ShapeKind } from '@/lib/fourier/uncertainty';

/**
 * Squeeze a pulse and its spectrum spreads. Time is in milliseconds, so the spectrum can be read
 * in hertz and the pulse can be heard as the envelope of a 880 Hz tone: a long pulse is a clear
 * note, a short one a click with no definite pitch. σₜ and σ_ω are the standard deviations of
 * |f|² and |F|², measured from the samples.
 */

const SHAPES: { value: ShapeKind; label: string }[] = [
  { value: 'gaussian', label: 'Gaussian' },
  { value: 'hann', label: 'Raised cosine' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'exponential', label: 'Two-sided exponential' },
  { value: 'chirp', label: 'Chirped Gaussian' },
];
const T_VIEW = 60; // ms either side
const F_VIEW = 1500; // Hz either side
const CARRIER = 880;

function support(kind: ShapeKind, w: number) {
  return kind === 'exponential' ? 40 * w : kind === 'gaussian' || kind === 'chirp' ? 10 * w : 1.05 * w;
}

export function SqueezePulse() {
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  const [kind, setKind] = useState<ShapeKind>('gaussian');
  const [logW, setLogW] = useState(Math.log10(8));
  const [beta, setBeta] = useState(0.05);
  const w = 10 ** logW; // ms
  // Keep the chirp's phase step between samples small (β·w² ≤ 8), so the samples resolve it.
  const betaMax = Math.min(0.2, 8 / (w * w));
  const b = Math.min(beta, betaMax);

  const sampled = useMemo(() => samplePulse(kind, w, support(kind, w), 4001, b), [kind, w, b]);
  const res = useMemo(() => widths(sampled.re, kind === 'chirp' ? sampled.im : null, sampled.t0, sampled.dt), [sampled, kind]);
  const spec = useMemo(() => magnitudeSpectrum(sampled.re, kind === 'chirp' ? sampled.im : null, sampled.dt, 16384), [sampled, kind]);
  const exact = exactProduct(kind, b, w);

  // Time plot: |f| over ±T_VIEW ms.
  const tx: number[] = [];
  const ty: number[] = [];
  const stride = Math.max(1, Math.floor(sampled.re.length / 1200));
  for (let i = 0; i < sampled.re.length; i += stride) {
    const t = sampled.t0 + i * sampled.dt;
    if (t < -T_VIEW || t > T_VIEW) continue;
    tx.push(t);
    ty.push(Math.hypot(sampled.re[i], sampled.im[i]));
  }
  if (tx.length === 0 || tx[0] > -T_VIEW) {
    tx.unshift(-T_VIEW);
    ty.unshift(0);
  }
  if (tx[tx.length - 1] < T_VIEW) {
    tx.push(T_VIEW);
    ty.push(0);
  }
  const tf = makeFrame(270, 190, [-T_VIEW, T_VIEW], [0, 1.15], { left: 30, bottom: 24, right: 8 });

  // Spectrum plot in hertz, normalised to peak 1.
  const fx: number[] = [];
  const fy: number[] = [];
  let peak = 1e-300;
  for (let i = 0; i < spec.mags.length; i++) peak = Math.max(peak, spec.mags[i]);
  for (let i = 0; i < spec.omegas.length; i++) {
    const hz = (spec.omegas[i] / (2 * Math.PI)) * 1000;
    if (hz < -F_VIEW || hz > F_VIEW) continue;
    fx.push(hz);
    fy.push(spec.mags[i] / peak);
  }
  const ff = makeFrame(270, 190, [-F_VIEW, F_VIEW], [0, 1.15], { left: 30, bottom: 24, right: 8 });
  const sigmaHz = (res.sigmaW / (2 * Math.PI)) * 1000;
  const meanHz = (res.meanW / (2 * Math.PI)) * 1000;

  const play = () => {
    sound.play((ctx, out) => {
      const rate = ctx.sampleRate;
      const L = Math.min(support(kind, w), 400); // ms
      const n = Math.max(1, Math.round(((2 * L + 40) / 1000) * rate));
      const s = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const tms = (i / rate) * 1000 - L - 20;
        const k = Math.round((tms - sampled.t0) / sampled.dt);
        const env = k >= 0 && k < sampled.re.length ? sampled.re[k] : 0;
        const q = k >= 0 && k < sampled.im.length ? sampled.im[k] : 0;
        // Envelope times carrier; for the chirp, the complex envelope turns the carrier's phase.
        const ph = 2 * Math.PI * CARRIER * (tms / 1000);
        s[i] = 0.8 * (env * Math.cos(ph) - q * Math.sin(ph));
      }
      return playSamples(ctx, out, s, rate, { onEnded: sound.ended });
    });
  };

  let message: string;
  if (kind === 'gaussian')
    message = `σₜ = ${fmt(res.sigmaT, 2)} ms and σ_f = ${fmt(sigmaHz, 1)} Hz: the product σₜ·σ_ω is ${fmt(res.product, 4)}, the smallest any signal allows. ${w < 2 ? 'This short a pulse sounds like a click: its energy is spread over hundreds of hertz, so there is no definite pitch.' : w > 20 ? 'This long a pulse is a clear note: its spectrum is a narrow spike.' : 'Squeeze it and listen to the pitch dissolve.'}`;
  else if (kind === 'chirp')
    message = `The chirp has the same envelope as a Gaussian, but its frequency sweeps as it goes, so its spectrum is wider than the envelope needs: σₜ·σ_ω = ${fmt(res.product, 3)} = ½√(1 + β²σ⁴). Set β to 0 to recover the minimum.`;
  else
    message = `σₜ·σ_ω = ${fmt(res.product, 4)} for this shape at every width: squeezing changes σₜ and σ_ω in opposite proportion. Its corners or cusps cost extra spread in frequency, so it sits above the Gaussian’s 0.5.`;

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-4 sm:grid-cols-2">
        <svg viewBox={`0 0 ${tf.width} ${tf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The pulse envelope in time, with its width shaded">
          {Number.isFinite(res.sigmaT) && (
            <rect x={tf.x(Math.max(-T_VIEW, res.meanT - res.sigmaT))} y={tf.top} width={Math.max(0, tf.x(Math.min(T_VIEW, res.meanT + res.sigmaT)) - tf.x(Math.max(-T_VIEW, res.meanT - res.sigmaT)))} height={tf.bottom - tf.top} fill={INK.highlight} opacity={0.12} />
          )}
          <Axes frame={tf} xLabel="t (ms)" />
          <path d={linePath(tx, ty, tf)} fill="none" stroke={INK.signal} strokeWidth={2} />
          <text x={tf.left + 6} y={tf.top + 10} fontSize={10} fill={INK.highlight}>
            ±σₜ
          </text>
        </svg>
        <svg viewBox={`0 0 ${ff.width} ${ff.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The magnitude spectrum, with its width shaded">
          {Number.isFinite(sigmaHz) && (
            <rect x={ff.x(Math.max(-F_VIEW, meanHz - sigmaHz))} y={ff.top} width={Math.max(0, ff.x(Math.min(F_VIEW, meanHz + sigmaHz)) - ff.x(Math.max(-F_VIEW, meanHz - sigmaHz)))} height={ff.bottom - ff.top} fill={INK.highlight} opacity={0.12} />
          )}
          <Axes frame={ff} xLabel="f (Hz)" xTicks={[-1000, -500, 0, 500, 1000]} formatX={(v) => fmt(v, 0)} />
          <path d={linePath(fx, fy, ff)} fill="none" stroke={INK.spectrum} strokeWidth={2} />
          <text x={ff.left + 6} y={ff.top + 10} fontSize={10} fill={INK.highlight}>
            <SvgMathText>{'±σ_f'}</SvgMathText>
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(res.sigmaT, 2)} ms`} label="σₜ, spread in time" />
          <DemoStat value={`${fmt(sigmaHz, 1)} Hz`} label="σ_f = σ_ω/2π, spread in frequency" />
          <DemoStat value={fmt(res.product, 4)} label="σₜ·σ_ω, measured" tone={kind === 'gaussian' ? 'emerald' : undefined} />
          <DemoStat value={fmt(exact, 4)} label="σₜ·σ_ω, exact for this shape" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Pulse shape" options={SHAPES} value={kind} onValueChange={setKind} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="width" value={logW} min={-0.3} max={1.6} step={0.01} displayValue={`${fmt(w, 1)} ms`} onValueChange={setLogW} />
          {kind === 'chirp' && <LabeledSlider label="chirp rate β" value={b} min={0} max={betaMax} step={betaMax / 40} displayValue={`${fmt(b, 3)} rad/ms²`} onValueChange={setBeta} />}
        </div>
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play as a tone burst" />
        <DemoNote>
          The pulse is sampled at 4,001 points and treated as the piecewise-linear curve through them, for which σₜ and σ<sub>ω</sub> (from ∫|f′|²) are exact sums. The
          spectrum is a zero-padded FFT, shown with its peak scaled to 1. Played, the pulse is the envelope of an {CARRIER} Hz tone, which moves the spectrum to
          ±{CARRIER} Hz without changing its width.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
