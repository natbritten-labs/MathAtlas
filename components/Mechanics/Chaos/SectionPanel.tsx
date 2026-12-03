'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  EQUAL_PENDULUM,
  type LyapunovEstimate,
  PENDULUM_STEP,
  type SectionOrbit,
  flipEnergy,
  lyapunovRun,
  newSectionOrbit,
  nextCrossing,
  pendulumEnergy,
  pendulumStepper,
  sectionLimit,
  sectionState,
} from '@/lib/mechanics/chaos';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, line, useRedraw, useStepBudget } from '../Oscillations/shared';
import { DEG, PointLayer, orbitColour, yInv } from './shared';

/**
 * The double pendulum’s Poincaré section: (θ₁, p₁) each time the lower arm
 * swings through straight down, anticlockwise. Every orbit in the picture has
 * the same energy. Equal 1 kg bobs on equal 1 m arms.
 */

const P = EQUAL_PENDULUM;
const CROSSINGS = 350;
const MOST_ORBITS = 40;
const PRESETS = [
  { E: 4, label: 'Low: 4 J' },
  { E: 12, label: '12 J' },
  { E: 18, label: '18 J' },
  { E: 30, label: 'High: 30 J' },
];

interface Orbit {
  seed: number[];
  live: SectionOrbit;
  painted: number;
  done: boolean;
  colour: string;
}

function makeOrbit(seed: number[], index: number): Orbit {
  return { seed, live: newSectionOrbit(P, seed), painted: 0, done: false, colour: orbitColour(index) };
}

/** The largest |θ₁| the energy allows on the section. */
function widest(E: number): number {
  const c = 1 - E / (2 * P.g);
  return c <= -1 ? Math.PI : Math.acos(c);
}

function fill(E: number): Orbit[] {
  const seeds: number[][] = [];
  const a = widest(E);
  const add = (x: number, p1: number) => {
    const state = sectionState(P, E, x, p1);
    if (state) seeds.push(state);
  };
  for (let i = 0; i < 9; i++) add(a * (-0.9 + (1.8 * i) / 8), 0);
  const top = sectionLimit(P, E, 0);
  for (let i = 0; i < 13; i++) add(0.02, top * (-0.95 + (1.9 * i) / 12));
  return seeds.map(makeOrbit);
}

export function SectionPanel() {
  const [E, setE] = useState(12);
  const [working, setWorking] = useState(true);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const orbits = useRef<Orbit[]>([]);
  if (!orbits.current.length) orbits.current = fill(12);
  const layer = useRef<PointLayer | null>(null);
  const stepper = useRef(pendulumStepper(P));
  const live = useRef<{ y: number[]; flash: number; lastX: number; lastP: number }>({ y: orbits.current[0].seed.slice(), flash: 0, lastX: NaN, lastP: NaN });
  const exponent = useRef<LyapunovEstimate | null>(null);
  const job = useRef<Generator<LyapunovEstimate> | null>(null);
  const budget = useStepBudget(PENDULUM_STEP);

  const follow = (state: number[]) => {
    live.current = { y: state.slice(), flash: 0, lastX: NaN, lastP: NaN };
    exponent.current = null;
    job.current = lyapunovRun(P, state, 300);
  };
  const started = useRef(false);
  if (!started.current) {
    started.current = true;
    follow(orbits.current[orbits.current.length >> 1].seed);
  }

  const choose = (next: number) => {
    setE(next);
    orbits.current = fill(next);
    follow(orbits.current[orbits.current.length >> 1].seed);
    layer.current = null;
    setWorking(true);
    redraw();
  };

  const edge = widest(E);
  const xMax = Math.min(Math.PI, edge * 1.06);
  const pMax = sectionLimit(P, E, 0) * 1.06;
  const plotFor = (width: number, height: number) =>
    makePlot(width, height, [-xMax, xMax], [-pMax, pMax], { left: 58, right: 10, top: 12, bottom: 38 });

  useChunkedLoop(
    (ms) => {
      const surface = layer.current;
      if (!surface) return true;
      const plot = plotFor(surface.width, surface.height);
      const until = performance.now() + ms;
      let busy = true;
      while (busy && performance.now() < until) {
        busy = false;
        for (const o of orbits.current) {
          if (o.done) continue;
          busy = true;
          if (!nextCrossing(P, stepper.current, o.live) || o.live.points.length >= 2 * CROSSINGS) o.done = true;
          for (; o.painted < o.live.points.length; o.painted += 2) {
            surface.dot(plot.x(o.live.points[o.painted]), plot.y(o.live.points[o.painted + 1]), o.colour, 1.6);
          }
          if (performance.now() > until) break;
        }
        for (let i = 0; i < 2 && job.current; i++) {
          const next = job.current.next();
          if (next.done) job.current = null;
          else {
            exponent.current = next.value;
            busy = true;
          }
        }
      }
      if (!running) redraw();
      return busy;
    },
    working,
    { budgetMs: 9, onDone: () => setWorking(false) },
  );

  const run = (steps: number) => {
    const l = live.current;
    for (let i = 0; i < steps; i++) {
      const before = Math.floor(l.y[1] / (2 * Math.PI));
      stepper.current(l.y, PENDULUM_STEP);
      if (Math.floor(l.y[1] / (2 * Math.PI)) > before) {
        // Restate the crossing as a section point; a 1/400 s step is fine enough for the marker.
        const point = newSectionOrbit(P, l.y).points;
        l.lastX = point[0];
        l.lastP = point[1];
        l.flash = 1;
      }
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    live.current.flash = Math.max(0, live.current.flash - 2 * dt);
    run(budget(dt));
  }, running);

  const mapRef = useCanvas(
    (ctx, width, height) => {
      if (!layer.current || layer.current.width !== width || layer.current.height !== height) {
        layer.current = new PointLayer(width, height);
        // Dots already found are painted again at the new size.
        for (const o of orbits.current) o.painted = 0;
        const plot = plotFor(width, height);
        for (const o of orbits.current) {
          for (; o.painted < o.live.points.length; o.painted += 2) {
            layer.current.dot(plot.x(o.live.points[o.painted]), plot.y(o.live.points[o.painted + 1]), o.colour, 1.6);
          }
        }
      }
      const plot = plotFor(width, height);
      drawAxes(ctx, plot, niceTicks(-xMax / DEG, xMax / DEG, 6).map((v) => v * DEG), niceTicks(-pMax, pMax, 6), {
        xLabel: 'angle of the upper arm θ_1 (degrees)',
        yLabel: 'momentum p_1 (kg m²/s)',
        fmtX: (v) => fixed(v / DEG, 0),
        fmtY: (v) => fixed(v, pMax > 5 ? 0 : 1),
      });
      // The edge of what this energy allows.
      ctx.save();
      ctx.strokeStyle = INK.conserved;
      ctx.lineWidth = 1.5;
      for (const sign of [1, -1]) {
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const x = edge * (-1 + (2 * i) / 200) * 0.99999;
          const limit = sectionLimit(P, E, x);
          const y = plot.y(sign * (Number.isFinite(limit) ? limit : 0));
          if (i) ctx.lineTo(plot.x(x), y);
          else ctx.moveTo(plot.x(x), y);
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.drawImage(layer.current.canvas, 0, 0, width, height);
      const l = live.current;
      if (Number.isFinite(l.lastX)) {
        disc(ctx, plot.x(l.lastX), plot.y(l.lastP), 4 + 5 * l.flash, '#f8fafc');
      }
    },
    [tick, E],
  );

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const l = live.current;
      const scale = Math.min(width - 24, height - 40) / 2 / (P.l1 + P.l2);
      const cx = width / 2;
      const cy = height / 2 + 4;
      const x1 = cx + scale * P.l1 * Math.sin(l.y[0]);
      const y1 = cy + scale * P.l1 * Math.cos(l.y[0]);
      const x2 = x1 + scale * P.l2 * Math.sin(l.y[1]);
      const y2 = y1 + scale * P.l2 * Math.cos(l.y[1]);
      line(ctx, x1, y1, x1, y1 + scale * P.l2, INK.muted, 1, [3, 4]);
      line(ctx, cx, cy, x1, y1, INK.text, 2.5);
      line(ctx, x1, y1, x2, y2, l.flash > 0.3 ? '#f8fafc' : INK.text, l.flash > 0.3 ? 5 : 2.5);
      disc(ctx, cx, cy, 3, INK.text);
      disc(ctx, x1, y1, 8, INK.body);
      disc(ctx, x2, y2, 8, INK.body);
      label(ctx, 'one motion of this energy', 10, 14, INK.dim);
      label(ctx, 'dashed: the checkpoint', 10, height - 12, INK.dim);
    },
    [tick],
  );

  const drop = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [mx, my] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const state = sectionState(P, E, plot.xInv(mx), yInv(plot, my));
    if (!state) return;
    orbits.current = [...orbits.current, makeOrbit(state, orbits.current.length)].slice(-MOST_ORBITS);
    follow(state);
    setWorking(true);
    redraw();
  };

  const lam = exponent.current;
  const settled = !!lam && lam.t > 150;
  const chaotic = !!lam && lam.lambda > 0.08;
  const drift = Math.abs(pendulumEnergy(P, live.current.y).total - E);
  const progress = orbits.current.filter((o) => o.done).length;
  const canFlip = E >= flipEnergy(P);

  return (
    <>
      <div className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[420px] w-full cursor-crosshair touch-manipulation lg:h-[500px]"
          role="img"
          aria-label={`Poincaré section of the double pendulum at ${fixed(E, 0)} joules: click inside the green edge to start a motion there.`}
          onClick={drop}
        />
        <canvas
          ref={sceneRef}
          className="h-[280px] w-full border-t border-white/10 lg:h-[500px] lg:border-l lg:border-t-0"
          role="img"
          aria-label="The double pendulum whose crossings are marked by the white dot."
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Energy above hanging at rest"
          value={E}
          displayValue={`${fixed(E, 0)} J`}
          min={2}
          max={60}
          step={1}
          onValueChange={choose}
          tone="emerald"
        />
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((q) => (
            <ActionButton key={q.label} onClick={() => choose(q.E)}>
              {q.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setRunning((v) => !v)}>{running ? 'Pause the pendulum' : 'Run the pendulum'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={settled ? (chaotic ? 'chaotic' : 'regular') : 'measuring…'}
            label="the motion on the right, and its white dot"
            tone={settled && chaotic ? 'rose' : 'emerald'}
          />
          <DemoStat value={lam ? `${fixed(lam.lambda, 2)} per s` : '—'} label={`its Lyapunov exponent over ${lam ? fixed(lam.t, 0) : '0'} s`} />
          <DemoStat value={drift < 1e-8 ? 'under 10⁻⁸ J' : `${fixed(drift * 1e6, 2)} μJ`} label="its energy has moved by" tone="emerald" />
          <DemoStat value={`${progress} of ${orbits.current.length}`} label="orbits finished" />
        </div>
        <DemoCallout>
          {!canFlip
            ? E < 11
              ? 'At low energy every orbit you drop draws a closed curve: two modes of swinging, each keeping its own share of the energy.'
              : 'Too little energy for either arm to go over the top, and already some orbits have frayed into thin chaotic bands between the surviving curves.'
            : E < 36
              ? 'Most of the picture is one chaotic sea: a single orbit sprinkles dots all over it. Look for the islands it never enters.'
              : 'The sea has swallowed everything you can see: every starting point belongs to the same chaotic motion, and its dots fill the picture.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.conserved}>edge of what this energy allows</Key>
          <Key colour={INK.body}>each orbit in its own colour</Key>
          <Key colour="#f8fafc">latest crossing of the motion on the right</Key>
        </Legend>
        <DemoNote>
          Two 1 kg bobs on 1 m massless rods, no friction. A dot is marked each time the lower arm swings anticlockwise through straight
          down; p<sub>1</sub> is the momentum that goes with θ<sub>1</sub>. All orbits in one picture share one energy. Click to drop a new one. Eighth-order
          Runge–Kutta, 160 steps a second, each crossing then located by Newton’s method; {CROSSINGS} crossings per orbit.
        </DemoNote>
      </DemoControls>
    </>
  );
}
