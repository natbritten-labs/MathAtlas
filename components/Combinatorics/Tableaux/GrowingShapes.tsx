'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/combinatorics/random';
import { CornerGrowth, GrowingShape, cornerProfile, limitProfile, turnedEdge } from '@/lib/combinatorics/tableaux';
import { DemoCallout, INK, Key, Legend, clamp, count, drawAxes, label, line, makePlot, useCanvas, useSimLoop } from '../shared/kit';

type Rule = 'cards' | 'corners';
type View = 'one' | 'many';
const MOST = 40_000;
const RUN = 400;
/** Rows this far below or above 2√n are counted in the end bars. */
const FAR = 14;
const CENTRE = 2 * Math.sqrt(RUN);
const SIXTH = RUN ** (1 / 6);
const BINS = 2 * FAR + 1;
const BAND = ['#7c2d12', '#9a3412', '#c2410c', '#ea580c', '#f97316', '#fb923c', '#fdba74'];
const BLUE = ['#0c4a6e', '#075985', '#0369a1', '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'];

type Grower = GrowingShape | CornerGrowth;
const make = (rule: Rule, rng: () => number): Grower => (rule === 'cards' ? new GrowingShape(rng) : new CornerGrowth(rng));

/** Random shapes growing one square at a time under two rules, against the curves they settle on. */
export function GrowingShapes() {
  const rng = useRef(makeRng(12));
  const [rule, setRule] = useState<Rule>('cards');
  const [view, setView] = useState<View>('one');
  const [target, setTarget] = useState(1000);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState<{ bins: number[]; sum: number; squares: number; total: number }>({ bins: new Array(BINS).fill(0), sum: 0, squares: 0, total: 0 });
  const box = useRef<HTMLDivElement>(null);
  const rings = useRef<number[][]>([]);
  const grower = useRef<Grower | null>(null);
  /** The row that grew at each step, so that every earlier moment of the shape can be shown again at once. */
  const history = useRef<number[]>([]);
  const [n, setShown] = useState(1000);
  const [version, setVersion] = useState(0);
  const step = (g: Grower) => {
    history.current.push(g.step());
    // A ring at every fourth whole square root, so rings are equally wide.
    if (Number.isInteger(Math.sqrt(g.count) / 4)) rings.current.push([...g.shape]);
  };
  const job = useRef(0);
  useEffect(() => () => cancelAnimationFrame(job.current), []);
  /** Goes to a size: back through the history, or on in short turns between frames. */
  const growTo = (goal: number) => {
    cancelAnimationFrame(job.current);
    const go = () => {
      const g = grower.current!;
      const until = performance.now() + 10;
      while (g.count < goal && (g.count % 64 !== 0 || performance.now() < until)) step(g);
      setShown(Math.min(goal, g.count));
      if (g.count < goal) job.current = requestAnimationFrame(go);
    };
    go();
  };
  const fresh = (r: Rule, goal: number) => {
    grower.current = make(r, rng.current);
    rings.current = [];
    history.current = [];
    setVersion((v) => v + 1);
    growTo(goal);
  };
  if (!grower.current) {
    const g = make('cards', rng.current);
    grower.current = g;
    while (g.count < 1000) step(g);
  }
  const shape = useMemo(() => {
    const rows: number[] = [];
    for (let k = 0; k < n; k++) rows[history.current[k]] = (rows[history.current[k]] ?? 0) + 1;
    return rows;
  }, [n, version]); // eslint-disable-line react-hooks/exhaustive-deps

  const trial = (times: number) => {
    setRuns((old) => {
      const bins = [...old.bins];
      let { sum, squares } = old;
      for (let i = 0; i < times; i++) {
        const g = new GrowingShape(rng.current);
        for (let k = 0; k < RUN; k++) g.step();
        const x = (g.shape[0] - CENTRE) / SIXTH;
        bins[clamp(g.shape[0] - CENTRE + FAR, 0, BINS - 1)]++;
        sum += x;
        squares += x * x;
      }
      return { bins, sum, squares, total: old.total + times };
    });
  };
  useSimLoop((dt) => {
    if (view === 'many') {
      trial(20);
      if (runs.total >= 6000) setRunning(false);
      return;
    }
    // The outline moves at a steady pace: its size goes like the square root of the count.
    const next = Math.min(MOST, Math.ceil((Math.sqrt(n) + dt * 14) ** 2));
    growTo(next);
    setTarget(next);
    if (next >= MOST) setRunning(false);
  }, running, box);

  const curve = rule === 'cards' ? limitProfile : cornerProfile;
  const edge = rule === 'cards' ? 2 : Math.sqrt(6);
  const colour = rule === 'cards' ? BAND : BLUE;
  const ref = useCanvas((ctx, w, h) => {
    if (view === 'many') {
      const plot = makePlot(w, h, [-FAR / SIXTH, 3], [0, 0.6], { left: 44, right: 16, top: 40, bottom: 44 });
      drawAxes(ctx, plot, [-5, -4, -3, -2, -1, 0, 1, 2], [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], { xLabel: 'first row minus 2√n, in units of the sixth root of n' });
      label(ctx, 'share of runs, per unit', 10, 16, INK.dim);
      const width = 1 / SIXTH;
      runs.bins.forEach((v, i) => {
        const x = (i - FAR - 0.5) * width;
        if (!v || x + width > 3) return;
        const y = plot.y(Math.min(0.6, v / runs.total / width));
        ctx.fillStyle = INK.main;
        ctx.fillRect(plot.x(x) + 1, y, plot.x(width) - plot.x(0) - 2, plot.y(0) - y);
      });
      line(ctx, plot.x(0), plot.y(0), plot.x(0), plot.top, INK.exact, 1.5, [6, 5]);
      label(ctx, '2√n', plot.x(0) + 6, plot.top + 8, INK.exact);
      if (!runs.total) label(ctx, 'no runs yet', plot.x(-1), plot.y(0.25), INK.dim, 'center');
      return;
    }
    const wide = edge + 0.22;
    const unit = Math.min(w / (2 * wide), (h - 46) / (edge + 0.12));
    const root = Math.sqrt(n);
    const X = (u: number) => w / 2 + u * unit;
    const Y = (v: number) => h - 24 - v * unit;
    line(ctx, X(0), Y(0), X(-edge - 0.2), Y(edge + 0.2), INK.axis);
    line(ctx, X(0), Y(0), X(edge + 0.2), Y(edge + 0.2), INK.axis);
    const outline = (s: readonly number[]) => {
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      // Steps finer than two pixels are thinned out: nobody can see them, and fifty rings have thousands.
      let [px, py] = [Infinity, Infinity];
      const edges = turnedEdge(s);
      edges.forEach(([a, b], k) => {
        const [x, y] = [X(a / root), Y(b / root)];
        if (k && k < edges.length - 1 && Math.abs(x - px) + Math.abs(y - py) < 2) return;
        ctx.lineTo(x, y);
        [px, py] = [x, y];
      });
      ctx.closePath();
    };
    const layers = [...rings.current.slice(0, Math.floor(Math.sqrt(n) / 4)), shape];
    for (let i = layers.length - 1; i >= 0; i--) {
      outline(layers[i]);
      ctx.fillStyle = colour[i % colour.length];
      ctx.fill();
    }
    // Single squares while they are large enough.
    if (unit / root > 5) {
      ctx.strokeStyle = 'rgba(10,10,26,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      shape.forEach((len, r) => {
        for (let c = 0; c < len; c++) {
          ctx.moveTo(X((c - r - 1) / root), Y((c + r + 1) / root));
          ctx.lineTo(X((c - r) / root), Y((c + r + 2) / root));
          ctx.lineTo(X((c - r + 1) / root), Y((c + r + 1) / root));
        }
      });
      ctx.stroke();
    }
    ctx.setLineDash([8, 5]);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const u = -edge + (2 * edge * i) / 160;
      ctx.lineTo(X(u), Y(curve(u)));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, 'first column', 10, h - 40, INK.dim);
    label(ctx, 'first row', w - 10, h - 40, INK.dim, 'right');
    label(ctx, `${count(n)} squares`, w / 2, 14, INK.text, 'center');
  }, [shape, view, rule, runs]);

  const mean = runs.total ? runs.sum / runs.total : 0;
  const deviation = runs.total > 1 ? Math.sqrt(Math.max(0, runs.squares / runs.total - mean * mean)) : 0;
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} className="block h-[21rem] w-full sm:h-[29rem]" role="img" aria-label={view === 'one' ? `A random shape of ${count(n)} squares, turned to stand on its corner. First row ${shape[0]}, first column ${shape.length}.` : `First rows of ${count(runs.total)} random shapes of ${RUN} squares.`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="View" value={view} onValueChange={(v) => { setView(v); setRunning(false); }} options={[{ value: 'one', label: 'One shape' }, { value: 'many', label: 'Many first rows' }]} />
        {view === 'one' ? (
          <>
            <Legend>
              <Key colour={rule === 'cards' ? INK.main : INK.other}>rings of growth, like a tree</Key>
              <Key colour={INK.exact} dashed>limit curve</Key>
            </Legend>
            <OptionGroup aria-label="Rule of growth" value={rule} onValueChange={(r) => { setRule(r); setRunning(false); fresh(r, target); }} options={[{ value: 'cards', label: 'Insert random numbers' }, { value: 'corners', label: 'Any corner, equally likely' }]} />
            <LabeledSlider label="Squares" min={1} max={200} value={Math.round(Math.sqrt(target))} displayValue={count(n)} onValueChange={(v) => { setRunning(false); setTarget(v * v); growTo(v * v); }} />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => { if (n >= MOST) { fresh(rule, 1); setTarget(1); } setRunning(!running); }}>{running ? 'Pause' : 'Grow'}</ActionButton>
              <ActionButton onClick={() => { fresh(rule, 1); setTarget(1); }}>Start from one square</ActionButton>
              <ActionButton onClick={() => fresh(rule, target)}>Another shape</ActionButton>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={shape[0]} label="squares in the first row" />
              <DemoStat value={(edge * Math.sqrt(n)).toFixed(1)} label="where the curve meets the axis" tone="cyan" />
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Run many shapes'}</ActionButton>
              <ActionButton onClick={() => trial(100)} disabled={running}>100 more</ActionButton>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={runs.total ? `${mean.toFixed(2)} ± ${(deviation / Math.sqrt(runs.total)).toFixed(2)}` : '–'} label={`average over ${count(runs.total)} runs of ${RUN} numbers`} />
              <DemoStat value="−1.77" label="average for the Tracy–Widom law" tone="cyan" />
            </div>
          </>
        )}
        <DemoCallout>
          {view === 'many'
            ? runs.total < 300
              ? `Each run shuffles ${RUN} numbers and measures the longest rising run, which is the first row. The usual guess is 2√n = ${CENTRE}. How far off is it?`
              : `The first row nearly always falls short of 2√n, by ${Math.abs(mean * SIXTH).toFixed(1)} squares on average here. As n grows, the average in these units moves to −1.77, and the whole picture becomes the Tracy–Widom law, which also rules the largest eigenvalue of a random matrix.`
            : n < 100
              ? 'So small a shape is still all accident. Let it grow.'
              : rule === 'cards'
                ? `The first row is ${shape[0]} squares, and 2√n is ${(2 * Math.sqrt(n)).toFixed(1)}. The curve leaves the axes at that point so gently that the corners stay thin and fill late.`
                : `With this rule the edge is a parabola. It reaches √(6n) = ${Math.sqrt(6 * n).toFixed(1)} along each axis, further than the other rule, and the shape is hollower. One small change in the rule and the limit is another curve.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
