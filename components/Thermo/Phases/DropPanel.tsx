'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type LJ, LJ_STEP, type LocalOrder, createLJ, elongation, localOrder, outlineExcess, stepLJ } from '@/lib/thermo/lennard-jones';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { drawBox, fitFrame, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { PHASE, drawLJ, heading } from './shared';

/** Cut a drop into an odd shape, or paint one, and watch the missing bonds along its edge pull it round. */

const W = 40;
const H = 26;
const SPACING = 1.13;
const MOST = 420;
const START_T = 0.39;

type Shape = 'bar' | 'cross' | 'ring' | 'two' | 'painted';
const SHAPES: { value: Shape; label: string }[] = [
  { value: 'bar', label: 'Bar' },
  { value: 'cross', label: 'Cross' },
  { value: 'ring', label: 'Ring' },
  { value: 'two', label: 'Two drops' },
];

const INSIDE: Record<Exclude<Shape, 'painted'>, (x: number, y: number) => boolean> = {
  bar: (x, y) => Math.abs(x) < 14 && Math.abs(y) < 4.4,
  cross: (x, y) => (Math.abs(x) < 10.5 && Math.abs(y) < 3) || (Math.abs(y) < 10.5 && Math.abs(x) < 3),
  ring: (x, y) => Math.hypot(x, y) < 11 && Math.hypot(x, y) > 6,
  two: (x, y) => Math.hypot(Math.abs(x) - 7.1, y) < 6.6,
};

/** Every site of the lattice the shapes are cut from. */
const SITES: [number, number][] = [];
for (let j = 0; j * SPACING * Math.sqrt(0.75) < H - 1; j++) {
  for (let i = 0; i * SPACING < W - 1; i++) SITES.push([(i + (j % 2) / 2) * SPACING + 0.4, j * SPACING * Math.sqrt(0.75) + 0.5]);
}
const sitesOf = (shape: Exclude<Shape, 'painted'>) => SITES.filter(([x, y]) => INSIDE[shape](x - W / 2, y - H / 2));

interface State {
  sim: LJ;
  order: LocalOrder;
  history: [number, number, number][];
  wait: number;
}

function make(positions: [number, number][], T: number, seed: number): State {
  const sim = createLJ({ positions, width: W, height: H, temperature: T, friction: 0.05, seed });
  return { sim, order: localOrder(sim), history: [], wait: 0 };
}

/** The outline of the largest drop against a circle’s, and its length over its breadth. */
function largestShape(s: State): [number, number] {
  const size = new Map<number, number>();
  s.order.cluster.forEach((c) => size.set(c, (size.get(c) ?? 0) + 1));
  let big = -1;
  let most = 0;
  size.forEach((k, c) => {
    if (k > most) {
      most = k;
      big = c;
    }
  });
  if (most < 10) return [NaN, NaN];
  // Unwrapped about one member, so that a drop across an edge is measured whole.
  const xs: number[] = [];
  const ys: number[] = [];
  let first = -1;
  for (let i = 0; i < s.sim.n; i++) {
    if (s.order.cluster[i] !== big) continue;
    if (first < 0) first = i;
    const dx = s.sim.x[i] - s.sim.x[first];
    const dy = s.sim.y[i] - s.sim.y[first];
    xs.push(dx - W * Math.round(dx / W));
    ys.push(dy - H * Math.round(dy / H));
  }
  return [outlineExcess(xs, ys), elongation(xs, ys)];
}

export function DropPanel() {
  const [shape, setShape] = useState<Shape>('bar');
  const [T, setT] = useState(START_T);
  const [running, setRunning] = useState(true);
  const [sketch, setSketch] = useState<Set<number> | null>(null);
  const [visible, watch] = useVisible();
  const seed = useRef(4);
  const state = useRef<State | null>(null);
  state.current ??= make(sitesOf('bar'), START_T, seed.current);
  const s = state.current;
  s.sim.temperature = T;

  const step = (h: number) => {
    stepLJ(s.sim, 5);
    s.wait -= h;
    if (s.wait > 0) return;
    s.wait = 1;
    s.order = localOrder(s.sim);
    s.history.push([s.sim.t, ...largestShape(s)]);
    if (s.history.length > 800) s.history = s.history.filter((_, i) => i % 2 === 0);
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible && !sketch, 45, 5 * LJ_STEP);

  const begin = (positions: [number, number][], name: Shape) => {
    seed.current++;
    state.current = make(positions, T, seed.current);
    setShape(name);
    setRunning(true);
    redraw();
  };
  const painted = useRef<[number, number][]>([]);
  const reset = () => begin(shape === 'painted' ? painted.current : sitesOf(shape), shape);

  const frameFor = (w: number, h: number) => fitFrame(W, H, 6, 6, w - 12, h - 12);
  const boxRef = useCanvas(
    (ctx, w, h) => {
      const f = frameFor(w, h);
      drawBox(ctx, f, 0, W, H);
      if (sketch) {
        SITES.forEach(([x, y], i) => disc(ctx, f.x + x * f.scale, f.y - y * f.scale, sketch.has(i) ? 0.5 * f.scale : 1, sketch.has(i) ? PHASE.liquid : INK.grid));
        label(ctx, `${sketch.size} of at most ${MOST} particles: let go to set it free`, w / 2, 18, INK.text, 'center');
      } else {
        drawLJ(ctx, s.sim, f, 'neighbours', s.order, T);
        if (s.sim.t < 2) label(ctx, 'draw here to make a shape of your own', w / 2, 18, INK.dim, 'center');
      }
    },
    [tick, sketch, T],
  );
  const strokeRef = useRef<Set<number>>(new Set());
  const drag = useDrag(
    (x, y) => {
      const el = boxRef.current;
      if (!el) return;
      const f = frameFor(el.clientWidth, el.clientHeight);
      const wx = (x - f.x) / f.scale;
      const wy = (f.y - y) / f.scale;
      const next = new Set(strokeRef.current);
      SITES.forEach(([a, b], i) => {
        if (next.size < MOST && Math.hypot(a - wx, b - wy) < 2.4) next.add(i);
      });
      strokeRef.current = next;
      setSketch(next);
    },
    () => {
      strokeRef.current = new Set();
    },
  );
  const finish = () => {
    drag.onPointerUp();
    const chosen = strokeRef.current;
    setSketch(null);
    if (chosen.size >= 25) {
      painted.current = [...chosen].map((i): [number, number] => [SITES[i][0], SITES[i][1]]);
      begin(painted.current, 'painted');
    }
    strokeRef.current = new Set();
  };

  const last = s.history[s.history.length - 1];
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const span = Math.max(100, last ? last[0] : 0);
      const plot = makePlot(w, h, [0, span], [0.8, 2.4], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, span, 4), [1, 1.5, 2], { xLabel: 'time', yLabel: 'outline ÷ circle’s' });
      heading(ctx, plot, 'length of the largest drop’s outline');
      drawCurve(ctx, plot, [[0, 1], [span, 1]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, s.history.map(([t, m]) => [t, m]), INK.energy, 2);
    },
    [tick],
  );
  const shapeRef = useCanvas(
    (ctx, w, h) => {
      const span = Math.max(100, last ? last[0] : 0);
      const plot = makePlot(w, h, [0, span], [1, 5], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, span, 4), [1, 2, 3, 4, 5], { xLabel: 'time', yLabel: 'length ÷ breadth' });
      heading(ctx, plot, 'largest drop: 1 is round');
      drawCurve(ctx, plot, [[0, 1], [span, 1]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, s.history.map(([t, , e]) => [t, e]), INK.measured, 2);
    },
    [tick],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[280px] w-full cursor-crosshair touch-none sm:h-[420px]"
          role="img"
          aria-label="A drop of liquid pulling itself round. Draw on it to make a drop of any shape."
          {...drag}
          onPointerUp={finish}
          onPointerCancel={finish}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={chartRef} className="h-[200px] w-full" role="img" aria-label="Length of the outline of the largest drop, over that of a circle of the same area, against time." />
          <canvas ref={shapeRef} className="h-[200px] w-full" role="img" aria-label="Length of the largest drop divided by its breadth, against time." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SHAPES} value={shape} onValueChange={(v) => begin(v === 'painted' ? painted.current : sitesOf(v), v)} aria-label="Shape to start from" />
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.02)} onReset={reset} />
          <ActionButton onClick={() => setT(START_T)}>Temperature back to {fixed(START_T, 2)}</ActionButton>
        </div>
        <LabeledSlider label="Temperature (kT, in units of ε)" value={T} displayValue={fixed(T, 2)} min={0.15} max={0.6} step={0.01} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={s.sim.n} label="particles" />
          <DemoStat value={last && Number.isFinite(last[1]) ? fixed(last[1], 2) : '—'} label="outline of the largest drop ÷ that of a circle of its area" tone="orange" />
          <DemoStat value={last && Number.isFinite(last[2]) ? fixed(last[2], 2) : '—'} label="length ÷ breadth of the largest drop" />
        </div>
        <DemoCallout>
          {T < 0.36
            ? 'Too cold to flow: it has frozen, and a crystal keeps its corners. Only the odd particle creeps along the edge. Warm it to about 0.39.'
            : T > 0.5
              ? 'Warm enough to boil away: the drop is losing particles faster than they come back, and soon there is only vapour.'
              : 'No particle knows what shape the drop is. One at the edge has fewer neighbours than one inside, so edge costs energy, and the shape with least edge for its size is round. That cost per length is surface tension.'}
        </DemoCallout>
        <Legend>
          <Key colour={PHASE.liquid}>three or more neighbours</Key>
          <Key colour={PHASE.solid}>hexagon</Key>
          <Key colour={PHASE.gas}>two or fewer</Key>
        </Legend>
        <DemoNote>
          Lennard-Jones discs, k = ε = σ = 1, opposite edges of the picture joined, and a very weak bath, so that the liquid can flow. The outline is where the density of the largest cluster, blurred by about a
          diameter, falls to half the liquid’s; holes count too. The shapes are cut from a crystal and melt first. The outline of so small a drop is never still: it ripples by about a particle’s width, so it does not settle at exactly 1.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
