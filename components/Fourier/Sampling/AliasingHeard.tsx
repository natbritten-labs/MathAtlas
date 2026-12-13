'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { playPartials, playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { aliasFrequency, aliasIsMirrored, bandlimitedResample, dominantFrequency, sampleSine } from '@/lib/fourier/sampling';

/**
 * A tone sampled at a chosen rate. Below the Nyquist frequency the samples pin the tone down;
 * above it they are exactly the samples of a slower tone, the alias, and a reconstruction
 * (Hann-windowed sinc interpolation, as a digital-to-analogue converter does) plays that alias.
 * The frequency of the reconstruction is measured by FFT, not assumed.
 */

type Hear = 'original' | 'sampled';
const MAX_F = 8000;
const PERIODS = 14;

export function AliasingHeard() {
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  const [f, setF] = useState(2600);
  const [fs, setFs] = useState(4000);
  const [hear, setHear] = useState<Hear>('sampled');

  const nyquist = fs / 2;
  const alias = aliasFrequency(f, fs);
  const mirrored = aliasIsMirrored(f, fs);

  // Measure what the samples give back: reconstruct a quarter-second at 16 kHz and find its peak.
  // When every sample lands on a zero crossing (the tone is a whole multiple of fₛ/2) the
  // samples are all zero to rounding, the reconstruction is silent, and an FFT peak would be noise.
  const measured = useMemo(() => {
    const samples = sampleSine(f, fs, Math.round(fs * 0.25));
    let peak = 0;
    for (const v of samples) peak = Math.max(peak, Math.abs(v));
    if (peak < 1e-6) return NaN;
    return dominantFrequency(bandlimitedResample(samples, fs, 16000, 24), 16000);
  }, [f, fs]);
  const silent = Number.isNaN(measured);

  // Time view: PERIODS sample periods.
  const tMax = PERIODS / fs;
  const time = makeFrame(560, 190, [0, tMax * 1000], [-1.25, 1.25], { left: 34, bottom: 26 });
  const samples = useMemo(() => sampleSine(f, fs, PERIODS + 1), [f, fs]);
  const sign = mirrored ? -1 : 1;

  // Fold view: apparent frequency against true frequency.
  const fold = makeFrame(560, 180, [0, MAX_F], [0, nyquist * 1.12], { left: 44, right: 18, bottom: 34 });
  const foldXs = Float64Array.from({ length: 801 }, (_, i) => (i * MAX_F) / 800);
  const foldYs = foldXs.map((v) => aliasFrequency(v, fs));

  const play = () => {
    sound.play((ctx, out) => {
      if (hear === 'original') return playPartials(ctx, out, [{ freq: f, amp: 0.5 }]);
      const s = sampleSine(f, fs, Math.round(fs * 1.5));
      const rec = bandlimitedResample(s, fs, ctx.sampleRate, 24);
      return playSamples(ctx, out, rec.map((v) => 0.5 * v), ctx.sampleRate, { onEnded: sound.ended });
    });
  };

  let message: string;
  if (alias < 1e-6) message = `${fmt(f, 0)} Hz is a whole multiple of the sampling rate, so every sample catches the wave at the same point in its cycle, here a zero crossing. The samples are all zero: the tone has aliased all the way down to 0 Hz, and the reconstruction is silent.`;
  else if (f < nyquist)
    message = `${fmt(f, 0)} Hz is below the Nyquist frequency of ${fmt(nyquist, 0)} Hz, so no slower sine fits these samples. Reconstruction gives the tone back: play both and they sound the same.`;
  else if (Math.abs(alias - nyquist) < 1e-6)
    message = `${fmt(f, 0)} Hz lands exactly on the Nyquist frequency after folding. Every sample of this sine falls on a zero crossing, so the samples are all zero and the reconstruction is silent; a cosine at the same frequency would give samples alternating +1, −1. At exactly fₛ/2 the samples cannot tell amplitude from phase, which is why the theorem needs frequencies strictly below fₛ/2.`;
  else
    message = `${fmt(f, 0)} Hz is above the Nyquist frequency of ${fmt(nyquist, 0)} Hz. The yellow samples are exactly those of a ${fmt(alias, 0)} Hz sine${mirrored ? ' turned upside down' : ''} (amber), so that is what any reconstruction plays. Listen: the pitch you hear is the amber one.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <svg viewBox={`0 0 ${time.width} ${time.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The tone, its samples, and the slowest sine through the samples">
          <Axes frame={time} xLabel="time (ms)" />
          <path d={functionPath((tm) => Math.sin((2 * Math.PI * f * tm) / 1000), time, 1600)} fill="none" stroke={INK.signal} strokeWidth={1.2} opacity={0.75} />
          <path d={functionPath((tm) => sign * Math.sin((2 * Math.PI * alias * tm) / 1000), time, 600)} fill="none" stroke={INK.approx} strokeWidth={2.2} />
          {Array.from(samples, (v, i) => (
            <g key={i}>
              <line x1={time.x((i / fs) * 1000)} x2={time.x((i / fs) * 1000)} y1={time.y(0)} y2={time.y(v)} stroke={INK.highlight} strokeOpacity={0.5} />
              <circle cx={time.x((i / fs) * 1000)} cy={time.y(v)} r={4} fill={INK.highlight} />
            </g>
          ))}
        </svg>
        <svg viewBox={`0 0 ${fold.width} ${fold.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Apparent frequency against true frequency: a zigzag folding at multiples of the Nyquist frequency">
          <rect x={fold.x(nyquist)} y={fold.top} width={Math.max(0, fold.right - fold.x(nyquist))} height={fold.bottom - fold.top} fill={INK.error} opacity={0.07} />
          <Axes frame={fold} yLabel="frequency after sampling" />
          <text x={fold.right} y={fold.bottom + 27} fontSize={10} fill={INK.dim} textAnchor="end">
            true frequency (Hz)
          </text>
          <line x1={fold.left} x2={fold.right} y1={fold.y(nyquist)} y2={fold.y(nyquist)} stroke={INK.error} strokeDasharray="4 4" strokeOpacity={0.7} />
          <text x={fold.right - 4} y={fold.y(nyquist) - 4} fontSize={10} fill={INK.error} textAnchor="end">
            Nyquist frequency fₛ/2
          </text>
          <path d={linePath(foldXs, foldYs, fold)} fill="none" stroke={INK.spectrum} strokeWidth={2} />
          <line x1={fold.x(f)} x2={fold.x(f)} y1={fold.bottom} y2={fold.y(alias)} stroke={INK.highlight} strokeDasharray="3 3" />
          <circle cx={fold.x(f)} cy={fold.y(alias)} r={5} fill={INK.highlight} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(f, 0)} Hz`} label="tone" />
          <DemoStat value={`${fmt(nyquist, 0)} Hz`} label="Nyquist frequency fₛ/2" />
          <DemoStat value={`${fmt(alias, 0)} Hz`} label="alias, predicted by folding" tone={f > nyquist ? 'rose' : undefined} />
          <DemoStat value={silent ? 'silent' : `${fmt(measured, 0)} Hz`} label="measured in the reconstruction" tone="emerald" />
        </div>
        <DemoCallout tone={f >= nyquist ? 'rose' : undefined}>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="tone frequency" value={f} min={100} max={MAX_F} step={10} displayValue={`${fmt(f, 0)} Hz`} onValueChange={setF} />
          <LabeledSlider label="sampling rate fₛ" value={fs} min={1000} max={16000} step={100} displayValue={`${fmt(fs, 0)} Hz`} onValueChange={setFs} tone="amber" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="What to hear"
            options={[
              { value: 'original', label: 'The tone itself' },
              { value: 'sampled', label: 'The samples, reconstructed' },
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
          The reconstruction rebuilds a continuous signal from 1.5 s of samples by sinc interpolation (48 taps, Hann-tapered), as a digital-to-analogue converter
          would, then plays it at your device’s own rate. The measured frequency is the peak of its FFT. The violet curve is drawn at a much higher rate than
          the samples, so very fast tones look like a solid band.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
