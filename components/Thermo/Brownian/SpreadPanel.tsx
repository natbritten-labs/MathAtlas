'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { addWalker, createField, createWalkers, fieldFlux, stepField, stepWalkers } from '@/lib/thermo/brownian';
import { line, useGasLoop, useVisible } from '../Gas/shared';
import { INK, arrow, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { useDrag } from '../SecondLaw/shared';
import { scaleBar } from './shared';

/** Thousands of independent walkers, painted where the reader likes, beside the diffusion equation and Fick's law. */

const WIDTH = 120; // µm
const HEIGHT = 48; // µm
const CELLS = 120;
const CAPACITY = 6000;
const BINS = 40;

const SPECIES = [
  { value: 2000, label: 'oxygen' },
  { value: 520, label: 'sugar' },
  { value: 70, label: 'a protein' },
];
const PRESETS = ['a drop', 'a stripe', 'one half', 'two drops'] as const;
type Preset = (typeof PRESETS)[number];

function make(D: number, seed: number) {
  return {
    walkers: createWalkers(CAPACITY, WIDTH, HEIGHT, D, seed),
    field: createField(CELLS, WIDTH, D),
    seed,
    t: 0,
    /** Net number across the line, counted, and by the equation, since the line was last moved. */
    crossed: 0,
    expected: 0,
    since: 0,
    spread: [] as [number, number, number][],
    lastSample: 0,
  };
}
type Sim = ReturnType<typeof make>;

function drop(s: Sim, x: number, y: number) {
  const px = clamp(x, 0.01, WIDTH - 0.01);
  if (addWalker(s.walkers, px, clamp(y, 0.01, HEIGHT - 0.01))) s.field.u[Math.min(CELLS - 1, Math.floor((px / WIDTH) * CELLS))]++;
}

function fill(s: Sim, preset: Preset) {
  const { rng } = s.walkers;
  for (let i = 0; i < 4000; i++) {
    if (preset === 'a drop') drop(s, WIDTH / 2 + 2 * rng.gaussian(), HEIGHT / 2 + 2 * rng.gaussian());
    else if (preset === 'a stripe') drop(s, WIDTH / 3 + 3 * (rng.uniform() - 0.5), HEIGHT * rng.uniform());
    else if (preset === 'one half') drop(s, (WIDTH / 2) * rng.uniform(), HEIGHT * rng.uniform());
    else drop(s, (i % 2 ? 0.25 : 0.75) * WIDTH + 2 * rng.gaussian(), HEIGHT / 2 + 2 * rng.gaussian());
  }
}

/** Standard deviation along x of the walkers, or of the field. */
function spreadOf(values: ArrayLike<number>, n: number): number {
  let m = 0;
  for (let i = 0; i < n; i++) m += values[i] / n;
  let v = 0;
  for (let i = 0; i < n; i++) v += (values[i] - m) ** 2 / n;
  return Math.sqrt(v);
}
function fieldSpread(u: Float64Array): number {
  let total = 0;
  let m = 0;
  for (let i = 0; i < CELLS; i++) {
    total += u[i];
    m += u[i] * (i + 0.5);
  }
  m /= total;
  let v = 0;
  for (let i = 0; i < CELLS; i++) v += (u[i] * (i + 0.5 - m) ** 2) / total;
  return (Math.sqrt(v) * WIDTH) / CELLS;
}

export function SpreadPanel() {
  const [D, setD] = useState(2000);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(true);
  const [where, setWhere] = useState(75);
  const [visible, watch] = useVisible();
  const sim = useRef<Sim | null>(null);
  if (!sim.current) {
    sim.current = make(D, 2);
    fill(sim.current, 'a drop');
  }
  const s = sim.current;

  const step = (h: number) => {
    // Short enough that a step is about two micrometres.
    const pieces = clamp(Math.ceil((2 * D * h) / 4), 1, 8);
    for (let k = 0; k < pieces; k++) s.crossed += stepWalkers(s.walkers, h / pieces, where);
    const i = boundary(where);
    const before = s.field.through[i];
    stepField(s.field, h);
    s.expected += s.field.through[i] - before;
    s.t += h;
    s.since += h;
    if (s.walkers.n > 1 && s.t - s.lastSample > 8 / D) {
      s.lastSample = s.t;
      s.spread.push([s.t, spreadOf(s.walkers.x, s.walkers.n) ** 2, fieldSpread(s.field.u) ** 2]);
      if (s.spread.length > 600) s.spread = s.spread.filter((_, k) => k % 2 === 0);
    }
  };
  // Slower molecules are shown faster, so that something happens.
  const pace = (2000 / D) ** 0.75 * (slow ? 0.025 : 0.2);
  const { tick, advance, redraw } = useGasLoop(step, running && visible, pace, pace / 120);

  const recount = () => {
    s.crossed = 0;
    s.expected = 0;
    s.since = 0;
  };
  const restart = (preset: Preset | null, nextD = D) => {
    sim.current = make(nextD, s.seed + 1);
    if (preset) fill(sim.current, preset);
    setRunning(preset !== null);
    redraw();
  };
  const moveLine = (x: number) => {
    // On a cell boundary, so that the walkers and the equation are counted at the same place.
    setWhere(clamp(Math.round(x), 4, WIDTH - 4));
    recount();
    redraw();
  };

  const frame = (w: number, h: number) => ({ left: 12, scale: (w - 24) / WIDTH, top: 10, h: h - 20 });
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const f = frame(w, h);
      const sy = f.h / HEIGHT;
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.left, f.top, WIDTH * f.scale, f.h);
      ctx.fillStyle = 'rgba(163, 230, 53, 0.6)';
      const { walkers } = s;
      for (let i = 0; i < walkers.n; i++) ctx.fillRect(f.left + walkers.x[i] * f.scale - 0.75, f.top + f.h - walkers.y[i] * sy - 0.75, 1.5, 1.5);
      const lx = f.left + where * f.scale;
      line(ctx, lx, f.top, lx, f.top + f.h, INK.accent, 2, [5, 4]);
      const flux = fieldFlux(s.field, where);
      const scaleFlux = s.walkers.n > 0 ? (flux / s.walkers.n) * (WIDTH / D) : 0;
      if (Math.abs(scaleFlux) > 0.002) arrow(ctx, lx, f.top + f.h / 2, clamp(scaleFlux * 60, -90, 90), 0, INK.accent, 3);
      scaleBar(ctx, f.left + 8, f.top + f.h - 10, 20 * f.scale, '20 µm');
      if (walkers.n === 0) label(ctx, 'paint here', w / 2, h / 2, INK.dim, 'center');
      label(ctx, `t = ${s.t < 1 ? `${fixed(s.t * 1000, 0)} ms` : `${fixed(s.t, 2)} s`}`, f.left + WIDTH * f.scale - 8, f.top + 14, INK.text, 'right');
    },
    [tick, where],
  );
  const paint = useDrag((x, y) => {
    if (!pictureRef.current) return;
    const f = frame(pictureRef.current.clientWidth, pictureRef.current.clientHeight);
    const { rng } = s.walkers;
    for (let i = 0; i < 30; i++) {
      drop(s, (x - f.left) / f.scale + 1.5 * rng.gaussian(), ((f.top + f.h - y) / f.h) * HEIGHT + 1.5 * rng.gaussian());
    }
    redraw();
  }, recount);

  const densityRef = useCanvas(
    (ctx, w, h) => {
      const binned = new Float64Array(BINS);
      for (let i = 0; i < s.walkers.n; i++) binned[Math.min(BINS - 1, Math.floor((s.walkers.x[i] / WIDTH) * BINS))] += BINS / WIDTH;
      const peak = Math.max(10, 1.15 * Math.max(...binned), 1.1 * Math.max(...s.field.u) * (CELLS / WIDTH));
      // The same left and right edges as the picture, so that x lines up.
      const plot = makePlot(w, h, [0, WIDTH], [0, peak], { left: 12, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, WIDTH, 6), [], { xLabel: 'place along the box, µm' });
      ctx.fillStyle = 'rgba(203, 213, 225, 0.5)';
      for (let b = 0; b < BINS; b++) {
        const x0 = plot.x((b * WIDTH) / BINS);
        ctx.fillRect(x0 + 0.5, plot.y(binned[b]), (plot.width / BINS) - 1, plot.top + plot.height - plot.y(binned[b]));
      }
      drawCurve(ctx, plot, Array.from(s.field.u, (u, i) => [((i + 0.5) * WIDTH) / CELLS, (u * CELLS) / WIDTH]), INK.exact, 2, [6, 4]);
      line(ctx, plot.x(where), plot.top, plot.x(where), plot.top + plot.height, INK.accent, 2, [5, 4]);
      for (const t of niceTicks(0, peak, 3).slice(1)) label(ctx, `${sig(t, 2)} per µm`, plot.left + 6, plot.y(t), INK.dim);
    },
    [tick, where],
  );
  const dragLine = useDrag((x) => {
    if (!densityRef.current) return;
    moveLine(((x - 12) / (densityRef.current.clientWidth - 24)) * WIDTH);
  });

  const varianceRef = useCanvas(
    (ctx, w, h) => {
      const points = s.spread;
      const t1 = Math.max(0.02, s.t);
      const top = Math.max(100, ...points.map((p) => Math.max(p[1], p[2]))) * 1.15;
      const plot = makePlot(w, h, [0, t1], [0, top], { left: 56, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, t1, 4), niceTicks(0, top, 4), { xLabel: 'time, s', yLabel: 'spread², µm²', fmtX: (v) => sig(v, 2), fmtY: (v) => sig(v, 3) });
      if (points.length) drawCurve(ctx, plot, Array.from({ length: 2 }, (_, i) => [i * t1, points[0][2] + 2 * D * (i * t1 - points[0][0])]), INK.muted, 1, [2, 4]);
      drawCurve(ctx, plot, points.map(([t, m]) => [t, m]), INK.measured, 2.5);
      drawCurve(ctx, plot, points.map(([t, , e]) => [t, e]), INK.exact, 2, [6, 4]);
      label(ctx, 'dotted: grows as 2Dt', plot.left + plot.width - 8, plot.top + plot.height - 12, INK.dim, 'right');
    },
    [tick],
  );

  const n = s.walkers.n;
  const measured = n > 1 ? spreadOf(s.walkers.x, n) : NaN;
  const predicted = n > 1 ? fieldSpread(s.field.u) : NaN;
  const flux = fieldFlux(s.field, where);
  const even = Math.abs(flux) < 0.02 * (n / WIDTH) * (D / WIDTH);

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[190px] w-full cursor-crosshair touch-none sm:h-[260px]" role="img" aria-label={`${n} walkers in a box 120 micrometres long. Paint to add more.`} {...paint} />
        <canvas ref={densityRef} className="h-[190px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Density along the box: counted, and from the diffusion equation. Drag to move the counting line." {...dragLine} />
        <canvas ref={varianceRef} className="h-[200px] w-full" role="img" aria-label="Square of the spread against time, counted and predicted." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05)} onReset={() => restart(null)} resetLabel="Clear">
          {PRESETS.map((p) => (
            <ActionButton key={p} onClick={() => restart(p)}>
              {p[0].toUpperCase() + p.slice(1)}
            </ActionButton>
          ))}
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SPECIES}
            value={D}
            onValueChange={(v) => {
              setD(v);
              restart('a drop', v);
            }}
            aria-label="What is diffusing"
          />
          <OptionGroup
            options={[
              { value: 1, label: 'Slow' },
              { value: 0, label: 'Fast' },
            ]}
            value={slow ? 1 : 0}
            onValueChange={(v) => setSlow(v === 1)}
            aria-label="Speed of the film"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(measured) ? `${fixed(measured, 1)} ± ${fixed(measured / Math.sqrt(2 * n), 1)} µm` : '—'} label={`spread along the box, ${n.toLocaleString('en-US')} walkers`} />
          <DemoStat value={Number.isFinite(predicted) ? `${fixed(predicted, 1)} µm` : '—'} label="the same from the diffusion equation" tone="teal" />
          <DemoStat value={`${s.crossed > 0 ? '+' : ''}${fixed(s.crossed, 0)}`} label="net number across the dashed line, counted since you placed it" tone="rose" />
          <DemoStat value={`${s.expected > 0.5 ? '+' : ''}${fixed(s.expected, 0)}`} label={`the same from Fick: −D × slope of the density, added up (scatter up to ±${fixed(Math.sqrt(n) / 2, 0)})`} tone="teal" />
        </div>
        <DemoCallout>
          {n === 0
            ? 'Paint some molecules in the first picture, as many as you like, and press Play.'
            : even
              ? 'The density is level here, and the net flow has stopped. The walkers have not: just as many now cross one way as the other.'
              : 'Every walker is as likely to step one way as the other, and knows nothing of the rest. More cross from the crowded side only because more are there to cross. That is all the push there is.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.other}>walkers</Key>
          <Key colour={INK.measured}>counted</Key>
          <Key colour={INK.exact} dashed>
            diffusion equation
          </Key>
          <Key colour={INK.accent} dashed>
            counting line, and the net flow across it
          </Key>
        </Legend>
        <DemoNote>
          Micrometres and seconds, with D = {D.toLocaleString('en-US')} µm²/s; slow molecules are filmed faster. Drag in the density chart to move the line. The walkers are molecules in water seen at a distance: each takes independent Gaussian steps and
          they do not notice one another. The diffusion equation is solved along the box on 120 cells, given the same paint; the walls turn both back, which is why the spread finally levels off.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

/** The inner cell boundary nearest a place along the box. */
function boundary(x: number): number {
  return clamp(Math.round((x / WIDTH) * CELLS) - 1, 0, CELLS - 2);
}
