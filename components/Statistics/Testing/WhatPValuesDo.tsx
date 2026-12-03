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
import { JUST_SIGNIFICANT, approxPower, nullShare, runExperiment, type Experiment } from '@/lib/statistics/testing';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { GROUP, INK, disc, label, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { clamp, count, fixed, percent, pText } from './shared';

/**
 * The same experiment, repeated thousands of times, with the p-values
 * themselves as the data. Top: the last few experiments as dot plots, so each
 * p-value is remembered as a whole study. Middle: 25 consecutive p-values on a
 * logarithmic scale. Bottom: the histogram of every p-value so far, flat when
 * nothing is going on and piled against zero when something is.
 */

const HEIGHT = 604;
const PAD = 16;
const ROWS = 5;
const ROW_TOP = 30;
const ROW_PITCH = 27;
const TRAIL = { top: 204, bottom: 304 };
const TRAIL_LENGTH = 25;
const TRAIL_FLOOR = -4;
const HIST = { top: 348, bottom: 552 };
const BINS = 100;
const WARM_UP = 2000;
const TARGET = 10000;
const DATA_RANGE: [number, number] = [-3.5, 4.5];

const ALPHAS = [0.01, 0.05, 0.1].map((value) => ({ value, label: `α = ${value}`, tone: 'rose' as const }));

interface Sim {
  rng: Rng;
  /** A second stream of experiments in which the effect is zero, for the last panel. */
  nullRng: Rng;
  bins: Uint32Array;
  runs: number;
  /** The newest experiments, newest first. */
  recent: Experiment[];
  /** The last 25 p-values, oldest first. */
  trail: number[];
  /** Experiments with the chosen effect, and with none, whose p fell just under 0.05. */
  altIn: number;
  nullIn: number;
  nullRuns: number;
  /** Experiments still to run in a fast-forward. */
  pending: number;
}

function justSignificant(p: number): boolean {
  return p > JUST_SIGNIFICANT[0] && p < JUST_SIGNIFICANT[1];
}

function runOne(sim: Sim, effect: number, n: number) {
  const experiment = runExperiment(sim.rng, effect, n);
  sim.bins[clamp(Math.floor(experiment.p * BINS), 0, BINS - 1)]++;
  sim.runs++;
  sim.recent.unshift(experiment);
  if (sim.recent.length > ROWS) sim.recent.pop();
  sim.trail.push(experiment.p);
  if (sim.trail.length > TRAIL_LENGTH) sim.trail.shift();
  if (justSignificant(experiment.p)) sim.altIn++;
  if (justSignificant(runExperiment(sim.nullRng, 0, n).p)) sim.nullIn++;
  sim.nullRuns++;
}

function createSim(effect: number, n: number, seed: number): Sim {
  const sim: Sim = {
    rng: mulberry32(seed * 104729 + n * 31 + Math.round(effect * 100)),
    nullRng: mulberry32(seed * 7907 + n * 17 + 5),
    bins: new Uint32Array(BINS),
    runs: 0,
    recent: [],
    trail: [],
    altIn: 0,
    nullIn: 0,
    nullRuns: 0,
    pending: WARM_UP - TRAIL_LENGTH,
  };
  for (let i = 0; i < TRAIL_LENGTH; i++) runOne(sim, effect, n);
  return sim;
}

export function WhatPValuesDo() {
  const [effect, setEffect] = useState(0.5);
  const [n, setN] = useState(30);
  const [alpha, setAlpha] = useState(0.05);
  const [priorNull, setPriorNull] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const clock = useRef(0);

  const sim = useMemo(() => createSim(effect, n, seed), [effect, n, seed]);
  const noEffect = effect === 0;

  useChunkedLoop(
    (budgetMs) => {
      const end = performance.now() + budgetMs;
      while (sim.pending > 0 && performance.now() < end) {
        for (let k = 0; k < 8 && sim.pending > 0; k++) {
          runOne(sim, effect, n);
          sim.pending--;
        }
      }
      setTick((t) => t + 1);
      return sim.pending > 0;
    },
    sim.pending > 0,
    { budgetMs: 9 },
  );

  useAnimationLoop(
    (dt) => {
      clock.current += dt;
      if (clock.current < 0.3) return;
      clock.current = 0;
      if (sim.runs >= TARGET) setPlaying(false);
      else runOne(sim, effect, n);
      setTick((t) => t + 1);
    },
    playing && sim.pending === 0,
  );

  const alphaBins = Math.round(alpha * BINS);
  let below = 0;
  for (let b = 0; b < alphaBins; b++) below += sim.bins[b];
  const rate = below / sim.runs;
  const theory = noEffect ? alpha : approxPower(effect, n, alpha);
  const trailMin = Math.min(...sim.trail);
  const trailMax = Math.max(...sim.trail);
  const share = noEffect ? 1 : nullShare(sim.nullIn, sim.nullRuns, sim.altIn, sim.runs, priorNull);
  const hitColour = noEffect ? INK.bad : INK.good;
  const bodyColour = noEffect ? INK.null : INK.alt;

  const canvasRef = useCanvas(
    (ctx, width) => {
      const w = width - 2 * PAD;

      // ---- the last few experiments --------------------------------------------
      label(ctx, `The last ${ROWS} experiments (two groups of ${n} each)`, PAD, 13, INK.text);
      const textWidth = 82;
      const dataWidth = w - textWidth;
      const dx = (v: number) =>
        PAD + ((clamp(v, DATA_RANGE[0], DATA_RANGE[1]) - DATA_RANGE[0]) / (DATA_RANGE[1] - DATA_RANGE[0])) * dataWidth;
      const radius = n > 100 ? 1.4 : n > 40 ? 1.8 : 2.4;
      sim.recent.forEach((experiment, row) => {
        const y = ROW_TOP + row * ROW_PITCH;
        ctx.fillStyle = row % 2 === 0 ? INK.panel : 'rgba(0, 0, 0, 0)';
        ctx.fillRect(PAD - 4, y - 4, w + 8, ROW_PITCH - 2);
        ctx.save();
        ctx.globalAlpha = n > 60 ? 0.55 : 0.85;
        for (let i = 0; i < experiment.a.length; i++) disc(ctx, dx(experiment.a[i]), y + 4, radius, GROUP.a);
        for (let i = 0; i < experiment.b.length; i++) disc(ctx, dx(experiment.b[i]), y + 15, radius, GROUP.b);
        ctx.restore();
        // the two sample means, and the gap between them
        let meanA = 0;
        let meanB = 0;
        for (let i = 0; i < experiment.a.length; i++) meanA += experiment.a[i] / experiment.a.length;
        for (let i = 0; i < experiment.b.length; i++) meanB += experiment.b[i] / experiment.b.length;
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK.estimate;
        ctx.beginPath();
        ctx.moveTo(dx(meanA), y - 1);
        ctx.lineTo(dx(meanA), y + 9.5);
        ctx.lineTo(dx(meanB), y + 9.5);
        ctx.lineTo(dx(meanB), y + 20);
        ctx.stroke();
        const significant = experiment.p < alpha;
        label(ctx, `p = ${pText(experiment.p)}`, width - PAD, y + 9.5, significant ? hitColour : INK.dim, 'right');
      });
      // the truth: where the two populations are really centred
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = INK.truth;
      for (const centre of noEffect ? [0] : [0, effect]) {
        ctx.beginPath();
        ctx.moveTo(dx(centre), ROW_TOP - 6);
        ctx.lineTo(dx(centre), ROW_TOP + ROWS * ROW_PITCH - 4);
        ctx.stroke();
      }
      ctx.restore();

      // ---- 25 consecutive p-values ---------------------------------------------
      label(ctx, `${TRAIL_LENGTH} consecutive p-values, same experiment`, PAD, TRAIL.top - 18, INK.text);
      const gutter = 40;
      const ty = (p: number) =>
        TRAIL.top + (clamp(Math.log10(p), TRAIL_FLOOR, 0) / TRAIL_FLOOR) * (TRAIL.bottom - TRAIL.top);
      const tx = (i: number) => PAD + gutter + ((i + 0.5) / TRAIL_LENGTH) * (w - gutter);
      for (let e = 0; e >= TRAIL_FLOOR; e--) {
        const y = ty(10 ** e);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD + gutter, y + 0.5);
        ctx.lineTo(width - PAD, y + 0.5);
        ctx.stroke();
        label(ctx, e === 0 ? '1' : e === TRAIL_FLOOR ? '≤ 0.0001' : String(10 ** e), PAD + gutter - 5, y, INK.dim, 'right');
      }
      ctx.save();
      ctx.strokeStyle = INK.bad;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(PAD + gutter, ty(alpha));
      ctx.lineTo(width - PAD, ty(alpha));
      ctx.stroke();
      ctx.restore();
      label(ctx, `α = ${alpha}`, width - PAD - 2, ty(alpha) - 9, INK.bad, 'right');
      const offset = TRAIL_LENGTH - sim.trail.length;
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      sim.trail.forEach((p, i) => {
        if (i === 0) ctx.moveTo(tx(i + offset), ty(p));
        else ctx.lineTo(tx(i + offset), ty(p));
      });
      ctx.stroke();
      sim.trail.forEach((p, i) => {
        const newest = i === sim.trail.length - 1;
        disc(ctx, tx(i + offset), ty(p), newest ? 5.5 : 4, p < alpha ? hitColour : bodyColour);
      });

      // ---- every p-value so far ------------------------------------------------
      const uniform = sim.runs / BINS;
      let tallest = 0;
      for (let b = 0; b < BINS; b++) tallest = Math.max(tallest, sim.bins[b]);
      const yTop = Math.max(uniform * 2.6, Math.min(tallest, uniform * 14)) * 1.1;
      const hx = (p: number) => PAD + p * w;
      const hy = (c: number) => HIST.bottom - (Math.min(c, yTop) / yTop) * (HIST.bottom - HIST.top);
      label(ctx, `The p-values of all ${count(sim.runs)} experiments`, PAD, HIST.top - 22, INK.text);
      for (let b = 0; b < BINS; b++) {
        if (!sim.bins[b]) continue;
        const x0 = hx(b / BINS);
        const x1 = hx((b + 1) / BINS);
        const y = hy(sim.bins[b]);
        ctx.fillStyle = b < alphaBins ? hitColour : bodyColour;
        ctx.globalAlpha = b < alphaBins ? 0.95 : 0.6;
        ctx.fillRect(x0, y, Math.max(1, x1 - x0 - 0.6), HIST.bottom - y);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, HIST.bottom + 0.5);
      ctx.lineTo(width - PAD, HIST.bottom + 0.5);
      ctx.stroke();
      for (let i = 0; i <= 5; i++) {
        const v = i / 5;
        ctx.beginPath();
        ctx.moveTo(hx(v), HIST.bottom);
        ctx.lineTo(hx(v), HIST.bottom + 4);
        ctx.stroke();
        label(ctx, fixed(v, 1), hx(v), HIST.bottom + 13, INK.dim, i === 0 ? 'left' : i === 5 ? 'right' : 'center');
      }
      label(ctx, 'p-value', width / 2, HEIGHT - 14, INK.text, 'center');

      // what no effect looks like: every p-value equally likely
      ctx.save();
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(PAD, hy(uniform));
      ctx.lineTo(width - PAD, hy(uniform));
      ctx.stroke();
      ctx.restore();
      label(ctx, 'flat: the shape when there is no effect', width - PAD, hy(uniform) - 9, INK.truth, 'right');

      ctx.save();
      ctx.strokeStyle = INK.bad;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(hx(alpha), HIST.top - 6);
      ctx.lineTo(hx(alpha), HIST.bottom);
      ctx.stroke();
      ctx.restore();
      label(
        ctx,
        `p < ${alpha}: ${percent(below / sim.runs)} of experiments`,
        hx(alpha) + 7,
        HIST.top + 4,
        hitColour,
      );
      if (sim.bins[0] > yTop) {
        label(ctx, `↑ off the scale: ${percent(sim.bins[0] / sim.runs)} have p < 0.01`, hx(alpha) + 7, HIST.top + 21, INK.dim);
      }
    },
    [sim, tick, alpha, n, effect, noEffect, hitColour, bodyColour, alphaBins, below],
  );

  const restart = () => {
    setPlaying(false);
    setSeed((s) => s + 1);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Dot plots of the last ${ROWS} simulated experiments with their p-values; a strip of ${TRAIL_LENGTH} consecutive p-values ranging from ${pText(trailMin)} to ${pText(trailMax)}; and a histogram of the p-values of ${count(sim.runs)} experiments, ${percent(rate)} of them below ${alpha}.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="True effect (the experimenter cannot see this)"
            value={Math.round(effect * 100)}
            displayValue={noEffect ? 'none: the null is true' : `${fixed(effect)} standard deviations`}
            min={0}
            max={100}
            step={5}
            tone="violet"
            onValueChange={(v) => setEffect(v / 100)}
          />
          <LabeledSlider label="Sample size in each group" value={n} min={5} max={200} step={5} onValueChange={setN} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={sim.pending > 0 || playing || sim.runs >= TARGET} onClick={() => { runOne(sim, effect, n); setTick((t) => t + 1); }}>
            Step: one experiment
          </ActionButton>
          <ActionButton disabled={sim.pending > 0 || (sim.runs >= TARGET && !playing)} onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            disabled={sim.pending > 0 || sim.runs >= TARGET}
            onClick={() => {
              setPlaying(false);
              sim.pending = TARGET - sim.runs;
              setTick((t) => t + 1);
            }}
          >
            Fast-forward to {count(TARGET)}
          </ActionButton>
          <ActionButton onClick={restart}>New seed</ActionButton>
          <OptionGroup aria-label="Significance threshold" options={ALPHAS} value={alpha} onValueChange={setAlpha} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(sim.runs)} label="experiments run" />
          <DemoStat
            value={percent(rate)}
            label={noEffect ? `false alarms: p < ${alpha} with nothing going on` : `power: experiments with p < ${alpha}`}
            tone={noEffect ? 'rose' : 'emerald'}
          />
          <DemoStat
            value={percent(theory)}
            label={noEffect ? 'theory: exactly α' : 'theory: power by the normal approximation'}
          />
          <DemoStat
            value={`${pText(trailMin)} to ${pText(trailMax)}`}
            label={`range of the last ${TRAIL_LENGTH} p-values`}
            tone="violet"
          />
        </div>

        <DemoCallout tone={noEffect ? 'rose' : 'emerald'}>
          {noEffect ? (
            <>
              Nothing is going on here, and the histogram is flat: when the null hypothesis is true, every p-value
              between 0 and 1 is equally likely. So {percent(rate)} of these experiments still landed below {alpha}.
              Those are false alarms, and their rate is α by construction, whatever the sample size.
            </>
          ) : (
            <>
              The effect is real, {fixed(effect)} standard deviations in every single run, and the p-values pile up
              towards zero: {percent(rate)} of experiments reached p &lt; {alpha}. That share is the power. Yet the last{' '}
              {TRAIL_LENGTH} replications of this identical experiment gave p-values from {pText(trailMin)} to{' '}
              {pText(trailMax)}.{' '}
              {rate < 0.9
                ? 'One p-value is a noisy thing; a failed replication of a true effect is routine at this sample size.'
                : 'With power this high the p-values are small nearly every time; lower the sample size and watch them scatter.'}
            </>
          )}
        </DemoCallout>

        <div className="space-y-3 rounded-lg border p-3">
          <p className="text-sm text-foreground">
            How strong is a result with p just under 0.05? Suppose a share of all the hypotheses anyone tests are true
            nulls and the rest have exactly the effect above.
          </p>
          <LabeledSlider
            label="Share of tested hypotheses that are true nulls"
            value={Math.round(priorNull * 100)}
            displayValue={`${Math.round(priorNull * 100)}%`}
            min={5}
            max={95}
            step={5}
            tone="cyan"
            onValueChange={(v) => setPriorNull(v / 100)}
          />
          <div
            className="flex h-6 w-full overflow-hidden rounded"
            role="img"
            aria-label={`Among results with p between 0.04 and 0.05, ${percent(share, 0)} came from true nulls`}
          >
            <div style={{ width: `${Number.isFinite(share) ? share * 100 : 0}%`, backgroundColor: INK.null }} />
            <div className="flex-1" style={{ backgroundColor: INK.alt }} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat
              value={percent(share, 0)}
              label="of results with 0.04 < p < 0.05 came from a true null"
              tone="cyan"
            />
            <DemoStat
              value={Number.isFinite(share) ? percent(1 - share, 0) : '—'}
              label="came from a real effect"
              tone="violet"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {noEffect ? (
              <>With the effect set to zero every hypothesis is a true null, so every significant result is a false alarm.</>
            ) : (
              <>
                By simulation: {count(sim.nullIn)} of {count(sim.nullRuns)} experiments with no effect landed in that
                band (about 1 in 100, always), against {count(sim.altIn)} of {count(sim.runs)} with the effect. A
                p-value just under 0.05 is common under the null and not much more common under a real effect, so it
                moves the odds only a little. This share is not the p-value, and no p-value can supply it: it depends
                on how many of the hypotheses were true to begin with.
              </>
            )}
          </p>
        </div>

        <DemoNote>
          Each row at the top is one complete experiment: a control group (sky) and a treatment group (orange) drawn
          from normal populations one standard deviation wide, centred on the dashed lines, with the amber step joining
          the two sample means. Each experiment is reduced to a single two-sided p-value by Welch’s t-test. The middle
          strip shows the last {TRAIL_LENGTH} p-values on a logarithmic scale. In the histogram, each bar is one
          hundredth of the range from 0 to 1; {noEffect ? 'sky bars are p-values under the null, and rose marks the false alarms below α' : 'violet bars are p-values under the alternative, and emerald marks the detections below α'}.
          A change to the effect or the sample size starts again and runs {count(WARM_UP)} experiments.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
