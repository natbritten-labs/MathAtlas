'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { autocorrelationPitch, harmonicProductPitch, magnitudeSpectrum, toDb } from '@/lib/fourier/pitch';
import { formantGain, renderPartials, VOWELS, vowelPartials } from '@/lib/fourier/synth';

/**
 * The source–filter picture of a vowel: the voice makes a buzz of harmonics of the pitch, and the
 * shape of the mouth and throat lifts some frequency bands (formants). Change the pitch and the
 * comb slides; change the vowel and the envelope changes. Two pitch detectors read the pitch back.
 */

const SR = 22050;
const W = 600;
const H = 230;
const F_MAX = 4000;
const PLOT_FFT = 8192;
const FRAME = 2048;

export function VowelsAndPitch() {
  const [vowelId, setVowelId] = useState('a');
  const [f0, setF0] = useState(120);
  const [drop, setDrop] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  const clipId = `vowel-plot-${useId().replace(/\W/g, '')}`;
  const vowel = VOWELS.find((v) => v.id === vowelId) ?? VOWELS[0];

  const partials = useMemo(() => vowelPartials(vowel, f0, { dropFundamental: drop }), [vowel, f0, drop]);
  const analysis = useMemo(() => {
    const x = renderPartials(partials, PLOT_FFT, SR);
    const mag = magnitudeSpectrum(x, PLOT_FFT);
    const binHz = SR / PLOT_FFT;
    const top = Math.ceil(F_MAX / binHz);
    const fs = Float64Array.from({ length: top }, (_, k) => k * binHz);
    const ls = Float64Array.from({ length: top }, (_, k) => toDb(mag[k], -80));
    const frame = x.subarray(0, FRAME);
    return { fs, ls, acf: autocorrelationPitch(frame, SR, 60, 600), hps: harmonicProductPitch(frame, SR, 4, 60, 600) };
  }, [partials]);

  // Envelope in dB, scaled to sit on the tallest harmonic.
  const peakDb = Math.max(...Array.from(analysis.ls));
  const envelope = useMemo(() => {
    const fs = Float64Array.from({ length: 200 }, (_, i) => (i / 199) * F_MAX);
    const raw = Float64Array.from(fs, (f) => 20 * Math.log10(formantGain(f, vowel.formants) / Math.max(1, f / f0)));
    const m = Math.max(...Array.from(raw));
    return { fs, ls: Float64Array.from(raw, (v) => v - m + peakDb) };
  }, [vowel, f0, peakDb]);

  const frame = makeFrame(W, H, [0, F_MAX], [-80, 0], { left: 34, bottom: 24, top: 12 });
  const acfError = analysis.acf.frequency > 0 ? (100 * (analysis.acf.frequency - f0)) / f0 : NaN;
  const hpsError = analysis.hps > 0 ? (100 * (analysis.hps - f0)) / f0 : NaN;
  const hpsOctave = Math.abs(analysis.hps / f0 - 2) < 0.05;
  const acfOctave = Math.abs(analysis.acf.frequency / f0 - 2) < 0.05;
  const acfRight = Math.abs(acfError) < 1;
  const spacing = f0;
  const sparse = f0 > vowel.formants[0] * 0.8;

  let message: string;
  if (drop)
    message = `The fundamental at ${f0} Hz has been removed: there is no energy there at all. ${
      acfRight
        ? `Autocorrelation still finds ${fmt(analysis.acf.frequency, 1)} Hz, because the sound still repeats every 1/${f0} of a second, and so does your ear.`
        : acfOctave
          ? `Autocorrelation reports ${fmt(analysis.acf.frequency, 1)} Hz, an octave up: with the fundamental gone, the second harmonic sits near F1 and dominates, so the wave almost repeats every half period. At other pitches it finds ${f0} Hz again.`
          : `Autocorrelation reports ${analysis.acf.frequency > 0 ? `${fmt(analysis.acf.frequency, 1)} Hz` : 'no clear pitch'}.`
    } ${hpsOctave ? `The harmonic product spectrum multiplies in the empty bin and jumps an octave to ${fmt(analysis.hps, 0)} Hz.` : ''}`;
  else if (sparse)
    message = `At ${f0} Hz the harmonics are ${spacing} Hz apart, close to or beyond the first formant itself (F1 = ${vowel.formants[0]} Hz), so the comb samples the envelope too coarsely to outline it. This is why the words of very high singing are hard to make out.`;
  else
    message = `“${vowel.word}”: the harmonics sit every ${f0} Hz, and the amber envelope lifts those near F1 = ${vowel.formants[0]} Hz and F2 = ${vowel.formants[1]} Hz. Change the pitch and the comb slides under the same envelope; change the vowel and the envelope changes over the same comb.`;

  // Vowel chart: F2 across (reversed, as phoneticians draw it), F1 down.
  const CW = 300;
  const CH = 230;
  const cx = (f2: number) => 30 + ((2500 - f2) / (2500 - 700)) * (CW - 50);
  const cy = (f1: number) => 20 + ((f1 - 200) / (800 - 200)) * (CH - 50);

  const play = () =>
    sound.play((ctx, out) => {
      const rate = ctx.sampleRate || 44100;
      const x = renderPartials(partials, Math.round(1.5 * rate), rate);
      let m = 0;
      for (const v of x) m = Math.max(m, Math.abs(v));
      return playSamples(ctx, out, Float64Array.from(x, (v) => (m > 0 ? (0.8 * v) / m : 0)), rate, { onEnded: sound.ended });
    });

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 sm:p-4 md:grid-cols-[1fr_minmax(0,300px)]">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The vowel's spectrum: harmonics in sky blue under the formant envelope in amber, formants marked in emerald">
          {[-60, -40, -20, 0].map((v) => (
            <g key={v}>
              <line x1={frame.left} x2={frame.right} y1={frame.y(v)} y2={frame.y(v)} stroke={INK.grid} />
              <text x={frame.left - 4} y={frame.y(v) + 3} textAnchor="end" fontSize={10} fill={INK.dim}>
                {v}
              </text>
            </g>
          ))}
          {[0, 1000, 2000, 3000, 4000].map((f) => (
            <text key={f} x={frame.x(f)} y={frame.bottom + 14} textAnchor="middle" fontSize={10} fill={INK.dim}>
              {f === 0 ? '0' : `${f / 1000}k`}
            </text>
          ))}
          {vowel.formants.map((F, i) => (
            <g key={i}>
              <line x1={frame.x(F)} x2={frame.x(F)} y1={frame.top} y2={frame.bottom} stroke={INK.exact} strokeOpacity={0.5} strokeDasharray="3 3" />
              <text x={frame.x(F) + 3} y={frame.top + 10} fontSize={10} fill={INK.exact}>
                F{i + 1}
              </text>
            </g>
          ))}
          <path d={linePath(analysis.fs, analysis.ls, frame)} fill="none" stroke={INK.spectrum} strokeWidth={1.2} />
          <defs>
            <clipPath id={clipId}>
              <rect x={frame.left} y={frame.top} width={frame.right - frame.left} height={frame.bottom - frame.top} />
            </clipPath>
          </defs>
          {/* The envelope falls below −80 dB near 4 kHz for open vowels: keep it inside the plot. */}
          <path d={linePath(envelope.fs, envelope.ls, frame)} clipPath={`url(#${clipId})`} fill="none" stroke={INK.approx} strokeWidth={2} strokeDasharray="6 4" />
          {drop && (
            <text x={frame.x(f0)} y={frame.bottom - 6} fontSize={11} fill={INK.error} textAnchor="middle">
              ×
            </text>
          )}
        </svg>
        <svg viewBox={`0 0 ${CW} ${CH}`} width="100%" className="mx-auto block max-w-[300px] rounded" style={{ background: INK.background }} role="img" aria-label="Vowel chart: second formant across, first formant down; click a vowel to choose it">
          <text x={CW - 10} y={CH - 8} textAnchor="end" fontSize={10} fill={INK.dim}>
            ← F2 higher (front of mouth)
          </text>
          <text x={8} y={CH - 22} fontSize={10} fill={INK.dim}>
            F1 higher (mouth more open) ↓
          </text>
          {VOWELS.map((v) => (
            <g key={v.id} onClick={() => setVowelId(v.id)} style={{ cursor: 'pointer' }} role="button" aria-label={`Vowel of ${v.word}`}>
              <circle cx={cx(v.formants[1])} cy={cy(v.formants[0])} r={v.id === vowelId ? 15 : 12} fill={v.id === vowelId ? INK.highlight : INK.panel} stroke={INK.data} />
              <text x={cx(v.formants[1])} y={cy(v.formants[0]) + 4} textAnchor="middle" fontSize={12} fill={v.id === vowelId ? INK.background : INK.text}>
                {v.ipa}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${f0} Hz`} label="pitch played" />
          <DemoStat value={analysis.acf.frequency > 0 ? `${fmt(analysis.acf.frequency, 1)} Hz` : '—'} label={Number.isFinite(acfError) ? `autocorrelation (${fmt(acfError, 2)}% off)` : 'autocorrelation'} tone={acfRight ? 'emerald' : 'rose'} />
          <DemoStat value={analysis.hps > 0 ? `${fmt(analysis.hps, 1)} Hz` : '—'} label={Number.isFinite(hpsError) ? `harmonic product (${fmt(hpsError, 2)}% off)` : 'harmonic product'} tone={Math.abs(hpsError) < 1 ? 'emerald' : 'rose'} />
          <DemoStat value={`${vowel.formants[0]}, ${vowel.formants[1]}`} label={`F1, F2 of “${vowel.word}” (Hz)`} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Vowel" options={VOWELS.map((v) => ({ value: v.id, label: `${v.ipa} ${v.word}` }))} value={vowelId} onValueChange={setVowelId} />
        <div className="flex flex-wrap items-center gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="pitch (Hz)" value={f0} min={70} max={400} onValueChange={setF0} />
          <ToggleButton pressed={drop} onPressedChange={setDrop}>
            Remove the fundamental
          </ToggleButton>
          <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Hear the vowel" />
        </div>
        <DemoNote>
          Formant frequencies are the averages Peterson and Barney measured for 33 men in 1952. Their bandwidths, and the voice’s buzz falling as 1/k for harmonic
          k, are illustrative choices. Pitch is detected on {FRAME} samples ({fmt((1000 * FRAME) / SR, 0)} ms); the spectrum uses an {PLOT_FFT}-point FFT.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
