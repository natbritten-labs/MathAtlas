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
import { normalPdf } from '@/lib/statistics/distributions';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  DENSITY_BINS,
  DENSITY_RANGE,
  MEDIAN_SE_FACTOR,
  addToMoments,
  buildDensity,
  drawSample,
  maximumPdf,
  momentsSd,
  newMoments,
  paintWeights,
  presetWeights,
  simulateStatistic,
  standardError,
  statisticOf,
  trueValue,
  type Density,
  type Moments,
  type PresetName,
  type StatisticName,
} from '@/lib/statistics/sampling';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { clamp, count, fixed } from './shared';

/**
 * Three distributions on one canvas. Top: the population, which the reader
 * can redraw. Middle: one sample falling out of it, with its statistic marked.
 * Bottom: the statistic dropping into a histogram of every sample so far —
 * the sampling distribution, built by repetition.
 */

const HEIGHT = 560;
const PAD = 16;
const A = { top: 30, bottom: 172 };
const B = { top: 206, bottom: 268 };
const C = { top: 324, bottom: 522 };
const HIST_BINS = 60;
const PREFILL = 300;
const MAX_SAMPLES = 100000;
const [X_LO, X_HI] = DENSITY_RANGE;
const POPULATION_FILL = 'rgba(226, 232, 240, 0.13)';

type Preset = PresetName | 'custom';

interface Shown {
  sample: Float64Array;
  stat: number;
}

interface Flight extends Shown {
  /** Progress from 0 to 1. */
  t: number;
  /** Seconds for the whole flight. */
  duration: number;
}

interface Sim {
  rng: Rng;
  values: number[];
  moments: Moments;
  /** The sample resting in the middle panel. */
  shown: Shown | null;
  /** A sample on its way down. */
  flight: Flight | null;
  /** Samples still to add in a fast-forward. */
  burst: number;
}

const STAT_TEXT: Record<StatisticName, { symbol: string; plural: string; truth: string }> = {
  mean: { symbol: 'x̄', plural: 'sample means', truth: 'μ' },
  median: { symbol: 'median', plural: 'sample medians', truth: 'population median' },
  sd: { symbol: 's', plural: 'sample standard deviations', truth: 'σ' },
  max: { symbol: 'max', plural: 'sample maximums', truth: 'largest possible value' },
};

function takeSample(sim: Sim, density: Density, n: number, statistic: StatisticName): Shown {
  const sample = drawSample(sim.rng, density, n);
  return { sample, stat: statisticOf(statistic, sample) };
}

function commit(sim: Sim, shown: Shown) {
  sim.values.push(shown.stat);
  addToMoments(sim.moments, shown.stat);
  sim.shown = shown;
}

function startSim(seed: number, density: Density, n: number, statistic: StatisticName, prefill: number): Sim {
  const sim: Sim = { rng: mulberry32(seed), values: [], moments: newMoments(), shown: null, flight: null, burst: 0 };
  for (let i = 0; i < prefill; i++) commit(sim, takeSample(sim, density, n, statistic));
  return sim;
}

const easeIn = (t: number) => t * t;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function SamplingDistribution() {
  const [weights, setWeights] = useState<number[]>(() => presetWeights('skewed'));
  const [preset, setPreset] = useState<Preset>('skewed');
  const [n, setN] = useState(25);
  const [statistic, setStatistic] = useState<StatisticName>('mean');
  const [zoom, setZoom] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState({ epoch: 0, prefill: PREFILL });
  const [, setFrame] = useState(0);

  const density = useMemo(() => buildDensity(weights), [weights]);
  // a standard deviation needs at least two values
  const size = statistic === 'sd' ? Math.max(2, n) : n;
  const sim = useMemo(
    () => startSim(1908 + run.epoch, density, size, statistic, run.prefill),
    [density, size, statistic, run],
  );

  // a new population, sample size or statistic starts a new pile
  const restart = (prefill: number) => setRun((r) => ({ epoch: r.epoch + (prefill === 0 ? 1 : 0), prefill }));

  useEffect(() => {
    setBusy(false);
  }, [sim]);

  const full = sim.moments.count + sim.burst >= MAX_SAMPLES;

  useAnimationLoop(
    (dt) => {
      if (sim.burst > 0) {
        const end = performance.now() + 8;
        let last: Shown | null = null;
        while (sim.burst > 0 && performance.now() < end) {
          for (let k = 0; k < 20 && sim.burst > 0; k++) {
            last = takeSample(sim, density, size, statistic);
            sim.values.push(last.stat);
            addToMoments(sim.moments, last.stat);
            sim.burst--;
          }
        }
        if (last) sim.shown = last;
      } else if (sim.flight) {
        sim.flight.t += dt / sim.flight.duration;
        if (sim.flight.t >= 1) {
          commit(sim, sim.flight);
          sim.flight = null;
        }
      }
      if (playing && !sim.flight && sim.burst === 0) {
        if (sim.moments.count >= MAX_SAMPLES) setPlaying(false);
        else sim.flight = { ...takeSample(sim, density, size, statistic), t: 0, duration: 0.9 };
      }
      if (!sim.flight && sim.burst === 0) setBusy(false);
      setFrame((f) => f + 1);
    },
    playing || busy,
  );

  const truth = trueValue(density, statistic);
  const se = standardError(density.sd, size);
  const text = STAT_TEXT[statistic];

  // the range of the bottom axis: the population's own axis, or a close-up found by a pilot run
  const [c0, c1] = useMemo<[number, number]>(() => {
    const whole: [number, number] = statistic === 'sd' ? [0, (X_HI - X_LO) / 2] : [X_LO, X_HI];
    if (!zoom) return whole;
    const pilot = simulateStatistic(mulberry32(7), density, size, statistic, 200);
    let lo = Math.min(truth, ...pilot);
    let hi = Math.max(truth, ...pilot);
    const span = Math.max(hi - lo, 0.05);
    lo = Math.max(whole[0], lo - 0.3 * span);
    hi = Math.min(whole[1], hi + 0.3 * span);
    return [lo, hi];
  }, [zoom, density, size, statistic, truth]);

  const sharedAxis = !zoom && statistic !== 'sd';

  const canvasRef = useCanvas((ctx, width) => {
    const w = width - 2 * PAD;
    const xa = (v: number) => PAD + ((v - X_LO) / (X_HI - X_LO)) * w;
    const xc = (v: number) => PAD + ((clamp(v, c0, c1) - c0) / (c1 - c0)) * w;
    const cellWidth = (X_HI - X_LO) / DENSITY_BINS;
    const topProb = Math.max(...density.probs);
    const topWeight = Math.max(0, ...weights) || 0.3;
    const heightOf = (i: number) => (density.probs[i] / topProb) * topWeight;
    const ya = (h: number) => A.bottom - h * (A.bottom - A.top);

    // ---- top: the population -------------------------------------------------
    label(ctx, 'The population (drag to redraw it)', PAD, 13, INK.truth);
    label(ctx, `μ = ${fixed(density.mean)}   σ = ${fixed(density.sd)}`, width - PAD, 13, INK.truth, 'right');
    ctx.beginPath();
    ctx.moveTo(xa(X_LO), A.bottom);
    for (let i = 0; i < DENSITY_BINS; i++) {
      const y = ya(heightOf(i));
      ctx.lineTo(xa(X_LO + i * cellWidth), y);
      ctx.lineTo(xa(X_LO + (i + 1) * cellWidth), y);
    }
    ctx.lineTo(xa(X_HI), A.bottom);
    ctx.closePath();
    ctx.fillStyle = POPULATION_FILL;
    ctx.fill();
    ctx.strokeStyle = INK.truth;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const dashed = (x: number, y0: number, y1: number, colour: string) => {
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
      ctx.restore();
    };
    // the true mean, carried down through all three panels while they share an axis
    dashed(xa(density.mean), A.top - 6, sharedAxis && statistic === 'mean' ? C.bottom : B.bottom, INK.truth);

    // ---- middle: one sample --------------------------------------------------
    const flight = sim.flight;
    const current: Shown | null = flight ?? sim.shown;
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, B.bottom + 0.5);
    ctx.lineTo(width - PAD, B.bottom + 0.5);
    ctx.stroke();
    label(ctx, `One sample of n = ${size}`, PAD, B.top - 20, INK.data);

    // ---- bottom: the pile ----------------------------------------------------
    const binWidth = (c1 - c0) / HIST_BINS;
    const counts = new Array<number>(HIST_BINS).fill(0);
    const total = sim.values.length;
    for (let i = 0; i < total; i++) {
      counts[clamp(Math.floor((sim.values[i] - c0) / binWidth), 0, HIST_BINS - 1)]++;
    }
    const theory =
      statistic === 'mean'
        ? (x: number) => normalPdf(x, density.mean, se)
        : statistic === 'max'
          ? (x: number) => maximumPdf(density, size, x)
          : null;
    const curve: [number, number][] = [];
    if (theory && total > 0) {
      const steps = 240;
      for (let i = 0; i <= steps; i++) {
        const x = c0 + ((c1 - c0) * i) / steps;
        curve.push([x, total * binWidth * theory(x)]);
      }
    }
    let yTop = Math.max(8, ...counts) * 1.12;
    if (statistic === 'mean') for (const [, y] of curve) yTop = Math.max(yTop, y * 1.08);
    const yc = (v: number) => C.bottom - (Math.min(v, yTop) / yTop) * (C.bottom - C.top);

    ctx.fillStyle = INK.estimateSoft;
    ctx.strokeStyle = INK.estimate;
    ctx.lineWidth = 1;
    for (let b = 0; b < HIST_BINS; b++) {
      if (!counts[b]) continue;
      const x0 = PAD + (b / HIST_BINS) * w;
      const x1 = PAD + ((b + 1) / HIST_BINS) * w;
      const y = yc(counts[b]);
      ctx.fillRect(x0, y, x1 - x0, C.bottom - y);
      ctx.strokeRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), C.bottom - y);
    }
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(PAD, C.bottom + 0.5);
    ctx.lineTo(width - PAD, C.bottom + 0.5);
    ctx.stroke();
    const digits = c1 - c0 > 4 ? 0 : c1 - c0 > 0.8 ? 1 : 2;
    for (let i = 0; i <= 5; i++) {
      const v = c0 + ((c1 - c0) * i) / 5;
      const x = PAD + (w * i) / 5;
      ctx.beginPath();
      ctx.moveTo(x, C.bottom);
      ctx.lineTo(x, C.bottom + 4);
      ctx.stroke();
      label(ctx, fixed(v, digits), x, C.bottom + 14, INK.dim, i === 0 ? 'left' : i === 5 ? 'right' : 'center');
    }

    const strokeCurve = (pts: [number, number][], colour: string, dash: number[], lineWidth: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD, C.top - 4, w, C.bottom - C.top + 4);
      ctx.clip();
      ctx.strokeStyle = colour;
      ctx.lineWidth = lineWidth;
      ctx.setLineDash(dash);
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        const px = PAD + ((x - c0) / (c1 - c0)) * w;
        const py = C.bottom - (y / yTop) * (C.bottom - C.top);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    };
    // for statistics without a bell in theory: a bell with the pile's own centre and spread, to compare
    const pileSd = momentsSd(sim.moments);
    if (statistic !== 'mean' && total >= 30 && pileSd > 0) {
      const bell: [number, number][] = [];
      for (let i = 0; i <= 240; i++) {
        const x = c0 + ((c1 - c0) * i) / 240;
        bell.push([x, total * binWidth * normalPdf(x, sim.moments.mean, pileSd)]);
      }
      strokeCurve(bell, INK.muted, [2, 4], 1.5);
    }
    if (curve.length) strokeCurve(curve, INK.truth, [7, 5], 2);

    if (truth >= c0 && truth <= c1 && !(sharedAxis && statistic === 'mean')) {
      dashed(xc(truth), C.top - 6, C.bottom, INK.truth);
    }
    const truthRight = xc(truth) > width - 150;
    label(
      ctx,
      `${text.truth} = ${fixed(truth)}`,
      xc(truth) + (truthRight ? -6 : 6),
      C.top + 2,
      INK.truth,
      truthRight ? 'right' : 'left',
    );

    label(ctx, `${count(total)} ${text.plural}`, PAD, C.top - 38, INK.estimate);
    const legend =
      statistic === 'mean'
        ? 'dashed: normal curve, mean μ, sd σ/√n'
        : statistic === 'max'
          ? 'dashed: exact theory   dotted: a bell, for comparison'
          : 'dotted: a bell with the same centre and spread';
    label(ctx, legend, PAD, C.top - 22, statistic === 'mean' || statistic === 'max' ? INK.truth : INK.muted);

    // ---- the sample's dots, its statistic, and the drop ----------------------
    if (!current) return;
    const t = flight ? flight.t : 1;
    const fall = clamp(t / 0.5, 0, 1);
    const columns = new Map<number, number>();
    const m = current.sample.length;
    for (let i = 0; i < m; i++) {
      const v = current.sample[i];
      const px = xa(v);
      const column = Math.round(px / 5);
      const stack = columns.get(column) ?? 0;
      columns.set(column, stack + 1);
      const rest = B.bottom - 5 - (stack % 11) * 5;
      const delay = 0.35 * (i / m);
      const local = clamp((fall - delay) / 0.65, 0, 1);
      if (local <= 0) continue;
      const cell = clamp(Math.floor((v - X_LO) / cellWidth), 0, DENSITY_BINS - 1);
      // each dot starts somewhere under the curve above its own value
      const from = ya(heightOf(cell) * (((i * 0.618034) % 1) * 0.9 + 0.05));
      disc(ctx, px, lerp(from, rest, easeIn(local)), m > 80 ? 2 : 2.6, INK.data);
    }

    const markAlpha = clamp((t - 0.5) / 0.15, 0, 1);
    if (markAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = markAlpha;
      ctx.strokeStyle = INK.estimate;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let anchor: number;
      if (statistic === 'sd') {
        // s is a length, not a position: draw it as a bar starting at the sample mean
        const centre = statisticOf('mean', current.sample);
        const y = B.top + 12;
        ctx.moveTo(xa(centre), y);
        ctx.lineTo(xa(centre + current.stat), y);
        ctx.moveTo(xa(centre), y - 5);
        ctx.lineTo(xa(centre), y + 5);
        ctx.moveTo(xa(centre + current.stat), y - 5);
        ctx.lineTo(xa(centre + current.stat), y + 5);
        anchor = xa(centre + current.stat / 2);
      } else {
        anchor = xa(current.stat);
        ctx.moveTo(anchor, B.top + 6);
        ctx.lineTo(anchor, B.bottom + 6);
      }
      ctx.stroke();
      const right = anchor > width - 110;
      label(
        ctx,
        `${text.symbol} = ${fixed(current.stat)}`,
        anchor + (right ? -7 : 7),
        B.top - 4,
        INK.estimate,
        right ? 'right' : 'left',
      );
      ctx.restore();

      if (flight && t > 0.68) {
        const g = easeIn(clamp((t - 0.68) / 0.32, 0, 1));
        const bin = clamp(Math.floor((flight.stat - c0) / binWidth), 0, HIST_BINS - 1);
        const landing = yc(counts[bin] + 1);
        disc(ctx, lerp(anchor, xc(flight.stat), g), lerp(B.bottom + 6, landing, g), 4.5, INK.estimate);
      }
    }
  }, [sim, sim.moments.count, sim.flight?.t, density, weights, statistic, size, c0, c1, truth, se, sharedAxis, text]);

  // ---- drawing the population ------------------------------------------------
  const pen = useRef<{ bin: number; height: number } | null>(null);
  const cellAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const w = r.width - 2 * PAD;
    const bin = clamp(Math.floor(((e.clientX - r.left - PAD) / w) * DENSITY_BINS), 0, DENSITY_BINS - 1);
    const h = clamp((A.bottom - (e.clientY - r.top)) / (A.bottom - A.top), 0, 1);
    return { bin, height: h < 0.04 ? 0 : h };
  };
  const stroke = (e: React.PointerEvent<HTMLDivElement>, first: boolean) => {
    const to = cellAt(e);
    const from = first || !pen.current ? to : pen.current;
    pen.current = to;
    setWeights((ws) => paintWeights(ws, from.bin, from.height, to.bin, to.height));
    setPreset('custom');
    restart(PREFILL);
  };

  const choosePreset = (name: PresetName) => {
    setPreset(name);
    setWeights(presetWeights(name));
    restart(PREFILL);
  };

  const total = sim.moments.count;
  const centre = sim.moments.mean;
  const spread = momentsSd(sim.moments);
  const ratio = spread / se;
  const enough = total >= 100;

  return (
    <DemoFrame embedId="sampling-distributions">
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          aria-label="Three stacked panels: the population as a curve with its mean dashed; one sample from it as teal dots with its statistic in amber; and a histogram of that statistic over every sample drawn so far"
        />
        <div
          className="absolute inset-x-0 top-0 cursor-crosshair touch-none"
          style={{ height: A.bottom + 8 }}
          role="presentation"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            stroke(e, true);
          }}
          onPointerMove={(e) => {
            if (pen.current) stroke(e, false);
          }}
          onPointerUp={() => (pen.current = null)}
          onPointerCancel={() => (pen.current = null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Population</span>
          <OptionGroup<Preset>
            aria-label="Shape of the population"
            value={preset}
            onValueChange={(v) => v !== 'custom' && choosePreset(v)}
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'skewed', label: 'Skewed' },
              { value: 'bimodal', label: 'Two humps' },
              { value: 'uniform', label: 'Uniform' },
              { value: 'wild', label: 'Wild' },
              ...(preset === 'custom' ? [{ value: 'custom' as const, label: 'Your drawing' }] : []),
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Sample size n"
            value={n}
            min={1}
            max={200}
            onValueChange={(v) => {
              setN(v);
              restart(PREFILL);
            }}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs text-muted-foreground">Statistic</span>
            <OptionGroup<StatisticName>
              aria-label="Statistic computed from each sample"
              value={statistic}
              onValueChange={(v) => {
                setStatistic(v);
                restart(PREFILL);
              }}
              options={[
                { value: 'mean', label: 'Mean x̄', tone: 'amber' },
                { value: 'median', label: 'Median', tone: 'amber' },
                { value: 'sd', label: 'SD s', tone: 'amber' },
                { value: 'max', label: 'Maximum', tone: 'amber' },
              ]}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={playing || busy || full}
            onClick={() => {
              sim.flight = { ...takeSample(sim, density, size, statistic), t: 0, duration: 2.8 };
              setBusy(true);
            }}
          >
            Step: one sample
          </ActionButton>
          <ActionButton onClick={() => setPlaying(!playing)} disabled={full && !playing}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            disabled={full}
            onClick={() => {
              sim.burst += Math.min(1000, MAX_SAMPLES - total - sim.burst);
              setBusy(true);
            }}
          >
            + 1,000 samples
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              restart(0);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={zoom} onPressedChange={setZoom}>
            Zoom in on the pile
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={count(total)} label="samples drawn" />
          <DemoStat value={fixed(truth, 3)} label={`the truth: ${text.truth}`} />
          <DemoStat tone="amber" value={total ? fixed(centre, 3) : '—'} label={`average of the ${text.plural}`} />
          <DemoStat tone="amber" value={total > 1 ? fixed(spread, 3) : '—'} label="their spread (standard deviation)" />
          <DemoStat value={fixed(se, 3)} label="σ/√n, the standard error of a mean" />
          <DemoStat tone="amber" value={total > 1 ? fixed(ratio, 2) : '—'} label="spread ÷ (σ/√n)" />
        </div>
        <DemoCallout tone={statistic === 'max' ? 'rose' : 'amber'}>
          {!enough ? (
            <>
              Each amber block in the bottom panel is one whole sample of {size}, reduced to a single number. Press
              Step to watch one arrive, then Play or + 1,000 to build the pile.
            </>
          ) : statistic === 'mean' ? (
            <>
              The {count(total)} sample means centre on <span className="font-mono">{fixed(centre)}</span>, and the
              population mean is <span className="font-mono">{fixed(density.mean)}</span>. Their spread is{' '}
              <span className="font-mono">{fixed(spread, 3)}</span>; theory says σ/√n = {fixed(density.sd)}/√{size} ={' '}
              <span className="font-mono">{fixed(se, 3)}</span>.{' '}
              {size >= 10
                ? 'The pile follows the dashed bell curve, whatever shape you gave the population.'
                : 'With so few values in each sample the pile still shows the shape of the population. Raise n and watch the bell take over.'}
            </>
          ) : statistic === 'median' ? (
            <>
              The sample medians centre on <span className="font-mono">{fixed(centre)}</span> (population median{' '}
              <span className="font-mono">{fixed(truth)}</span>) with spread{' '}
              <span className="font-mono">{fixed(spread, 3)}</span>, which is{' '}
              <span className="font-mono">{fixed(ratio, 2)}</span> times σ/√n. For a normal population that ratio
              settles near {fixed(MEDIAN_SE_FACTOR, 4)}; for other shapes it can be larger or smaller.
            </>
          ) : statistic === 'sd' ? (
            <>
              The sample standard deviations centre on <span className="font-mono">{fixed(centre)}</span>; the
              population’s σ is <span className="font-mono">{fixed(truth)}</span>. Every statistic has a sampling
              distribution of its own. This one is lopsided for small n and settles towards a bell as n grows.
            </>
          ) : (
            <>
              No sample can contain a value beyond the edge of the population at{' '}
              <span className="font-mono">{fixed(truth)}</span>, so the maximums pile up against that wall and average{' '}
              <span className="font-mono">{fixed(centre)}</span>, short of it. The pile is not a bell and raising n
              does not make it one: the central limit theorem is about sums and averages, not extremes.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Slate-white, top: the population, with its mean μ dashed. This is the truth, which a statistician never
          sees. Teal: one sample of n values drawn at random from it. Amber: the statistic computed from that sample,
          and below, the pile of that statistic over every sample so far. That pile is the sampling distribution. For
          the mean the dashed curve is the normal distribution with mean μ and standard deviation σ/√n; for the
          maximum it is the exact density n F(x)<sup>n−1</sup> f(x). A new population, sample size or statistic
          starts a new pile of {PREFILL} samples; Reset starts an empty one with a new seed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
