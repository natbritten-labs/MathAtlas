'use client';

import React, { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { aberrate, follow, lienardWiechert, radiatedPower, retarded, sheet, swingPeak, turnLine, type Moment } from '@/lib/electromagnetism/lienard';
import type { Vec } from '@/lib/electromagnetism/charges';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, arrow, clamp, drawCharge, fmt, label, line, paintGrid, percent, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** A charge shaken by hand, with the exact field it makes. Lengths in units with c = 1. */

const WIDE = 12;
/** Units that light goes in a second of watching. */
const PACE = 3;
const STEP = 0.025;
const LINES = 28;
const STRIP = 116;
/** How much of the past the traces show. */
const SHOWN = 14;
type Mode = 'hand' | 'line' | 'circle' | 'taps';

interface State {
  t: number;
  samples: Moment[];
  /** Directions in which each field line was sent out, one array for every sample. */
  sent: Float32Array[];
  heard: [number, number, number][];
  target: Vec;
  phase: number;
}
const LONGEST = Math.ceil((WIDE * 1.5) / STEP);
function begin(): State {
  const still: Moment = { t: 0, x: -1.5, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 };
  const fan = Float32Array.from({ length: 2 * LINES }, (_, k) => aberrate((2 * Math.PI * ((k >> 1) + 0.5)) / LINES, 0, 0)[k % 2]);
  return { t: 0, samples: [still], sent: [fan], heard: [], target: [-1.5, 0], phase: 0 };
}

export function ShakenChargeDemo() {
  const [mode, setMode] = useState<Mode>('line');
  const [speed, setSpeed] = useState(0.5);
  const [ear, setEar] = useState<Vec>([3.4, 1]);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [frame, redraw] = useRedraw();
  const sim = useRef<State | null>(null);
  const grid = useRef(new Float32Array(0));
  const s = (sim.current ??= begin());
  const ph = Math.max(1, h - STRIP);
  const u = w / WIDE;
  const X = (x: number) => w / 2 + x * u;
  const Y = (y: number) => ph / 2 - y * u;
  const tall = ph / u;

  const advance = (dt: number) => {
    const n = Math.max(1, Math.min(8, Math.round((dt * PACE) / STEP)));
    for (let i = 0; i < n; i++) {
      const old = s.samples[s.samples.length - 1];
      const size = 0.5;
      if (mode !== 'hand') {
        s.phase += (STEP * speed) / size;
        const c = Math.cos(s.phase);
        const d = Math.sin(s.phase);
        if (mode === 'line') s.target = [-1.5, size * d];
        else if (mode === 'circle') s.target = [-1.5 + size * c, size * d];
        else s.target = [-1.5, (Math.floor(s.phase / 2.6) % 2) * 1.1 - 0.55];
      }
      const m = follow(old, s.target[0], s.target[1], mode === 'hand' ? 2.4 : mode === 'taps' ? 1 + 5 * speed : 9, STEP);
      const fan = new Float32Array(2 * LINES);
      const was = s.sent[s.sent.length - 1];
      for (let k = 0; k < LINES; k++) {
        const v = turnLine([was[2 * k], was[2 * k + 1]], old, m, STEP);
        fan[2 * k] = v[0];
        fan[2 * k + 1] = v[1];
      }
      s.samples.push(m);
      s.sent.push(fan);
      s.t = m.t;
      if (s.samples.length > LONGEST) {
        s.samples.shift();
        s.sent.shift();
      }
      const then = retarded({ dt: STEP, samples: s.samples }, ear[0], ear[1], s.t);
      const f = lienardWiechert(then, ear[0], ear[1], 0.2);
      const r = Math.max(0.2, Math.hypot(ear[0] - m.x, ear[1] - m.y));
      s.heard.push([s.t, -(((ear[0] - m.x) * m.ay - (ear[1] - m.y) * m.ax) / (r * r)), f.b]);
      if (s.heard.length > SHOWN / STEP) s.heard.shift();
    }
  };
  // A stretch of the past, so that the first picture already has waves in it.
  if (s.samples.length < 2) for (let i = 0; i < 80; i++) advance((8 * STEP) / PACE);
  useSimLoop(
    (dt) => {
      advance(dt);
      redraw();
    },
    running,
    box,
  );
  const now = s.samples[s.samples.length - 1];
  const v = Math.hypot(now.vx, now.vy);
  const gap = Math.hypot(ear[0] - now.x, ear[1] - now.y);
  const then = retarded({ dt: STEP, samples: s.samples }, ear[0], ear[1], s.t);

  const canvas = useCanvas(
    (ctx) => {
      if (!w || h < STRIP + 60) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, ph);
      ctx.clip();
      const nx = Math.round(w / 6);
      const ny = Math.round(ph / 6);
      if (grid.current.length !== nx * ny) grid.current = new Float32Array(nx * ny);
      const g = grid.current;
      sheet({ dt: STEP, samples: s.samples }, s.t, nx, ny, (i, j) => [((i + 0.5) / nx - 0.5) * WIDE, (0.5 - (j + 0.5) / ny) * tall], g);
      paintGrid(ctx, nx, ny, { x: 0, y: 0, w, h: ph }, (k, c) => {
        const a = 0.7 * (1 - Math.exp(-1.1 * Math.abs(g[k])));
        const hot = g[k] > 0 ? [45, 212, 191] : [139, 92, 246];
        c[0] = 10 + (hot[0] - 10) * a;
        c[1] = 10 + (hot[1] - 10) * a;
        c[2] = 26 + (hot[2] - 26) * a;
      });
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK.E;
      ctx.globalAlpha = 0.9;
      const last = s.samples.length - 1;
      for (let k = 0; k < LINES; k++) {
        ctx.beginPath();
        ctx.moveTo(X(now.x), Y(now.y));
        for (let i = last; i >= 0; i--) {
          const m = s.samples[i];
          const d = s.t - m.t;
          ctx.lineTo(X(m.x + d * s.sent[i][2 * k]), Y(m.y + d * s.sent[i][2 * k + 1]));
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (mode === 'hand') line(ctx, X(now.x), Y(now.y), X(s.target[0]), Y(s.target[1]), 'rgba(248, 250, 252, 0.6)', 1.5, [3, 4]);
      drawCharge(ctx, X(now.x), Y(now.y), 11, 1);
      if (v > 0.03) arrow(ctx, X(now.x), Y(now.y), X(now.x) + (now.vx * 62), Y(now.y) - now.vy * 62, INK.force, 2.4);
      // Where the news now reaching the listener set out.
      line(ctx, X(then.x), Y(then.y), X(ear[0]), Y(ear[1]), INK.measured, 1.4, [5, 5]);
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(X(then.x), Y(then.y), 7, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();

      line(ctx, 0, ph, w, ph, 'rgba(148, 163, 184, 0.35)', 1);
      const half = STRIP / 2;
      const T = (t: number) => w - 12 - ((s.t - t) / SHOWN) * (w - 24);
      for (const [q, name, colour] of [[1, 'sent now, towards the listener', INK.force], [2, 'heard now by the listener', INK.B]] as const) {
        const mid = ph + half * (q - 1) + half / 2 + 8;
        const top = s.heard.reduce((a, b) => Math.max(a, Math.abs(b[q])), 0.02);
        line(ctx, 12, mid, w - 12, mid, INK.grid, 1);
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        s.heard.forEach((b, i) => {
          const y = mid - (b[q] / top) * (half / 2 - 9);
          if (i) ctx.lineTo(T(b[0]), y);
          else ctx.moveTo(T(b[0]), y);
        });
        ctx.stroke();
        label(ctx, name, 12, ph + half * (q - 1) + 10, colour);
      }
      // One moment, twice: sent, then heard.
      if (s.t - then.t < SHOWN) {
        line(ctx, T(then.t), ph + 16, T(then.t), ph + half - 2, INK.measured, 1.6);
        line(ctx, T(then.t), ph + half - 2, T(s.t), ph + half + 12, INK.measured, 1.6, [5, 5]);
      }
    },
    [w, h, frame, ear, mode],
  );
  const reach = tall / 2 - 0.35;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[450px] w-full overflow-hidden sm:h-[570px]" style={{ background: INK.background }}>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`A charge moving at ${percent(v, 0)} of the speed of light with its field lines. Kinks in the lines run outwards at the speed of light.`} />
        {w > 0 && (
          <Grips
            grips={[
              { x: X(mode === 'hand' ? s.target[0] : now.x), y: Y(mode === 'hand' ? s.target[1] : now.y), name: 'Take hold of the charge', value: `speed ${percent(v, 0)} of light`, ring: mode === 'hand', size: 54 },
              { x: X(ear[0]), y: Y(ear[1]), name: 'Listener', value: `${fmt(gap, 1)} units from the charge`, colour: INK.measured },
            ]}
            step={14}
            onDown={(i) => {
              if (i === 0 && mode !== 'hand') {
                s.target = [now.x, now.y];
                setMode('hand');
                setRunning(true);
              }
            }}
            onMove={(i, x, y) => {
              const p: Vec = [clamp((x - w / 2) / u, -WIDE / 2 + 0.3, WIDE / 2 - 0.3), clamp((ph / 2 - y) / u, -reach, reach)];
              if (i === 1) return setEar(p);
              if (mode !== 'hand') setMode('hand');
              s.target = p;
              if (running) redraw();
              else {
                advance(0.05);
                redraw();
              }
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup aria-label="How the charge moves" options={[{ value: 'hand', label: 'By hand' }, { value: 'line', label: 'Up and down' }, { value: 'circle', label: 'Round a circle' }, { value: 'taps', label: 'Sudden jumps' }]} value={mode} onValueChange={(m) => { if (m === 'hand') s.target = [now.x, now.y]; setMode(m); }} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <LabeledSlider label={mode === 'taps' ? 'Force of the jumps' : 'Speed of the motion'} value={speed} displayValue={mode === 'taps' ? percent(speed, 0) : `about ${percent(speed, 0)} of c`} min={0.1} max={0.92} step={0.01} disabled={mode === 'hand'} onValueChange={setSpeed} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(v, 0)} label="of the speed of light, now" />
          <DemoStat value={fmt(radiatedPower(now), 2)} label="power thrown off now, scaled" />
          <DemoStat value={`${fmt((s.t - then.t) / PACE, 2)} s`} label="for the news to reach the listener, at this pace" />
        </div>
        <DemoCallout>
          {mode === 'hand' ? (
            <>The lines near the charge know where it is. Those further out still point to where it was, or would have been, when their news set out. Flick the charge and follow the kink. Then hold it still: the field settles and nothing more is sent.</>
          ) : mode === 'taps' ? (
            <>Each jump leaves a kinked shell that spreads at the speed of light. Between shells the lines are straight again. Only a change of velocity sends anything out, and it sends least along the line of the jump.</>
          ) : mode === 'circle' ? (
            speed > 0.6 ? <>Near the speed of light the kinks pile up ahead of the charge and the field sweeps round like the beam of a lighthouse. Electron rings make fierce X-rays this way.</> : <>Going round a circle at steady speed is still changing velocity, so waves leave in a spiral. A classical electron circling a nucleus would lose its energy like this in about a hundred-billionth of a second.</>
          ) : speed > 0.55 ? (
            <>The kinks have joined up into a wave, and nothing goes out along the line of the motion itself. At this speed the wave is no longer strongest straight out to the sides: it leans towards the way the charge is going, first up and then down, and most of it leaves about {fmt((swingPeak(speed) * 180) / Math.PI, 0)}° from the line. Slow the charge down.</>
          ) : (
            <>The kinks have joined up into a wave. It is strongest sideways and missing along the line of the motion, which is why an upright aerial sends most of its power towards the horizon.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric field lines</Key>
          <Key colour={INK.B}>magnetic field of the wave, towards you</Key>
          <Key colour="#8b5cf6">and away from you</Key>
          <Key colour={INK.measured} dashed>news now arriving, and where it set out</Key>
          <Key colour={INK.force}>velocity of the charge</Key>
        </Legend>
        <DemoNote>
          The exact field of a moving point charge, found by Alfred-Marie Liénard in 1898 and Emil Wiechert in 1900. Light crosses the picture in {fmt(WIDE / PACE, 0)} seconds: a view a metre wide, slowed down more than a billion times. The wave’s shading is multiplied by distance, since it really fades as one over the distance. The lines are a flat slice, evenly spread at the charge when it rests, so their crowding shows the pattern and not the exact strength.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
