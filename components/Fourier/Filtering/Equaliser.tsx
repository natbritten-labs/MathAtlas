'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { EQ_BANDS, bandEnergyFraction, blockSpectrum, equaliserGain, filterByGain } from '@/lib/fourier/filter';
import { peakNormalize, synthesize } from '@/lib/fourier/signals';
import { LogSpectrum, logBins } from './LogSpectrum';

/**
 * A graphic equaliser: eight band gains in decibels, joined into one smooth gain curve on a
 * logarithmic frequency axis, applied by multiplying the sound's FFT. Presets show familiar
 * settings, including the telephone band.
 */

const RATE = 22050;
const LENGTH = 32768; // about 1.5 s
const PRESETS: { label: string; gains: number[] }[] = [
  { label: 'Flat', gains: [0, 0, 0, 0, 0, 0, 0, 0] },
  { label: 'Bass boost', gains: [10, 8, 4, 0, 0, 0, 0, 0] },
  { label: 'Treble boost', gains: [0, 0, 0, 0, 2, 5, 9, 11] },
  { label: 'Telephone', gains: [-24, -24, -6, 0, 0, 0, -18, -24] },
  { label: 'Smile', gains: [8, 5, 0, -4, -4, 0, 5, 8] },
];
const fmtBand = (f: number) => (f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`);

export function Equaliser() {
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  const [gains, setGains] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [bypass, setBypass] = useState(false);

  const x = useMemo(() => synthesize('mix', LENGTH, RATE), []);
  const y = useMemo(() => filterByGain(x, RATE, (f) => equaliserGain(gains, f)), [x, gains]);
  const before = useMemo(() => {
    const s = blockSpectrum(x, RATE, 4096);
    return logBins(s.freqs, s.mags, 30, 10000);
  }, [x]);
  const after = useMemo(() => {
    const s = blockSpectrum(y, RATE, 4096);
    return logBins(s.freqs, s.mags, 30, 10000);
  }, [y]);
  const curve = useMemo(() => {
    const freqs = Float64Array.from({ length: 300 }, (_, i) => 30 * (10000 / 30) ** (i / 299));
    return { freqs, db: freqs.map((f) => 20 * Math.log10(equaliserGain(gains, f))) };
  }, [gains]);

  const bands = [
    { label: 'bass, below 250 Hz', lo: 0, hi: 250 },
    { label: 'middle, 250 Hz–2 kHz', lo: 250, hi: 2000 },
    { label: 'treble, above 2 kHz', lo: 2000, hi: RATE / 2 },
  ];
  const share = bands.map((b) => ({ before: bandEnergyFraction(x, RATE, b.lo, b.hi), after: bandEnergyFraction(y, RATE, b.lo, b.hi) }));

  const play = () =>
    sound.play((ctx, out) => {
      // Scale down only if the boosted sound would clip, so cuts sound quieter, as they should.
      let peak = 0;
      for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]));
      const s = bypass ? x : peak > 0.95 ? peakNormalize(y, 0.95) : y;
      return playSamples(ctx, out, s, RATE, { loop: true });
    });

  const flat = gains.every((g) => g === 0);
  const tele = gains[0] <= -18 && gains[7] <= -18;
  let message: string;
  if (flat) message = 'All bands at 0 dB: the equaliser passes the sound unchanged. Try a preset, or drag a band.';
  else if (tele)
    message = `Cutting below about 300 Hz and above about 3.4 kHz leaves the band an old telephone line carried. The bass line nearly vanishes (${fmt(share[0].after * 100, 0)}% of the energy, from ${fmt(share[0].before * 100, 0)}%), yet the music is still recognisable.`;
  else
    message = `The amber curve joins your eight settings smoothly, and every frequency in the sound is scaled by it. Bass now carries ${fmt(share[0].after * 100, 0)}% of the energy (was ${fmt(share[0].before * 100, 0)}%), treble ${fmt(share[2].after * 100, 1)}% (was ${fmt(share[2].before * 100, 1)}%).`;

  return (
    <DemoFrame>
      <div ref={ref} className="p-4">
        <LogSpectrum
          label="Equaliser spectrum and gain curve"
          fMin={30}
          fMax={10000}
          gainRange={[-30, 15]}
          curves={[
            { ...before, colour: INK.spectrum, opacity: 0.3, width: 1.2 },
            { ...after, colour: INK.spectrum, width: 1.6 },
          ]}
          gain={curve}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          {bands.map((b, i) => (
            <DemoStat key={b.label} value={`${fmt(share[i].after * 100, 1)}%`} label={`energy in the ${b.label}`} />
          ))}
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          {EQ_BANDS.map((f, i) => (
            <LabeledSlider
              key={f}
              label={fmtBand(f)}
              value={gains[i]}
              min={-24}
              max={12}
              step={1}
              displayValue={`${gains[i] > 0 ? '+' : ''}${gains[i]} dB`}
              onValueChange={(v) => setGains((g) => g.map((old, j) => (j === i ? v : old)))}
              tone="amber"
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setGains([...p.gains])}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => setBypass((b) => !b)}>{bypass ? 'Hear it equalised' : 'Hear it unequalised'}</ActionButton>
          <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play on a loop" />
        </div>
        <DemoNote>
          A synthesised loop (bass line, chord and hi-hat) at {RATE.toLocaleString('en-GB')} Hz. Changes apply the next time you press play. The gain curve is
          a cosine blend of the band settings in log frequency, flat beyond the outer bands, applied to the FFT of the whole loop. If a boost would clip, the
          result is scaled down to fit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
