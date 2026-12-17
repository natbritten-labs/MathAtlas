'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { MAGMA, paintGrid } from '@/components/Fourier/shared/kit';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { framePower, levelAt, spectrogram, windowFunction, windowWidths, type WindowKind } from '@/lib/fourier/uncertainty';
import { timeFrequencySignal, type TimeFrequencySignal } from '@/lib/fourier/signals';

/**
 * A spectrogram cuts a sound into overlapping windows and takes the FFT of each. A short window
 * sees when things happen but blurs which frequencies; a long one the reverse. The window's own
 * spreads in time and frequency, computed from its shape, multiply to at least 1/2 (in angular
 * units), so no window does both.
 */

const RATE = 22050;
const SECONDS = 1.5;
const MAX_HZ = 6000;
/** When the two clicks of the close-tones signal fall (see timeFrequencySignal). */
const CLICKS = [SECONDS * 0.65 + 0.15, SECONDS * 0.65 + 0.165];
const SIGNALS: { value: TimeFrequencySignal; label: string }[] = [
  { value: 'chirp-and-clicks', label: 'Glide and clicks' },
  { value: 'close-tones', label: 'Two close tones, two quick clicks' },
  { value: 'bird', label: 'Bird-like chirps' },
];
const WINDOWS: { value: WindowKind; label: string }[] = [
  { value: 'rectangular', label: 'Rectangular' },
  { value: 'hann', label: 'Hann' },
  { value: 'gaussian', label: 'Gaussian' },
];

export function SpectrogramTradeoff() {
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sound = useSound(ref);
  const [kind, setKind] = useState<TimeFrequencySignal>('close-tones');
  const [lenPow, setLenPow] = useState(9);
  const [win, setWin] = useState<WindowKind>('hann');
  const L = 2 ** lenPow;

  const signal = useMemo(() => timeFrequencySignal(kind, RATE, SECONDS), [kind]);
  const spec = useMemo(() => {
    const hop = Math.max(1, Math.floor(signal.length / 360));
    return spectrogram(signal, RATE, L, hop, win, { fftSize: Math.max(1024, L), maxHz: MAX_HZ });
  }, [signal, L, win]);
  const ww = useMemo(() => windowWidths(windowFunction(win, L)), [win, L]);
  const sigmaMs = (ww.samples / RATE) * 1000;
  const sigmaHz = ww.cyclesPerSample * RATE;

  useEffect(() => {
    // Transpose to rows of frequency (high at the top) and columns of time.
    const { frames, bins, db } = spec;
    const grid = new Float32Array(frames * bins);
    for (let f = 0; f < frames; f++) for (let b = 0; b < bins; b++) grid[(bins - 1 - b) * frames + f] = db[f * bins + b];
    paintGrid(canvas.current, grid, frames, bins, { lut: MAGMA, lo: -70, hi: 0 });
  }, [spec]);

  const play = () => sound.play((ctx, out) => playSamples(ctx, out, signal, RATE, { onEnded: sound.ended }));

  const windowMs = (L / RATE) * 1000;
  let message: string;
  if (kind === 'close-tones') {
    // Read the answer off the spectrogram itself: a dip between the tones, and a dip between the clicks.
    const tonesSplit = levelAt(spec, 0.4, 1020) < Math.min(levelAt(spec, 0.4, 1000), levelAt(spec, 0.4, 1040)) - 3;
    const clickA = framePower(spec, CLICKS[0]);
    const clickB = framePower(spec, CLICKS[1]);
    const clicksSplit = framePower(spec, (CLICKS[0] + CLICKS[1]) / 2) < 0.5 * Math.min(clickA, clickB);
    message =
      tonesSplit && clicksSplit
        ? `At ${fmt(windowMs, 1)} ms both pairs are just separated here, the tones and the clicks, a lucky balance for this signal.`
        : tonesSplit
          ? `A ${fmt(windowMs, 0)} ms window is long enough to show the 1000 and 1040 Hz tones as two lines. But it spans both clicks, 15 ms apart, so they merge into one smear.`
          : clicksSplit
            ? `This window’s effective spread in time, σₜ = ${fmt(sigmaMs, 1)} ms, is well under the 15 ms between the clicks, so they show as two thin vertical lines. But it cannot tell 1000 Hz from 1040 Hz: the two tones look like one thick band.`
            : `At ${fmt(windowMs, 0)} ms neither works: the window is too long to separate the clicks and too short to separate the tones. Slide it either way, and notice you can only win one.`;
  } else if (kind === 'chirp-and-clicks')
    message =
      L <= 128
        ? `Short windows (${fmt(windowMs, 1)} ms) make the clicks sharp vertical lines, but the gliding tone is a fat band, roughly ${fmt((2 * RATE) / L, 0)} Hz thick.`
        : L >= 2048
          ? `A ${fmt(windowMs, 0)} ms window smears each click across ${fmt(windowMs, 0)} ms, and even the glide blurs, because its frequency changes noticeably within one window.`
          : `Around ${fmt(windowMs, 0)} ms the glide is thin and the clicks are still fairly narrow: a reasonable compromise for this sound.`;
  else message = `Each chirp sweeps 2 kHz in 60 ms. A ${fmt(windowMs, 1)} ms window ${L <= 512 ? 'follows the sweeps, at the cost of thick lines' : 'is too long to follow them: each chirp blurs into a block'}.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <div className="relative">
          <canvas ref={canvas} className="block h-56 w-full rounded sm:h-64" style={{ imageRendering: 'auto', background: INK.background }} aria-label="Spectrogram: time across, frequency up, loudness as brightness" role="img" />
          <span className="pointer-events-none absolute left-2 top-1 text-[10px] text-white/70">{MAX_HZ / 1000} kHz</span>
          <span className="pointer-events-none absolute bottom-1 left-2 text-[10px] text-white/70">0 Hz</span>
          <span className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-white/70">{SECONDS} s</span>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(windowMs, 1)} ms`} label={`window length (${L} samples)`} />
          <DemoStat value={`${fmt(sigmaMs, 2)} ms`} label="σₜ of the window" />
          <DemoStat value={`${fmt(sigmaHz, 1)} Hz`} label="σ_f of the window" />
          <DemoStat value={fmt(2 * Math.PI * ww.samples * ww.cyclesPerSample, 3)} label="σₜ·σ_ω (at least 0.5)" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Sound" options={SIGNALS} value={kind} onValueChange={(v) => { sound.stop(); setKind(v); }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="window length" value={lenPow} min={6} max={12} displayValue={`${fmt(windowMs, 1)} ms`} onValueChange={setLenPow} />
          <OptionGroup aria-label="Window shape" options={WINDOWS} value={win} onValueChange={setWin} />
        </div>
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play the sound" />
        <DemoNote>
          The sound is synthesised at {RATE} Hz. Each column is the FFT of one window (zero-padded to at least 1,024 points), about 360 columns in all, in
          decibels from −70 (dark) to 0 (bright). The window’s σₜ and σ<sub>f</sub> are the spreads of its square, computed from its shape. The rectangular window has the
          narrowest central lobe but leaks into slowly decaying sidebands, visible as a haze; those sidebands dominate its spread σ<sub>f</sub>, which in the continuum is
          infinite.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
