'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { playPartials } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { beatFrequency, beatSignal } from '@/lib/waves/sound';
import { CanvasBox, INK, Key, Legend, fmt, label, line, polyline, useCanvas, useDemoSound } from '../shared/kit';

/**
 * Two pure tones a few hertz apart, and their sum over one second. The envelope swells and fades
 * |f₁ − f₂| times a second. The number of fades is also counted from the sampled signal.
 */

const F1 = 440;
const RATE = 8000;

/** Count the fades in `seconds` of signal: local minima of the loudness in short windows. */
function countFades(f2: number, seconds: number): number {
  const window = Math.round(RATE / F1); // one cycle
  const loud: number[] = [];
  for (let s = 0; s + window < seconds * RATE; s += window) {
    let sum = 0;
    for (let j = 0; j < window; j++) sum += beatSignal(F1, f2, (s + j) / RATE).value ** 2;
    loud.push(Math.sqrt(sum / window));
  }
  const top = Math.max(...loud);
  let fades = 0;
  let below = false;
  for (const v of loud) {
    if (!below && v < 0.35 * top) {
      below = true;
      fades++;
    } else if (below && v > 0.5 * top) below = false;
  }
  return fades;
}

export function BeatsDemo() {
  const [f2, setF2] = useState(444);
  const box = useRef<HTMLDivElement>(null);
  const sound = useDemoSound(box);
  const beat = beatFrequency(F1, f2);
  const fades = useMemo(() => countFades(f2, 4), [f2]);

  const playTone = (freqs: number[]) => sound.play((ctx, out) => playPartials(ctx, out, freqs.map((freq) => ({ freq, amp: 0.45 }))));
  const tune = (v: number) => {
    setF2(v);
    if (sound.playing) playTone([F1, v]);
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 12;
      const right = width - 12;
      const X = (t: number) => left + t * (right - left);
      const rows = [height * 0.28, height * 0.74];
      // Top: a close-up of both tones, where they slip out of step.
      const zoom = 0.02;
      const n = Math.floor(width * 2);
      const a: [number, number][] = [];
      const b: [number, number][] = [];
      // Start the close-up at the first fade, or at zero when the tones are equal.
      const t0 = beat > 0 ? Math.max(0, 0.5 / beat - zoom / 2) : 0;
      for (let j = 0; j <= n; j++) {
        const t = t0 + (zoom * j) / n;
        a.push([X(j / n), rows[0] - 30 * Math.sin(2 * Math.PI * F1 * t)]);
        b.push([X(j / n), rows[0] - 30 * Math.sin(2 * Math.PI * f2 * t)]);
      }
      polyline(ctx, a, INK.wave, 1.8);
      polyline(ctx, b, INK.other, 1.8);
      label(ctx, beat > 0 ? 'both tones, 0.02 s around the first fade' : 'both tones, 0.02 s: exactly in step', left, 14, INK.dim);
      // Bottom: one second of the sum. At hundreds of cycles per second it fills in, so draw
      // the filled band between the largest and smallest values in each pixel column.
      line(ctx, left, rows[1], right, rows[1], INK.grid, 1, [3, 4]);
      const cols = Math.floor(right - left);
      ctx.fillStyle = INK.measured;
      const amp = height * 0.1;
      for (let i = 0; i < cols; i++) {
        let lo = Infinity;
        let hi = -Infinity;
        for (let s = 0; s < 12; s++) {
          const v = beatSignal(F1, f2, (i + s / 12) / cols).value;
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
        ctx.fillRect(left + i, rows[1] - hi * amp, 1, Math.max(1, (hi - lo) * amp));
      }
      const env: [number, number][] = [];
      const envDown: [number, number][] = [];
      for (let j = 0; j <= n; j++) {
        const e = beatSignal(F1, f2, j / n).envelope * amp;
        env.push([X(j / n), rows[1] - e]);
        envDown.push([X(j / n), rows[1] + e]);
      }
      polyline(ctx, env, INK.exact, 1.5, [5, 4]);
      polyline(ctx, envDown, INK.exact, 1.5, [5, 4]);
      label(ctx, 'their sum, one second', left, rows[1] - 2 * amp - 14, INK.measured);
    },
    [f2],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Tones of 440 and ${fmt(f2, 1)} hertz and their sum, which fades ${fmt(beat, 1)} times a second`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Second tone (the first is 440 Hz)" value={f2} displayValue={`${fmt(f2, 1)} Hz`} min={430} max={520} step={0.5} onValueChange={tune} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => tune(440)}>In tune</ActionButton>
          <ActionButton onClick={() => tune(441)}>1 Hz apart</ActionButton>
          <ActionButton onClick={() => tune(448)}>8 Hz apart</ActionButton>
          <ActionButton onClick={() => tune(495)}>A whole tone apart</ActionButton>
        </div>
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={() => playTone([F1, f2])} onStop={sound.stop} playLabel="Play both tones" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(beat, 1)} Hz`} label="beats: |f_1 − f_2|" tone="teal" />
          <DemoStat value={beat <= 40 ? `${fades} in 4 s` : '—'} label="fades counted in the signal" tone="amber" />
          <DemoStat value={`${fmt((F1 + f2) / 2, 1)} Hz`} label="pitch you hear while they beat" />
        </div>
        <DemoCallout>
          {beat < 0.25 ? (
            <>The two tones match, so the sum is steady. This is how musicians tune: they turn the peg until the beating slows and stops.</>
          ) : beat <= 15 ? (
            <>
              The tones slip in and out of step {fmt(beat, 1)} times a second. In step they add to a loud sound; half a cycle out of step they cancel. You hear one note of{' '}
              {fmt((F1 + f2) / 2, 1)} Hz, swelling and fading.
            </>
          ) : beat <= 40 ? (
            <>At {fmt(beat, 0)} beats a second the swelling is too fast to follow, and the sound turns rough and buzzy.</>
          ) : (
            <>With the tones {fmt(beat, 0)} Hz apart the ear separates them and hears two notes. The sum still has the same envelope; it is your ear that has changed how it listens.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>440 Hz</Key>
          <Key colour={INK.other}>second tone</Key>
          <Key colour={INK.measured}>sum</Key>
          <Key colour={INK.exact} dashed>
            envelope 2|cos π(f<sub>1</sub> − f<sub>2</sub>)t|
          </Key>
        </Legend>
        <DemoNote>
          Identity used: sin a + sin b = 2 sin((a + b)/2) cos((a − b)/2). The fades are counted from the loudness of the summed signal in windows one cycle long, sampled {RATE} times a
          second. Where exactly roughness gives way to two notes differs from person to person.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
