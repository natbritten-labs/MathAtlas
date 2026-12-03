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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  GRID_CELLS,
  betaInterval,
  betaPrior,
  betaUpdate,
  credibleCoverage,
  flatPrior,
  gridInterval,
  gridMean,
  gridPosterior,
  gridProbabilityAbove,
  gridTheta,
  normaliseDensity,
  totalVariation,
} from '@/lib/statistics/bayes';
import { proportionWilsonInterval, type Interval } from '@/lib/statistics/describe';
import { binomial, mulberry32, type Rng } from '@/lib/statistics/random';
import {
  INK,
  SERIES,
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
import { clamp, count, fixed, line, percent, ring, withAlpha } from './shared';

/**
 * Three analysts estimate a proportion θ from the same stream of yes/no
 * observations, starting from three different priors: flat, sceptical
 * (peaked at ½) and one the reader draws. Every posterior is prior ×
 * likelihood on a grid, so any drawn shape works — including one that is
 * exactly zero where the truth lies, which no amount of data can repair.
 */

const HEIGHT = 380;
const DRAW_HEIGHT = 140;
const MARGIN = { left: 52, right: 16, top: 44, bottom: 40 };
const DRAW_MARGIN = { left: 52, right: 16, top: 22, bottom: 10 };
const MAX_N = 5000;
const SCEPTIC = { a: 20, b: 20 };
const COVERAGE_REPS = 1000;
const EXACT_LIMIT = 200;
const STRIP = 28;

const ANALYSTS = [
  { name: 'Open-minded', detail: 'flat prior', colour: SERIES[0] },
  { name: 'Sceptic', detail: 'prior peaked at ½', colour: SERIES[1] },
  { name: 'Yours', detail: 'the prior you draw', colour: SERIES[2] },
] as const;

const FLAT = flatPrior();
const SCEPTICAL = betaPrior(SCEPTIC.a, SCEPTIC.b);

function bump(centre: number, width: number): Float64Array {
  return Float64Array.from({ length: GRID_CELLS }, (_, i) => Math.exp(-(((gridTheta(i) - centre) / width) ** 2)));
}

function twoHumps(): Float64Array {
  const a = bump(0.2, 0.07);
  const b = bump(0.8, 0.07);
  return a.map((v, i) => Math.max(v, 0.8 * b[i]));
}

function ruleOut(truth: number): Float64Array {
  return Float64Array.from({ length: GRID_CELLS }, (_, i) => (Math.abs(gridTheta(i) - truth) < 0.12 ? 0 : 0.6));
}

function points(density: ArrayLike<number>): [number, number][] {
  return Array.from(density, (d, i) => [gridTheta(i), d] as [number, number]);
}

function peak(density: ArrayLike<number>): number {
  let best = 0;
  for (let i = 0; i < density.length; i++) if (density[i] > best) best = density[i];
  return best;
}

interface Coverage {
  rng: Rng;
  n: number;
  theta: number;
  reps: number;
  credible: number;
  wilson: number;
  /** Intervals by count k, worked out the first time each count turns up. */
  cache: Map<number, [Interval, Interval]>;
}

function drawPlot(width: number): Plot {
  return makePlot(width, DRAW_HEIGHT, [0, 1], [0, 1], DRAW_MARGIN);
}

export function PriorsMeetData() {
  const [truth, setTruth] = useState(0.65);
  const [showTruth, setShowTruth] = useState(true);
  const [showPriors, setShowPriors] = useState(true);
  const [seed, setSeed] = useState(1763);
  const [n, setN] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [heights, setHeights] = useState<Float64Array>(() => bump(0.25, 0.1));
  const [checking, setChecking] = useState(false);
  const [, setTick] = useState(0);
  const pending = useRef(0);
  const stroke = useRef<{ cell: number; height: number } | null>(null);
  /** The latest drawn heights, so that two pointer moves inside one frame both land. */
  const latest = useRef(heights);
  const coverage = useRef<Coverage | null>(null);

  // The same underlying random numbers serve every true θ, so moving the truth slider re-reads the same stream.
  const successes = useMemo(() => {
    const rng = mulberry32(seed);
    const running = new Uint16Array(MAX_N + 1);
    for (let i = 0; i < MAX_N; i++) running[i + 1] = running[i] + (rng() < truth ? 1 : 0);
    return running;
  }, [seed, truth]);
  const k = successes[n];

  const drawn = useMemo(() => normaliseDensity(heights), [heights]);
  const empty = useMemo(() => peak(drawn) === 0, [drawn]);
  const priors = useMemo(() => [FLAT, SCEPTICAL, drawn], [drawn]);
  const posteriors = useMemo(() => priors.map((prior) => gridPosterior(prior, k, n)), [priors, k, n]);
  const summaries = useMemo(
    () =>
      posteriors.map((posterior) => ({
        mean: gridMean(posterior),
        interval: gridInterval(posterior),
        above: gridProbabilityAbove(posterior, 0.5),
      })),
    [posteriors],
  );
  const wilson = n > 0 ? proportionWilsonInterval(k, n) : null;
  const disagreement = Math.max(
    totalVariation(posteriors[0], posteriors[1]),
    empty ? 0 : totalVariation(posteriors[0], posteriors[2]),
    empty ? 0 : totalVariation(posteriors[1], posteriors[2]),
  );
  const truthCell = clamp(Math.floor(truth * GRID_CELLS), 0, GRID_CELLS - 1);
  const ruledOut = !empty && drawn[truthCell] === 0;

  const stopCheck = () => {
    coverage.current = null;
    setChecking(false);
  };

  useAnimationLoop((dt) => {
    // slow enough to follow at first, then faster as single observations stop mattering
    pending.current += dt * Math.max(4, n / 4);
    const add = Math.floor(pending.current);
    if (!add) return;
    pending.current -= add;
    const next = Math.min(MAX_N, n + add);
    setN(next);
    if (next >= MAX_N) setPlaying(false);
  }, playing);

  useChunkedLoop(
    () => {
      const c = coverage.current;
      if (!c) return false;
      for (let i = 0; i < 20 && c.reps < COVERAGE_REPS; i++) {
        const got = binomial(c.rng, c.n, c.theta);
        let pair = c.cache.get(got);
        if (!pair) {
          pair = [betaInterval(betaUpdate({ a: 1, b: 1 }, got, c.n)), proportionWilsonInterval(got, c.n)];
          c.cache.set(got, pair);
        }
        if (pair[0].lo <= c.theta && c.theta <= pair[0].hi) c.credible++;
        if (pair[1].lo <= c.theta && c.theta <= pair[1].hi) c.wilson++;
        c.reps++;
      }
      setTick((t) => t + 1);
      return c.reps < COVERAGE_REPS;
    },
    checking,
    { onDone: () => setChecking(false) },
  );

  const canvasRef = useCanvas(
    (ctx, w) => {
      const likelihoodPeak = peak(posteriors[0]);
      const top = 1.15 * Math.max(3, likelihoodPeak, peak(posteriors[1]), Math.min(peak(posteriors[2]), 2 * likelihoodPeak));
      const plot = makePlot(w, HEIGHT, [0, 1], [0, top], MARGIN);
      const bottom = plot.top + plot.height;
      const step = top > 40 ? 20 : top > 16 ? 5 : top > 8 ? 2 : 1;
      const yTicks: number[] = [];
      for (let t = 0; t <= top; t += step) yTicks.push(t);
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], yTicks, {
        xLabel: 'θ, the unknown proportion',
        yLabel: 'probability density',
        fmtX: (v) => (v === 0.5 ? '½' : String(v)),
      });

      // the likelihood, scaled to unit area: what the data alone say
      if (n > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(plot.x(0), bottom);
        for (let i = 0; i < GRID_CELLS; i++) ctx.lineTo(plot.x(gridTheta(i)), Math.max(plot.top, plot.y(posteriors[0][i])));
        ctx.lineTo(plot.x(1), bottom);
        ctx.closePath();
        ctx.fillStyle = INK.dataSoft;
        ctx.fill();
        ctx.restore();
      }

      if (showPriors) {
        priors.forEach((prior, a) => {
          if (a === 2 && empty) return;
          drawCurve(ctx, plot, points(prior), withAlpha(ANALYSTS[a].colour, 0.55), 1.2, [4, 4]);
        });
      }
      posteriors.forEach((posterior, a) => {
        if (a === 2 && empty) return;
        drawCurve(ctx, plot, points(posterior), ANALYSTS[a].colour, 2.4);
      });

      if (showTruth) {
        line(ctx, plot.x(truth), plot.top, plot.x(truth), bottom, INK.truth, 1.5, [6, 5]);
        label(ctx, `true θ = ${fixed(truth, 2)}`, plot.x(truth) + (truth > 0.7 ? -6 : 6), plot.top + 10, INK.truth, truth > 0.7 ? 'right' : 'left');
      }
      if (n > 0) {
        const at = k / n;
        label(ctx, 'likelihood', plot.x(at), Math.max(plot.top + 26, plot.y(likelihoodPeak) + 14), INK.data, 'center');
      }

      // the data so far: the most recent observations, newest on the right
      const shown = Math.min(n, Math.max(4, Math.floor((plot.width - 150) / 11)));
      label(ctx, n === 0 ? 'no data yet' : `${count(k)} yes in ${count(n)}`, plot.left, STRIP - 10, INK.data);
      for (let j = 0; j < shown; j++) {
        const i = n - shown + j;
        const x = plot.left + plot.width - (shown - j) * 11 + 5;
        if (successes[i + 1] > successes[i]) disc(ctx, x, STRIP - 10, 3.6, INK.data);
        else ring(ctx, x, STRIP - 10, 3.2, INK.data, 1.2);
      }
    },
    [posteriors, priors, empty, showPriors, showTruth, truth, n, k, successes],
  );

  const drawRef = useCanvas(
    (ctx, w) => {
      const plot = drawPlot(w);
      const bottom = plot.top + plot.height;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      ctx.beginPath();
      ctx.moveTo(plot.x(0), bottom);
      for (let i = 0; i < GRID_CELLS; i++) ctx.lineTo(plot.x(gridTheta(i)), plot.y(heights[i]));
      ctx.lineTo(plot.x(1), bottom);
      ctx.closePath();
      ctx.fillStyle = withAlpha(SERIES[2], 0.28);
      ctx.fill();
      drawCurve(ctx, plot, points(heights), SERIES[2], 2);
      // stretches the prior rules out completely
      ctx.fillStyle = INK.bad;
      for (let i = 0; i < GRID_CELLS; i++) {
        if (heights[i] === 0) ctx.fillRect(plot.x(i / GRID_CELLS), bottom - 2, plot.width / GRID_CELLS + 0.5, 3);
      }
      if (showTruth) line(ctx, plot.x(truth), plot.top, plot.x(truth), bottom, INK.truth, 1.5, [6, 5]);
      label(ctx, 'Draw the third analyst’s prior here', plot.left, 11, SERIES[2]);
      if (w > 520) label(ctx, 'rose baseline: ruled out completely', plot.left + plot.width, 11, INK.bad, 'right');
    },
    [heights, showTruth, truth],
  );

  // --- drawing the prior ------------------------------------------------------

  const redraw = (next: Float64Array) => {
    latest.current = next;
    setHeights(next);
  };

  const paint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const plot = drawPlot(e.currentTarget.clientWidth);
    const cell = clamp(Math.floor(plot.xInv(px) * GRID_CELLS), 0, GRID_CELLS - 1);
    const raw = clamp((plot.top + plot.height - py) / plot.height, 0, 1);
    const height = raw < 0.06 ? 0 : raw;
    const from = stroke.current ?? { cell, height };
    const next = latest.current.slice();
    const lo = Math.min(from.cell, cell);
    const hi = Math.max(from.cell, cell);
    // a fingertip is wider than one cell of the grid: paint a short run either side
    for (let i = Math.max(0, lo - 2); i <= Math.min(GRID_CELLS - 1, hi + 2); i++) {
      const t = hi === lo ? 1 : clamp((i - from.cell) / (cell - from.cell), 0, 1);
      next[i] = from.height + t * (height - from.height);
    }
    stroke.current = { cell, height };
    redraw(next);
  };

  const cov = coverage.current;
  const covN = cov ? cov.n : 0;
  const covTheta = cov ? cov.theta : 0;
  const exact = useMemo(
    () => (covN > 0 && covN <= EXACT_LIMIT ? credibleCoverage(covN, covTheta) : null),
    [covN, covTheta],
  );
  const aboves = summaries.filter((_, a) => !(a === 2 && empty)).map((s) => s.above);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        aria-label="Three posterior distributions for a proportion, one for each analyst’s prior, with the likelihood of the data shaded behind them"
      />
      <canvas
        ref={drawRef}
        className="block w-full cursor-crosshair touch-none border-t"
        style={{ height: DRAW_HEIGHT }}
        aria-label="Drawing area for the third analyst’s prior: drag to set its height at each value of the proportion"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          stroke.current = null;
          paint(e);
        }}
        onPointerMove={(e) => {
          if (stroke.current) paint(e);
        }}
        onPointerUp={() => (stroke.current = null)}
        onPointerCancel={() => (stroke.current = null)}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Third prior</span>
          <ActionButton onClick={() => redraw(bump(0.25, 0.1))}>Expects a low θ</ActionButton>
          <ActionButton onClick={() => redraw(twoHumps())}>Two humps</ActionButton>
          <ActionButton onClick={() => redraw(ruleOut(truth))} tone="rose">
            Rule out the truth
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Data</span>
          <ActionButton onClick={() => setN(Math.min(MAX_N, n + 1))} disabled={playing || n >= MAX_N}>
            Step: one observation
          </ActionButton>
          <ActionButton
            primary
            onClick={() => {
              pending.current = 0;
              setPlaying(!playing);
            }}
            disabled={n >= MAX_N}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setN(Math.min(MAX_N, n + 100))} disabled={playing || n >= MAX_N}>
            +100
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setN(0);
            }}
            disabled={n === 0}
          >
            Reset to no data
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              stopCheck();
            }}
          >
            New sample
          </ActionButton>
          <ToggleButton pressed={showTruth} onPressedChange={setShowTruth}>
            Show the truth
          </ToggleButton>
          <ToggleButton pressed={showPriors} onPressedChange={setShowPriors}>
            Show the priors
          </ToggleButton>
        </div>
        <LabeledSlider
          label="True θ (the analysts never see this)"
          value={truth}
          displayValue={fixed(truth, 2)}
          min={0.05}
          max={0.95}
          step={0.01}
          onValueChange={(v) => {
            setTruth(v);
            stopCheck();
          }}
        />

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-max border-collapse text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">After {count(n)} observations</th>
                <th className="px-3 py-2 text-right font-medium">Estimate of θ</th>
                <th className="px-3 py-2 text-right font-medium">95% interval</th>
                <th className="px-3 py-2 text-right font-medium">P(θ &gt; ½)</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {ANALYSTS.map((analyst, a) => {
                const s = summaries[a];
                const none = a === 2 && empty;
                return (
                  <tr key={analyst.name} className="border-b">
                    <th className="px-3 py-2 text-left font-sans font-medium text-foreground">
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: analyst.colour }} />
                      {analyst.name} <span className="font-normal text-muted-foreground">({analyst.detail})</span>
                    </th>
                    <td className="px-3 py-2 text-right">{none ? '—' : fixed(s.mean, 3)}</td>
                    <td className="px-3 py-2 text-right">{none ? '—' : `${fixed(s.interval.lo, 3)} to ${fixed(s.interval.hi, 3)}`}</td>
                    <td className="px-3 py-2 text-right">{none ? '—' : percent(s.above)}</td>
                  </tr>
                );
              })}
              <tr>
                <th className="px-3 py-2 text-left font-sans font-medium text-foreground">
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: INK.estimate }} />
                  Frequentist <span className="font-normal text-muted-foreground">(p̂ and the Wilson interval)</span>
                </th>
                <td className="px-3 py-2 text-right">{wilson ? fixed(k / n, 3) : '—'}</td>
                <td className="px-3 py-2 text-right">{wilson ? `${fixed(wilson.lo, 3)} to ${fixed(wilson.hi, 3)}` : '—'}</td>
                <td className="px-3 py-2 text-right font-sans text-xs text-muted-foreground">not a question it answers</td>
              </tr>
            </tbody>
          </table>
        </div>
        <DemoNote>
          What each interval claims. Credible interval: given this prior and these data, θ lies inside with probability
          95%. Confidence interval: the recipe that produced it catches the true θ in 95% of repeated datasets, and
          says nothing about the probability for this one.
        </DemoNote>

        <DemoCallout tone={ruledOut ? 'rose' : disagreement < 0.15 ? 'emerald' : undefined}>
          {empty ? (
            <>The third prior is zero everywhere, which is no belief at all. Draw a shape in the lower panel.</>
          ) : ruledOut ? (
            <>
              <strong>Cromwell’s rule.</strong> Your prior gives the true value {fixed(truth, 2)} a probability of
              exactly zero, and zero times any likelihood is zero. After {count(n)} observations the posterior is
              pressed against the edge of what the prior allowed, at about {fixed(summaries[2].mean, 2)}, and more
              data will only press it harder. The other two analysts are free to follow the data.
            </>
          ) : n === 0 ? (
            <>
              No data yet, so each posterior is just its prior. The three analysts put the chance that θ exceeds ½ at{' '}
              {aboves.map((p) => percent(p, 0)).join(', ')}. Press Step or Play.
            </>
          ) : disagreement < 0.15 ? (
            <>
              After {count(n)} observations the three posteriors sit almost on top of one another and on top of the
              teal likelihood: the data have swamped the priors. No two analysts now differ by more than{' '}
              {percent(disagreement, 0)} in the probability they give to any range of θ.
            </>
          ) : (
            <>
              With {count(n)} observations the priors still matter. The analysts give θ &gt; ½ probabilities of{' '}
              {aboves.map((p) => percent(p, 0)).join(', ')}, and there is a range of θ to which two of them give
              probabilities {percent(disagreement, 0)} apart. Keep the data coming.
            </>
          )}
        </DemoCallout>

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            onClick={() => {
              coverage.current = { rng: mulberry32(seed + 9001), n, theta: truth, reps: 0, credible: 0, wilson: 0, cache: new Map() };
              setChecking(true);
            }}
            disabled={checking || n === 0}
          >
            {checking && cov
              ? `Running… ${count(cov.reps)} of ${count(COVERAGE_REPS)}`
              : `Run it ${count(COVERAGE_REPS)} times: fresh datasets of ${count(Math.max(n, 1))}`}
          </ActionButton>
        </div>
        {cov && cov.reps > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={count(cov.reps)} label={`datasets of ${count(cov.n)} observations at θ = ${fixed(cov.theta, 2)}`} />
              <DemoStat value={percent(cov.credible / cov.reps)} label="flat-prior credible intervals that contained θ" tone="emerald" />
              <DemoStat value={percent(cov.wilson / cov.reps)} label="Wilson confidence intervals that contained θ" tone="amber" />
              <DemoStat
                value={exact === null ? '—' : percent(exact)}
                label={exact === null ? `exact coverage (worked out only up to n = ${EXACT_LIMIT})` : 'exact coverage of the credible interval, summed over the binomial'}
              />
            </div>
            <DemoNote>
              The open-minded analyst’s credible interval was never designed to have this property, yet judged as a
              frequentist procedure it covers the truth about as often as the Wilson interval does. The two schools
              often give nearly the same numbers and mean different things by them. Because a count can take only
              whole values, exact coverage wobbles a little around 95% as n and θ change.
            </DemoNote>
          </>
        )}

        <DemoNote>
          Simulated yes/no observations with the true θ you set. Solid curves: each analyst’s posterior, in the colours
          of the table. Dashed curves in the same colours: their priors. Teal shading: the likelihood of the data,
          scaled to the same area; the open-minded posterior is exactly its outline. Teal discs along the top: the
          latest observations, filled for yes and hollow for no. White dashed line: the truth. The sceptic’s prior is
          Beta({SCEPTIC.a}, {SCEPTIC.b}), worth {SCEPTIC.a + SCEPTIC.b} imagined earlier observations split evenly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
