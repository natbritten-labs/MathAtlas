'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { WaveString, stringSpeed } from '@/lib/waves/string';
import { CanvasBox, INK, Key, Legend, PlayButtons, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A metre of string with a tension and mass per length the reader sets. A pulse is timed between
 * two marks to measure its speed, or the end is shaken steadily and the wavelength is measured
 * from the crests, giving v = fλ. Shown in slow motion.
 */

const POINTS = 501;
const SLOWMO = 0.4; // metres of string travelled per real second

type Mode = 'pulse' | 'sine';

export function WaveSpeedDemo() {
  const [tension, setTension] = useState(80);
  const [density, setDensity] = useState(4); // grams per metre
  const [freq, setFreq] = useState(400);
  const [mode, setMode] = useState<Mode>('pulse');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const str = useRef<WaveString | null>(null);
  const timing = useRef({ t1: NaN, t2: NaN });
  const carry = useRef(0);
  const c = stringSpeed(tension, density / 1000);

  const build = (m: Mode, speed: number, f: number) => {
    const w = new WaveString({ points: POINTS, speed, left: 'open', right: 'open', courant: 1 });
    if (m === 'pulse') w.setTravelling((x) => Math.exp(-(((x - 0.1) / 0.03) ** 2)), 1);
    else w.leftDrive = (t) => 0.5 * Math.sin(2 * Math.PI * f * t) * Math.min(1, (t * f) / 2);
    str.current = w;
    timing.current = { t1: NaN, t2: NaN };
  };
  if (!str.current) build(mode, c, freq);
  const reset = (m = mode, speed = c, f = freq) => {
    build(m, speed, f);
    redraw();
  };

  useSimLoop(
    (dt) => {
      const w = str.current!;
      carry.current += (dt * SLOWMO) / (w.c[0] * w.dt);
      let steps = Math.floor(carry.current);
      carry.current -= steps;
      steps = Math.min(steps, 400);
      for (let k = 0; k < steps; k++) {
        const before = w.peak();
        w.step();
        if (mode === 'pulse') {
          const after = w.peak();
          const mark = (x: number) => before.index < x * (w.n - 1) && after.index >= x * (w.n - 1);
          if (mark(0.3) && !Number.isFinite(timing.current.t1)) timing.current.t1 = w.t;
          if (mark(0.8) && !Number.isFinite(timing.current.t2)) timing.current.t2 = w.t;
        }
      }
      if (mode === 'pulse' && w.t * w.c[0] > 1.3) reset();
      redraw();
    },
    running,
    box,
  );

  const w = str.current!;
  const measuredSpeed = 0.5 / (timing.current.t2 - timing.current.t1);
  // Wavelength from upward zero crossings of the part of the string already filled with waves.
  let lambda = NaN;
  if (mode === 'sine') {
    const ups: number[] = [];
    const filled = Math.min(w.n - 1, Math.floor((w.t * w.c[0]) / w.dx));
    for (let i = 1; i < Math.max(0, filled); i++) if (w.u[i - 1] < 0 && w.u[i] >= 0) ups.push(w.x(i - 1) + (w.dx * -w.u[i - 1]) / (w.u[i] - w.u[i - 1]));
    if (ups.length >= 2) lambda = (ups[ups.length - 1] - ups[0]) / (ups.length - 1);
  }

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 20;
      const right = width - 20;
      const mid = height / 2 + 8;
      const amp = height * 0.3;
      const X = (x: number) => left + x * (right - left);
      line(ctx, left, mid, right, mid, INK.grid, 1, [3, 4]);
      // Ruler.
      for (let k = 0; k <= 10; k++) {
        line(ctx, X(k / 10), height - 14, X(k / 10), height - (k % 5 === 0 ? 24 : 19), INK.muted);
        if (k % 5 === 0) label(ctx, `${k / 10} m`, X(k / 10), height - 6, INK.dim, 'center');
      }
      if (mode === 'pulse') {
        for (const x of [0.3, 0.8]) {
          line(ctx, X(x), 22, X(x), height - 30, INK.measured, 1, [4, 4]);
          label(ctx, x === 0.3 ? 'start' : 'stop', X(x), 14, INK.measured, 'center');
        }
      }
      const pts: [number, number][] = [];
      for (let i = 0; i < w.n; i++) pts.push([X(w.x(i)), mid - w.u[i] * amp]);
      polyline(ctx, pts, INK.wave, 2.2);
      label(ctx, `t = ${fmt(w.t * 1000, 2)} ms`, left + 2, 14, INK.dim);
    },
    [tick, mode],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[200px] w-full" role="img" aria-label={`A metre of string under ${tension} newtons with ${density} grams per metre, carrying ${mode === 'pulse' ? 'a timed pulse' : 'a steady wave'}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'pulse', label: 'Time a pulse' },
            { value: 'sine', label: 'Shake steadily' },
          ]}
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            reset(m);
          }}
          aria-label="What to send"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => reset()} resetLabel="Start again" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Tension T" value={tension} displayValue={`${tension} N`} min={5} max={200} step={5} onValueChange={(v) => { setTension(v); reset(mode, stringSpeed(v, density / 1000)); }} />
          <LabeledSlider label="Mass per length μ" value={density} displayValue={`${fmt(density, 1)} g/m`} min={0.5} max={20} step={0.5} onValueChange={(v) => { setDensity(v); reset(mode, stringSpeed(tension, v / 1000)); }} />
          {mode === 'sine' && <LabeledSlider label="Frequency f" value={freq} displayValue={`${freq} Hz`} min={100} max={2000} step={20} onValueChange={(v) => { setFreq(v); reset(mode, c, v); }} />}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {mode === 'pulse' ? (
            <>
              <DemoStat value={Number.isFinite(measuredSpeed) ? `${fmt(measuredSpeed, 1)} m/s` : '–'} label="measured: 0.5 m ÷ time between marks" tone="amber" />
              <DemoStat value={`${fmt(c, 1)} m/s`} label="√(T/μ)" tone="teal" />
              <DemoStat value={`${fmt((timing.current.t2 - timing.current.t1) * 1000, 3)} ms`} label="time between the marks" />
            </>
          ) : (
            <>
              <DemoStat value={`${fmt(lambda * 100, 1)} cm`} label="wavelength measured from the crests" tone="amber" />
              <DemoStat value={`${fmt((c / freq) * 100, 1)} cm`} label="v/f" tone="teal" />
              <DemoStat value={`${fmt(freq * lambda, 1)} m/s`} label="f × measured λ" />
            </>
          )}
        </div>
        <DemoCallout>
          {mode === 'pulse' ? (
            Number.isFinite(measuredSpeed) ? (
              <>
                The pulse covered 0.5 m in {fmt((timing.current.t2 - timing.current.t1) * 1000, 2)} ms: {fmt(measuredSpeed, 0)} m/s, against √(T/μ) = {fmt(c, 0)} m/s. Quadruple the
                tension and the speed doubles; a heavier string is slower.
              </>
            ) : (
              <>The pulse is timed between the two yellow marks. Change the tension or the mass per length and time it again.</>
            )
          ) : (
            <>
              Each shake of the end makes one wavelength. In one second the end shakes f times and the wave advances by v, so v = fλ. Raise the frequency and the waves crowd
              together; the speed is set by the string alone.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>the string, in slow motion</Key>
          <Key colour={INK.measured} dashed>
            timing marks
          </Key>
        </Legend>
        <DemoNote>
          Real instrument strings run from a fraction of a gram per metre to tens of grams, under tens of newtons, so their waves travel at a few hundred metres a second. Solved by finite differences on {POINTS} points
          with absorbing ends, and played back slowed so that a wave crosses the metre in about 2.5 s. Displacements are exaggerated.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
