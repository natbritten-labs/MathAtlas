'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import type { Interval } from '@/lib/statistics/describe';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { ANSCOMBE } from '@/lib/statistics/datasets';
import {
  POPULATIONS,
  bootstrap,
  bootstrapTrial,
  covers,
  drawDataset,
  expectedLeftOut,
  leftOutFraction,
  makeScratch,
  multiplicities,
  percentileInterval,
  rateBand,
  resampleIndices,
  simulateStatistic,
  spread,
  statisticOf,
  statisticOfResample,
  summarise,
  trueStatistic,
  type BootStatistic,
  type Scratch,
  type Source,
} from '@/lib/statistics/intervals';
import { INK, disc, drawAxes, drawBars, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { clamp, count, dashedLine, fixed, percent } from './shared';

/**
 * The bootstrap, one resample at a time. Left: the one sample in hand, whose
 * dots can be dragged. Right: a resample of it, n draws with replacement, so
 * some dots are taken several times (drawn larger) and some not at all
 * (grey). Below: the statistic of every resample piling into a histogram,
 * whose middle 95% is the percentile interval. Because the simulated samples
 * come from a known population, the truth and the statistic's real sampling
 * distribution can be revealed, and the whole procedure can be repeated on
 * fresh samples to count how often its interval covers.
 */

const MAX_B = 10000;
const PREFILL = 500;
const BINS = 48;
const LEVEL = 0.95;
const TRUTH_REPS = 4000;
const TRIALS = 500;
const TRIAL_B = 400;
const RHO = 0.6;
const PANEL_HEIGHT = 230;
const HIST_HEIGHT = 340;
const PAD = 16;
const LANES = 6;
const LANE_GAP = 13;
const GREY = 'rgba(148, 163, 184, 0.5)';
const POPULATION_FILL = 'rgba(226, 232, 240, 0.1)';

type PresetName = 'skewed' | 'uniform' | 'pairs' | 'anscombe';

interface Preset {
  /** Where fresh samples come from; null for real data, whose population is not known. */
  source: Source | null;
  x: [number, number];
  y?: [number, number];
  xTicks: number[];
  yTicks?: number[];
  statistics: BootStatistic[];
}

const PRESETS: Record<PresetName, Preset> = {
  skewed: {
    source: { kind: 'values', population: POPULATIONS.skewed },
    x: [7, 21],
    xTicks: [8, 12, 16, 20],
    statistics: ['median', 'trimmed', 'mean'],
  },
  uniform: {
    source: { kind: 'values', population: POPULATIONS.uniform },
    x: [-1, 21],
    xTicks: [0, 5, 10, 15, 20],
    statistics: ['max', 'mean', 'median'],
  },
  pairs: {
    source: { kind: 'pairs', rho: RHO },
    x: [3, 17],
    y: [3, 17],
    xTicks: [4, 8, 12, 16],
    yTicks: [4, 8, 12, 16],
    statistics: ['correlation'],
  },
  anscombe: {
    source: null,
    x: [2, 16],
    y: [3, 12],
    xTicks: [4, 8, 12, 16],
    yTicks: [4, 8, 12],
    statistics: ['correlation'],
  },
};

const STAT_TEXT: Record<BootStatistic, { name: string; option: string }> = {
  mean: { name: 'mean', option: 'Mean' },
  median: { name: 'median', option: 'Median' },
  trimmed: { name: 'trimmed mean', option: 'Trimmed mean (20%)' },
  max: { name: 'maximum', option: 'Maximum' },
  correlation: { name: 'correlation', option: 'Correlation' },
};

interface Points {
  x: number[];
  y?: number[];
}

function makeData(name: PresetName, n: number, seed: number): Points {
  const preset = PRESETS[name];
  if (!preset.source) return { x: [...ANSCOMBE[0].x], y: [...ANSCOMBE[0].y] };
  const d = drawDataset(mulberry32(1979 + 101 * seed + n), preset.source, n);
  return { x: Array.from(d.x), y: d.y ? Array.from(d.y) : undefined };
}

// ---- the bootstrap in progress ---------------------------------------------------

interface Flight {
  indices: Int32Array;
  value: number;
  t: number;
  duration: number;
}

interface Boot {
  rng: Rng;
  values: Float64Array;
  count: number;
  /** Histogram of the values so far over [lo, hi]. */
  bins: number[];
  lo: number;
  hi: number;
  /** Sum over resamples of the fraction of points left out. */
  leftOut: number;
  last: Int32Array | null;
  lastValue: number;
  flight: Flight | null;
  burst: number;
  scratch: Scratch;
  cache: { count: number; interval: Interval; se: number };
}

function binOf(v: number, lo: number, hi: number): number {
  return clamp(Math.floor(((v - lo) / (hi - lo)) * BINS), 0, BINS - 1);
}

/** A range for the histogram that holds the bootstrap values, the truth and the true sampling distribution. */
function histogramRange(
  pilot: Float64Array,
  own: number,
  truthSim: Float64Array | null,
  truth: number,
  statistic: BootStatistic,
): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  const take = (v: number) => {
    if (!Number.isFinite(v)) return;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  };
  take(own);
  take(truth);
  for (let i = 0; i < pilot.length; i++) take(pilot[i]);
  if (truthSim) {
    const middle = percentileInterval(truthSim, 0.99);
    take(middle.lo);
    take(middle.hi);
  }
  if (!(hi > lo)) return [(Number.isFinite(lo) ? lo : 0) - 0.5, (Number.isFinite(hi) ? hi : 0) + 0.5];
  const pad = 0.08 * (hi - lo);
  lo -= pad;
  hi += pad;
  return statistic === 'correlation' ? [Math.max(-1, lo), Math.min(1, hi)] : [lo, hi];
}

function drawOne(boot: Boot, data: Points, statistic: BootStatistic) {
  const indices = resampleIndices(boot.rng, data.x.length);
  return { indices, value: statisticOfResample(statistic, data, indices, boot.scratch) };
}

function commit(boot: Boot, indices: Int32Array, value: number) {
  if (boot.count >= MAX_B) return;
  boot.values[boot.count++] = value;
  if (Number.isFinite(value)) boot.bins[binOf(value, boot.lo, boot.hi)]++;
  boot.leftOut += leftOutFraction(indices, indices.length);
  boot.last = indices;
  boot.lastValue = value;
}

function startBoot(
  data: Points,
  statistic: BootStatistic,
  truthSim: Float64Array | null,
  truth: number,
  seed: number,
  prefill: number,
): Boot {
  const pilot = bootstrap(mulberry32(97), data, statistic, 400);
  const [lo, hi] = histogramRange(pilot, statisticOf(statistic, data.x, data.y), truthSim, truth, statistic);
  const boot: Boot = {
    rng: mulberry32(seed),
    values: new Float64Array(MAX_B),
    count: 0,
    bins: new Array<number>(BINS).fill(0),
    lo,
    hi,
    leftOut: 0,
    last: null,
    lastValue: NaN,
    flight: null,
    burst: 0,
    scratch: makeScratch(data.x.length),
    cache: { count: -1, interval: { lo: NaN, hi: NaN }, se: NaN },
  };
  for (let i = 0; i < prefill; i++) {
    const r = drawOne(boot, data, statistic);
    commit(boot, r.indices, r.value);
  }
  return boot;
}

/** The percentile interval and the standard error of the values so far, recomputed only when the count moves. */
function summaryOf(boot: Boot) {
  if (boot.cache.count !== boot.count) {
    const values = boot.values.subarray(0, boot.count);
    boot.cache = {
      count: boot.count,
      interval: boot.count >= 20 ? percentileInterval(values, LEVEL) : { lo: NaN, hi: NaN },
      se: boot.count >= 2 ? spread(values) : NaN,
    };
  }
  return boot.cache;
}

interface Check {
  rng: Rng;
  done: number;
  covered: number;
  /** 1 where the trial's interval caught the truth. */
  results: Uint8Array;
}

// ---- drawing the two panels of points ----------------------------------------------

interface Frame {
  left: number;
  right: number;
  top: number;
  axisY: number;
}

function frameOf(width: number, paired: boolean): Frame {
  return { left: paired ? 34 : PAD, right: width - PAD, top: 46, axisY: PANEL_HEIGHT - 30 };
}

function xOf(f: Frame, preset: Preset, v: number): number {
  return f.left + ((clamp(v, preset.x[0], preset.x[1]) - preset.x[0]) / (preset.x[1] - preset.x[0])) * (f.right - f.left);
}

function yOf(f: Frame, range: [number, number], v: number): number {
  return f.axisY - ((clamp(v, range[0], range[1]) - range[0]) / (range[1] - range[0])) * (f.axisY - f.top);
}

/** Where point i sits: a scatter for pairs, and for single values a strip of dots in fixed lanes. */
function place(f: Frame, preset: Preset, data: Points, i: number): [number, number] {
  const px = xOf(f, preset, data.x[i]);
  if (preset.y && data.y) return [px, yOf(f, preset.y, data.y[i])];
  return [px, f.axisY - 12 - (i % LANES) * LANE_GAP];
}

function drawFrame(ctx: CanvasRenderingContext2D, f: Frame, preset: Preset) {
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(f.left, f.axisY + 0.5);
  ctx.lineTo(f.right, f.axisY + 0.5);
  if (preset.y) {
    ctx.moveTo(f.left + 0.5, f.top);
    ctx.lineTo(f.left + 0.5, f.axisY);
  }
  ctx.stroke();
  for (const v of preset.xTicks) {
    const x = xOf(f, preset, v);
    ctx.beginPath();
    ctx.moveTo(x, f.axisY);
    ctx.lineTo(x, f.axisY + 4);
    ctx.stroke();
    label(ctx, String(v), x, f.axisY + 14, INK.dim, 'center');
  }
  if (preset.y && preset.yTicks) {
    for (const v of preset.yTicks) {
      const y = yOf(f, preset.y, v);
      ctx.beginPath();
      ctx.moveTo(f.left - 4, y);
      ctx.lineTo(f.left, y);
      ctx.stroke();
      label(ctx, String(v), f.left - 7, y, INK.dim, 'right');
    }
  }
}

function solidLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 2) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string) {
  disc(ctx, x, y, r, colour);
  ctx.strokeStyle = INK.background;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function niceTicks(lo: number, hi: number): { ticks: number[]; digits: number } {
  const raw = (hi - lo) / 5;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(Math.abs(v) < 1e-12 ? 0 : v);
  return { ticks, digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function Bootstrap() {
  const [base, setBase] = useState<{ preset: PresetName; n: number; seed: number }>({ preset: 'skewed', n: 25, seed: 0 });
  const [edited, setEdited] = useState<Points | null>(null);
  const [statistic, setStatistic] = useState<BootStatistic>('median');
  const [revealed, setRevealed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState({ epoch: 0, prefill: PREFILL });
  const [checkRun, setCheckRun] = useState(0);
  const [checking, setChecking] = useState(false);
  const [, setFrame] = useState(0);
  const dragging = useRef<number | null>(null);

  const preset = PRESETS[base.preset];
  const source = preset.source;
  const paired = Boolean(preset.y);
  const original = useMemo(() => makeData(base.preset, base.n, base.seed), [base]);
  const data = edited ?? original;
  const n = data.x.length;
  const digits = statistic === 'correlation' ? 3 : 2;
  const name = STAT_TEXT[statistic].name;

  const truth = source ? trueStatistic(source, statistic) : NaN;
  const truthSim = useMemo(
    () => (source ? simulateStatistic(mulberry32(2024), source, base.n, statistic, TRUTH_REPS) : null),
    [source, base.n, statistic],
  );
  const boot = useMemo(
    () => startBoot(data, statistic, truthSim, truth, 1979 + run.epoch, run.prefill),
    [data, statistic, truthSim, truth, run],
  );
  const check = useMemo<Check>(
    () => ({ rng: mulberry32(500 + checkRun), done: 0, covered: 0, results: new Uint8Array(TRIALS) }),
    // a fresh check whenever the procedure being checked changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, base.n, statistic, checkRun],
  );

  useEffect(() => setBusy(false), [boot]);
  useEffect(() => setChecking(false), [source, base.n, statistic]);

  useAnimationLoop(
    (dt) => {
      if (boot.burst > 0) {
        const end = performance.now() + 8;
        while (boot.burst > 0 && performance.now() < end) {
          for (let k = 0; k < 25 && boot.burst > 0; k++) {
            const r = drawOne(boot, data, statistic);
            commit(boot, r.indices, r.value);
            boot.burst--;
          }
        }
      } else if (boot.flight) {
        boot.flight.t += dt / boot.flight.duration;
        if (boot.flight.t >= 1) {
          commit(boot, boot.flight.indices, boot.flight.value);
          boot.flight = null;
        }
      }
      if (playing && !boot.flight && boot.burst === 0) {
        if (boot.count >= MAX_B) setPlaying(false);
        else boot.flight = { ...drawOne(boot, data, statistic), t: 0, duration: 0.5 };
      }
      if (!boot.flight && boot.burst === 0) setBusy(false);
      setFrame((f) => f + 1);
    },
    playing || busy,
  );

  useChunkedLoop(
    (budgetMs) => {
      if (!source) return false;
      const end = performance.now() + budgetMs;
      while (check.done < TRIALS && performance.now() < end) {
        const trial = bootstrapTrial(check.rng, source, base.n, statistic, LEVEL, TRIAL_B);
        if (trial.covered) {
          check.covered++;
          check.results[check.done] = 1;
        }
        check.done++;
      }
      setFrame((f) => f + 1);
      return check.done < TRIALS;
    },
    checking,
    { budgetMs: 8, onDone: () => setChecking(false) },
  );

  const own = statisticOf(statistic, data.x, data.y);
  const { interval, se } = summaryOf(boot);
  const haveInterval = Number.isFinite(interval.lo);
  const showTruth = revealed && source !== null && Number.isFinite(truth);
  const caught = covers(interval, truth);
  const intervalColour = showTruth && haveInterval ? (caught ? INK.good : INK.bad) : INK.estimate;
  const trueSpread = truthSim ? spread(truthSim) : NaN;

  // ---- the sample in hand ------------------------------------------------------------
  const sampleRef = useCanvas(
    (ctx, width) => {
      const f = frameOf(width, paired);
      drawFrame(ctx, f, preset);
      label(ctx, source ? 'The one sample in hand: drag a dot' : 'Anscombe’s set I: drag a dot', PAD, 13, INK.data);
      label(ctx, `${name} = ${fixed(own, digits)}`, PAD, 30, INK.estimate);
      if (showTruth && source) {
        label(ctx, `population: ${fixed(truth, digits)}`, width - PAD, 30, INK.truth, 'right');
        if (source.kind === 'values') {
          const pdf = source.population.pdf;
          const pts: [number, number][] = [];
          let top = 0;
          for (let i = 0; i <= 200; i++) {
            const v = preset.x[0] + ((preset.x[1] - preset.x[0]) * i) / 200;
            const d = pdf(v);
            top = Math.max(top, d);
            pts.push([v, d]);
          }
          const yc = (d: number) => f.axisY - (d / top) * (f.axisY - f.top - 4);
          ctx.beginPath();
          ctx.moveTo(f.left, f.axisY);
          for (const [v, d] of pts) ctx.lineTo(xOf(f, preset, v), yc(d));
          ctx.lineTo(f.right, f.axisY);
          ctx.closePath();
          ctx.fillStyle = POPULATION_FILL;
          ctx.fill();
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = INK.truth;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
          dashedLine(ctx, xOf(f, preset, truth), f.top - 6, xOf(f, preset, truth), f.axisY, INK.truth);
        }
      }
      if (!paired) solidLine(ctx, xOf(f, preset, own), f.top - 6, xOf(f, preset, own), f.axisY, INK.estimate);
      for (let i = 0; i < n; i++) {
        const [px, py] = place(f, preset, data, i);
        dot(ctx, px, py, 4.5, INK.data);
      }
    },
    [data, statistic, showTruth, truth, preset],
  );

  // ---- one resample -------------------------------------------------------------------
  const resampleRef = useCanvas(
    (ctx, width) => {
      const f = frameOf(width, paired);
      drawFrame(ctx, f, preset);
      const flight = boot.flight;
      const indices = flight?.indices ?? boot.last;
      if (!indices || indices.length !== n) {
        label(ctx, 'No resample yet: press Step', PAD, 13, INK.dim);
        for (let i = 0; i < n; i++) {
          const [px, py] = place(f, preset, data, i);
          dot(ctx, px, py, 3, GREY);
        }
        return;
      }
      const drawn = flight ? Math.floor(clamp(flight.t / 0.6, 0, 1) * n) : n;
      const complete = drawn >= n;
      const counts = multiplicities(indices.subarray(0, drawn), n);
      let missing = 0;
      for (let i = 0; i < n; i++) if (counts[i] === 0) missing++;
      label(
        ctx,
        complete ? `One resample: ${n} draws with replacement` : `Drawing with replacement: ${drawn} of ${n}`,
        PAD,
        13,
        INK.data,
      );
      if (complete) {
        const value = flight ? flight.value : boot.lastValue;
        label(ctx, `${name} = ${fixed(value, digits)}`, PAD, 30, INK.estimate);
        label(ctx, `${missing} of ${n} left out`, width - PAD, 30, INK.dim, 'right');
        if (!paired) solidLine(ctx, xOf(f, preset, value), f.top - 6, xOf(f, preset, value), f.axisY, INK.estimate);
      }
      // omitted points first, so that the points taken sit on top
      for (let i = 0; i < n; i++) {
        if (counts[i] > 0) continue;
        const [px, py] = place(f, preset, data, i);
        dot(ctx, px, py, 3, GREY);
      }
      for (let i = 0; i < n; i++) {
        if (counts[i] === 0) continue;
        const [px, py] = place(f, preset, data, i);
        ctx.globalAlpha = 0.9;
        dot(ctx, px, py, Math.min(13, 2.8 + 1.8 * counts[i]), INK.data);
        ctx.globalAlpha = 1;
      }
      if (!complete && drawn > 0) {
        const [px, py] = place(f, preset, data, indices[drawn - 1]);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, Math.min(13, 2.8 + 1.8 * counts[indices[drawn - 1]]) + 3, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [boot, boot.count, boot.flight?.t, data, preset, statistic],
  );

  // ---- the pile of resampled statistics -------------------------------------------------
  const pileRef = useCanvas(
    (ctx, width, height) => {
      const { lo, hi } = boot;
      const binWidth = (hi - lo) / BINS;
      const edges = Array.from({ length: BINS + 1 }, (_, i) => lo + i * binWidth);
      const density = boot.bins.map((c) => (boot.count ? c / (boot.count * binWidth) : 0));
      let trueDensity: number[] | null = null;
      if (showTruth && truthSim) {
        trueDensity = new Array<number>(BINS).fill(0);
        for (let i = 0; i < truthSim.length; i++) {
          const v = truthSim[i];
          if (v >= lo && v <= hi) trueDensity[binOf(v, lo, hi)] += 1 / (truthSim.length * binWidth);
        }
      }
      const top = 1.15 * Math.max(1e-9, ...density, ...(trueDensity ?? []));
      const plot = makePlot(width, height, [lo, hi], [0, top], { left: PAD, right: PAD, top: 64, bottom: 72 });
      const { ticks, digits: tickDigits } = niceTicks(lo, hi);
      drawAxes(ctx, plot, ticks, [], { fmtX: (v) => fixed(v, tickDigits) });
      const bottom = plot.top + plot.height;

      // bars inside the percentile interval in amber, the tails beyond it dimmed
      const inside = density.map((d, i) => (haveInterval && edges[i + 1] > interval.lo && edges[i] < interval.hi ? d : 0));
      const outside = density.map((d, i) => (inside[i] ? 0 : d));
      drawBars(ctx, plot, edges, outside, 'rgba(148, 163, 184, 0.22)', GREY);
      drawBars(ctx, plot, edges, inside, INK.estimateSoft, INK.estimate);

      if (trueDensity) {
        const steps: [number, number][] = [];
        trueDensity.forEach((d, i) => steps.push([edges[i], d], [edges[i + 1], d]));
        drawCurve(ctx, plot, steps, INK.truth, 1.5, [4, 3]);
        label(ctx, 'dashed: how it really varies between samples', plot.left + 6, plot.top + 10, INK.truth);
      }
      if (Number.isFinite(own)) {
        solidLine(ctx, plot.x(own), plot.top, plot.x(own), bottom, INK.estimate);
        const right = plot.x(own) > width - 110;
        label(ctx, 'this sample', plot.x(own) + (right ? -6 : 6), plot.top + 28, INK.estimate, right ? 'right' : 'left');
      }
      if (showTruth) {
        dashedLine(ctx, plot.x(truth), plot.top, plot.x(truth), bottom, INK.truth);
        const left = truth < own && plot.x(truth) > 60;
        label(ctx, 'truth', plot.x(truth) + (left ? -6 : 6), plot.top + 44, INK.truth, left ? 'right' : 'left');
      }

      label(ctx, `The ${name} of each of ${count(boot.count)} resamples`, PAD, 13, INK.estimate);
      if (haveInterval) {
        label(
          ctx,
          `middle 95%: ${fixed(interval.lo, digits)} to ${fixed(interval.hi, digits)}`,
          PAD,
          30,
          intervalColour,
        );
        const a = plot.x(interval.lo);
        const b = plot.x(interval.hi);
        ctx.strokeStyle = intervalColour;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(a, 50);
        ctx.lineTo(b, 50);
        ctx.moveTo(a, 44);
        ctx.lineTo(a, 56);
        ctx.moveTo(b, 44);
        ctx.lineTo(b, 56);
        ctx.stroke();
      } else {
        label(ctx, 'The percentile interval appears after 20 resamples', PAD, 30, INK.dim);
      }

      // the statistic of the resample in flight, dropping onto its bar
      const flight = boot.flight;
      if (flight && flight.t > 0.7 && Number.isFinite(flight.value)) {
        const u = (flight.t - 0.7) / 0.3;
        const landing = plot.y(density[binOf(flight.value, lo, hi)]);
        disc(ctx, plot.x(clamp(flight.value, lo, hi)), lerp(plot.top, landing, u * u), 4.5, INK.estimate);
      }

      // the coverage check: one tick for each fresh sample that was bootstrapped
      const stripY = height - 26;
      const stripW = width - 2 * PAD;
      if (!source) {
        label(ctx, 'Coverage check: real data, so there is no known truth to check against', PAD, stripY - 10, INK.dim);
      } else if (check.done === 0) {
        label(ctx, 'Coverage check: not run yet', PAD, stripY - 10, INK.dim);
      } else {
        label(
          ctx,
          `Coverage check: ${count(check.covered)} of ${count(check.done)} intervals caught the truth`,
          PAD,
          stripY - 10,
          INK.dim,
        );
        for (let i = 0; i < check.done; i++) {
          ctx.fillStyle = check.results[i] ? INK.good : INK.bad;
          ctx.fillRect(PAD + (i / TRIALS) * stripW, stripY, Math.max(0.6, stripW / TRIALS - 0.2), 14);
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(PAD - 0.5, stripY - 0.5, stripW + 1, 15);
    },
    [boot, boot.count, boot.flight?.t, own, showTruth, truth, truthSim, check, check.done, intervalColour, statistic],
  );

  // ---- dragging the data ------------------------------------------------------------------
  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>, i: number) => {
    const [px, py] = pointerPos(e);
    const f = frameOf(e.currentTarget.clientWidth, paired);
    const unit = clamp((px - f.left) / (f.right - f.left), 0, 1);
    const x = [...data.x];
    x[i] = preset.x[0] + unit * (preset.x[1] - preset.x[0]);
    let y = data.y;
    if (preset.y && data.y) {
      y = [...data.y];
      y[i] = preset.y[0] + clamp((f.axisY - py) / (f.axisY - f.top), 0, 1) * (preset.y[1] - preset.y[0]);
    }
    setEdited({ x, y });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const f = frameOf(e.currentTarget.clientWidth, paired);
    let best = -1;
    let bestDistance = 24;
    for (let i = 0; i < n; i++) {
      const [x, y] = place(f, preset, data, i);
      const d = Math.hypot(x - px, y - py);
      if (d < bestDistance) {
        best = i;
        bestDistance = d;
      }
    }
    if (best < 0) return;
    dragging.current = best;
    setPlaying(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging.current !== null) moveTo(e, dragging.current);
  };

  const endDrag = () => {
    dragging.current = null;
  };

  // ---- controls ---------------------------------------------------------------------------
  const freshData = (next: { preset: PresetName; n: number; seed: number }) => {
    setPlaying(false);
    setEdited(null);
    setBase(next);
    setRun((r) => ({ epoch: r.epoch, prefill: PREFILL }));
  };

  const full = boot.count + boot.burst >= MAX_B;
  const addBurst = (amount: number) => {
    boot.burst += Math.max(0, Math.min(amount, MAX_B - boot.count - boot.burst));
    setBusy(true);
  };

  const leftOutMean = boot.count ? boot.leftOut / boot.count : NaN;
  const checkBand = rateBand(check.covered, Math.max(1, check.done));
  const formulaSe = summarise(data.x).sd / Math.sqrt(n);
  const similar = se / trueSpread > 0.67 && se / trueSpread < 1.5;

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <canvas
          ref={sampleRef}
          className="block w-full cursor-grab touch-none"
          style={{ height: PANEL_HEIGHT }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="The sample in hand as teal dots, which can be dragged, with the chosen statistic marked in amber"
        />
        <canvas
          ref={resampleRef}
          className="block w-full border-t sm:border-l sm:border-t-0"
          style={{ height: PANEL_HEIGHT }}
          aria-label="One bootstrap resample of the same points: points drawn more than once are larger, and points left out are grey"
        />
      </div>
      <canvas
        ref={pileRef}
        className="block w-full border-t"
        style={{ height: HIST_HEIGHT }}
        aria-label="Histogram of the statistic computed from each bootstrap resample, with a bracket over its middle 95 percent, the percentile interval; below it, a strip recording which of 500 repeated trials produced an interval that contained the truth"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Data</span>
          <OptionGroup<PresetName>
            aria-label="Which sample to bootstrap"
            value={base.preset}
            onValueChange={(v) => {
              setStatistic(PRESETS[v].statistics[0]);
              if (!PRESETS[v].source) setRevealed(false);
              freshData({ ...base, preset: v });
            }}
            options={[
              { value: 'skewed', label: 'Skewed sample (simulated)' },
              { value: 'uniform', label: 'Uniform sample (simulated)' },
              { value: 'pairs', label: 'Pairs (simulated)' },
              { value: 'anscombe', label: 'Anscombe’s set I (real)' },
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs text-muted-foreground">Statistic</span>
            <OptionGroup<BootStatistic>
              aria-label="Which statistic to bootstrap"
              value={statistic}
              onValueChange={setStatistic}
              options={preset.statistics.map((s) => ({ value: s, label: STAT_TEXT[s].option }))}
            />
          </div>
          <LabeledSlider
            label="Sample size n"
            value={source ? base.n : n}
            min={5}
            max={60}
            disabled={!source}
            onValueChange={(v) => freshData({ ...base, n: v })}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={playing || busy || full}
            onClick={() => {
              boot.flight = { ...drawOne(boot, data, statistic), t: 0, duration: 3 };
              setBusy(true);
            }}
          >
            Step: one resample
          </ActionButton>
          <ActionButton disabled={full && !playing} onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton disabled={full} onClick={() => addBurst(1000)}>
            × 1,000
          </ActionButton>
          <ActionButton disabled={full} onClick={() => addBurst(MAX_B)}>
            Fill to 10,000
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setRun((r) => ({ epoch: r.epoch + 1, prefill: 0 }));
            }}
          >
            Reset
          </ActionButton>
          <ActionButton onClick={() => freshData(source ? { ...base, seed: base.seed + 1 } : base)}>
            {source ? 'New sample' : 'Restore the data'}
          </ActionButton>
          <ToggleButton pressed={revealed} disabled={!source} onPressedChange={setRevealed}>
            Reveal the population
          </ToggleButton>
          <ActionButton
            disabled={!source || checking}
            onClick={() => {
              setCheckRun((c) => c + 1);
              setChecking(true);
            }}
          >
            Coverage check: {TRIALS} trials
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat tone="amber" value={fixed(own, digits)} label={`this sample’s ${name}`} />
          <DemoStat value={count(boot.count)} label={`resamples so far, of up to ${count(MAX_B)}`} />
          <DemoStat
            tone="amber"
            value={haveInterval ? `${fixed(interval.lo, digits)} to ${fixed(interval.hi, digits)}` : '—'}
            label="95% percentile interval"
          />
          <DemoStat value={fixed(se, digits + 1)} label="bootstrap standard error: the spread of the pile" />
          <DemoStat
            value={percent(leftOutMean)}
            label={`of the points left out of a resample, on average; theory says ${percent(expectedLeftOut(n))}`}
          />
          <DemoStat
            tone="emerald"
            value={check.done ? percent(check.covered / check.done) : '—'}
            label={
              check.done
                ? `coverage: ${count(check.covered)} of ${count(check.done)} intervals caught the truth`
                : 'coverage over repeated trials (not run yet)'
            }
          />
        </div>
        <DemoCallout tone={showTruth && haveInterval ? (caught ? 'emerald' : 'rose') : 'teal'}>
          {!haveInterval ? (
            <>
              Press Step to build one resample: {n} dots are drawn from the sample with replacement, so some are taken
              twice or more and some are missed. Its {name} drops into the pile below. Then press Play or × 1,000.
            </>
          ) : statistic === 'max' ? (
            <>
              The bootstrap fails here. A resample can never contain anything larger than the sample’s own maximum,{' '}
              <span className="font-mono">{fixed(own, digits)}</span>, and it contains that very value about{' '}
              {percent(1 - expectedLeftOut(n), 0)} of the time, so the pile is stuck at and below it. The edge of the
              population is {showTruth ? <span className="font-mono">{fixed(truth, digits)}</span> : 'somewhere above'}
              , where no resample can reach
              {showTruth && !caught ? ', and the interval stops short of it' : ''}. Run the coverage check to see how
              rarely this interval succeeds.
            </>
          ) : (
            <>
              This sample’s {name} is <span className="font-mono">{fixed(own, digits)}</span>. The middle 95% of{' '}
              {count(boot.count)} resampled values runs from <span className="font-mono">{fixed(interval.lo, digits)}</span>{' '}
              to <span className="font-mono">{fixed(interval.hi, digits)}</span>: the percentile interval, built with no
              formula for how a {name} varies.{' '}
              {statistic === 'mean' && (
                <>
                  For a mean there is a formula to compare with: s/√n ={' '}
                  <span className="font-mono">{fixed(formulaSe, 3)}</span>, against the bootstrap’s{' '}
                  <span className="font-mono">{fixed(se, 3)}</span>.{' '}
                </>
              )}
              {!source && (
                <>These are real data with no known population behind them, so there is no truth to reveal. </>
              )}
              {showTruth && (
                <>
                  The population’s {name} is <span className="font-mono">{fixed(truth, digits)}</span>,{' '}
                  {caught ? 'inside' : 'outside'} this interval. From sample to sample the {name} really varies with
                  standard deviation <span className="font-mono">{fixed(trueSpread, digits + 1)}</span> (dashed); the
                  amber pile has {similar ? 'a similar spread' : 'spread'},{' '}
                  <span className="font-mono">{fixed(se, digits + 1)}</span>, but it is centred on this sample’s value,
                  not on the truth.{' '}
                </>
              )}
            </>
          )}
          {check.done > 0 && source && (
            <>
              {' '}
              Coverage check{checking ? ' (running)' : ''}: of {count(check.done)} fresh samples of {base.n}, each
              bootstrapped {TRIAL_B} times, <span className="font-mono">{count(check.covered)}</span> gave an interval
              that caught the truth (<span className="font-mono">{percent(check.covered / check.done)}</span>; the
              long-run rate is plausibly {percent(checkBand.lo)} to {percent(checkBand.hi)}).
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Teal: the sample in hand (left) and one resample of it (right), where a dot drawn several times grows and a
          dot never drawn turns grey. Amber: the statistic, and the pile of its values over all the resamples; bars
          beyond the middle 95% are greyed. Slate-white, once revealed: the population, its true value, and the
          statistic’s real sampling distribution from {count(TRUTH_REPS)} fresh samples. The simulated samples are
          drawn from a skewed population, a uniform one on 0 to 20, or pairs with correlation {RHO}; Anscombe’s set I
          is real data. Dragging a dot restarts the resampling. The coverage check draws fresh samples from the
          population and ignores any dots you have moved.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
