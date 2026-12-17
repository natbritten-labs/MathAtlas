'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { playPartials, useSound } from '@/components/Fourier/shared/audio';
import { colourOf, INK } from '@/components/Fourier/shared/palette';
import { linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { guessNotes, magnitudeSpectrum, spectralPeaks, toDb } from '@/lib/fourier/pitch';
import { chordPartials, midiToFrequency, noteName, renderPartials, type Timbre } from '@/lib/fourier/synth';

/**
 * A chord is a sum of notes, and each note a sum of harmonics, so its spectrum is a set of peaks.
 * Pick notes on the keyboard; the spectrum is computed from the synthesised sound, and the notes
 * are read back from its peaks.
 */

const SR = 22050;
const LENGTH = 8192;
const FFT = 16384;
const LOW = 48; // C3
const HIGH = 72; // C5
const BLACK = new Set([1, 3, 6, 8, 10]);
const W = 600;
const H = 240;
const F_MIN = 100;
const F_MAX = 4000;
const TIMBRES: { value: Timbre; label: string }[] = [
  { value: 'sine', label: 'Pure tones' },
  { value: 'flute', label: 'Flute-like' },
  { value: 'clarinet', label: 'Clarinet-like' },
  { value: 'bright', label: 'Bright' },
];

export function ChordPeaks() {
  const [notes, setNotes] = useState<number[]>([60, 64, 67]);
  const [timbre, setTimbre] = useState<Timbre>('flute');
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);

  const partials = useMemo(() => chordPartials(notes, timbre), [notes, timbre]);
  const { freqs, levels, heard } = useMemo(() => {
    const x = renderPartials(partials, LENGTH, SR);
    const mag = magnitudeSpectrum(x, FFT);
    const found = spectralPeaks(mag, SR, FFT, 48);
    const binHz = SR / FFT;
    const lo = Math.floor(F_MIN / binHz);
    const hi = Math.ceil(F_MAX / binHz);
    // keep the plot light: the largest value in each of ~600 groups of bins
    const step = Math.max(1, Math.floor((hi - lo) / 900));
    const fs: number[] = [];
    const ls: number[] = [];
    for (let k = lo; k <= hi; k += step) {
      let m = 0;
      for (let j = k; j < k + step && j < mag.length; j++) m = Math.max(m, mag[j]);
      fs.push(Math.log10(k * binHz));
      ls.push(toDb(m, -80));
    }
    return { freqs: fs, levels: ls, heard: guessNotes(found) };
  }, [partials]);

  const frame = makeFrame(W, H, [Math.log10(F_MIN), Math.log10(F_MAX)], [-80, 0], { left: 34, bottom: 24, top: 12 });
  const ticks = [100, 200, 500, 1000, 2000, 4000];

  // Harmonics shared between different notes (within 0.5%): the more, the smoother the chord.
  const shared = partials.filter((p) => partials.some((q) => q.note !== p.note && q.freq > p.freq && Math.abs(q.freq / p.freq - 1) < 0.005)).length;

  const toggle = (midi: number) => {
    sound.stop();
    setNotes((prev) => (prev.includes(midi) ? prev.filter((m) => m !== midi) : [...prev, midi].sort((a, b) => a - b).slice(-6)));
  };

  const correct = heard.length === notes.length && heard.every((m, i) => m === notes[i]);
  let message: string;
  if (notes.length === 0) message = 'Press some keys to build a chord.';
  else
    message = `${notes.length === 1 ? 'One note makes' : `${notes.length} notes make`} ${partials.length} partials, each a peak in the spectrum. Read back from the peaks: ${
      heard.length ? heard.map(noteName).join(' ') : 'nothing'
    }${correct ? ', exactly what was played.' : `, but ${notes.map(noteName).join(' ')} was played${notes.some((n) => notes.includes(n + 12)) ? ': an octave above a note is hidden among its harmonics, just as the ear can miss it' : ''}.`}${
      shared > 0 ? ` ${shared} harmonic${shared === 1 ? ' is' : 's are'} shared between notes: intervals like the octave and the fifth line harmonics up, which is part of why they sound smooth.` : ''
    }`;

  const keys = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i);
  const whites = keys.filter((k) => !BLACK.has(k % 12));
  const whiteW = 100 / whites.length;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3 sm:p-4">
        <div className="relative h-24 w-full select-none" role="group" aria-label="Keyboard from C3 to C5">
          {whites.map((k, i) => (
            <button
              key={k}
              type="button"
              aria-pressed={notes.includes(k)}
              aria-label={noteName(k)}
              onClick={() => toggle(k)}
              className="absolute top-0 h-full rounded-b border border-slate-600 text-[9px] text-slate-700"
              style={{ left: `${i * whiteW}%`, width: `${whiteW}%`, background: notes.includes(k) ? colourOf(notes.indexOf(k)) : '#e2e8f0' }}
            >
              <span className="absolute bottom-1 left-0 right-0 text-center">{k % 12 === 0 ? noteName(k) : ''}</span>
            </button>
          ))}
          {keys
            .filter((k) => BLACK.has(k % 12))
            .map((k) => {
              const before = whites.filter((w) => w < k).length;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={notes.includes(k)}
                  aria-label={noteName(k)}
                  onClick={() => toggle(k)}
                  className="absolute top-0 z-10 h-[60%] rounded-b border border-slate-900"
                  style={{ left: `${before * whiteW - whiteW * 0.3}%`, width: `${whiteW * 0.6}%`, background: notes.includes(k) ? colourOf(notes.indexOf(k)) : '#1e293b' }}
                />
              );
            })}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Spectrum of the chord in sky blue, with each note's harmonics marked in its key colour">
          {[-60, -40, -20, 0].map((v) => (
            <g key={v}>
              <line x1={frame.left} x2={frame.right} y1={frame.y(v)} y2={frame.y(v)} stroke={INK.grid} />
              <text x={frame.left - 4} y={frame.y(v) + 3} textAnchor="end" fontSize={10} fill={INK.dim}>
                {v}
              </text>
            </g>
          ))}
          {ticks.map((f) => (
            <text key={f} x={frame.x(Math.log10(f))} y={frame.bottom + 14} textAnchor="middle" fontSize={10} fill={INK.dim}>
              {f >= 1000 ? `${f / 1000}k` : f}
            </text>
          ))}
          <path d={linePath(freqs, levels, frame)} fill="none" stroke={INK.spectrum} strokeWidth={1.3} />
          {partials
            .filter((p) => p.freq >= F_MIN && p.freq <= F_MAX)
            .map((p, i) => (
              <path key={i} d={`M${frame.x(Math.log10(p.freq)).toFixed(1)},${frame.top + 2}l-4,-7h8z`} transform="translate(0,8)" fill={colourOf(p.note)} opacity={p.harmonic === 1 ? 1 : 0.6} />
            ))}
          <text x={frame.right} y={frame.top + 26} textAnchor="end" fontSize={10} fill={INK.dim}>
            dB · frequency in Hz (log scale)
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={notes.length ? notes.map(noteName).join(' ') : '—'} label="played" />
          <DemoStat value={heard.length ? heard.map(noteName).join(' ') : '—'} label="read from the peaks" tone={correct ? 'emerald' : 'rose'} />
          <DemoStat value={notes.length ? `${midiToFrequency(notes[0]).toFixed(1)} Hz` : '—'} label="lowest fundamental" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="Timbre"
          options={TIMBRES}
          value={timbre}
          onValueChange={(t) => {
            sound.stop();
            setTimbre(t);
          }}
        />
        <SoundControls
          playing={sound.playing}
          supported={sound.supported && notes.length > 0}
          onPlay={() => sound.play((ctx, out) => playPartials(ctx, out, partials.map((p) => ({ freq: p.freq, amp: 0.8 * p.amp }))))}
          onStop={sound.stop}
          playLabel="Play the chord"
        />
        <DemoNote>
          The chord is synthesised for {LENGTH} samples at {SR} per second and transformed with a Hann window and a {FFT}-point FFT, which has a bin every {fmtHz(SR / FFT)}. The triangles mark where each note’s harmonics should be, in its key’s colour. Notes are read back by walking up the peaks:
          a peak that is not a harmonic of a note already found starts a new note.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const fmtHz = (v: number) => `${v.toFixed(2)} Hz`;
