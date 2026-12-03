'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  GRAIN_BOX,
  createGrainGas,
  createLagTracker,
  lagPoints,
  langevinVariance,
  logLags,
  pushSample,
  thinGasFriction,
} from '@/lib/thermo/brownian';
import { stepGas, temperatureOf } from '@/lib/thermo/gas';
import { type Frame, drawBox, drawDiscs, fitFrame, line, useGasLoop, useVisible } from '../Gas/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useDrag } from '../SecondLaw/shared';
import { GRAIN, logDot, powerTick, powerTicks } from './shared';

/** One heavy disc among hundreds of light ones: its wandering, its share of the energy, and how far it gets. */

interface Setup {
  n: number;
  mass: number;
  radius: number;
  T: number;
}
const DEFAULT: Setup = { n: 300, mass: 12, radius: 0.07, T: 1 };
const SLICE = 0.01;
const LAGS = logLags(100, 13);
const TRAIL = 1500;

function make(setup: Setup, seed: number) {
  const gas = createGrainGas({ n: setup.n, grainRadius: setup.radius, grainMass: setup.mass, temperature: setup.T, seed });
  return { gas, seed, ...fresh(), trail: [] as [number, number][], wait: 0.3 };
}
/** Measurements, begun afresh. */
function fresh() {
  return {
    places: createLagTracker('displacement', SLICE, LAGS),
    speeds: createLagTracker('correlation', SLICE, [0, 100]),
    others: 0,
    samples: 0,
    history: [] as [number, number, number][],
    began: NaN,
  };
}

export function GrainPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [showDiscs, setShowDiscs] = useState(true);
  const [showTrail, setShowTrail] = useState(true);
  const [aim, setAim] = useState<[number, number] | null>(null);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(DEFAULT, 5);
  const s = sim.current;
  const { n, mass, radius, T } = setup;
  const friction = thinGasFriction(n / (GRAIN_BOX.width * GRAIN_BOX.height), radius + GRAIN_BOX.discRadius, mass, T);
  const tau = mass / friction;
  const D = T / friction;

  const step = (h: number) => {
    const { gas } = s;
    stepGas(gas, h);
    s.trail.push([gas.x[0], gas.y[0]]);
    if (s.trail.length > TRAIL) s.trail.shift();
    if (s.wait > 0) {
      s.wait -= h;
      return;
    }
    if (Number.isNaN(s.began)) s.began = gas.t;
    pushSample(s.places, gas.x[0], gas.y[0]);
    pushSample(s.speeds, gas.vx[0], gas.vy[0]);
    s.others += temperatureOf(gas, (i) => i !== 0);
    s.samples++;
    if (s.samples % 25 === 0) {
      s.history.push([gas.t - s.began, (s.speeds.sum[0] / s.samples) * gas.m[0], s.others / s.samples]);
      if (s.history.length > 900) s.history = s.history.filter((_, i) => i % 2 === 0);
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible && !aim, slow ? 0.25 : 1, SLICE);

  const rebuild = (over: Partial<Setup> = {}) => {
    const next = { ...setup, ...over };
    setSetup(next);
    sim.current = make(next, s.seed + 1);
    redraw();
  };

  const frameFor = (w: number, h: number): Frame => fitFrame(GRAIN_BOX.width, GRAIN_BOX.height, 8, 8, w - 16, h - 16);
  const boxRef = useCanvas(
    (ctx, w, h) => {
      const f = frameFor(w, h);
      const { gas } = s;
      drawBox(ctx, f, 0, GRAIN_BOX.width, GRAIN_BOX.height);
      if (showDiscs) drawDiscs(ctx, gas, f, Math.sqrt(2 * T));
      if (showTrail && s.trail.length > 1) {
        ctx.save();
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        const pieces = 6;
        for (let p = 0; p < pieces; p++) {
          const from = Math.floor((p * s.trail.length) / pieces);
          const to = Math.min(s.trail.length, Math.floor(((p + 1) * s.trail.length) / pieces) + 1);
          ctx.strokeStyle = `rgba(251, 191, 36, ${0.15 + (0.75 * (p + 1)) / pieces})`;
          ctx.beginPath();
          for (let i = from; i < to; i++) {
            const x = f.x + s.trail[i][0] * f.scale;
            const y = f.y - s.trail[i][1] * f.scale;
            if (i === from) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      const gx = f.x + gas.x[0] * f.scale;
      const gy = f.y - gas.y[0] * f.scale;
      ctx.fillStyle = '#4a3a12';
      ctx.beginPath();
      ctx.arc(gx, gy, gas.r[0] * f.scale, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = GRAIN;
      ctx.lineWidth = 2;
      ctx.stroke();
      disc(ctx, gx, gy, 2.5, GRAIN);
      if (aim) {
        arrow(ctx, gx, gy, aim[0], aim[1], INK.other, 3);
        label(ctx, 'let go to flick it', gx + aim[0], gy + aim[1] - 12, INK.other, 'center');
      }
    },
    [tick, aim, showDiscs, showTrail, setup],
  );

  // Drag anywhere to aim a flick; the arrow starts at the grain.
  const start = useRef<[number, number]>([0, 0]);
  const drag = useDrag(
    (x, y) => {
      const dx = x - start.current[0];
      const dy = y - start.current[1];
      const length = Math.hypot(dx, dy);
      const cap = Math.min(1, 90 / Math.max(1, length));
      setAim([dx * cap, dy * cap]);
    },
    (x, y) => {
      start.current = [x, y];
    },
  );
  const flick = () => {
    drag.onPointerUp();
    if (!aim) return;
    if (Math.hypot(aim[0], aim[1]) > 6) {
      // Ninety pixels is the thermal speed of a light disc.
      const { gas } = s;
      gas.vx[0] += (aim[0] / 90) * Math.sqrt(T);
      gas.vy[0] -= (aim[1] / 90) * Math.sqrt(T);
      Object.assign(s, fresh(), { wait: 8 * tau });
      s.trail.length = 0;
      setRunning(true);
    }
    setAim(null);
  };

  const low = Math.log10(2 * langevinVariance(SLICE, D, tau)) - 0.4;
  const high = Math.log10(4 * D) + 0.4;
  const points = lagPoints(s.places);
  const msdRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-2, 0], [low, high], { left: 54, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [-2, -1, 0], powerTicks(low, high, 6), { xLabel: 'time waited', yLabel: 'mean (distance)²', fmtX: powerTick, fmtY: powerTick });
      const along = Array.from({ length: 61 }, (_, i) => -2 + i / 30);
      drawCurve(ctx, plot, along.map((e) => [e, Math.log10((2 * T) / mass) + 2 * e]), INK.muted, 1, [2, 4]);
      drawCurve(ctx, plot, along.map((e) => [e, Math.log10(4 * D) + e]), INK.muted, 1, [2, 4]);
      drawCurve(ctx, plot, along.map((e) => [e, Math.log10(2 * langevinVariance(10 ** e, D, tau))]), INK.exact, 2, [6, 4]);
      for (const p of points) logDot(ctx, plot, Math.log10(p.t), p.mean, p.error);
      label(ctx, 'coasting: time²', plot.left + 8, plot.top + plot.height - 12, INK.dim);
      label(ctx, 'wandering: time', plot.left + plot.width - 8, plot.top + 12, INK.dim, 'right');
      if (points.length === 0) label(ctx, 'waiting for it to settle…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [tick, setup],
  );
  const energyRef = useCanvas(
    (ctx, w, h) => {
      const span = Math.max(5, s.history.length ? s.history[s.history.length - 1][0] : 5);
      const plot = makePlot(w, h, [0, span], [0, 2.4 * T], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, span, 4), niceTicks(0, 2.4 * T, 4), { xLabel: 'time watched', yLabel: 'average energy', fmtY: (v) => fixed(v, T < 0.6 ? 2 : 1) });
      line(ctx, plot.left, plot.y(T), plot.left + plot.width, plot.y(T), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, s.history.map(([t, , o]) => [t, o]), INK.measured, 1.5);
      drawCurve(ctx, plot, s.history.map(([t, g]) => [t, g]), GRAIN, 2.5);
      label(ctx, 'kT', plot.left + plot.width - 6, plot.y(T) - 10, INK.exact, 'right');
    },
    [tick, setup],
  );

  const energy = lagPoints(s.speeds)[0];
  const last = points[points.length - 1];
  const longest = last && last.t > 0.99 ? last : undefined;

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[280px] w-full cursor-grab touch-none sm:h-[400px]"
          role="img"
          aria-label={`A heavy grain wandering among ${n} light discs. Drag to flick the grain.`}
          {...drag}
          onPointerUp={flick}
          onPointerCancel={() => {
            drag.onPointerCancel();
            setAim(null);
          }}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={msdRef} className="h-[230px] w-full" role="img" aria-label="Mean squared distance travelled against time waited, measured and predicted." />
          <canvas ref={energyRef} className="h-[230px] w-full" role="img" aria-label="Average kinetic energy of the grain and of the light discs." />
        </div>
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.04)} onReset={() => rebuild()} slow={slow} onSlow={setSlow}>
          <ToggleButton pressed={showDiscs} onPressedChange={setShowDiscs}>
            Show the light discs
          </ToggleButton>
          <ToggleButton pressed={showTrail} onPressedChange={setShowTrail}>
            Trail
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Mass of the grain" value={mass} displayValue={`${mass} discs’ worth`} min={4} max={60} onValueChange={(v) => rebuild({ mass: v })} tone="amber" />
          <LabeledSlider label="Radius of the grain" value={radius} displayValue={fixed(radius, 2)} min={0.04} max={0.14} step={0.01} onValueChange={(v) => rebuild({ radius: v })} tone="amber" />
          <LabeledSlider label="Temperature" value={T} displayValue={`kT = ${fixed(T, 1)}`} min={0.3} max={3} step={0.1} onValueChange={(v) => rebuild({ T: v })} tone="rose" />
          <LabeledSlider label="Light discs" value={n} min={50} max={450} step={10} onValueChange={(v) => rebuild({ n: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={energy ? `${fixed(energy.mean * mass, 2)}${energy.error > 0 ? ` ± ${fixed(energy.error * mass, 2)}` : ''}` : '—'}
            label={`grain’s average kinetic energy; kT = ${fixed(T, 1)}`}
            tone="amber"
          />
          <DemoStat value={s.samples ? fixed(s.others / s.samples, 2) : '—'} label="a light disc’s average kinetic energy" />
          <DemoStat
            value={longest ? `${sig(longest.mean, 3)}${longest.error > 0 ? ` ± ${sig(longest.error, 1)}` : ''}` : '—'}
            label={`mean (distance)² in one unit of time; thin-gas theory ${sig(2 * langevinVariance(1, D, tau), 3)}`}
          />
          <DemoStat value={sig(tau, 2)} label="time for which it remembers its velocity (theory)" tone="teal" />
        </div>
        <DemoCallout>
          {showDiscs
            ? 'No one disc moves the grain much. It is nudged from every side, and what you see is the part of the nudging that does not cancel. Hide the discs to see what Brown saw.'
            : 'This is all a microscope shows: a grain that will not keep still, with nothing in sight to move it. Everything in the charts could have been measured without ever seeing a disc.'}{' '}
          {mass >= 40
            ? 'A heavy grain moves slowly and remembers its velocity for longer, and yet its average energy is the same as a light disc’s.'
            : 'Flick it, and the same nudges that keep it moving bring it to rest among the others.'}
        </DemoCallout>
        <Legend>
          <Key colour={GRAIN}>the grain</Key>
          <Key colour={INK.measured}>measured; light discs in the energy chart</Key>
          <Key colour={INK.exact} dashed>
            thin-gas prediction; kT
          </Key>
        </Legend>
        <DemoNote>
          Simulated hard discs with exact elastic collisions, k = 1, in a flat box whose walls are held at the temperature; light discs have mass 1 and are coloured by speed.
          The gas is flat, so an average kinetic energy is kT (in space it would be 3/2 kT). The prediction treats the gas as thin and endless, and is good to ten or twenty per cent here: the walls
          hold the grain in, and discs that hit it once may come back. One grain is followed, so the errors (one standard error, from separate stretches of time) shrink only as you wait.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
