'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  KNOWN_SD,
  LIKELIHOOD_MODELS,
  addMoment,
  climbStep,
  createMoments,
  curvatureStandardError,
  normalInformation,
  normalLogLikelihood,
  normalLogLikelihoodFromSummary,
  normalMle,
  simulateMle,
  sumOfSquares,
  summariseMoments,
  type OneParameterModel,
  type RunningMoments,
} from '@/lib/statistics/estimators';
import { mean, sd } from '@/lib/statistics/describe';
import { normalPdf } from '@/lib/statistics/distributions';
import { mulberry32, normal, type Rng } from '@/lib/statistics/random';
import {
  INK,
  curvePoints,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
  type Plot,
} from '../shared/canvas';
import { count, fixed } from './shared';

/**
 * Likelihood as a landscape. The reader drags a model's parameter and sees
 * how probable the model makes each data point (teal bars); the sum of the
 * logs of those bars is the log-likelihood, plotted underneath as a curve
 * over one parameter or as a contour map over two.
 */

type View = OneParameterModel | 'surface';

const HEIGHT = 500;
const POOL = 100;
const REPEATS = 2000;
const TOP = { top: 16, bottom: 150 };
const STRIP = 44;
const MAP_TOP = 236;
const MARGIN_LEFT = 50;
const MARGIN_RIGHT = 14;
const DROP = 8;
const TRUE_SD = 2;
const SIGMA_RANGE: [number, number] = [0.5, 5];

interface Setup {
  /** Which generator makes the data. */
  model: OneParameterModel;
  truth: number;
  xRange: [number, number];
  xTicks: number[];
  /** Data are kept inside these limits so that every point stays on the axis. */
  dataLimits: [number, number];
  yMax: number;
  thetaRange: [number, number];
  thetaTicks: number[];
  symbol: string;
  parameter: string;
  start: number;
  /** How the closed-form estimate is described. */
  recipe: string;
}

const SETUP: Record<View, Setup> = {
  normal: {
    model: 'normal',
    truth: 5,
    xRange: [-1, 11],
    xTicks: [0, 2, 4, 6, 8, 10],
    dataLimits: [-0.5, 10.5],
    yMax: 0.24,
    thetaRange: [0, 10],
    thetaTicks: [0, 2, 4, 6, 8, 10],
    symbol: 'μ',
    parameter: 'mean μ',
    start: 2.6,
    recipe: 'the sample mean x̄',
  },
  exponential: {
    model: 'exponential',
    truth: 1,
    xRange: [0, 6],
    xTicks: [0, 1, 2, 3, 4, 5, 6],
    dataLimits: [0.02, 5.9],
    yMax: 2,
    thetaRange: [0.2, 3],
    thetaTicks: [0.5, 1, 1.5, 2, 2.5, 3],
    symbol: 'λ',
    parameter: 'rate λ',
    start: 2.2,
    recipe: 'one over the sample mean, 1/x̄',
  },
  poisson: {
    model: 'poisson',
    truth: 4,
    xRange: [-0.6, 12.6],
    xTicks: [0, 2, 4, 6, 8, 10, 12],
    dataLimits: [0, 12],
    yMax: 0.5,
    thetaRange: [0.5, 10],
    thetaTicks: [2, 4, 6, 8, 10],
    symbol: 'λ',
    parameter: 'mean λ',
    start: 7,
    recipe: 'the sample mean x̄',
  },
  surface: {
    model: 'normal',
    truth: 5,
    xRange: [-1, 11],
    xTicks: [0, 2, 4, 6, 8, 10],
    dataLimits: [-0.5, 10.5],
    yMax: 0.45,
    thetaRange: [0, 10],
    thetaTicks: [0, 2, 4, 6, 8, 10],
    symbol: 'μ',
    parameter: 'mean μ',
    start: 2,
    recipe: 'the sample mean x̄',
  },
};

const START_POINT = { mu: 2, sigma: 4.2 };

function clamp(v: number, [lo, hi]: [number, number]): number {
  return Math.min(hi, Math.max(lo, v));
}

/** A pool of data drawn from the true model; the first n are the sample in hand. */
function generate(view: View, seed: number): number[] {
  const setup = SETUP[view];
  const rng = mulberry32(seed * 1000003 + setup.model.length);
  const model = LIKELIHOOD_MODELS[setup.model];
  return Array.from({ length: POOL }, () => clamp(model.draw(rng, setup.truth), setup.dataLimits));
}

interface Sim {
  rng: Rng;
  first: RunningMoments;
  second: RunningMoments;
  reps: number;
}

/** Segments of the contour of a gridded function at one level (marching squares), in grid units. */
function contourSegments(values: Float64Array, cols: number, rows: number, level: number): number[][] {
  const out: number[][] = [];
  const at = (i: number, j: number) => values[j * cols + i];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const corners: [number, number, number][] = [
        [i, j, at(i, j)],
        [i + 1, j, at(i + 1, j)],
        [i + 1, j + 1, at(i + 1, j + 1)],
        [i, j + 1, at(i, j + 1)],
      ];
      const crossings: number[] = [];
      for (let e = 0; e < 4; e++) {
        const [x0, y0, v0] = corners[e];
        const [x1, y1, v1] = corners[(e + 1) % 4];
        if (v0 >= level === v1 >= level || !Number.isFinite(v0) || !Number.isFinite(v1)) continue;
        const f = (level - v0) / (v1 - v0);
        crossings.push(x0 + f * (x1 - x0), y0 + f * (y1 - y0));
      }
      for (let c = 0; c + 3 < crossings.length; c += 4) out.push(crossings.slice(c, c + 4));
    }
  }
  return out;
}

function dashedLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

export function LikelihoodLandscape() {
  const [view, setView] = useState<View>('normal');
  const [n, setN] = useState(8);
  const [seed, setSeed] = useState(1);
  const [thetas, setThetas] = useState<Record<OneParameterModel, number>>({
    normal: SETUP.normal.start,
    exponential: SETUP.exponential.start,
    poisson: SETUP.poisson.start,
  });
  const [point, setPoint] = useState(START_POINT);
  const [path, setPath] = useState<{ mu: number; sigma: number }[]>([]);
  const [climbing, setClimbing] = useState(false);
  const [edited, setEdited] = useState<{ key: string; values: number[] } | null>(null);
  const [, setTick] = useState(0);

  const setup = SETUP[view];
  const model = LIKELIHOOD_MODELS[setup.model];
  const isSurface = view === 'surface';
  const isCounts = view === 'poisson';

  const dataKey = `${setup.model}:${seed}`;
  const generated = useMemo(() => generate(view, seed), [view, seed]);
  const pool = edited && edited.key === dataKey ? edited.values : generated;
  const xs = useMemo(() => pool.slice(0, n), [pool, n]);

  const pointRef = useRef(point);
  pointRef.current = point;
  const drag = useRef<{ kind: 'data'; index: number } | { kind: 'parameter' } | null>(null);
  const plots = useRef<{ top: Plot; bottom: Plot } | null>(null);
  const climbClock = useRef(0);

  // ---- the numbers ----
  const theta = isSurface ? point.mu : thetas[view];
  const sigma = isSurface ? point.sigma : KNOWN_SD;
  const fit = normalMle(xs);
  const mle = isSurface ? fit.mu : model.mle(xs);
  const logLik = (t: number) => model.logLikelihood(xs, t);
  const peakAt = clamp(mle, setup.thetaRange);
  const peak = isSurface ? normalLogLikelihood(xs, fit.mu, fit.sigma) : logLik(peakAt);
  const here = (isSurface ? normalLogLikelihood(xs, point.mu, point.sigma) : logLik(theta)) - peak;
  const se = isSurface
    ? curvatureStandardError((t) => normalLogLikelihood(xs, t, fit.sigma), fit.mu)
    : curvatureStandardError(logLik, mle);
  const seSigma = isSurface ? curvatureStandardError((t) => normalLogLikelihood(xs, fit.mu, t), fit.sigma) : NaN;
  const info = isSurface ? normalInformation(TRUE_SD) : null;
  const bound = 1 / Math.sqrt(n * (info ? info.mu : model.information(setup.truth)));
  const boundSigma = info ? 1 / Math.sqrt(n * info.sigma) : NaN;

  // ---- the estimate over repeated samples from the truth ----
  const sim = useMemo<Sim>(
    () => ({ rng: mulberry32(seed * 7919 + n), first: createMoments(), second: createMoments(), reps: 0 }),
    // a fresh run for each model, sample size and seed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, n, seed],
  );
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const stopAt = Math.min(REPEATS, sim.reps + 100);
      const sample = new Array<number>(n);
      while (sim.reps < stopAt && performance.now() - start < budgetMs) {
        if (isSurface) {
          for (let i = 0; i < n; i++) sample[i] = normal(sim.rng, setup.truth, TRUE_SD);
          const est = normalMle(sample);
          addMoment(sim.first, est.mu);
          addMoment(sim.second, est.sigma);
        } else {
          addMoment(sim.first, simulateMle(sim.rng, model, setup.truth, n));
        }
        sim.reps++;
      }
      setTick((t) => t + 1);
      return sim.reps < REPEATS;
    },
    sim.reps < REPEATS,
    { budgetMs: 8 },
  );
  const spread = Math.sqrt(summariseMoments(sim.first, setup.truth).variance);
  const spreadSigma = Math.sqrt(summariseMoments(sim.second, TRUE_SD).variance);

  // ---- gradient ascent on the two-parameter map ----
  useAnimationLoop((dt) => {
    climbClock.current += dt;
    if (climbClock.current < 0.07) return;
    climbClock.current = 0;
    const p = pointRef.current;
    const next = climbStep(xs, p.mu, p.sigma);
    if (Math.hypot(next.mu - p.mu, next.sigma - p.sigma) < 5e-4) {
      setClimbing(false);
      return;
    }
    pointRef.current = next;
    setPoint(next);
    setPath((old) => [...old, next]);
  }, climbing && isSurface);

  const density = (x: number, t: number, s: number) => (isSurface ? normalPdf(x, t, s) : model.density(x, t));

  const canvasRef = useCanvas(
    (ctx, width) => {
      const top = makePlot(width, HEIGHT, setup.xRange, [0, setup.yMax], {
        left: MARGIN_LEFT,
        right: MARGIN_RIGHT,
        top: TOP.top,
        bottom: HEIGHT - TOP.bottom,
      });
      const bottom = makePlot(
        width,
        HEIGHT,
        setup.thetaRange,
        isSurface ? SIGMA_RANGE : [-DROP, 0.6],
        { left: MARGIN_LEFT, right: MARGIN_RIGHT, top: MAP_TOP, bottom: 42 },
      );
      plots.current = { top, bottom };
      const base = top.y(0);
      const plotRight = top.left + top.width;

      // ================= top: the data and the model's curve =================
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(top.left, base);
      ctx.lineTo(plotRight, base);
      ctx.stroke();
      for (const tick of setup.xTicks) {
        label(ctx, String(tick), top.x(tick), base + STRIP + 12, INK.dim, 'center');
      }

      // each point's bar: how probable the current model makes it
      ctx.save();
      ctx.beginPath();
      ctx.rect(top.left, top.top, top.width, top.height + 1);
      ctx.clip();
      ctx.strokeStyle = INK.data;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = isCounts ? 5 : 2;
      for (const x of xs) {
        ctx.beginPath();
        ctx.moveTo(top.x(x), base);
        ctx.lineTo(top.x(x), top.y(density(x, theta, sigma)));
        ctx.stroke();
      }
      ctx.restore();

      if (isCounts) {
        for (let c = 0; c <= 12; c++) {
          const px = top.x(c);
          // the truth: hollow rings; the candidate model: amber stems
          ctx.strokeStyle = INK.truth;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.arc(px, top.y(model.density(c, setup.truth)), 5, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);
          const h = Math.min(setup.yMax, model.density(c, theta));
          ctx.strokeStyle = INK.estimate;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px, base);
          ctx.lineTo(px, top.y(h));
          ctx.stroke();
          disc(ctx, px, top.y(h), 3.5, INK.estimate);
        }
      } else {
        const [a, b] = setup.xRange;
        const truthSd = isSurface ? TRUE_SD : KNOWN_SD;
        drawCurve(ctx, top, curvePoints((x) => density(x, setup.truth, truthSd), a, b, 240), INK.truth, 1.5, [5, 4]);
        drawCurve(ctx, top, curvePoints((x) => density(x, theta, sigma), a, b, 240), INK.estimate, 2.5);
      }

      // the data, in a strip under the axis (counts stack downwards)
      const stacks = new Map<number, number>();
      let deepest = 1;
      if (isCounts) {
        for (const x of xs) stacks.set(x, (stacks.get(x) ?? 0) + 1);
        deepest = Math.max(...stacks.values());
      }
      const gap = Math.min(8, (STRIP - 12) / deepest);
      const seen = new Map<number, number>();
      for (const x of xs) {
        const level = seen.get(x) ?? 0;
        if (isCounts) seen.set(x, level + 1);
        disc(ctx, top.x(x), base + 9 + level * gap, isCounts ? 3.5 : 4.5, INK.data);
      }
      label(
        ctx,
        isCounts ? 'bar = probability the model gives that count' : 'bar = height of the model’s curve at that point',
        plotRight - 2,
        top.top + 6,
        INK.data,
        'right',
      );

      // ================= bottom: the log-likelihood =================
      if (!isSurface) {
        drawAxes(ctx, bottom, setup.thetaTicks, [0, -2, -4, -6, -8], {
          xLabel: `candidate value of the ${setup.parameter}`,
          yLabel: 'log-likelihood below its peak',
          fmtY: (v) => (v < 0 ? `−${-v}` : String(v)),
        });
        const [lo, hi] = setup.thetaRange;
        const curve = curvePoints((t) => logLik(t) - peak, lo, hi, 220);
        // the parabola with the same curvature at the peak
        if (Number.isFinite(se) && se > 0) {
          drawCurve(ctx, bottom, curvePoints((t) => -0.5 * ((t - mle) / se) ** 2, lo, hi, 220), INK.dim, 1, [3, 4]);
        }
        drawCurve(ctx, bottom, curve, INK.estimate, 2.5);
        const floor = bottom.top + bottom.height;
        dashedLine(ctx, bottom.x(setup.truth), bottom.top, bottom.x(setup.truth), floor, INK.truth);
        label(ctx, 'truth', bottom.x(setup.truth) + 5, floor - 10, INK.truth);
        // ± one standard error: where the parabola has dropped by a half
        if (Number.isFinite(se) && se > 0 && mle - se > lo && mle + se < hi) {
          const y = bottom.y(-0.5);
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bottom.x(mle - se), y);
          ctx.lineTo(bottom.x(mle + se), y);
          for (const end of [mle - se, mle + se]) {
            ctx.moveTo(bottom.x(end), y - 4);
            ctx.lineTo(bottom.x(end), y + 4);
          }
          ctx.stroke();
          label(ctx, '± 1 standard error', bottom.x(mle), y + 14, INK.text, 'center');
        }
        if (mle >= lo && mle <= hi) {
          ctx.fillStyle = INK.text;
          ctx.beginPath();
          ctx.moveTo(bottom.x(mle), bottom.y(0) - 3);
          ctx.lineTo(bottom.x(mle) - 5, bottom.y(0) - 12);
          ctx.lineTo(bottom.x(mle) + 5, bottom.y(0) - 12);
          ctx.closePath();
          ctx.fill();
        }
        // the reader's candidate
        const px = bottom.x(theta);
        const py = Math.min(floor, bottom.y(here));
        ctx.strokeStyle = INK.estimateSoft;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, bottom.top);
        ctx.lineTo(px, floor);
        ctx.stroke();
        disc(ctx, px, py, 7, INK.background);
        disc(ctx, px, py, 5.5, INK.estimate);
        label(
          ctx,
          here < -DROP ? `${fixed(here, 1)} ↓` : fixed(here, 2),
          px + (px > plotRight - 70 ? -10 : 10),
          Math.max(bottom.top + 10, py - 12),
          INK.estimate,
          px > plotRight - 70 ? 'right' : 'left',
        );
      } else {
        // the surface over (μ, σ), seen from above
        const cols = 72;
        const rows = 48;
        const [m0, m1] = setup.thetaRange;
        const [s0, s1] = SIGMA_RANGE;
        const xbar = mean(xs);
        const ss = sumOfSquares(xs);
        const grid = new Float64Array(cols * rows);
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const mu = m0 + ((m1 - m0) * i) / (cols - 1);
            const s = s0 + ((s1 - s0) * j) / (rows - 1);
            grid[j * cols + i] = normalLogLikelihoodFromSummary(xs.length, xbar, ss, mu, s) - peak;
          }
        }
        const cellW = bottom.width / (cols - 1);
        const cellH = bottom.height / (rows - 1);
        const gx = (i: number) => bottom.left + i * cellW;
        const gy = (j: number) => bottom.top + bottom.height - j * cellH;
        ctx.save();
        ctx.beginPath();
        ctx.rect(bottom.left, bottom.top, bottom.width, bottom.height);
        ctx.clip();
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const t = Math.max(0, 1 + grid[j * cols + i] / 14);
            if (t <= 0) continue;
            ctx.fillStyle = `rgba(251, 191, 36, ${(0.62 * t * t).toFixed(3)})`;
            ctx.fillRect(gx(i) - cellW / 2, gy(j) - cellH / 2, cellW + 0.6, cellH + 0.6);
          }
        }
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
        ctx.lineWidth = 1;
        for (const level of [-0.5, -2, -4.5, -8]) {
          ctx.beginPath();
          for (const [a, b, c, d] of contourSegments(grid, cols, rows, level)) {
            ctx.moveTo(gx(a), gy(b));
            ctx.lineTo(gx(c), gy(d));
          }
          ctx.stroke();
        }
        ctx.restore();
        drawAxes(ctx, bottom, setup.thetaTicks, [1, 2, 3, 4, 5], {
          xLabel: 'candidate mean μ',
          yLabel: 'candidate spread σ',
        });
        // the truth, which the method never sees
        const tx = bottom.x(setup.truth);
        const ty = bottom.y(TRUE_SD);
        dashedLine(ctx, tx - 9, ty, tx + 9, ty, INK.truth);
        dashedLine(ctx, tx, ty - 9, tx, ty + 9, INK.truth);
        label(ctx, 'truth', tx + 11, ty - 9, INK.truth);
        // the peak, and the divide-by-(n − 1) spread just above it
        const fx = bottom.x(fit.mu);
        const fy = bottom.y(fit.sigma);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, 'peak', fx + 10, fy + 10, INK.text);
        const unbiased = bottom.y(sd(xs));
        ctx.beginPath();
        ctx.moveTo(fx - 5, unbiased);
        ctx.lineTo(fx + 5, unbiased);
        ctx.stroke();
        // the climb so far, and the reader's point
        if (path.length > 1) {
          drawCurve(ctx, bottom, path.map((p) => [p.mu, p.sigma] as [number, number]), INK.estimate, 2);
        }
        disc(ctx, bottom.x(point.mu), bottom.y(point.sigma), 8, INK.background);
        disc(ctx, bottom.x(point.mu), bottom.y(point.sigma), 6, INK.estimate);
      }
    },
    [view, xs, theta, sigma, path, point],
  );

  // ---- pointer: drag data in the top panel, the parameter in the bottom one ----
  const moveParameter = (px: number, py: number) => {
    const p = plots.current;
    if (!p) return;
    const value = clamp(p.bottom.xInv(px), setup.thetaRange);
    if (isSurface) {
      const frac = (p.bottom.top + p.bottom.height - py) / p.bottom.height;
      const next = { mu: value, sigma: clamp(SIGMA_RANGE[0] + frac * (SIGMA_RANGE[1] - SIGMA_RANGE[0]), SIGMA_RANGE) };
      setClimbing(false);
      setPath([next]);
      setPoint(next);
    } else {
      setThetas((old) => ({ ...old, [view]: value }));
    }
  };

  const moveDatum = (index: number, px: number) => {
    const p = plots.current;
    if (!p) return;
    let value = clamp(p.top.xInv(px), setup.dataLimits);
    if (isCounts) value = Math.round(value);
    const values = pool.slice();
    values[index] = value;
    setEdited({ key: dataKey, values });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = plots.current;
    if (!p) return;
    const [px, py] = pointerPos(e);
    if (py >= MAP_TOP - 6) {
      drag.current = { kind: 'parameter' };
      moveParameter(px, py);
    } else {
      let best = -1;
      let bestDistance = 20;
      xs.forEach((x, i) => {
        const d = Math.abs(p.top.x(x) - px);
        if (d < bestDistance) {
          bestDistance = d;
          best = i;
        }
      });
      if (best < 0) return;
      drag.current = { kind: 'data', index: best };
      setClimbing(false);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const [px, py] = pointerPos(e);
    if (d.kind === 'parameter') moveParameter(px, py);
    else moveDatum(d.index, px);
  };

  const endDrag = () => {
    drag.current = null;
  };

  const changeView = (next: View) => {
    setClimbing(false);
    setView(next);
  };

  const ratio = Math.exp(-here);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-grab"
        style={{ height: HEIGHT }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        role="img"
        aria-label={`${n} data points under a model curve, and the log-likelihood of the ${setup.parameter}${isSurface ? ' and spread σ as a contour map' : ' as a curve'}`}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Model"
          value={view}
          onValueChange={changeView}
          options={[
            { value: 'normal', label: 'Normal: mean' },
            { value: 'exponential', label: 'Exponential: rate' },
            { value: 'poisson', label: 'Poisson: mean of counts' },
            { value: 'surface', label: 'Normal: mean and spread' },
          ]}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {isSurface ? (
            <>
              <LabeledSlider
                label="Candidate mean μ"
                value={point.mu}
                displayValue={fixed(point.mu, 2)}
                min={setup.thetaRange[0]}
                max={setup.thetaRange[1]}
                step={0.01}
                tone="amber"
                onValueChange={(v) => {
                  setClimbing(false);
                  setPath([]);
                  setPoint((p) => ({ ...p, mu: v }));
                }}
              />
              <LabeledSlider
                label="Candidate spread σ"
                value={point.sigma}
                displayValue={fixed(point.sigma, 2)}
                min={SIGMA_RANGE[0]}
                max={SIGMA_RANGE[1]}
                step={0.01}
                tone="amber"
                onValueChange={(v) => {
                  setClimbing(false);
                  setPath([]);
                  setPoint((p) => ({ ...p, sigma: v }));
                }}
              />
            </>
          ) : (
            <LabeledSlider
              label={`Candidate ${setup.parameter}`}
              value={theta}
              displayValue={fixed(theta, 2)}
              min={setup.thetaRange[0]}
              max={setup.thetaRange[1]}
              step={0.01}
              tone="amber"
              onValueChange={(v) => {
                setThetas((old) => ({ ...old, [view]: v }));
              }}
            />
          )}
          <LabeledSlider label="Sample size n" value={n} min={3} max={POOL} onValueChange={setN} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSurface ? (
            <ActionButton
              primary
              onClick={() => {
                if (!climbing) setPath([pointRef.current]);
                setClimbing((c) => !c);
              }}
            >
              {climbing ? 'Stop' : 'Climb'}
            </ActionButton>
          ) : (
            <ActionButton
              primary
              onClick={() => {
                setThetas((old) => ({ ...old, [view]: peakAt }));
              }}
            >
              Jump to the peak
            </ActionButton>
          )}
          <ActionButton
            onClick={() => {
              setClimbing(false);
              setPath([]);
              setSeed((s) => s + 1);
            }}
          >
            New sample
          </ActionButton>
          <ActionButton
            onClick={() => {
              setClimbing(false);
              setPath([]);
              setEdited(null);
              setPoint(START_POINT);
              setThetas((old) => (view === 'surface' ? old : { ...old, [view]: setup.start }));
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={isSurface ? `${fixed(fit.mu, 2)}, ${fixed(fit.sigma, 2)}` : fixed(mle, 3)}
            label={
              isSurface
                ? 'maximum likelihood estimates of μ and σ'
                : `maximum likelihood estimate of ${setup.symbol}: ${setup.recipe}`
            }
          />
          <DemoStat
            value={isSurface ? `${fixed(se, 3)}, ${fixed(seSigma, 3)}` : fixed(se, 3)}
            label="standard error from the curvature of the peak"
            tone="amber"
          />
          <DemoStat
            value={
              sim.reps < 2 ? '—' : isSurface ? `${fixed(spread, 3)}, ${fixed(spreadSigma, 3)}` : fixed(spread, 3)
            }
            label={`standard deviation of the estimate over ${count(sim.reps)} fresh samples`}
            tone="amber"
          />
          <DemoStat
            value={isSurface ? `${fixed(bound, 3)}, ${fixed(boundSigma, 3)}` : fixed(bound, 3)}
            label="large-sample theory at the truth, 1/√(n I)"
          />
        </div>

        <DemoCallout tone="amber">
          {here > -0.005 ? (
            <>
              You are on the peak. No other value of {isSurface ? 'μ and σ' : setup.symbol} makes these {n} points more
              probable
              {isSurface
                ? `. The peak’s σ divides by n (${fixed(fit.sigma, 2)}); the short bar above it marks the divide-by-(n − 1) value, ${fixed(sd(xs), 2)}.`
                : `, and the peak sits at ${setup.recipe}.`}
            </>
          ) : (
            <>
              Your candidate is {fixed(-here, 2)} log units below the peak: the likelihood at the peak is{' '}
              {ratio < 1e6 ? `${fixed(ratio, ratio < 100 ? 1 : 0)} times` : 'more than a million times'} the likelihood
              here. {isSurface ? 'Drag the amber point uphill, or press Climb.' : 'Drag the parameter towards the peak.'}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Teal dots are the data (drag them); the dashed white curve is the truth that produced them, and the amber
          curve is your candidate model. Each teal bar is the height the candidate gives one data point. The likelihood
          is the product of the bars, so its logarithm is the sum of their logs, drawn below in amber
          {isSurface
            ? ' as a map: brighter is higher, and the rings are 0.5, 2, 4.5 and 8 log units below the peak.'
            : ', with the dotted parabola that matches the peak’s curvature.'}{' '}
          Raise n and the peak narrows.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
