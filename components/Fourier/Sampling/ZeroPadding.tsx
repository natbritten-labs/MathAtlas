'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { paddedSpectrum, spectralPeaks } from '@/lib/fourier/sampling';

/**
 * Zero-padding against a longer recording. Two tones a few hertz apart, recorded for L samples
 * at 1 kHz and Hann-windowed. Padding with zeros samples the same smooth spectrum more finely
 * (more dots on the same curve); only a longer recording narrows the peaks enough to split them.
 */

const RATE = 1000;
const F1 = 100;
const VIEW: [number, number] = [60, 160];
const PADS = [
  { value: 1, label: 'no padding' },
  { value: 4, label: '× 4' },
  { value: 16, label: '× 16' },
  { value: 64, label: '× 64' },
];

export function ZeroPadding() {
  const [gap, setGap] = useState(5);
  const [lenPow, setLenPow] = useState(6);
  const [pad, setPad] = useState(1);
  const L = 2 ** lenPow;
  const n = Math.min(65536, L * pad);

  const signal = useMemo(() => (t: number) => Math.sin(2 * Math.PI * F1 * t) + Math.sin(2 * Math.PI * (F1 + gap) * t + 0.7), [gap]);
  const spec = useMemo(() => paddedSpectrum(signal, RATE, L, n), [signal, L, n]);
  const peaks = spectralPeaks(spec.freqs, spec.mags, 0.5).filter((p) => p >= VIEW[0] && p <= VIEW[1]);

  // Only the bins inside the view.
  const inView: number[] = [];
  for (let k = 0; k < spec.freqs.length; k++) if (spec.freqs[k] >= VIEW[0] - 1 && spec.freqs[k] <= VIEW[1] + 1) inView.push(k);
  const fx = inView.map((k) => spec.freqs[k]);
  const fy = inView.map((k) => spec.mags[k]);
  const top = Math.max(1.1, ...fy) * 1.08;
  const frame = makeFrame(560, 228, VIEW, [0, top], { left: 34, right: 14, bottom: 34 });

  // The record itself, then the zeros.
  const tFrame = makeFrame(560, 90, [0, n], [-2.2, 2.2], { left: 34, bottom: 18 });
  const shown = Math.min(n, 4096);
  const step = n / shown;
  const tx = Float64Array.from({ length: shown }, (_, i) => i * step);
  const ty = tx.map((i) => (i < L ? signal(i / RATE) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (L - 1))) : 0));

  const binHz = RATE / n;
  const resolution = (2 * RATE) / L; // Hann main-lobe half-width ≈ 2 bins of the unpadded record
  // Two peaks only count as resolving the tones if each sits close to a real tone; a recording
  // shorter than the beat between them can show two bumps in the wrong places.
  const near = (p: number) => Math.min(Math.abs(p - F1), Math.abs(p - F1 - gap)) <= Math.max(0.5, gap / 5);
  const split = peaks.length === 2 && peaks.every(near) && Math.abs(peaks[0] - peaks[1]) > gap / 2;
  const misplaced = peaks.length >= 2 && !split;
  let message: string;
  if (split) message = `${fmt(L / RATE, 3)} s of recording is long enough: the peaks have split, at ${peaks.map((p) => fmt(p, 1)).join(' and ')} Hz. The tones are really at ${F1} and ${F1 + gap} Hz.`;
  else if (misplaced)
    message = `There are two bumps, but at ${peaks.map((p) => fmt(p, 1)).join(' and ')} Hz, not at ${F1} and ${F1 + gap}. The recording is shorter than one beat between the tones, so the shape depends on their relative phase: these bumps are an artefact, not resolution. Record for longer.`;
  else if (pad > 1)
    message = `Padding ×${pad} puts the dots ${fmt(binHz, 2)} Hz apart, but they trace the same single hump: zeros add no information. The tones are ${gap} Hz apart and the hump is about ${fmt(2 * resolution, 0)} Hz wide. Record for longer.`;
  else
    message = `With ${L} samples the dots are ${fmt(binHz, 2)} Hz apart and the two tones, ${gap} Hz apart, make one hump. Try padding with zeros first, then a longer recording.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${frame.width} ${frame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The magnitude spectrum near the two tones, with one dot per DFT bin">
          <Axes frame={frame} />
          <text x={frame.right} y={frame.bottom + 27} fontSize={10} fill={INK.dim} textAnchor="end">
            frequency (Hz)
          </text>
          {[F1, F1 + gap].map((f0) => (
            <line key={f0} x1={frame.x(f0)} x2={frame.x(f0)} y1={frame.top} y2={frame.bottom} stroke={INK.exact} strokeDasharray="3 4" strokeOpacity={0.7} />
          ))}
          <path d={linePath(fx, fy, frame)} fill="none" stroke={INK.spectrum} strokeWidth={1.8} />
          {fx.length <= 400 && fx.map((f0, i) => <circle key={i} cx={frame.x(f0)} cy={frame.y(fy[i])} r={2.6} fill={INK.spectrum} />)}
          {peaks.map((p) => (
            <circle key={p} cx={frame.x(p)} cy={frame.y(spec.mags[Math.round(p / binHz)] ?? 0)} r={5} fill="none" stroke={INK.highlight} strokeWidth={1.8} />
          ))}
        </svg>
        <svg viewBox={`0 0 ${tFrame.width} ${tFrame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The windowed recording followed by the padding zeros">
          <rect x={tFrame.x(L)} y={tFrame.top} width={Math.max(0, tFrame.right - tFrame.x(L))} height={tFrame.bottom - tFrame.top} fill={INK.muted} opacity={0.08} />
          <path d={linePath(tx, ty, tFrame)} fill="none" stroke={INK.signal} strokeWidth={1} />
          <text x={tFrame.left + 4} y={tFrame.top + 10} fontSize={10} fill={INK.signal}>
            recording ({L} samples)
          </text>
          {pad > 1 && (
            <text x={tFrame.right - 4} y={tFrame.top + 10} fontSize={10} fill={INK.dim} textAnchor="end">
              zeros ({n - L})
            </text>
          )}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(L / RATE, 3)} s`} label="recording length" />
          <DemoStat value={`${fmt(binHz, 2)} Hz`} label="spacing of the dots" />
          <DemoStat value={`${fmt(resolution, 1)} Hz`} label="real resolution, about 2 ÷ length" />
          <DemoStat value={split ? 'yes' : 'no'} label="tones resolved" tone={split ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={split ? 'emerald' : undefined}>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="recording length" value={lenPow} min={5} max={12} displayValue={`${L} samples`} onValueChange={setLenPow} />
          <LabeledSlider label="gap between the tones" value={gap} min={1} max={30} displayValue={`${gap} Hz`} onValueChange={setGap} />
        </div>
        <OptionGroup aria-label="Zero-padding" options={PADS} value={pad} onValueChange={setPad} />
        <DemoNote>
          Two equal sines at {F1} and {F1 + gap} Hz (green dashes), sampled at {RATE} Hz and tapered with a Hann window. Each blue dot is one bin of the DFT of the
          padded record. Peaks count if they reach half the tallest, and the tones count as resolved only if the two peaks sit near them. Padding is capped at 65,536 points.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
