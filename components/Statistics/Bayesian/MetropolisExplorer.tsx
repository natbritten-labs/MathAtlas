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
  CHALLENGER_MEAN_TEMPERATURE,
  autocorrelation,
  challengerLogPosterior,
  challengerMle,
  distressProbability,
  effectiveSampleSize,
  metropolisStep,
  startChain,
  type ChainState,
  type MetropolisMove,
} from '@/lib/statistics/bayes';
import { CHALLENGER } from '@/lib/statistics/datasets';
import { histogram, mean, quantile, sd, sorted } from '@/lib/statistics/describe';
import { normalPdf } from '@/lib/statistics/distributions';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  INK,
  curvePoints,
  disc,
  drawAxes,
  drawBars,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  type Plot,
} from '../shared/canvas';
import { clamp, count, fixed, line, percent, ring, withAlpha } from './shared';

/**
 * Random-walk Metropolis on a real posterior: the two parameters of the
 * logistic regression of O-ring distress on launch temperature for the 23
 * flights before Challenger, with flat priors. The map shows the posterior;
 * the walker proposes, accepts or rejects, and leaves a cloud behind. Below
 * are the diagnostics, and then what the draws are for: a curve per draw, and
 * the posterior distribution of the risk at any temperature.
 */

const MAP_HEIGHT = 360;
const PANEL_HEIGHT = 240;
const A_RANGE: [number, number] = [-4.4, 1.4];
const B_RANGE: [number, number] = [-1.05, 0.3];
const FAR_CORNER: [number, number] = [1.0, 0.2];
const MAX_DRAWS = 10000;
const PREFILL = 1500;
const MAX_LAG = 100;
const T_LO = 26;
const T_HI = 86;
const MAP_MARGIN = { left: 56, right: 14, top: 14, bottom: 40 };
const HEAT = { width: 300, height: 200 };

type Speed = 'slow' | 'medium' | 'fast';
const RATE: Record<Speed, number> = { slow: 2, medium: 30, fast: 1500 };

const MLE = challengerMle();

interface Sim {
  rng: Rng;
  state: ChainState;
  /** Centred intercepts and slopes after each step, whether or not the walker moved. */
  as: Float64Array;
  bs: Float64Array;
  count: number;
  accepted: number;
  last: MetropolisMove | null;
}

function advance(sim: Sim, steps: number, scale: readonly [number, number]) {
  for (let i = 0; i < steps && sim.count < MAX_DRAWS; i++) {
    const move = metropolisStep(challengerLogPosterior, sim.state, scale, sim.rng);
    if (move.accepted) sim.accepted++;
    sim.as[sim.count] = sim.state.x;
    sim.bs[sim.count] = sim.state.y;
    sim.count++;
    sim.last = move;
  }
}

function newSim(seed: number, start: readonly [number, number], prefill: number, scale: readonly [number, number]): Sim {
  const sim: Sim = {
    rng: mulberry32(seed),
    state: startChain(challengerLogPosterior, start[0], start[1]),
    as: new Float64Array(MAX_DRAWS),
    bs: new Float64Array(MAX_DRAWS),
    count: 0,
    accepted: 0,
    last: null,
  };
  advance(sim, prefill, scale);
  return sim;
}

/**
 * The posterior as a picture: brightness follows the density, and the three
 * light outlines enclose 50%, 90% and 99% of the posterior probability.
 */
function buildHeat(): HTMLCanvasElement {
  const { width, height } = HEAT;
  const density = new Float64Array(width * height);
  const top = challengerLogPosterior(MLE.c, MLE.b);
  let total = 0;
  for (let j = 0; j < height; j++) {
    const b = B_RANGE[1] - ((j + 0.5) / height) * (B_RANGE[1] - B_RANGE[0]);
    for (let i = 0; i < width; i++) {
      const a = A_RANGE[0] + ((i + 0.5) / width) * (A_RANGE[1] - A_RANGE[0]);
      const d = Math.exp(challengerLogPosterior(a, b) - top);
      density[j * width + i] = d;
      total += d;
    }
  }
  const ordered = Float64Array.from(density).sort();
  const thresholds: number[] = [];
  let mass = 0;
  let next = 0;
  const levels = [0.5, 0.9, 0.99];
  for (let i = ordered.length - 1; i >= 0 && next < levels.length; i--) {
    mass += ordered[i];
    if (mass >= levels[next] * total) {
      thresholds.push(ordered[i]);
      next++;
    }
  }
  const band = (d: number) => thresholds.reduce((n, t) => n + (d >= t ? 1 : 0), 0);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const image = ctx.createImageData(width, height);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const at = j * width + i;
      const d = density[at];
      const here = band(d);
      const edge =
        (i + 1 < width && band(density[at + 1]) !== here) || (j + 1 < height && band(density[at + width]) !== here);
      const glow = Math.pow(d, 0.45);
      const o = 4 * at;
      image.data[o] = edge ? 190 : 10 + 30 * glow;
      image.data[o + 1] = edge ? 205 : 10 + 88 * glow;
      image.data[o + 2] = edge ? 225 : 26 + 120 * glow;
      image.data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function mapPlot(width: number): Plot {
  return makePlot(width, MAP_HEIGHT, A_RANGE, B_RANGE, MAP_MARGIN);
}

function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string) {
  line(ctx, x0, y0, x1, y1, colour, 2);
  const angle = Math.atan2(y1 - y0, x1 - x0);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 9 * Math.cos(angle - 0.4), y1 - 9 * Math.sin(angle - 0.4));
  ctx.lineTo(x1 - 9 * Math.cos(angle + 0.4), y1 - 9 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();
}

/** An acceptance rate, with a decimal when it is nearly nothing. */
function rate(p: number): string {
  return percent(p, p < 0.02 ? 1 : 0);
}

/** A probability near 1 keeps the digits that distinguish it from 1. */
function chance(p: number): string {
  if (p > 0.99995) return '> 0.9999';
  return fixed(p, p > 0.995 ? 4 : 2);
}

interface Summary {
  mean: number;
  sd: number;
  lo: number;
  median: number;
  hi: number;
}

function summarise(values: ArrayLike<number>): Summary {
  const s = sorted(values);
  return { mean: mean(s), sd: sd(s), lo: quantile(s, 0.025, true), median: quantile(s, 0.5, true), hi: quantile(s, 0.975, true) };
}

export function MetropolisExplorer() {
  const [stepExponent, setStepExponent] = useState(0);
  const [speed, setSpeed] = useState<Speed>('slow');
  const [playing, setPlaying] = useState(false);
  const [burnIn, setBurnIn] = useState(200);
  const [temperature, setTemperature] = useState(31);
  const [seed, setSeed] = useState(1953);
  const [, setTick] = useState(0);
  const step = Math.pow(10, stepExponent);
  const scale = useMemo<[number, number]>(() => [step * MLE.cSe, step * MLE.bSe], [step]);
  const simRef = useRef<Sim | null>(null);
  if (!simRef.current) simRef.current = newSim(seed, FAR_CORNER, PREFILL, scale);
  const sim = simRef.current;
  const heat = useRef<HTMLCanvasElement | null>(null);
  const pending = useRef(0);
  const sinceTick = useRef(0);

  const replace = (next: Sim) => {
    simRef.current = next;
    pending.current = 0;
    setTick((t) => t + 1);
  };

  useAnimationLoop((dt) => {
    pending.current += dt * RATE[speed];
    sinceTick.current += dt;
    const steps = Math.floor(pending.current);
    if (steps > 0) {
      pending.current -= steps;
      advance(sim, steps, scale);
      if (sim.count >= MAX_DRAWS) setPlaying(false);
    }
    if ((steps > 0 && speed === 'slow') || sinceTick.current > 0.09) {
      sinceTick.current = 0;
      setTick((t) => t + 1);
    }
  }, playing);

  // --- what the draws say -------------------------------------------------------

  const total = sim.count;
  const burn = Math.min(burnIn, total);
  const kept = total - burn;
  const keptA = sim.as.subarray(burn, total);
  const keptB = sim.bs.subarray(burn, total);
  const enough = kept >= 50;
  const acceptance = total ? sim.accepted / total : NaN;
  const acfB = enough ? autocorrelation(sim.bs, MAX_LAG, burn, total) : [1];
  const acfA = enough ? autocorrelation(sim.as, MAX_LAG, burn, total) : [1];
  const size = effectiveSampleSize(kept, acfB);
  const slope = enough ? summarise(keptB) : null;
  const negative = enough ? keptB.reduce((n, b) => n + (b < 0 ? 1 : 0), 0) / kept : NaN;
  const risks = enough ? Float64Array.from(keptB, (b, i) => distressProbability(keptA[i], b, temperature)) : new Float64Array(0);
  const risk = enough ? summarise(risks) : null;
  const mleRisk = distressProbability(MLE.c, MLE.b, temperature);

  // --- the map --------------------------------------------------------------------

  const mapRef = useCanvas(
    (ctx, w) => {
      const plot = mapPlot(w);
      heat.current ??= buildHeat();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(heat.current, plot.left, plot.top, plot.width, plot.height);
      drawAxes(ctx, plot, [-4, -3, -2, -1, 0, 1], [-1, -0.75, -0.5, -0.25, 0, 0.25], {
        xLabel: `a: log-odds of distress at the mean temperature, ${fixed(CHALLENGER_MEAN_TEMPERATURE, 1)} °F`,
        yLabel: 'b: slope per °F',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => fixed(v, 2),
      });
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.muted, 1, [3, 4]);

      // the cloud of visited positions: burn-in in grey, the rest in amber
      const stride = Math.max(1, Math.ceil(total / 3500));
      for (let i = 0; i < total; i += stride) {
        ctx.fillStyle = i < burn ? 'rgba(148, 163, 184, 0.55)' : withAlpha(INK.estimate, 0.5);
        ctx.fillRect(plot.x(sim.as[i]) - 1, plot.y(sim.bs[i]) - 1, 2, 2);
      }
      // the last few steps of the walk
      const tail = Math.min(total, 40);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = total - tail; i < total; i++) {
        if (i === total - tail) ctx.moveTo(plot.x(sim.as[i]), plot.y(sim.bs[i]));
        else ctx.lineTo(plot.x(sim.as[i]), plot.y(sim.bs[i]));
      }
      ctx.stroke();

      // the maximum likelihood estimate
      const mx = plot.x(MLE.c);
      const my = plot.y(MLE.b);
      line(ctx, mx - 6, my, mx + 6, my, INK.truth, 2);
      line(ctx, mx, my - 6, mx, my + 6, INK.truth, 2);

      // the latest proposal and its fate
      const move = sim.last;
      if (move) {
        const colour = move.accepted ? INK.good : INK.bad;
        const tx = clamp(plot.x(move.toX), plot.left + 4, plot.left + plot.width - 4);
        const ty = clamp(plot.y(move.toY), plot.top + 4, plot.top + plot.height - 4);
        arrow(ctx, plot.x(move.fromX), plot.y(move.fromY), tx, ty, withAlpha(colour, 0.85));
        ring(ctx, tx, ty, 6, colour, 2);
      }
      disc(ctx, plot.x(sim.state.x), plot.y(sim.state.y), 5, INK.truth);
      ring(ctx, plot.x(sim.state.x), plot.y(sim.state.y), 5, INK.background, 1.5);
      ctx.restore();

      label(ctx, '+ maximum likelihood', plot.left + 8, plot.top + plot.height - 12, INK.truth);
      label(ctx, 'b = 0: temperature makes no difference', plot.left + plot.width - 6, plot.y(0) - 9, INK.dim, 'right');
      if (move) {
        const colour = move.accepted ? INK.good : INK.bad;
        const ratio = move.ratio >= 1 ? 'higher' : `ratio ${move.ratio < 0.001 ? '< 0.001' : fixed(move.ratio, 3)}`;
        label(ctx, `proposal: ${ratio}, ${move.accepted ? 'accepted' : 'rejected'}`, plot.left + 8, plot.top + 12, colour);
      }
    },
    [total, burn, sim, sim.state.x, sim.state.y],
  );

  // --- diagnostics: traces ----------------------------------------------------------

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const half = (h - 34) / 2;
      const rows: { values: Float64Array; range: [number, number]; ticks: number[]; mle: number; name: string }[] = [
        { values: sim.as, range: A_RANGE, ticks: [-4, -2, 0], mle: MLE.c, name: 'a' },
        { values: sim.bs, range: B_RANGE, ticks: [-1, -0.5, 0], mle: MLE.b, name: 'b' },
      ];
      rows.forEach((row, r) => {
        const plot = makePlot(w, h, [0, Math.max(total, 100)], row.range, {
          left: 44,
          right: 10,
          top: 20 + r * half,
          bottom: h - 20 - (r + 1) * half + 14,
        });
        drawAxes(ctx, plot, [], row.ticks, { fmtY: (v) => fixed(v, v % 1 === 0 ? 0 : 1) });
        if (burn > 0) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.fillRect(plot.left, plot.top, plot.x(burn) - plot.left, plot.height);
        }
        line(ctx, plot.left, plot.y(row.mle), plot.left + plot.width, plot.y(row.mle), INK.truth, 1, [4, 4]);
        const stride = Math.max(1, Math.ceil(total / 1500));
        const pts: [number, number][] = [];
        for (let i = 0; i < total; i += stride) pts.push([i + 1, row.values[i]]);
        drawCurve(ctx, plot, pts, INK.estimate, 1);
        label(ctx, `trace of ${row.name}`, plot.left + 6, plot.top + 9, INK.text);
        if (r === 1) {
          label(ctx, '0', plot.left, plot.top + plot.height + 10, INK.dim, 'center');
          label(ctx, `step ${count(Math.max(total, 100))}`, plot.left + plot.width, plot.top + plot.height + 10, INK.dim, 'right');
          if (burn > 0 && plot.x(burn) - plot.left > 46) label(ctx, 'burn-in', plot.left + 5, plot.top + plot.height - 9, INK.dim);
        }
      });
    },
    [total, burn, sim],
  );

  // --- diagnostics: marginal histograms and autocorrelation ---------------------------

  const marginalRef = useCanvas(
    (ctx, w, h) => {
      const gap = 12;
      const paneWidth = (w - 20 - gap) / 2;
      const panes: { values: Float64Array; range: [number, number]; ticks: number[]; mle: number; se: number; name: string }[] = [
        { values: keptA, range: [-3.6, 0.8], ticks: [-3, -2, -1, 0], mle: MLE.c, se: MLE.cSe, name: 'a' },
        { values: keptB, range: [-0.8, 0.1], ticks: [-0.75, -0.5, -0.25, 0], mle: MLE.b, se: MLE.bSe, name: 'b' },
      ];
      panes.forEach((pane, p) => {
        const peak = normalPdf(pane.mle, pane.mle, pane.se) * 1.25;
        const plot = makePlot(w, h, pane.range, [0, peak], {
          left: 10 + p * (paneWidth + gap),
          right: w - 10 - p * (paneWidth + gap) - paneWidth,
          top: 20,
          bottom: h - 108,
        });
        drawAxes(ctx, plot, pane.ticks, [], { fmtX: (v) => fixed(v, v % 1 === 0 ? 0 : 2) });
        if (enough) {
          const bins = histogram(pane.values, 36, pane.range[0], pane.range[1]);
          drawBars(ctx, plot, bins.edges, bins.counts.map((c) => c / (kept * bins.width)), withAlpha(INK.estimate, 0.7));
        }
        drawCurve(ctx, plot, curvePoints((x) => normalPdf(x, pane.mle, pane.se), pane.range[0], pane.range[1]), INK.truth, 1.4, [5, 4]);
        label(ctx, `draws of ${pane.name}`, plot.left + 5, plot.top - 9, INK.text);
      });

      const acf = makePlot(w, h, [0, MAX_LAG], [-0.2, 1], { left: 44, right: 10, top: h - 72, bottom: 22 });
      drawAxes(ctx, acf, [0, 25, 50, 75, 100], [0, 0.5, 1], { fmtY: (v) => fixed(v, v % 1 === 0 ? 0 : 1) });
      drawCurve(ctx, acf, acfA.map((r, lag) => [lag, r] as [number, number]), withAlpha(INK.estimate, 0.55), 1.4, [4, 3]);
      drawCurve(ctx, acf, acfB.map((r, lag) => [lag, r] as [number, number]), INK.estimate, 2);
      label(ctx, 'autocorrelation by lag: b solid, a dashed', acf.left + acf.width - 5, acf.top + 9, INK.text, 'right');
    },
    [total, burn, sim, enough],
  );

  // --- the payoff: one curve per draw, and the risk at one temperature ------------------

  const curvesRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [T_LO, T_HI], [-0.08, 1.08], { left: 44, right: 10, top: 20, bottom: 36 });
      drawAxes(ctx, plot, [30, 40, 50, 60, 70, 80], [0, 0.5, 1], {
        xLabel: 'temperature at launch (°F)',
        fmtY: (v) => fixed(v, v % 1 === 0 ? 0 : 1),
      });
      const shown = Math.min(kept, 150);
      for (let j = 0; j < shown; j++) {
        const i = Math.floor(((j + 0.5) * kept) / shown);
        drawCurve(ctx, plot, curvePoints((t) => distressProbability(keptA[i], keptB[i], t), T_LO, T_HI, 60), withAlpha(INK.estimate, 0.16), 1);
      }
      drawCurve(ctx, plot, curvePoints((t) => distressProbability(MLE.c, MLE.b, t), T_LO, T_HI, 120), INK.truth, 1.6, [5, 4]);
      line(ctx, plot.x(temperature), plot.top, plot.x(temperature), plot.top + plot.height, INK.bad, 1.5, [5, 4]);
      const seen = new Map<string, number>();
      for (const flight of CHALLENGER) {
        const key = `${flight.temperature}:${flight.distress}`;
        const level = seen.get(key) ?? 0;
        seen.set(key, level + 1);
        disc(ctx, plot.x(flight.temperature), plot.y(flight.distress) + (flight.distress ? 1 : -1) * level * 6, 3, INK.data);
      }
      label(ctx, 'P(distress): one curve per draw', plot.left + 5, plot.top - 9, INK.text);
      label(ctx, `${temperature} °F`, plot.x(temperature) + (temperature > 70 ? -5 : 5), plot.y(0.5), INK.bad, temperature > 70 ? 'right' : 'left');
    },
    [total, burn, sim, temperature],
  );

  const riskRef = useCanvas(
    (ctx, w, h) => {
      const bins = histogram(risks, 40, 0, 1);
      const heights = bins.counts.map((c) => (kept ? c / kept : 0));
      const top = Math.max(0.1, ...heights) * 1.15;
      const plot = makePlot(w, h, [0, 1], [0, top], { left: 44, right: 10, top: 20, bottom: 36 });
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, Math.round(top * 50) / 100], {
        xLabel: `probability of distress at ${temperature} °F`,
        fmtY: (v) => percent(v, 0),
      });
      drawBars(ctx, plot, bins.edges, heights, withAlpha(INK.estimate, 0.75));
      line(ctx, plot.x(mleRisk), plot.top, plot.x(mleRisk), plot.top + plot.height, INK.truth, 1.5, [5, 4]);
      label(ctx, 'posterior of the risk: share of draws', plot.left + 5, plot.top - 9, INK.text);
      if (risk) {
        const y = plot.top + 16;
        line(ctx, plot.x(risk.lo), y, plot.x(risk.hi), y, INK.estimate, 3);
        disc(ctx, plot.x(risk.median), y, 4, INK.estimate);
      }
    },
    [total, burn, sim, temperature],
  );

  const tuning =
    total < 200 ? null : acceptance > 0.85 ? 'small' : acceptance < 0.1 ? 'large' : 'good';

  return (
    <DemoFrame>
      <canvas
        ref={mapRef}
        className="block w-full"
        style={{ height: MAP_HEIGHT }}
        aria-label="Map of the posterior distribution of the two logistic regression parameters, with the path and cloud of a Metropolis sampler"
      />
      <div className="grid border-t md:grid-cols-2">
        <canvas ref={traceRef} className="block w-full" style={{ height: PANEL_HEIGHT }} aria-label="Trace plots of the two parameters against step number" />
        <canvas
          ref={marginalRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: PANEL_HEIGHT }}
          aria-label="Histograms of the draws of each parameter, and their autocorrelation by lag"
        />
        <canvas
          ref={curvesRef}
          className="block w-full border-t"
          style={{ height: PANEL_HEIGHT }}
          aria-label="Logistic curves of the probability of O-ring distress against temperature, one for each posterior draw"
        />
        <canvas
          ref={riskRef}
          className="block w-full border-t md:border-l"
          style={{ height: PANEL_HEIGHT }}
          aria-label="Histogram of the posterior distribution of the probability of distress at the chosen temperature"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            onClick={() => {
              advance(sim, 1, scale);
              setTick((t) => t + 1);
            }}
            disabled={playing || total >= MAX_DRAWS}
          >
            Step
          </ActionButton>
          <ActionButton primary onClick={() => setPlaying(!playing)} disabled={total >= MAX_DRAWS}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <OptionGroup<Speed>
            aria-label="Speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'medium', label: 'Faster' },
              { value: 'fast', label: 'Fast-forward' },
            ]}
          />
          <ActionButton
            onClick={() => {
              replace(newSim(seed, FAR_CORNER, 0, scale));
              setPlaying(true);
            }}
          >
            Restart from a far corner
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              replace(newSim(seed + 1, FAR_CORNER, PREFILL, scale));
            }}
          >
            New seed
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Proposal step size"
            value={stepExponent}
            displayValue={`${fixed(step, step < 0.1 ? 3 : step < 10 ? 2 : 0)} × standard error`}
            min={-1.5}
            max={1.4}
            step={0.05}
            onValueChange={(v) => {
              setStepExponent(v);
              const s = Math.pow(10, v);
              // same walker, fresh record, so the diagnostics describe this step size alone
              replace(newSim(seed, [sim.state.x, sim.state.y], PREFILL, [s * MLE.cSe, s * MLE.bSe]));
            }}
          />
          <LabeledSlider
            label="Discard as burn-in"
            value={burnIn}
            displayValue={`first ${count(burnIn)} steps`}
            min={0}
            max={1000}
            step={50}
            onValueChange={setBurnIn}
          />
          <LabeledSlider
            label="Temperature for the risk"
            value={temperature}
            displayValue={`${temperature} °F`}
            min={T_LO}
            max={T_HI}
            onValueChange={setTemperature}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={count(total)} label={total >= MAX_DRAWS ? 'steps taken (the record is full)' : 'steps taken'} />
          <DemoStat
            value={rate(acceptance)}
            label="of proposals accepted"
            tone={tuning === 'good' ? 'emerald' : undefined}
            alarming={tuning === 'small' || tuning === 'large'}
          />
          <DemoStat
            value={enough ? `${size.truncated ? '< ' : '≈ '}${count(size.ess)}` : '—'}
            label={`effective sample size for b, from ${count(kept)} kept draws`}
            tone="amber"
          />
          <DemoStat
            value={slope ? fixed(slope.mean, 3) : '—'}
            label={`posterior mean of b${slope ? ` (sd ${fixed(slope.sd, 3)})` : ''}; maximum likelihood ${fixed(MLE.b, 3)} (s.e. ${fixed(MLE.bSe, 3)})`}
            tone="amber"
          />
          <DemoStat
            value={slope ? `${fixed(slope.lo, 2)} to ${fixed(slope.hi, 2)}` : '—'}
            label={`95% credible interval for b${enough ? `; b is negative in ${negative === 1 ? 'every kept draw' : `${percent(negative)} of kept draws`}` : ''}`}
            tone="amber"
          />
          <DemoStat
            value={risk ? chance(risk.median) : '—'}
            label={risk ? `posterior median risk at ${temperature} °F; 95% interval ${chance(risk.lo)} to ${chance(risk.hi)}` : `risk at ${temperature} °F`}
            tone="amber"
          />
        </div>

        <DemoCallout tone={tuning === 'good' ? 'emerald' : tuning ? 'rose' : undefined}>
          {tuning === null && (
            <>
              Each step proposes a random jump from where the walker stands. If the posterior is higher there, it goes;
              if lower, it goes with probability equal to the ratio of the two heights, and otherwise stays put and
              counts its current position again. From a far corner the first steps are spent walking in: that is the
              burn-in, shaded grey in the trace.
            </>
          )}
          {tuning === 'small' && (
            <>
              <strong>Step too small.</strong> {rate(acceptance)} of proposals are accepted, because a tiny jump
              barely changes the posterior, but the walker crawls. The traces wander slowly, the autocorrelation stays
              high out to long lags, and {count(kept)} draws are worth fewer than {count(size.ess)} independent ones.
            </>
          )}
          {tuning === 'large' && (
            <>
              <strong>Step too large.</strong> Most proposals land far out where the posterior is negligible, so only{' '}
              {rate(acceptance)} are accepted and the walker sits still for long stretches: the traces are flat
              with sudden jumps, and the histograms are spiky. {count(kept)} draws are worth about {count(size.ess)}{' '}
              independent ones.
            </>
          )}
          {tuning !== null && tuning !== 'good' && slope && (
            <>
              {' '}
              The summaries above are not to be trusted yet: a posterior mean of {fixed(slope.mean, 3)} for b comes
              from a chain that has not explored the posterior.
            </>
          )}
          {tuning === 'good' && (
            <>
              The chain is mixing: {rate(acceptance)} of proposals accepted, traces that look like noise around
              a level, and autocorrelation that dies away within a few dozen lags.{' '}
              {slope && (
                <>
                  The posterior mean of the slope is {fixed(slope.mean, 3)}, steeper than the maximum likelihood value{' '}
                  {fixed(MLE.b, 3)}, because the posterior has a long tail towards steep slopes that the dashed normal
                  approximation misses.
                </>
              )}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Real data: the 23 shuttle flights before Challenger (Dalal, Fowlkes and Hoadley, 1989); the model is
          P(distress) = 1/(1 + e<sup>−(a + b·(t − {fixed(CHALLENGER_MEAN_TEMPERATURE, 1)}))</sup>) with flat priors on a
          and b. Measuring temperature from its mean makes the posterior a tilted oval; with the usual intercept at
          0 °F, which is {fixed(MLE.a, 2)} at the maximum, it would be a needle-thin ridge that this simple sampler
          could hardly follow. Blue map: the posterior, brighter where it is higher, with outlines enclosing 50%, 90%
          and 99% of the probability. White disc: the walker. Arrow: the latest proposal, emerald if accepted and
          rose if rejected. Amber: the draws and everything computed from them; grey: burn-in. White dashed lines and
          the white cross: maximum likelihood and its normal approximation. Teal dots: the flights, at 1 for distress
          and 0 for none. Moving the step slider keeps the walker where it is and starts a fresh record of{' '}
          {count(PREFILL)} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
