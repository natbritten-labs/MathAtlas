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
import { MathText } from '@/components/shared/MathText';
import { makeRng } from '@/lib/rh/numerics';
import {
  advanceErrorScan,
  advancePrimeTable,
  makeErrorScan,
  makePrimeTable,
  type ErrorScan,
  type PrimeTable,
} from '@/lib/rh/prime-counting';
import {
  BAYS_HUDSON_U,
  FIRST_CROSSING_U,
  NO_CROSSING_BELOW_U,
  RACE_MILESTONES,
  RUBINSTEIN_SARNAK_DENSITY,
  biasDensity,
  biasTail,
  makeBiasLaw,
  makePhaseGrid,
  piLiBias,
  piLiFormula,
  piLiWaves,
  stepBiasLaw,
  stepPhaseGrid,
  type PhaseGrid,
} from '@/lib/rh/evidence';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';
import { MilestoneList, PanelTitle, powerOfTen, useScannedZeros } from './shared';

/**
 * The race between π(x) and li(x). Top: the sieved truth up to 10⁷. Middle:
 * the explicit formula, summed over zeros this browser found, followed out to
 * x = e¹⁰⁰⁰. Bottom: how rarely π(x) is ahead, by sampling the formula and
 * by Rubinstein and Sarnak's method.
 */

const SIEVE_LIMIT = 1e7;
const SIEVE_FROM = 100;
const SIEVE_COLUMNS = 320;
const SIEVE_RANGE: [number, number] = [Math.log(SIEVE_FROM), Math.log(SIEVE_LIMIT)];
const U_MIN = 2;
const U_MAX = 1000;
const MIN_WIDTH = 0.002;
/** The slider for the number of zeros is logarithmic and ends at all 10,142 of them. */
const LOG_COUNT_MAX = Math.log10(10142);
const POINTS = 1201;
const SAMPLE_FROM = 50;
const SAMPLE_BATCH = 20_000;
const HISTOGRAM = { lo: -2.2, hi: 0.3, bins: 50 };
const MARGIN = { left: 46, right: 14, top: 18, bottom: 36 };

const PRESETS: { label: string; name: string; view: [number, number] }[] = [
  { label: 'Everything: x up to e^1000', name: 'everything', view: [U_MIN, U_MAX] },
  { label: 'What a sieve reaches', name: 'sieve', view: [U_MIN, 17] },
  { label: 'Up to 10^19', name: 'proved', view: [U_MIN, 46] },
  { label: 'Near 1.4 × 10^316', name: 'region', view: [727.7, 728.2] },
  { label: 'Close-up', name: 'close', view: [727.94, 727.96] },
];

/** The formula on an even grid of u: the part that does not oscillate, and the two sums over zeros. */
interface Curve {
  from: number;
  to: number;
  bias: Float64Array;
  first: PhaseGrid;
  second: PhaseGrid;
}

function makeCurve(from: number, to: number, points: number): Curve {
  const first = makePhaseGrid(from, to, points);
  const bias = new Float64Array(points);
  for (let j = 0; j < points; j++) bias[j] = piLiBias(from + j * first.step);
  return { from, to, bias, first, second: makePhaseGrid(from, to, points) };
}

function curvePoints(curve: Curve): [number, number][] {
  const out: [number, number][] = [];
  for (let j = 0; j < curve.bias.length; j++) {
    const u = curve.from + j * curve.first.step;
    out.push([u, curve.bias[j] + curve.first.sum[j] + curve.second.sum[j] / u]);
  }
  return out;
}

interface Sampler {
  bins: Float64Array;
  samples: number;
  target: number;
  positive: number;
  highest: { value: number; at: number };
  uniform: () => number;
}

function makeSampler(): Sampler {
  return {
    bins: new Float64Array(HISTOGRAM.bins),
    samples: 0,
    target: SAMPLE_BATCH,
    positive: 0,
    highest: { value: -Infinity, at: 0 },
    uniform: makeRng(20261123).uniform,
  };
}

/** Tick positions at whole powers of ten across a range of u = ln x. */
function powerTicks(lo: number, hi: number): number[] {
  return niceTicks(lo / Math.LN10, hi / Math.LN10, 5)
    .filter((k) => Number.isInteger(k))
    .map((k) => k * Math.LN10);
}

function hline(ctx: CanvasRenderingContext2D, plot: ReturnType<typeof makePlot>, y: number, colour: string, dash: number[] = []) {
  const py = plot.y(y);
  if (py < plot.top || py > plot.top + plot.height) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.25;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.left, py);
  ctx.lineTo(plot.left + plot.width, py);
  ctx.stroke();
  ctx.restore();
}

function vline(ctx: CanvasRenderingContext2D, plot: ReturnType<typeof makePlot>, x: number, colour: string, dash: number[], text?: string) {
  const px = plot.x(x);
  if (px < plot.left || px > plot.left + plot.width) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.25;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px, plot.top);
  ctx.lineTo(px, plot.top + plot.height);
  ctx.stroke();
  ctx.restore();
  if (text) {
    const right = px > plot.left + plot.width * 0.6;
    label(ctx, text, px + (right ? -5 : 5), plot.top + plot.height - 10, colour, right ? 'right' : 'left');
  }
}

export function TheRaceLiAlwaysWins() {
  const { zeros, found, ready } = useScannedZeros();
  const [logCount, setLogCount] = useState(Math.log10(2000));
  const [kernel, setKernel] = useState<'raw' | 'kernel'>('raw');
  const [view, setView] = useState<[number, number]>([U_MIN, U_MAX]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const sieve = useRef<{ table: PrimeTable; scan: ErrorScan } | null>(null);

  const K = ready ? (logCount >= LOG_COUNT_MAX - 0.003 ? found : Math.min(found, Math.round(10 ** logCount))) : 0;
  const sigma = kernel === 'kernel' && K > 0 ? 3 / zeros[K - 1] : 0;
  // Every zero the scan found, as waves; the charts use the first K of them.
  const waves = useMemo(
    () => (ready ? piLiWaves(zeros, found, sigma) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, found, sigma],
  );
  const sieveCurve = useMemo(() => makeCurve(SIEVE_RANGE[0], SIEVE_RANGE[1], 2 * SIEVE_COLUMNS + 1), [waves]); // eslint-disable-line react-hooks/exhaustive-deps
  const curve = useMemo(() => makeCurve(view[0], view[1], POINTS), [waves, view]); // eslint-disable-line react-hooks/exhaustive-deps
  const law = useMemo(() => makeBiasLaw(), [K]); // eslint-disable-line react-hooks/exhaustive-deps
  const sampler = useMemo(() => makeSampler(), [waves, K]); // eslint-disable-line react-hooks/exhaustive-deps

  const sieveDone = sieve.current?.scan.done ?? false;
  const curvesDone = sieveCurve.first.count === K && curve.first.count === K && curve.second.count === K;
  const lawDone = law.count === K;
  const samplingDone = sampler.samples >= sampler.target;
  const busy = !sieveDone || (waves !== null && (!curvesDone || !lawDone || !samplingDone));

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const left = () => performance.now() - start < budgetMs;
      if (!sieve.current) {
        const table = makePrimeTable(SIEVE_LIMIT);
        sieve.current = { table, scan: makeErrorScan(table, { from: SIEVE_FROM, to: SIEVE_LIMIT, count: SIEVE_COLUMNS }) };
      }
      const { table, scan } = sieve.current;
      if (!scan.done) {
        advancePrimeTable(table, 3);
        advanceErrorScan(scan, 3);
      }
      if (waves) {
        while (left() && (curve.first.count !== K || curve.second.count !== K)) {
          stepPhaseGrid(curve.first, waves.first, K, 40);
          stepPhaseGrid(curve.second, waves.second, K, 40);
        }
        while (left() && (sieveCurve.first.count !== K || sieveCurve.second.count !== K)) {
          stepPhaseGrid(sieveCurve.first, waves.first, K, 40);
          stepPhaseGrid(sieveCurve.second, waves.second, K, 40);
        }
        while (left() && law.count < K) stepBiasLaw(law, zeros, K, 200);
        const scale = HISTOGRAM.bins / (HISTOGRAM.hi - HISTOGRAM.lo);
        while (left() && sampler.samples < sampler.target) {
          for (let i = 0; i < 8 && sampler.samples < sampler.target; i++) {
            const u = SAMPLE_FROM + (U_MAX - SAMPLE_FROM) * sampler.uniform();
            const value = piLiFormula(u, waves, K);
            sampler.samples++;
            if (value > 0) sampler.positive++;
            if (value > sampler.highest.value) sampler.highest = { value, at: u };
            const bin = Math.floor((value - HISTOGRAM.lo) * scale);
            if (bin >= 0 && bin < HISTOGRAM.bins) sampler.bins[bin]++;
          }
        }
      }
      setTick((t) => t + 1);
    },
    busy,
    { budgetMs: 10 },
  );

  // --- Readouts ----------------------------------------------------------------------

  const points = curvePoints(curve);
  let highest = -Infinity;
  let highestAt = view[0];
  let lowest = Infinity;
  for (const [u, v] of points) {
    if (v > highest) {
      highest = v;
      highestAt = u;
    }
    if (v < lowest) lowest = v;
  }
  const complete = waves !== null && curve.first.count === K && curve.second.count === K;
  const undersampled = K > 0 && curve.first.step > 1.5 / zeros[K - 1];
  const nearCrossing = view[0] > 720 && view[1] < 736;
  const density = lawDone && K > 0 ? biasTail(law) : NaN;
  const densityCurve = useMemo(() => {
    if (!lawDone || K === 0) return [] as [number, number][];
    const out: [number, number][] = [];
    for (let i = 0; i <= 125; i++) {
      const x = HISTOGRAM.lo + ((HISTOGRAM.hi - HISTOGRAM.lo) * i) / 125;
      out.push([x, biasDensity(law, x)]);
    }
    return out;
  }, [law, lawDone, K]);

  // --- Navigation --------------------------------------------------------------------

  const clampView = (lo: number, hi: number): [number, number] => {
    let width = Math.max(MIN_WIDTH, Math.min(U_MAX - U_MIN, hi - lo));
    width = Number(width.toPrecision(6));
    const centre = Math.max(U_MIN + width / 2, Math.min(U_MAX - width / 2, (lo + hi) / 2));
    return [centre - width / 2, centre + width / 2];
  };
  const zoom = (factor: number) => {
    const centre = cursor ?? (view[0] + view[1]) / 2;
    const width = (view[1] - view[0]) * factor;
    setView(clampView(centre - width / 2, centre + width / 2));
  };
  const pan = (direction: number) => {
    const shift = 0.4 * (view[1] - view[0]) * direction;
    setView(clampView(view[0] + shift, view[1] + shift));
  };

  // --- The sieved truth --------------------------------------------------------------

  const scan = sieve.current?.scan;
  const sieveBest = { value: -Infinity, at: SIEVE_FROM };
  if (scan) {
    for (let c = 0; c < SIEVE_COLUMNS; c++) {
      if (scan.normalised.max[c] > sieveBest.value) {
        sieveBest.value = scan.normalised.max[c];
        sieveBest.at = Math.exp(SIEVE_RANGE[0] + ((c + 0.5) / SIEVE_COLUMNS) * (SIEVE_RANGE[1] - SIEVE_RANGE[0]));
      }
    }
  }
  const sieveRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, SIEVE_RANGE, [-3, 0.6], MARGIN);
      drawAxes(ctx, plot, powerTicks(SIEVE_RANGE[0], SIEVE_RANGE[1]), [-3, -2, -1, 0], {
        xLabel: 'x, on a logarithmic scale',
        fmtX: (v) => `10^${Math.round(v / Math.LN10)}`,
        fmtY: (v) => fixed(v, 0),
      });
      hline(ctx, plot, 0, INK.error);
      hline(ctx, plot, -1, INK.smooth, [5, 4]);
      if (scan) {
        const { min, max } = scan.normalised;
        ctx.save();
        ctx.strokeStyle = INK.prime;
        ctx.lineWidth = Math.max(1, plot.width / SIEVE_COLUMNS);
        for (let c = 0; c < SIEVE_COLUMNS; c++) {
          if (min[c] === Infinity) continue;
          const px = plot.x(SIEVE_RANGE[0] + ((c + 0.5) / SIEVE_COLUMNS) * (SIEVE_RANGE[1] - SIEVE_RANGE[0]));
          ctx.beginPath();
          ctx.moveTo(px, plot.y(Math.max(-3, min[c])));
          ctx.lineTo(px, plot.y(Math.min(0.6, max[c])) - 1);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (waves && K > 0) drawCurve(ctx, plot, curvePoints(sieveCurve), INK.zero, 1.4);
      label(ctx, 'π(x) = li(x)', plot.left + plot.width - 4, plot.y(0) - 9, INK.error, 'right');
      label(ctx, '(π(x) − li(x)) · ln x / √x', plot.left + 4, plot.top + 9, INK.dim);
    },
    [scan?.n, sieveCurve, sieveCurve.first.count, K, waves],
  );

  // --- The formula, out to e¹⁰⁰⁰ ------------------------------------------------------

  const yLow = Number.isFinite(lowest) ? Math.min(-1.2, lowest) - 0.08 : -2.2;
  const yHigh = Number.isFinite(highest) ? Math.max(0, highest) + 0.12 : 0.3;
  const wide = view[1] - view[0] > 8;
  const formulaRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, view, [yLow, yHigh], MARGIN);
      const xTicks = wide ? powerTicks(view[0], view[1]) : niceTicks(view[0], view[1], width < 500 ? 3 : 5);
      const decimals = Math.max(0, Math.min(6, Math.ceil(-Math.log10(view[1] - view[0])) + 1));
      drawAxes(ctx, plot, xTicks, niceTicks(yLow, yHigh, 4), {
        xLabel: wide ? 'x, on a logarithmic scale' : 'u = ln x',
        fmtX: (v) => (wide ? `10^${Math.round(v / Math.LN10)}` : fixed(v, decimals)),
        fmtY: (v) => fixed(v, yHigh - yLow < 0.5 ? 2 : 1),
      });
      // Where li(x) is proved to be ahead.
      const provedTo = Math.min(view[1], NO_CROSSING_BELOW_U);
      if (provedTo > view[0]) {
        ctx.fillStyle = INK.provedSoft;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(plot.x(view[0]), plot.top, plot.x(provedTo) - plot.x(view[0]), plot.height);
        ctx.globalAlpha = 1;
      }
      hline(ctx, plot, 0, INK.error);
      hline(ctx, plot, -1, INK.smooth, [5, 4]);
      vline(ctx, plot, SIEVE_RANGE[1], INK.prime, [2, 3], wide ? undefined : 'sieve ends');
      vline(ctx, plot, NO_CROSSING_BELOW_U, INK.proved, [], '10^19');
      vline(ctx, plot, FIRST_CROSSING_U, INK.open, [6, 4], nearCrossing ? 'Saouter and Demichel 2010' : 'first crossing believed here');
      vline(ctx, plot, BAYS_HUDSON_U, INK.open, [2, 4], nearCrossing && view[1] - view[0] < 0.1 ? 'Bays and Hudson 2000' : undefined);
      if (waves && K > 0) {
        if (undersampled) {
          ctx.fillStyle = INK.zero;
          for (const [u, v] of points) ctx.fillRect(plot.x(u) - 0.75, plot.y(v) - 0.75, 1.5, 1.5);
        } else {
          drawCurve(ctx, plot, points, INK.zero, 1.4);
        }
      }
      if (cursor !== null && cursor >= view[0] && cursor <= view[1]) vline(ctx, plot, cursor, INK.muted, [3, 3]);
      label(ctx, 'π(x) = li(x)', plot.left + plot.width - 4, plot.y(0) - 9, INK.error, 'right');
    },
    [view, curve.first.count, curve.second.count, K, waves, yLow, yHigh, cursor, undersampled],
  );

  // --- How rare ----------------------------------------------------------------------

  const histogramRef = useCanvas(
    (ctx, width, height) => {
      const binWidth = (HISTOGRAM.hi - HISTOGRAM.lo) / HISTOGRAM.bins;
      let top = 2;
      for (const [, p] of densityCurve) top = Math.max(top, p);
      const plot = makePlot(width, height, [HISTOGRAM.lo, HISTOGRAM.hi], [0, top * 1.12], MARGIN);
      drawAxes(ctx, plot, [-2, -1.5, -1, -0.5, 0], niceTicks(0, top, 3), {
        xLabel: 'value of (π(x) − li(x)) · ln x / √x',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 1),
      });
      if (sampler.samples > 0) {
        ctx.fillStyle = INK.computedSoft;
        ctx.strokeStyle = INK.computed;
        ctx.lineWidth = 1;
        for (let b = 0; b < HISTOGRAM.bins; b++) {
          const p = sampler.bins[b] / (sampler.samples * binWidth);
          if (p === 0) continue;
          const x0 = plot.x(HISTOGRAM.lo + b * binWidth);
          const x1 = plot.x(HISTOGRAM.lo + (b + 1) * binWidth);
          const y = Math.max(plot.top, plot.y(p));
          ctx.fillRect(x0, y, x1 - x0 - 1, plot.top + plot.height - y);
          ctx.strokeRect(x0, y, x1 - x0 - 1, plot.top + plot.height - y);
        }
      }
      drawCurve(ctx, plot, densityCurve, INK.smooth, 1.8);
      vline(ctx, plot, 0, INK.error, []);
      label(ctx, 'π(x) ahead →', plot.x(0) + 5, plot.top + 10, INK.error);
    },
    [sampler, sampler.samples, densityCurve],
  );

  const cursorValue = cursor !== null && waves && K > 0 ? piLiFormula(cursor, waves, K) : NaN;

  return (
    <DemoFrame>
      <PanelTitle>What a sieve can see: every x up to ten million</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sieveRef}
          className="h-[210px] w-full"
          role="img"
          aria-label="The difference between the prime-counting function and the logarithmic integral, multiplied by ln x over the square root of x, for x from one hundred to ten million. It stays below zero throughout, wandering around minus one."
        />
      </div>
      <PanelTitle>
        What the zeros say: x up to e<sup>1000</sup>
      </PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={formulaRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`The explicit formula for the same quantity, summed over the first ${K} zeros, for u = ln x from ${fixed(view[0], 3)} to ${fixed(view[1], 3)}. Its highest value in this window is ${fixed(highest, 3)}.`}
          onPointerMove={(e) => {
            const [px] = pointerPos(e);
            const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, view, [0, 1], MARGIN);
            const u = plot.xInv(px);
            setCursor(u >= view[0] && u <= view[1] ? u : null);
          }}
          onPointerLeave={() => setCursor(null)}
        />
      </div>
      <DemoControls>
        {!ready && (
          <Progress fraction={found / 10142} name="Finding zeros">
            finding zeros: {grouped(found)}
          </Progress>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <ActionButton
              key={preset.name}
              primary={preset.view[0] === view[0] && preset.view[1] === view[1]}
              onClick={() => setView(preset.view)}
            >
              <MathText>{preset.label}</MathText>
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => pan(-1)} aria-label="Move the window left">
            ← Left
          </ActionButton>
          <ActionButton onClick={() => pan(1)} aria-label="Move the window right">
            Right →
          </ActionButton>
          <ActionButton onClick={() => zoom(0.25)} disabled={view[1] - view[0] <= MIN_WIDTH * 1.01}>
            Zoom in
          </ActionButton>
          <ActionButton onClick={() => zoom(4)} disabled={view[1] - view[0] >= U_MAX - U_MIN}>
            Zoom out
          </ActionButton>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {cursor !== null && Number.isFinite(cursorValue)
              ? `u = ${fixed(cursor, 4)}: sum = ${fixed(cursorValue, 3)}`
              : `window: u from ${fixed(view[0], 3)} to ${fixed(view[1], 3)}`}
          </span>
        </div>
        <LabeledSlider
          label="Zeros in the sum (all 10,142 below height 10,000 are available)"
          value={logCount}
          displayValue={ready ? `K = ${grouped(K)}` : 'finding zeros'}
          min={1}
          max={LOG_COUNT_MAX}
          step={0.005}
          onValueChange={setLogCount}
          disabled={!ready}
        />
        <OptionGroup
          aria-label="How the sum over zeros is taken"
          value={kernel}
          onValueChange={setKernel}
          options={[
            { value: 'raw', label: 'Sum cut off at K zeros' },
            { value: 'kernel', label: 'Averaged with Lehman’s Gaussian kernel' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={ready ? grouped(K) : '—'} label={K > 0 ? `zeros used, up to height ${fixed(zeros[K - 1], 1)}` : 'zeros used'} />
          <DemoStat
            value={complete ? fixed(highest, 3) : '…'}
            label="highest value of the sum in this window"
            alarming={complete && highest > 0}
          />
          <DemoStat value={complete ? powerOfTen(highestAt) : '…'} label="the x where that happens" />
          <DemoStat
            value={Number.isFinite(sieveBest.value) ? fixed(sieveBest.value, 3) : '…'}
            label={
              Number.isFinite(sieveBest.value)
                ? `closest the sieve came to 0, near x = ${grouped(Number(sieveBest.at.toPrecision(3)))}`
                : 'closest the sieve came to 0'
            }
            tone="amber"
          />
        </div>
        <DemoCallout>
          {!waves
            ? 'Finding the zeros below height 10,000…'
            : nearCrossing
              ? highest > 0
                ? `Here the sum of ${grouped(K)} zeros rises to ${fixed(highest, 3)}, above zero. That is not a discovery: leaving out the zeros above height ${fixed(zeros[K - 1], 0)} changes the sum by more than that, and nothing here bounds the change. Bays and Hudson used a million zeros and Saouter and Demichel 22 million, each with a proved bound on everything left out.`
                : `This is where the first crossing is believed to be, and the sum of ${grouped(K)} zeros climbs to ${fixed(highest, 3)} at u = ${fixed(highestAt, 4)}: far above its usual level near −1, but not a crossing. The proofs that π(x) does get ahead here use millions of zeros (Bays and Hudson a million, Saouter and Demichel 22 million) together with a rigorous bound on the zeros left out. A few thousand zeros in double precision can show where to look and no more.`
              : view[1] <= NO_CROSSING_BELOW_U + 3
                ? `Up to 10^19 it is a theorem that li(x) stays ahead (Büthe). The fuchsia curve is the formula with ${grouped(K)} zeros; in the upper chart it runs through the middle of the amber band the sieve produced, with no input from the primes at all.`
                : `Most of the time the sum sits near −1, and in this window it gets no higher than ${fixed(highest, 3)}. ${undersampled ? 'At this width the waves are far too fast to draw, so each dot is one sample: zoom in to see the curve.' : 'Each wiggle is a zero’s wave.'} Try the two buttons for the region near 1.4 × 10^316.`}
        </DemoCallout>

        <div className="-mx-4 border-t" />
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">How rarely is π(x) ahead?</div>
        <div className="-mx-4" style={{ background: INK.background }}>
          <canvas
            ref={histogramRef}
            className="h-[200px] w-full"
            role="img"
            aria-label={`A histogram of ${sampler.samples} values of the formula at random u between ${SAMPLE_FROM} and ${U_MAX}, against the distribution predicted by Rubinstein and Sarnak. Both are centred near minus one and almost nothing lies above zero.`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={!samplingDone || !waves}
            onClick={() => {
              sampler.target += SAMPLE_BATCH;
              setTick((t) => t + 1);
            }}
          >
            Sample {grouped(SAMPLE_BATCH)} more
          </ActionButton>
          {!samplingDone && waves && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              sampling: {grouped(sampler.samples)} of {grouped(sampler.target)}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(sampler.samples)} label={`values of u sampled between ${SAMPLE_FROM} and ${grouped(U_MAX)}`} />
          <DemoStat value={grouped(sampler.positive)} label="of them with π(x) ahead" alarming={sampler.positive > 0} />
          <DemoStat
            value={Number.isFinite(sampler.highest.value) ? fixed(sampler.highest.value, 3) : '…'}
            label={Number.isFinite(sampler.highest.value) ? `highest sample, at x ≈ ${powerOfTen(sampler.highest.at, 1)}` : 'highest sample'}
          />
          <DemoStat
            value={Number.isFinite(density) ? sig(density, 3) : '…'}
            label={`density computed here from ${grouped(K)} zeros; published: ${sig(RUBINSTEIN_SARNAK_DENSITY, 2)}`}
            tone="teal"
          />
        </div>
        <Legend>
          <Key colour={INK.prime}>sieved: the range of the quantity in each sliver of x</Key>
          <Key colour={INK.zero}>the formula, from zeros found here</Key>
          <Key colour={INK.smooth} dashed>
            −1, the bias; and the predicted distribution
          </Key>
          <Key colour={INK.error}>zero: π(x) = li(x)</Key>
          <Key colour={INK.proved}>
            proved: no crossing below 10<sup>19</sup>
          </Key>
          <Key colour={INK.open} dashed>
            where crossings have been located
          </Key>
          <Key colour={INK.computed}>samples of the formula</Key>
        </Legend>
        <MilestoneList title="Ninety years of looking for the crossing" items={RACE_MILESTONES} />
        <DemoNote>
          The formula is −1 − 2/u − 2 ∑ Re[e<sup>iγu</sup>/ρ · (1 + 1/(ρu))] over the first K zeros ρ = ½ + iγ, with
          u = ln x, plus exponentially small terms; it uses the fact that the zeros are on the line, proved in
          November 2026 (the browser itself only found a sign change of Z for each). With Lehman’s kernel each wave is multiplied by
          exp(−γ²σ²/2), with σ set so that the K-th zero is damped to e<sup>−4.5</sup>: this is the average of the
          true quantity over a window of width σ in u, and it is what the published searches bound rigorously. The
          density is the chance that −1 + ∑ (2/|ρ|) cos(angle) exceeds 0 when the angles are independent and uniform,
          found by Fourier inversion of its characteristic function ∏ J<sub>0</sub>(2t/|ρ|), with a Gaussian standing
          in for the zeros beyond the K-th. That
          the angles behave independently is a conjecture (linear independence of the γ), so the density is conditional on it; the hypothesis itself, which the calculation also needs, is a theorem since November 2026.
          Sampling cannot confirm a density near one in four million: {grouped(SAMPLE_BATCH)} samples would be
          expected to contain none. Everything here is double-precision arithmetic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
