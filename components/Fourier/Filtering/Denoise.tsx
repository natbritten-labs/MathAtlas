'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { blockSpectrum, filterByGain, snrDb, spectralGate } from '@/lib/fourier/filter';
import { applyKernel, kernel } from '@/lib/fourier/convolution';
import { synthesize } from '@/lib/fourier/signals';
import { gaussianRandom, seededRandom } from '@/lib/fourier/random';
import { LogSpectrum, logBins } from './LogSpectrum';

/**
 * Denoising a chord buried in white noise. White noise spreads its energy evenly over every
 * frequency; the chord packs its energy into a few peaks. A moving average and a low-pass cut
 * the high frequencies where the chord has little; spectral gating keeps only the bins that
 * stand well above the noise floor. The signal-to-noise ratio is measured against the clean
 * chord.
 */

const RATE = 16000;
const LENGTH = 24576; // about 1.5 s
type Method = 'none' | 'average' | 'lowpass' | 'gate';
type Hear = 'clean' | 'noisy' | 'cleaned';
const METHODS: { value: Method; label: string }[] = [
  { value: 'none', label: 'No filter' },
  { value: 'average', label: 'Moving average' },
  { value: 'lowpass', label: 'Low-pass' },
  { value: 'gate', label: 'Spectral gate' },
];

export function Denoise() {
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  const [noise, setNoise] = useState(0.3);
  const [method, setMethod] = useState<Method>('gate');
  const [param, setParam] = useState(0.5);
  const [hear, setHear] = useState<Hear>('cleaned');

  const clean = useMemo(() => synthesize('chord', LENGTH, RATE), []);
  const white = useMemo(() => {
    const g = gaussianRandom(seededRandom(31));
    return Float64Array.from({ length: LENGTH }, () => g());
  }, []);
  const noisy = useMemo(() => clean.map((v, i) => v + noise * white[i]), [clean, white, noise]);

  // The one slider means something different for each method; map 0–1 onto its range.
  const width = Math.round(2 + param * 30);
  const cutoff = 300 * 2 ** (param * 4);
  const factor = 1 + param * 15;
  const cleaned = useMemo(() => {
    if (method === 'average') return applyKernel(noisy, kernel('box', width));
    if (method === 'lowpass') return filterByGain(noisy, RATE, (f) => (f <= cutoff ? 1 : 0));
    if (method === 'gate') return spectralGate(noisy, factor).out;
    return noisy;
  }, [method, noisy, width, cutoff, factor]);
  const before = snrDb(clean, noisy);
  const after = snrDb(clean, cleaned);

  const specNoisy = useMemo(() => {
    const s = blockSpectrum(noisy, RATE, 4096);
    return logBins(s.freqs, s.mags, 50, 8000);
  }, [noisy]);
  const specClean = useMemo(() => {
    const s = blockSpectrum(cleaned, RATE, 4096);
    return logBins(s.freqs, s.mags, 50, 8000);
  }, [cleaned]);

  // 30 ms of waveform from the middle.
  const start = 8000;
  const span = Math.round(RATE * 0.03);
  const idx = Array.from({ length: span }, (_, i) => start + i);
  const ms = idx.map((i) => ((i - start) / RATE) * 1000);
  const tf = makeFrame(560, 170, [0, 30], [-1.8, 1.8], { left: 34, bottom: 22 });

  const play = () => sound.play((ctx, out) => playSamples(ctx, out, (hear === 'clean' ? clean : hear === 'noisy' ? noisy : cleaned).map((v) => v * 0.7), RATE, { onEnded: sound.ended }));

  // With no noise the noisy signal is the clean one, so its SNR is infinite and an improvement is undefined.
  const gain = Number.isFinite(before) ? after - before : NaN;
  const dB = (v: number) => (v === Infinity ? '∞' : fmt(v, 1));
  const paramLabel = method === 'average' ? `${width} samples` : method === 'lowpass' ? `${fmt(cutoff, 0)} Hz` : method === 'gate' ? `${fmt(factor, 1)} × the noise floor` : '—';
  let message: string;
  if (noise === 0)
    message = `No noise at all, so the signal-to-noise ratio is infinite${method === 'none' ? '' : `, and filtering can only distort the chord: ${dB(after)} dB after`}. Add some noise.`;
  else if (method === 'none') message = `White noise spreads its energy evenly across every frequency (the flat floor in the spectrum), while the chord puts its energy into a few peaks. The signal-to-noise ratio is ${fmt(before, 1)} dB. Pick a filter.`;
  else if (method === 'average')
    message = `A moving average over ${width} samples is a crude low-pass: its spectrum is a sinc, so it lets some high noise back through its sidelobes and also dents the chord’s upper harmonics. SNR ${fmt(before, 1)} → ${fmt(after, 1)} dB.`;
  else if (method === 'lowpass')
    message = `Cutting everything above ${fmt(cutoff, 0)} Hz removes the noise there, ${cutoff < 1600 ? 'but the cut is now taking the chord’s own upper harmonics too' : 'and the chord has little energy up there'}. Noise inside the pass band stays. SNR ${fmt(before, 1)} → ${fmt(after, 1)} dB (${gain >= 0 ? '+' : ''}${fmt(gain, 1)}).`;
  else
    message = `Spectral gating keeps only frequency bins louder than ${fmt(factor, 1)} times the median (the noise floor), so the chord’s peaks survive and the noise between them goes. SNR ${fmt(before, 1)} → ${fmt(after, 1)} dB (${gain >= 0 ? '+' : ''}${fmt(gain, 1)}). ${factor > 12 ? 'Set too high, it starts deleting the quieter harmonics.' : factor < 3 ? 'Set too low, plenty of noise bins still pass.' : ''}`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <svg viewBox={`0 0 ${tf.width} ${tf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="30 ms of the clean, noisy and cleaned signals">
          <Axes frame={tf} xLabel="ms" yTicks={[-1, 0, 1]} />
          <path d={linePath(ms, idx.map((i) => noisy[i]), tf)} fill="none" stroke={INK.error} strokeWidth={1} strokeOpacity={0.5} />
          <path d={linePath(ms, idx.map((i) => clean[i]), tf)} fill="none" stroke={INK.signal} strokeWidth={2.4} strokeOpacity={0.6} />
          <path d={linePath(ms, idx.map((i) => cleaned[i]), tf)} fill="none" stroke={INK.approx} strokeWidth={1.5} />
          <text x={tf.left + 6} y={tf.top + 10} fontSize={10} fill={INK.signal}>
            clean
          </text>
          <text x={tf.left + 42} y={tf.top + 10} fontSize={10} fill={INK.error}>
            noisy
          </text>
          <text x={tf.left + 80} y={tf.top + 10} fontSize={10} fill={INK.approx}>
            cleaned
          </text>
        </svg>
        <LabeledSpectrum noisy={specNoisy} cleaned={specClean} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${dB(before)} dB`} label="SNR with noise" />
          <DemoStat value={`${dB(after)} dB`} label="SNR after filtering" tone={gain > 0.5 ? 'emerald' : gain < -0.5 ? 'rose' : undefined} />
          <DemoStat value={Number.isFinite(gain) ? `${gain >= 0 ? '+' : ''}${fmt(gain, 1)} dB` : '—'} label="improvement" tone={gain > 0.5 ? 'emerald' : gain < -0.5 ? 'rose' : undefined} />
        </div>
        <DemoCallout tone={gain < -0.5 ? 'rose' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Method" options={METHODS} value={method} onValueChange={setMethod} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="noise level" value={noise} min={0} max={1} step={0.01} displayValue={fmt(noise, 2)} onValueChange={setNoise} tone="rose" />
          <LabeledSlider label="filter setting" value={param} min={0} max={1} step={0.01} displayValue={paramLabel} onValueChange={setParam} disabled={method === 'none'} tone="amber" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="What to hear"
            options={[
              { value: 'clean', label: 'Clean' },
              { value: 'noisy', label: 'Noisy' },
              { value: 'cleaned', label: 'Cleaned' },
            ]}
            value={hear}
            onValueChange={(v) => {
              sound.stop();
              setHear(v);
            }}
          />
          <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} />
        </div>
        <DemoNote>
          The noise is seeded Gaussian white noise, the same on every visit. SNR is 10·log₁₀ of the clean signal’s energy over the energy of what differs
          from it. The gate estimates the noise floor as the median bin magnitude of the whole 1.5 s block.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function LabeledSpectrum({ noisy, cleaned }: { noisy: { freqs: Float64Array; db: Float64Array }; cleaned: { freqs: Float64Array; db: Float64Array } }) {
  return (
    <LogSpectrum
      label="Denoising spectrum: noisy and cleaned"
      height={180}
      curves={[
        { ...noisy, colour: INK.error, opacity: 0.45, width: 1.2 },
        { ...cleaned, colour: INK.spectrum, width: 1.6 },
      ]}
    />
  );
}
