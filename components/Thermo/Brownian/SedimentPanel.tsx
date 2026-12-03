'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { addWalker, createField, createWalkers, layerHeight, layerMean, settling, stepField, stepWalkers, waterViscosity } from '@/lib/thermo/brownian';
import { useGasLoop, useVisible } from '../Gas/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { durationText } from './shared';

/** Grains that fall slowly and wander: drift and diffusion come to a balance, and it is Boltzmann's. */

const DEPTH = 200; // µm
const CELLS = 200;
const N = 2000;
const BINS = 50;
const EXCESS = 200; // kg/m³ heavier than water
const GRAVITIES = [0, 0.5, 1, 2].map((v) => ({ value: v, label: v === 0 ? 'none' : v === 1 ? 'Earth’s' : `${v}×` }));
const STARTS = ['at the top', 'on the floor', 'everywhere'] as const;
type Start = (typeof STARTS)[number];

interface Setup {
  radius: number; // µm
  gravity: number;
  celsius: number;
}
const DEFAULT: Setup = { radius: 0.2, gravity: 1, celsius: 20 };

/** Micrometres and seconds. */
function physics({ radius, gravity, celsius }: Setup) {
  const T = 273.15 + celsius;
  const s = settling({ T, viscosity: waterViscosity(T), radius: radius * 1e-6, excess: EXCESS, gravity: 9.81 * gravity });
  const D = s.D * 1e12;
  const v = s.speed * 1e6;
  const rate = (v * v) / (4 * D) + (Math.PI ** 2 * D) / DEPTH ** 2;
  // Time to come to balance, or a third of the time to fall all the way, if that is longer.
  return { D, v, height: s.height * 1e6, relax: Math.max(1 / rate, v > 0 ? DEPTH / (3 * v) : 0) };
}

function make(setup: Setup, start: Start, seed: number) {
  const { D, v } = physics(setup);
  // Height plays the part of x; the second coordinate is only for show.
  const walkers = createWalkers(N, DEPTH, 100, D, seed, -v);
  const field = createField(CELLS, DEPTH, D, -v);
  for (let i = 0; i < N; i++) {
    const u = walkers.rng.uniform();
    const x = start === 'at the top' ? DEPTH * (0.9 + 0.1 * u) : start === 'on the floor' ? DEPTH * 0.1 * u : DEPTH * u;
    addWalker(walkers, x, 100 * walkers.rng.uniform());
    field.u[Math.min(CELLS - 1, Math.floor((x / DEPTH) * CELLS))]++;
  }
  /** `since` is the time under the present conditions. */
  return { walkers, field, seed, t: 0, since: 0, start };
}

export function SedimentPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(DEFAULT, 'at the top', 4);
  const s = sim.current;
  const { D, v, height, relax } = physics(setup);

  // About two seconds of film for one relaxation time.
  const pace = relax / 2.2;
  const step = (h: number) => {
    for (let k = 0; k < 3; k++) stepWalkers(s.walkers, h / 3);
    stepField(s.field, h);
    s.t += h;
    s.since += h;
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, pace, pace / 90);

  const rebuild = (over: Partial<Setup>, start: Start = s.start) => {
    const next = { ...setup, ...over };
    setSetup(next);
    sim.current = make(next, start, s.seed + 1);
    setRunning(true);
    redraw();
  };
  const change = (part: Partial<Setup>) => {
    // The grains stay where they are and feel the new conditions.
    const next = { ...setup, ...part };
    const p = physics(next);
    setSetup(next);
    s.walkers.D = p.D;
    s.walkers.v = -p.v;
    s.field.D = p.D;
    s.field.v = -p.v;
    s.since = 0;
    setRunning(true);
    redraw();
  };

  const bins = new Float64Array(BINS);
  let mean = 0;
  for (let i = 0; i < N; i++) {
    bins[Math.min(BINS - 1, Math.floor((s.walkers.x[i] / DEPTH) * BINS))] += BINS / DEPTH;
    mean += s.walkers.x[i] / N;
  }

  const boltzmann = (y: number) =>
    Number.isFinite(height) ? (N / height) * (Math.exp(-y / height) / -Math.expm1(-DEPTH / height)) : N / DEPTH;

  const tankRef = useCanvas(
    (ctx, w, h) => {
      const left = 46;
      const right = w - 12;
      const Y = (y: number) => h - 14 - (y / DEPTH) * (h - 28);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.fillRect(left, Y(DEPTH), right - left, Y(0) - Y(DEPTH));
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(left, Y(DEPTH), right - left, Y(0) - Y(DEPTH));
      const r = clamp(1 + 4 * setup.radius, 1.2, 2.8);
      for (let i = 0; i < N; i++) disc(ctx, left + (s.walkers.y[i] / 100) * (right - left), Y(s.walkers.x[i]), r, INK.work);
      for (const y of [0, 50, 100, 150, 200]) label(ctx, String(y), left - 8, Y(y), INK.dim, 'right');
      label(ctx, 'µm', left - 8, Y(DEPTH) + 16, INK.dim, 'right');
      // Drift down and diffusion up, at three heights, to one scale.
      if (v > 0) {
        const dx = DEPTH / CELLS;
        const scale = 60 / (v * Math.max(N / DEPTH, N / Math.max(height, 1)));
        for (const y of [25, 75, 140]) {
          const i = Math.round(y / dx) - 1;
          const density = (s.field.u[i] + s.field.u[i + 1]) / 2 / dx;
          const slope = (s.field.u[i + 1] - s.field.u[i]) / (dx * dx);
          const x = left + (right - left) * 0.42;
          arrow(ctx, x, Y(y), 0, clamp(v * density * scale, 0, 70), INK.cold, 3);
          arrow(ctx, x + 16, Y(y), 0, clamp(D * slope * scale, -70, 70), INK.hot, 3);
        }
      }
      label(ctx, `t = ${durationText(s.t)}`, right - 8, Y(DEPTH) + 14, INK.text, 'right');
    },
    [tick, setup],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const peak = Math.max(20, 1.1 * boltzmann(0), 1.05 * Math.max(...bins));
      const plot = makePlot(w, h, [0, peak], [0, DEPTH], { left: 58, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, peak, 4), [0, 50, 100, 150, 200], { xLabel: 'grains per µm of height', yLabel: 'height, µm', fmtX: (t) => sig(t, 3) });
      ctx.fillStyle = 'rgba(203, 213, 225, 0.5)';
      for (let b = 0; b < BINS; b++) {
        const y1 = plot.y(((b + 1) * DEPTH) / BINS);
        ctx.fillRect(plot.left, y1 + 0.5, plot.x(bins[b]) - plot.left, plot.height / BINS - 1);
      }
      drawCurve(ctx, plot, Array.from(s.field.u, (u, i) => [(u * CELLS) / DEPTH, ((i + 0.5) * DEPTH) / CELLS]), INK.entropy, 1.5);
      drawCurve(ctx, plot, Array.from({ length: 101 }, (_, i) => [boltzmann((i / 100) * DEPTH), (i / 100) * DEPTH]), INK.exact, 2, [6, 4]);
    },
    [tick, setup],
  );

  const found = layerHeight(mean, DEPTH);
  const exactMean = layerMean(height, DEPTH);
  const settled = s.since > 4 * relax;
  // Spread of heights over √N, as an error on the mean.
  let variance = 0;
  for (let i = 0; i < N; i++) variance += (s.walkers.x[i] - mean) ** 2 / N;
  const error = Math.sqrt(variance / N);

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={tankRef} className="h-[320px] w-full" role="img" aria-label="Grains in a tank of water 200 micrometres deep." />
        <canvas ref={chartRef} className="h-[320px] w-full" role="img" aria-label="Number of grains at each height: counted, from the equation, and Boltzmann’s." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((x) => !x)} onStep={() => advance(0.1)} onReset={() => rebuild({})}>
          {STARTS.map((where) => (
            <ActionButton key={where} onClick={() => rebuild({}, where)}>
              Start {where}
            </ActionButton>
          ))}
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Gravity</span>
          <OptionGroup options={GRAVITIES} value={setup.gravity} onValueChange={(gravity) => change({ gravity })} aria-label="Gravity" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Radius of the grains" value={setup.radius} displayValue={`${fixed(setup.radius, 2)} µm`} min={0.1} max={0.4} step={0.01} onValueChange={(radius) => change({ radius })} tone="amber" />
          <LabeledSlider label="Temperature" value={setup.celsius} displayValue={`${setup.celsius} °C`} min={5} max={60} onValueChange={(celsius) => change({ celsius })} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={v > 0 ? `${sig(v * 60, 3)} µm/min` : 'none'} label="falling speed of a grain in water (Stokes)" tone="cyan" />
          <DemoStat value={`${sig(D, 3)} µm²/s`} label="diffusion constant (Stokes–Einstein)" tone="rose" />
          <DemoStat value={`${fixed(mean, 1)} ± ${fixed(error, 1)} µm`} label={`average height now; Boltzmann ${fixed(exactMean, 1)} µm`} />
          <DemoStat
            value={settled && Number.isFinite(found) ? `${fixed(found, 1)} µm` : Number.isFinite(height) ? 'settling…' : '—'}
            label={`height over which the number falls by e; kT/m′g = D/speed = ${Number.isFinite(height) ? `${fixed(height, 1)} µm` : 'no limit'}`}
            tone="teal"
          />
        </div>
        <DemoCallout>
          {setup.gravity === 0
            ? 'Without gravity the grains spread evenly through the water.'
            : settled
              ? 'Balance. At every height as many grains wander up, out of the crowd below, as fall. The two arrows are equal, and the crowd has thinned with height just as e to the −m′gh/kT says, without any grain knowing that law.'
              : 'Every grain falls at the same slow speed, and every grain is jiggled. Where the blue arrow is the longer the layer sinks; where the red one is, it rises.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>grains counted</Key>
          <Key colour={INK.entropy}>the equation, now</Key>
          <Key colour={INK.exact} dashed>
            <span>
              Boltzmann: e<sup>−m′gh/kT</sup>
            </span>
          </Key>
          <Key colour={INK.cold}>flow by falling</Key>
          <Key colour={INK.hot}>flow by wandering</Key>
        </Legend>
        <DemoNote>
          SI sizes, filmed fast: one second here is {durationText(pace)}. The grains are spheres {EXCESS} kg/m³ denser than water, roughly as Perrin’s gamboge was, and m′ is the mass less that of the water they displace. Each
          of {N.toLocaleString('en-US')} grains takes its own steps, refused now and then when they go upwards; they ignore one another. The equation is drift plus diffusion on {CELLS} layers.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
