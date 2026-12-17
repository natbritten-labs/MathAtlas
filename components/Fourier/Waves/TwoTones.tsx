'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { beatEnvelope, beatFrequency, interferenceAmplitude, sineAt, superpose, type Sine } from '@/lib/fourier/waves';

/**
 * Two sine waves and their sum. The top panel is a close-up of a few milliseconds; the bottom one
 * shows a whole second, where nearby frequencies beat. The sum is played as a one-second loop,
 * which joins seamlessly because both frequencies are whole numbers of hertz.
 */

type Preset = 'beats' | 'interference' | 'octave' | 'fifth';
const PRESETS: { value: Preset; label: string; f1: number; f2: number; a2: number; phase: number }[] = [
  { value: 'beats', label: 'Beats', f1: 440, f2: 444, a2: 1, phase: 0 },
  { value: 'interference', label: 'Same pitch', f1: 440, f2: 440, a2: 1, phase: 120 },
  { value: 'octave', label: 'Octave', f1: 220, f2: 440, a2: 0.6, phase: 0 },
  { value: 'fifth', label: 'Fifth', f1: 440, f2: 660, a2: 0.7, phase: 0 },
];

const W = 600;
const CLOSE_H = 226;
const LONG_H = 186;
const CLOSE_MS = 12;
const SAMPLE_RATE = 44100;

/** Simple whole-number frequency ratios and the musical intervals they make. */
const INTERVALS: [number, number, string][] = [
  [2, 1, 'an octave'],
  [3, 2, 'a perfect fifth'],
  [4, 3, 'a perfect fourth'],
  [5, 4, 'a major third'],
  [6, 5, 'a minor third'],
  [5, 3, 'a major sixth'],
  [3, 1, 'an octave and a fifth'],
];

function intervalName(f1: number, f2: number): string | null {
  const hi = Math.max(f1, f2);
  const lo = Math.min(f1, f2);
  if (!(lo > 0)) return null;
  for (const [p, q, name] of INTERVALS) if (Math.abs(hi / lo - p / q) < 0.004) return name;
  return null;
}

export function TwoTones() {
  const [preset, setPreset] = useState<Preset>('beats');
  const [f1, setF1] = useState(440);
  const [f2, setF2] = useState(444);
  const [a1, setA1] = useState(1);
  const [a2, setA2] = useState(1);
  const [phase, setPhase] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);

  const w1: Sine = { amp: a1, freq: f1, phase: 0 };
  const w2: Sine = { amp: a2, freq: f2, phase: (phase * Math.PI) / 180 };
  const peak = Math.max(0.2, a1 + a2);

  const choose = (p: Preset) => {
    const d = PRESETS.find((x) => x.value === p)!;
    setPreset(p);
    setF1(d.f1);
    setF2(d.f2);
    setA1(1);
    setA2(d.a2);
    setPhase(d.phase);
    sound.stop();
  };

  // Close-up: the two waves and their sum over a few milliseconds.
  const close = makeFrame(W, CLOSE_H, [0, CLOSE_MS], [-peak * 1.1, peak * 1.1], { left: 36, top: 26, bottom: 34 });
  const ms = (t: number) => t / 1000;

  // A whole second, drawn as the range the sum covers in each pixel column.
  const LONG = makeFrame(W, LONG_H, [0, 1], [-peak * 1.1, peak * 1.1], { left: 36, top: 26, bottom: 34 });
  const band = useMemo(() => {
    const cols = 280;
    const sub = 48;
    const xs: number[] = [];
    const lo: number[] = [];
    const hi: number[] = [];
    for (let c = 0; c < cols; c++) {
      let mn = Infinity;
      let mx = -Infinity;
      for (let s = 0; s < sub; s++) {
        const v = superpose([w1, w2], (c + s / sub) / cols);
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
      xs.push((c + 0.5) / cols);
      lo.push(mn);
      hi.push(mx);
    }
    return { xs, lo, hi };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f1, f2, a1, a2, phase]);
  const bandPath =
    linePath(band.xs, band.hi, LONG) +
    linePath(band.xs.slice().reverse(), band.lo.slice().reverse(), LONG).replace(/^M/, 'L') +
    'Z';

  const df = beatFrequency(f1, f2);
  const dPhase = (phase * Math.PI) / 180;
  const same = df === 0;
  const amp = interferenceAmplitude(a1, a2, dPhase);
  const interval = intervalName(f1, f2);

  let message: string;
  if (a1 === 0 && a2 === 0) message = 'Both waves have amplitude 0, so there is nothing to add and nothing to hear.';
  else if (a1 === 0 || a2 === 0) message = 'One wave has amplitude 0, so the sum is just the other wave.';
  else if (same) {
    const pct = amp / (a1 + a2);
    message =
      Math.abs(phase) < 5
        ? `Same frequency and in step: the crests line up and add. The sum has amplitude ${fmt(amp, 2)} = ${fmt(a1, 2)} + ${fmt(a2, 2)}. This is constructive interference.`
        : Math.abs(Math.abs(phase) - 180) < 5
          ? `Half a cycle apart: every crest meets a trough. The sum has amplitude |${fmt(a1, 2)} − ${fmt(a2, 2)}| = ${fmt(amp, 2)}${amp < 0.01 ? ', silence from two sounds' : ''}. This is destructive interference.`
          : `Same frequency, ${Math.abs(phase)}° apart: the sum is one sine of the same pitch with amplitude √(a₁² + a₂² + 2a₁a₂cos Δφ) = ${fmt(amp, 2)}, ${Math.round(pct * 100)}% of the in-step maximum.`;
  } else if (df <= 20)
    message = `The frequencies differ by ${df} Hz, so the waves drift in and out of step ${df} time${df === 1 ? '' : 's'} a second. You hear one tone at about ${fmt((f1 + f2) / 2, 0)} Hz swelling and fading: ${df} beat${df === 1 ? '' : 's'} per second. Tuners listen for the beats to slow and stop.`;
  else if (df <= 40) message = `${df} beats a second is too fast to count: the ear hears it as roughness rather than a pulse.`;
  else
    message = interval
      ? `${f1} Hz and ${f2} Hz are in a simple ratio, ${interval}: the sum repeats exactly every ${fmt(1000 / gcdHz(f1, f2), 1)} ms, and you hear two notes that blend.`
      : gcdHz(f1, f2) < 20
        ? `The waves are far apart in frequency, so the ear separates them into two notes. The sum still repeats, every 1/${gcdHz(f1, f2)} of a second, but that is too slow to hear as a pitch.`
        : `The waves are far apart in frequency, so the ear separates them into two notes. The sum repeats ${gcdHz(f1, f2)} times a second, since both are harmonics of ${gcdHz(f1, f2)} Hz, but their ratio is not a simple one, so the notes do not blend.`;

  const play = () =>
    sound.play((ctx, out) => {
      // One second at the context's rate; whole-hertz frequencies make it loop without a seam.
      const rate = ctx.sampleRate || SAMPLE_RATE;
      const n = Math.round(rate);
      const buf = new Float32Array(n);
      const scale = 0.9 / Math.max(1e-9, a1 + a2);
      for (let i = 0; i < n; i++) buf[i] = superpose([w1, w2], i / rate) * scale;
      return playSamples(ctx, out, buf, rate, { loop: true });
    });

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <svg viewBox={`0 0 ${W} ${CLOSE_H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The two waves and their sum over a few milliseconds">
          <Axes frame={close} />
          <text x={close.right} y={close.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            milliseconds
          </text>
          <path d={functionPath((t) => sineAt(w1, ms(t)), close, 600)} fill="none" stroke={INK.signal} strokeWidth={1.5} strokeOpacity={0.8} />
          <path d={functionPath((t) => sineAt(w2, ms(t)), close, 600)} fill="none" stroke={INK.approx} strokeWidth={1.5} strokeOpacity={0.8} />
          <path d={functionPath((t) => superpose([w1, w2], ms(t)), close, 600)} fill="none" stroke={INK.text} strokeWidth={2.2} />
          <text x={W - 12} y={18} fontSize={11} fill={INK.dim} textAnchor="end">
            <tspan fill={INK.signal}>wave 1</tspan> + <tspan fill={INK.approx}>wave 2</tspan> = <tspan fill={INK.text}>sum</tspan>
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${LONG_H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The sum over one second, with its beat envelope">
          <Axes frame={LONG} />
          <text x={LONG.right} y={LONG.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            seconds
          </text>
          <path d={bandPath} fill={INK.text} fillOpacity={0.35} stroke="none" />
          <path d={functionPath((t) => beatEnvelope(w1, w2, t), LONG, 800)} fill="none" stroke={INK.exact} strokeWidth={1.5} strokeDasharray="5 3" />
          <path d={functionPath((t) => -beatEnvelope(w1, w2, t), LONG, 800)} fill="none" stroke={INK.exact} strokeWidth={1.5} strokeDasharray="5 3" />
          <text x={W - 12} y={18} fontSize={11} fill={INK.exact} textAnchor="end">
            envelope
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${df} Hz`} label="beat rate |f₁ − f₂|" />
          <DemoStat value={same ? fmt(amp, 2) : `${fmt(Math.abs(a1 - a2), 2)} to ${fmt(a1 + a2, 2)}`} label={same ? 'amplitude of the sum' : 'envelope swings between'} />
          <DemoStat value={`${fmt((f1 + f2) / 2, 0)} Hz`} label="average frequency" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Starting point" options={PRESETS} value={preset} onValueChange={choose} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="f₁ (violet)" aria-label="frequency of wave 1" value={f1} min={110} max={880} onValueChange={setF1} displayValue={`${f1} Hz`} />
          <LabeledSlider label="f₂ (amber)" aria-label="frequency of wave 2" value={f2} min={110} max={880} onValueChange={setF2} displayValue={`${f2} Hz`} />
          <LabeledSlider label="amplitude a₁" aria-label="amplitude of wave 1" value={a1} min={0} max={1} step={0.05} onValueChange={setA1} displayValue={fmt(a1, 2)} />
          <LabeledSlider label="amplitude a₂" aria-label="amplitude of wave 2" value={a2} min={0} max={1} step={0.05} onValueChange={setA2} displayValue={fmt(a2, 2)} />
          <LabeledSlider label="phase of wave 2, Δφ" aria-label="phase of wave 2" value={phase} min={-180} max={180} step={5} onValueChange={setPhase} displayValue={`${phase}°`} />
        </div>
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play the sum" />
        <DemoNote>
          Each wave is a sin(2πft + φ). The dashed envelope is √(a₁² + a₂² + 2a₁a₂cos(2π(f₁ − f₂)t + Δφ)), computed, not traced: the sum never leaves it. The
          bottom panel shades the range the sum covers in each pixel column, because a second of a 440 Hz tone holds 440 cycles. Sound plays a one-second loop
          of the sum at a comfortable volume; change a slider and press Play again to hear the change.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** Greatest common divisor of two whole-number frequencies: the sum repeats gcd times a second. */
function gcdHz(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return Math.max(1, x);
}
