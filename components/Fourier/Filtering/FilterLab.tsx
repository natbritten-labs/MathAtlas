'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { bandEnergyFraction, blockSpectrum, filterByGain, idealGain, type Band, type FilterKind } from '@/lib/fourier/filter';
import { synthesize, type SoundId } from '@/lib/fourier/signals';
import { LogSpectrum, logBins } from './LogSpectrum';

/**
 * Low-, high- and band-pass filters applied in the frequency domain: FFT the whole sound,
 * multiply each frequency by the filter's gain (1 or 0 here), transform back, and listen.
 */

const RATE = 16000;
const LENGTH = 32768; // about 2 s
const SOUNDS: { value: SoundId; label: string }[] = [
  { value: 'voice', label: 'Voice “ah”' },
  { value: 'chord', label: 'A major chord' },
  { value: 'mix', label: 'Band' },
];
const KINDS: { value: FilterKind; label: string }[] = [
  { value: 'lowpass', label: 'Low-pass' },
  { value: 'highpass', label: 'High-pass' },
  { value: 'bandpass', label: 'Band-pass' },
];
type Hear = 'original' | 'filtered';

export function FilterLab() {
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  const [id, setId] = useState<SoundId>('voice');
  const [kind, setKind] = useState<FilterKind>('lowpass');
  const [logCut, setLogCut] = useState(Math.log10(600));
  const [octaves, setOctaves] = useState(1);
  const [hear, setHear] = useState<Hear>('filtered');
  const cut = 10 ** logCut;

  const band: Band = useMemo(
    () => (kind === 'bandpass' ? { kind, low: cut / 2 ** (octaves / 2), high: Math.min(RATE / 2, cut * 2 ** (octaves / 2)) } : { kind, low: cut, high: 0 }),
    [kind, cut, octaves],
  );
  const x = useMemo(() => synthesize(id, LENGTH, RATE), [id]);
  const y = useMemo(() => filterByGain(x, RATE, (f) => idealGain(band, f)), [x, band]);
  const before = useMemo(() => {
    const s = blockSpectrum(x, RATE, 4096);
    return logBins(s.freqs, s.mags, 50, 8000);
  }, [x]);
  const after = useMemo(() => {
    const s = blockSpectrum(y, RATE, 4096);
    return logBins(s.freqs, s.mags, 50, 8000);
  }, [y]);
  const gainCurve = useMemo(() => {
    const freqs = Float64Array.from({ length: 400 }, (_, i) => 50 * (8000 / 50) ** (i / 399));
    return { freqs, db: freqs.map((f) => (idealGain(band, f) > 0 ? 0 : -40)) };
  }, [band]);
  const kept = useMemo(() => {
    const lo = kind === 'highpass' ? band.low : kind === 'bandpass' ? band.low : 0;
    const hi = kind === 'lowpass' ? band.low : kind === 'bandpass' ? band.high : RATE / 2;
    return bandEnergyFraction(x, RATE, lo, hi);
  }, [x, band, kind]);

  const play = () => sound.play((ctx, out) => playSamples(ctx, out, hear === 'original' ? x : y, RATE, { onEnded: sound.ended }));

  let message: string;
  if (kind === 'lowpass')
    message =
      cut < 300
        ? `Only frequencies below ${fmt(cut, 0)} Hz get through: ${id === 'voice' ? 'the voice keeps its pitch but loses every vowel formant, so it is a muffled hum' : id === 'mix' ? 'the bass line survives and the rest is gone' : 'little more than the lowest note'}. ${fmt(kept * 100, 0)}% of the energy remains.`
        : `A low-pass at ${fmt(cut, 0)} Hz keeps the bass and middle and removes brightness. ${fmt(kept * 100, 0)}% of the energy remains, because most of it sits in the low harmonics; the ear notices the loss of the faint high ones more than the energy suggests.`;
  else if (kind === 'highpass')
    message = `A high-pass at ${fmt(cut, 0)} Hz removes the fundamentals and keeps the overtones. Only ${fmt(kept * 100, 1)}% of the energy remains, yet ${id === 'chord' ? 'you can still hear the chord, because the ear rebuilds a missing fundamental from its harmonics' : 'the sound stays recognisable, thin and tinny, like a small loudspeaker'}.`;
  else
    message = `A band-pass from ${fmt(band.low, 0)} to ${fmt(band.high, 0)} Hz keeps ${fmt(kept * 100, 1)}% of the energy. ${id === 'voice' && band.low < 1000 && band.high > 700 ? 'It contains the first formant near 730 Hz, the hump that makes “ah” sound like “ah”.' : 'Slide it across the spectrum and listen to different parts of the sound in turn.'}`;

  return (
    <DemoFrame>
      <div ref={ref} className="p-4">
        <LogSpectrum
          label="Filter lab spectrum: before, after, and the filter's gain"
          curves={[
            { ...before, colour: INK.spectrum, opacity: 0.3, width: 1.2 },
            { ...after, colour: INK.spectrum, width: 1.6 },
          ]}
          gain={gainCurve}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={kind === 'bandpass' ? `${fmt(band.low, 0)}–${fmt(band.high, 0)} Hz` : `${fmt(cut, 0)} Hz`} label={kind === 'bandpass' ? 'pass band' : 'cutoff'} />
          <DemoStat value={`${fmt(kept * 100, 1)}%`} label="energy kept" />
          <DemoStat value={KINDS.find((k) => k.value === kind)!.label} label="filter" tone="amber" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Filter type" options={KINDS} value={kind} onValueChange={setKind} />
          <OptionGroup aria-label="Sound" options={SOUNDS} value={id} onValueChange={(v) => { sound.stop(); setId(v); }} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label={kind === 'bandpass' ? 'centre frequency' : 'cutoff frequency'} value={logCut} min={Math.log10(80)} max={Math.log10(5000)} step={0.005} displayValue={`${fmt(cut, 0)} Hz`} onValueChange={setLogCut} tone="amber" />
          {kind === 'bandpass' && <LabeledSlider label="band width" value={octaves} min={0.25} max={4} step={0.05} displayValue={`${fmt(octaves, 2)} octaves`} onValueChange={setOctaves} />}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="What to hear"
            options={[
              { value: 'original', label: 'Original' },
              { value: 'filtered', label: 'Filtered' },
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
          The sounds are synthesised at {RATE.toLocaleString('en-GB')} Hz. The filter multiplies the FFT of the whole two-second sound by 1 inside the pass band
          and 0 outside (amber, right-hand scale, with 0 drawn as −40 dB), then transforms back. Faint blue is the spectrum before, bright blue after,
          averaged over 4,096-sample blocks.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
