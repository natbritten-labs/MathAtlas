'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { TONE_GAIN, beatFrequency, beatSample, toneSchedule } from '@/lib/geometry/identities';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { FN } from './shared';

/**
 * Two tones of nearby frequencies f₁ and f₂ and their sum. Since
 * sin a + sin b = 2 sin((a + b)/2) cos((a − b)/2), the sum is a tone at the
 * average frequency whose loudness swells and fades with the envelope
 * 2 cos(π(f₁ − f₂)t): |f₁ − f₂| beats a second.
 */

const TONE1 = INK.other; // lime
const TONE2 = FN.sec; // fuchsia
type Slow = 10 | 40 | 160;
const SLOWS: { value: Slow; label: string }[] = [
  { value: 10, label: '10× slower' },
  { value: 40, label: '40× slower' },
  { value: 160, label: '160× slower' },
];

/** Length of the whole-picture window, s: two beats, kept between 25 ms and 2 s. */
function windowLength(f1: number, f2: number): number {
  const d = beatFrequency(f1, f2);
  return d > 1e-9 ? Math.min(2, Math.max(0.025, 2 / d)) : 0.5;
}

/** Play the schedule from `toneSchedule` with the Web Audio API; returns a function that stops it early. */
function playTones(f1: number, f2: number, onEnd: () => void): () => void {
  const Ctx: typeof AudioContext | undefined =
    typeof window === 'undefined' ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) {
    onEnd();
    return () => {};
  }
  const ctx = new Ctx();
  const { segments, fade, total } = toneSchedule(f1, f2);
  const t0 = ctx.currentTime + 0.05;
  for (const seg of segments) {
    for (const f of seg.frequencies) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0, t0 + seg.start);
      gain.gain.linearRampToValueAtTime(TONE_GAIN, t0 + seg.start + fade);
      gain.gain.setValueAtTime(TONE_GAIN, t0 + seg.end - fade);
      gain.gain.linearRampToValueAtTime(0, t0 + seg.end);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + seg.start);
      osc.stop(t0 + seg.end + 0.02);
    }
  }
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    window.clearTimeout(timer);
    void ctx.close().catch(() => {});
    onEnd();
  };
  const timer = window.setTimeout(finish, (total + 0.3) * 1000);
  return finish;
}

export function BeatsPanel() {
  const [f1, setF1] = useState(440);
  const [f2, setF2] = useState(444);
  const [slow, setSlow] = useState<Slow>(40);
  const [running, setRunning] = useState(false);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stop = useRef<(() => void) | null>(null);

  // Stop any sound when the panel goes away.
  useEffect(() => () => stop.current?.(), []);

  const W = windowLength(f1, f2);
  const wrapT = (x: number) => ((x % W) + W) % W;

  useAnimationLoop((dt) => setT((old) => wrapT(old + dt / slow)), running);

  const ref = useCanvas((ctx, w, h) => drawBeats(ctx, w, h, f1, f2, wrapT(t), W), [f1, f2, t, W]);

  const listen = () => {
    if (playing) {
      stop.current?.();
      return;
    }
    setPlaying(true);
    stop.current = playTones(f1, f2, () => {
      stop.current = null;
      setPlaying(false);
    });
  };

  const d = beatFrequency(f1, f2);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[420px] w-full sm:h-[460px]"
          aria-label={`Two tones of ${fixed(f1, 1)} Hz and ${fixed(f2, 1)} Hz, close up, their sum close up, and the sum over ${fixed(W, 3)} seconds swelling and fading ${fixed(d, 1)} times a second.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="f₁, the first tone" value={f1} displayValue={`${fixed(f1, 1)} Hz`} min={400} max={480} step={0.5} onValueChange={setF1} />
          <LabeledSlider label="f₂, the second tone" value={f2} displayValue={`${fixed(f2, 1)} Hz`} min={400} max={480} step={0.5} onValueChange={setF2} tone="fuchsia" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => setT((old) => wrapT(old + W / 40))} onReset={() => { setRunning(false); setT(0); }} />
          <OptionGroup options={SLOWS} value={slow} onValueChange={setSlow} aria-label="Slow motion" />
          <ActionButton onClick={listen} primary={!playing} tone="amber">
            {playing ? 'Stop' : 'Listen'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="beat frequency |f₁ − f₂|" value={`${fixed(d, 1)} Hz`} tone="teal" />
          <DemoStat label="time from one swell to the next" value={d > 1e-9 ? `${fixed(1 / d, 3)} s` : '— (no beats)'} tone="teal" />
          <DemoStat label="pitch you hear, (f₁ + f₂)/2" value={`${fixed((f1 + f2) / 2, 2)} Hz`} />
          <DemoStat label="time in the sound, slowed down" value={`${fixed(wrapT(t) * 1000, 1)} ms`} />
        </div>
        <DemoCallout>
          {d < 1e-9
            ? 'The two tones are in tune: they stay in step, the sum never fades, and there are no beats. This is what a musician listens for when tuning one string against another, or against a tuning fork: the beats slow down as the two notes approach and stop when they agree.'
            : `Every ${fixed(1 / d, 3)} s the two waves drift from in step (they add, loud) to opposite (they cancel, silent) and back. The sum is a tone at ${fixed((f1 + f2) / 2, 2)} Hz inside the envelope 2 cos(π(f₁ − f₂)t), which reaches full size ${fixed(d, 1)} times a second. ${d > 15 ? 'Beats this fast blur into a rough sound rather than a pulse.' : 'Press Listen to hear it: musicians tune by ear by slowing these beats until they stop.'}`}
        </DemoCallout>
        <Legend>
          <Key colour={TONE1}>sin(2πf₁t)</Key>
          <Key colour={TONE2}>sin(2πf₂t)</Key>
          <Key colour={INK.measured}>their sum</Key>
          <Key colour={INK.exact} dashed>
            envelope ±2 cos(π(f₁ − f₂)t)
          </Key>
        </Legend>
        <DemoNote>
          The first two strips are close-ups about five waves long, taken at the moving marker in the bottom strip; Play moves
          the marker through the sound slowed down by the chosen factor. In the bottom strip the waves are too close
          together to separate, so the sum shows as a band whose width is its loudness. Listen plays the first tone, the
          second, then both together for two seconds, quietly; nothing plays until you press it.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawBeats(ctx: CanvasRenderingContext2D, w: number, h: number, f1: number, f2: number, t: number, W: number) {
  const left = 34;
  const right = w - 10;
  const plotW = Math.max(10, right - left);
  const rows = [
    { top: 10, bottom: h * 0.27 },
    { top: h * 0.31, bottom: h * 0.58 },
    { top: h * 0.64, bottom: h - 22 },
  ];
  const mean = (f1 + f2) / 2;
  // Close-ups: five mean periods, starting at a whole number of mean periods so the picture holds still.
  const zoom = 5 / mean;
  const z0 = Math.round(t * mean) / mean;

  const frame = (r: { top: number; bottom: number }, amp: number, name: string) => {
    const mid = (r.top + r.bottom) / 2;
    const sy = (v: number) => mid - (v / amp) * ((r.bottom - r.top) / 2);
    ctx.strokeStyle = INK.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, sy(amp));
    ctx.lineTo(right, sy(amp));
    ctx.moveTo(left, sy(-amp));
    ctx.lineTo(right, sy(-amp));
    ctx.stroke();
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(left, mid);
    ctx.lineTo(right, mid);
    ctx.stroke();
    label(ctx, String(amp), left - 5, sy(amp) + 4, INK.dim, 'right');
    label(ctx, `−${amp}`, left - 5, sy(-amp) + 4, INK.dim, 'right');
    label(ctx, name, left + 4, r.top + 2, INK.muted);
    return sy;
  };

  const curve = (sy: (v: number) => number, f: (tt: number) => number, from: number, span: number, colour: string, width = 2) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    const n = Math.max(2, Math.round(plotW));
    for (let i = 0; i <= n; i++) {
      const x = left + (i / n) * plotW;
      const y = sy(f(from + (i / n) * span));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  // Row 1: the two tones, close up.
  const s1 = frame(rows[0], 1, `the two tones, close up (${fixed(zoom * 1000, 1)} ms)`);
  curve(s1, (tt) => beatSample(f1, f2, tt).wave1, z0, zoom, TONE1);
  curve(s1, (tt) => beatSample(f1, f2, tt).wave2, z0, zoom, TONE2);

  // Row 2: their sum, close up, with the envelope.
  const s2 = frame(rows[1], 2, 'their sum, close up');
  ctx.setLineDash([5, 4]);
  curve(s2, (tt) => Math.abs(beatSample(f1, f2, tt).envelope), z0, zoom, INK.exact, 1.5);
  curve(s2, (tt) => -Math.abs(beatSample(f1, f2, tt).envelope), z0, zoom, INK.exact, 1.5);
  ctx.setLineDash([]);
  curve(s2, (tt) => beatSample(f1, f2, tt).sum, z0, zoom, INK.measured, 2.25);

  // Row 3: the sum over the whole window, drawn as a band (min to max in each pixel column).
  const s3 = frame(rows[2], 2, `the sum over ${W >= 0.1 ? `${fixed(W, 2)} s` : `${fixed(W * 1000, 0)} ms`}`);
  const cols = Math.max(2, Math.round(plotW));
  ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
  for (let i = 0; i < cols; i++) {
    const a = (i / cols) * W;
    const b = ((i + 1) / cols) * W;
    let lo = Infinity;
    let hi = -Infinity;
    for (let k = 0; k <= 24; k++) {
      const v = beatSample(f1, f2, a + ((b - a) * k) / 24).sum;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    const y0 = s3(hi);
    const y1 = s3(lo);
    ctx.fillRect(left + (i / cols) * plotW, y0, Math.max(1, plotW / cols), Math.max(1, y1 - y0));
  }
  ctx.setLineDash([5, 4]);
  curve(s3, (tt) => Math.abs(beatSample(f1, f2, tt).envelope), 0, W, INK.exact, 1.75);
  curve(s3, (tt) => -Math.abs(beatSample(f1, f2, tt).envelope), 0, W, INK.exact, 1.75);
  ctx.setLineDash([]);
  // The marker where the close-ups are taken.
  const x = left + (t / W) * plotW;
  ctx.fillStyle = 'rgba(96, 165, 250, 0.25)';
  ctx.fillRect(x, rows[2].top, Math.max(2, Math.min(right - x, (zoom / W) * plotW)), rows[2].bottom - rows[2].top);
  ctx.strokeStyle = INK.accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, rows[2].top);
  ctx.lineTo(x, rows[2].bottom);
  ctx.stroke();
  label(ctx, '0 s', left, h - 6, INK.dim, 'center');
  label(ctx, W >= 0.1 ? `${fixed(W, 2)} s` : `${fixed(W * 1000, 0)} ms`, right, h - 6, INK.dim, 'right');
}
