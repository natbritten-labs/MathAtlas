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
  binomialVariance,
  empiricalBayes,
  jamesSteinShrinkage,
  judgeSeason,
  oracleShrinkage,
  shrink,
  simulateSeason,
  totalSquaredError,
} from '@/lib/statistics/bayes';
import { mean } from '@/lib/statistics/describe';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  INK,
  SERIES,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useCanvas,
  useChunkedLoop,
  type Plot,
} from '../shared/canvas';
import { average, clamp, count, fixed, line, percent, ring, withAlpha } from './shared';

/**
 * Simulated batting averages after a few dozen at-bats. Top row: what each
 * player has hit so far. Middle row: the estimate of his ability, pulled a
 * chosen fraction of the way towards the grand mean. Bottom row: the truth.
 * The second chart is the total squared error as a function of that
 * fraction, with the James–Stein choice marked.
 */

const HEIGHT = 340;
const CURVE_HEIGHT = 210;
const ROWS = { observed: 78, estimate: 176, truth: 274 };
const MARGIN = { left: 16, right: 16, top: 16, bottom: 34 };
const CURVE_MARGIN = { left: 60, right: 16, top: 26, bottom: 40 };
const SEASONS = 2000;
const GRID = Array.from({ length: 21 }, (_, i) => i / 20);
const STAR = SERIES[3];
const STEIN = SERIES[2];

interface Run {
  rng: Rng;
  reps: number;
  wins: number;
  raw: number;
  stein: number;
  pooled: number;
  bestHurt: number;
  /** Total squared error at each shrinkage in GRID, summed over seasons. */
  curve: Float64Array;
}

function curvePlot(width: number, top: number): Plot {
  return makePlot(width, CURVE_HEIGHT, [0, 1], [0, top], CURVE_MARGIN);
}

function squared(x: number): string {
  return fixed(x, x < 0.01 ? 4 : 3);
}

export function SteinsParadox() {
  const [players, setPlayers] = useState(20);
  const [atBats, setAtBats] = useState(45);
  const [spread, setSpread] = useState(0.045);
  const [seed, setSeed] = useState(1970);
  /** The shrinkage set by hand; null follows the James–Stein value. */
  const [manual, setManual] = useState<number | null>(null);
  const [showTruth, setShowTruth] = useState(true);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const run = useRef<Run | null>(null);
  const dragging = useRef(false);

  const season = useMemo(() => simulateSeason(mulberry32(seed), players, atBats, spread), [seed, players, atBats, spread]);
  const { observed, truth } = season;
  const centre = mean(observed);
  const noise = binomialVariance(centre, atBats);
  const stein = jamesSteinShrinkage(observed, noise);
  const bayes = empiricalBayes(observed, noise);
  const s = manual ?? stein;
  const estimates = useMemo(() => shrink(observed, s, centre), [observed, s, centre]);
  const best = truth.indexOf(Math.max(...truth));
  const oracle = clamp(oracleShrinkage(observed, truth), 0, 1);
  const errorAt = (fraction: number) => totalSquaredError(shrink(observed, fraction, centre), truth);
  const rawError = errorAt(0);
  const steinError = errorAt(stein);
  const pooledError = errorAt(1);
  const currentError = errorAt(s);
  const seasonCurve = useMemo(
    () => GRID.map((g) => totalSquaredError(shrink(observed, g, centre), truth)),
    [observed, truth, centre],
  );

  const clearRun = () => {
    run.current = null;
    setRunning(false);
  };
  const change = (apply: () => void) => {
    apply();
    clearRun();
  };

  useChunkedLoop(
    (budgetMs) => {
      const r = run.current;
      if (!r) return false;
      const start = performance.now();
      let done = 0;
      while (r.reps < SEASONS && done < 40 && performance.now() - start < budgetMs) {
        const one = simulateSeason(r.rng, players, atBats, spread);
        const verdict = judgeSeason(one);
        if (verdict.steinError < verdict.rawError) r.wins++;
        if (verdict.bestStein > verdict.bestRaw) r.bestHurt++;
        r.raw += verdict.rawError;
        r.stein += verdict.steinError;
        r.pooled += verdict.pooledError;
        const middle = mean(one.observed);
        GRID.forEach((g, i) => (r.curve[i] += totalSquaredError(shrink(one.observed, g, middle), one.truth)));
        r.reps++;
        done++;
      }
      setTick((t) => t + 1);
      return r.reps < SEASONS;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const done = run.current;
  const averageCurve = done && done.reps > 0 ? Array.from(done.curve, (v) => v / done.reps) : null;
  const plotted = [...(showTruth ? seasonCurve : []), ...(averageCurve ?? [])];
  const curveTop = plotted.length ? 1.15 * Math.max(1e-4, ...plotted) : 1;

  // --- the three rows ---------------------------------------------------------

  const lo = Math.floor((Math.min(0.17, ...observed, ...truth) - 0.02) * 20) / 20;
  const hi = Math.ceil((Math.max(0.37, ...observed, ...truth) + 0.02) * 20) / 20;

  const canvasRef = useCanvas(
    (ctx, w) => {
      const plot = makePlot(w, HEIGHT, [lo, hi], [0, 1], MARGIN);
      const right = plot.left + plot.width;
      const narrow = w < 520;
      const ticks: number[] = [];
      const gap = hi - lo > 0.45 ? 0.1 : 0.05;
      for (let t = Math.ceil(lo / gap - 1e-9) * gap; t <= hi + 1e-9; t += gap) ticks.push(Math.round(t * 100) / 100);

      for (const y of [ROWS.observed, ROWS.estimate, ROWS.truth]) line(ctx, plot.left, y, right, y, INK.axis, 1);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = INK.dim;
      for (const t of ticks) {
        for (const y of [ROWS.observed, ROWS.estimate, ROWS.truth]) line(ctx, plot.x(t), y - 3, plot.x(t), y + 3, INK.axis, 1);
        ctx.fillText(average(t), plot.x(t), ROWS.truth + 22);
      }

      // the grand mean: where complete pooling puts everybody
      const cx = plot.x(centre);
      line(ctx, cx, ROWS.observed - 30, cx, ROWS.truth - 14, INK.estimate, 1.2, [5, 4]);

      const order = observed.map((_, i) => i).sort((i, j) => (i === best ? 1 : j === best ? -1 : 0));
      for (const i of order) {
        const star = showTruth && i === best;
        const x0 = plot.x(observed[i]);
        const x1 = plot.x(estimates[i]);
        line(ctx, x0, ROWS.observed, x1, ROWS.estimate, star ? STAR : withAlpha(INK.estimate, 0.45), star ? 2.2 : 1.1);
        if (showTruth) {
          line(ctx, x1, ROWS.estimate, plot.x(truth[i]), ROWS.truth, star ? STAR : 'rgba(226, 232, 240, 0.32)', star ? 2.2 : 1.1);
        }
      }
      for (const i of order) {
        const star = showTruth && i === best;
        disc(ctx, plot.x(observed[i]), ROWS.observed, star ? 5.5 : 4.5, star ? STAR : INK.data);
        ring(ctx, plot.x(observed[i]), ROWS.observed, star ? 5.5 : 4.5, INK.background, 1);
        disc(ctx, plot.x(estimates[i]), ROWS.estimate, star ? 5.5 : 4.5, star ? STAR : INK.estimate);
        ring(ctx, plot.x(estimates[i]), ROWS.estimate, star ? 5.5 : 4.5, INK.background, 1);
        if (showTruth) ring(ctx, plot.x(truth[i]), ROWS.truth, star ? 5.5 : 4.5, star ? STAR : INK.truth, star ? 2.4 : 1.6);
      }

      label(ctx, narrow ? `Averages after ${atBats} at-bats` : `Each player’s average after ${atBats} at-bats`, plot.left, ROWS.observed - 40, INK.data);
      label(ctx, `Estimates: pulled ${percent(s, 0)} of the way to the grand mean`, plot.left, ROWS.estimate - 26, INK.estimate);
      label(ctx, showTruth ? 'True abilities' : 'True abilities: hidden', plot.left, ROWS.truth - 22, INK.truth);
      label(ctx, `grand mean ${average(centre)}`, cx + (centre > (lo + hi) / 2 ? -6 : 6), ROWS.observed - 22, INK.estimate, centre > (lo + hi) / 2 ? 'right' : 'left');
      if (showTruth && !narrow) label(ctx, 'pink: the best true hitter', right, ROWS.truth - 22, STAR, 'right');
    },
    [observed, truth, estimates, centre, best, showTruth, s, atBats, lo, hi],
  );

  // --- total squared error against the amount of shrinkage -----------------------

  const curveRef = useCanvas(
    (ctx, w) => {
      const plot = curvePlot(w, curveTop);
      const bottom = plot.top + plot.height;
      const yStep = Math.pow(10, Math.floor(Math.log10(curveTop)));
      const stepBy = curveTop / yStep > 5 ? 2 * yStep : curveTop / yStep > 2 ? yStep : yStep / 2;
      const yTicks: number[] = [];
      for (let t = 0; t <= curveTop; t += stepBy) yTicks.push(t);
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], yTicks, {
        xLabel: w < 620 ? 'shrinkage towards the grand mean' : 'shrinkage: 0% = each player’s own average, 100% = everyone at the grand mean',
        yLabel: 'total squared error',
        fmtX: (v) => percent(v, 0),
        fmtY: (v) => fixed(v, stepBy < 0.001 ? 4 : stepBy < 0.01 ? 3 : 2),
      });
      line(ctx, plot.x(stein), plot.top, plot.x(stein), bottom, STEIN, 1.6, [5, 4]);
      label(ctx, 'James–Stein', plot.x(stein) + (stein > 0.6 ? -6 : 6), plot.top - 12, STEIN, stein > 0.6 ? 'right' : 'left');
      if (averageCurve) {
        drawCurve(ctx, plot, GRID.map((g, i) => [g, averageCurve[i]] as [number, number]), INK.truth, 1.6, [6, 4]);
      }
      if (showTruth) {
        drawCurve(ctx, plot, GRID.map((g, i) => [g, seasonCurve[i]] as [number, number]), INK.estimate, 2.4);
        ring(ctx, plot.x(oracle), plot.y(errorAt(oracle)), 6, INK.good, 2);
        disc(ctx, plot.x(s), plot.y(currentError), 5, INK.estimate);
        ring(ctx, plot.x(s), plot.y(currentError), 5, INK.background, 1.5);
      } else {
        line(ctx, plot.x(s), plot.top, plot.x(s), bottom, INK.estimate, 2);
        if (!averageCurve) label(ctx, 'show the truth to see the errors', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
      }
    },
    [seasonCurve, averageCurve, curveTop, stein, s, oracle, currentError, showTruth, done?.reps],
  );

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = curvePlot(e.currentTarget.clientWidth, curveTop);
    setManual(clamp(Math.round(plot.xInv(px) * 100) / 100, 0, 1));
  };

  const gain = rawError > 0 ? 1 - steinError / rawError : 0;
  const bestRaw = (observed[best] - truth[best]) ** 2;
  const bestNow = (estimates[best] - truth[best]) ** 2;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        aria-label="Three number lines of batting averages: each player’s observed average, the shrunken estimate, and the true ability, joined by line segments"
      />
      <canvas
        ref={curveRef}
        className="block w-full cursor-ew-resize touch-none border-t"
        style={{ height: CURVE_HEIGHT }}
        aria-label="Total squared error of the estimates against the amount of shrinkage; drag to set the shrinkage"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          setFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromPointer(e);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      <DemoControls>
        <LabeledSlider
          label="Shrinkage towards the grand mean"
          value={Math.round(s * 100)}
          displayValue={`${percent(s, 0)}${manual === null ? ' (James–Stein)' : ''}`}
          min={0}
          max={100}
          tone="amber"
          onValueChange={(v) => setManual(v / 100)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setManual(null)} disabled={manual === null} tone="violet">
            Set to James–Stein
          </ActionButton>
          <ActionButton primary onClick={() => setSeed(seed + 1)}>
            New season
          </ActionButton>
          <ToggleButton pressed={showTruth} onPressedChange={setShowTruth}>
            Show the truth
          </ToggleButton>
          <ActionButton
            onClick={() => {
              run.current = { rng: mulberry32(seed + 5000), reps: 0, wins: 0, raw: 0, stein: 0, pooled: 0, bestHurt: 0, curve: new Float64Array(GRID.length) };
              setRunning(true);
            }}
            disabled={running}
          >
            {running && done ? `Playing seasons… ${count(done.reps)} of ${count(SEASONS)}` : `Run ${count(SEASONS)} seasons`}
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Players" value={players} min={2} max={50} onValueChange={(v) => change(() => setPlayers(v))} />
          <LabeledSlider label="At-bats per player" value={atBats} min={10} max={500} step={5} onValueChange={(v) => change(() => setAtBats(v))} />
          <LabeledSlider
            label="Spread of true abilities (standard deviation)"
            value={spread}
            displayValue={average(spread)}
            min={0}
            max={0.08}
            step={0.005}
            onValueChange={(v) => change(() => setSpread(v))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={showTruth ? squared(rawError) : '—'} label="squared error, own averages (no pooling)" tone="teal" />
          <DemoStat value={showTruth ? squared(currentError) : '—'} label={`squared error at ${percent(s, 0)} shrinkage`} tone="amber" />
          <DemoStat value={showTruth ? squared(steinError) : '—'} label={`squared error, James–Stein (${percent(stein, 0)} shrinkage)`} tone="violet" />
          <DemoStat value={showTruth ? squared(pooledError) : '—'} label="squared error, everyone at the grand mean" />
          <DemoStat value={showTruth ? percent(oracle, 0) : '—'} label="best shrinkage for this season, knowing the truth" tone="emerald" />
          <DemoStat
            value={average(bayes.spread)}
            label={`spread of abilities estimated from the averages alone${showTruth ? `; truly ${average(spread)}` : ''}`}
            tone="amber"
          />
        </div>

        <DemoCallout tone={players < 4 ? 'rose' : undefined}>
          {players < 4 ? (
            <>
              With {players} players the James–Stein fraction is zero. Stein’s theorem needs three or more means when
              they are pulled towards a fixed point; pulling towards a grand mean that is itself estimated from the
              same players uses one up, so here the guarantee starts at four.
            </>
          ) : !showTruth ? (
            <>
              James–Stein chooses {percent(stein, 0)} shrinkage from the averages alone: it compares how widely they
              are scattered with how much scatter {atBats} at-bats would produce by luck. Show the truth to see how the
              choice did.
            </>
          ) : (
            <>
              This season James–Stein pulls every average {percent(stein, 0)} of the way to the grand mean, and the
              total squared error {gain >= 0 ? `falls by ${percent(gain, 0)}` : `rises by ${percent(-gain, 0)}`}, from{' '}
              {squared(rawError)} to {squared(steinError)}. The best true hitter (truly {average(truth[best])}) has hit{' '}
              {average(observed[best])}; at the current setting his estimate is {average(estimates[best])}, which is{' '}
              {bestNow > bestRaw ? 'further from' : 'closer to'} the truth than his own average. Shrinkage promises a
              smaller total, not a better estimate for each player.
            </>
          )}
        </DemoCallout>

        {done && done.reps > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <DemoStat
                value={percent(done.wins / done.reps)}
                label={`of ${count(done.reps)} seasons in which James–Stein had the smaller total error`}
                tone="emerald"
              />
              <DemoStat
                value={`${squared(done.raw / done.reps)} → ${squared(done.stein / done.reps)}`}
                label="average total squared error: own averages → James–Stein"
                tone="violet"
              />
              <DemoStat value={percent(1 - done.stein / done.raw, 0)} label="of the squared error removed, on average" tone="violet" />
              <DemoStat
                value={percent(done.bestHurt / done.reps)}
                label="of seasons in which shrinkage made the best true hitter’s estimate worse"
                alarming={done.bestHurt / done.reps > 0.5}
              />
            </div>
            <DemoNote>
              The white dashed curve is the total squared error averaged over these seasons. Its lowest point is the
              best fixed amount of shrinkage for this league; James–Stein has to guess it afresh each season from{' '}
              {players} averages, and still comes close. Everyone at the grand mean averaged{' '}
              {squared(done.pooled / done.reps)}.
            </DemoNote>
          </>
        )}

        <DemoNote>
          Simulated players, not real ones: true abilities are drawn from a normal distribution around .265 with the
          spread you set, and each player’s hits are binomial. Teal: averages so far. Amber: the estimates and their
          error curve. White rings: the truth, which a real analyst never sees. Pink: the player with the highest true ability. Violet: the James–Stein amount, (k −
          3) × (variance of one average) ÷ (sum of squared distances of the k averages from their mean), capped at
          100%, with the binomial variance at the grand mean plugged in. Emerald ring: the shrinkage that would have
          been best this season. Drag on the lower chart, or use the slider, to set the shrinkage yourself.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
