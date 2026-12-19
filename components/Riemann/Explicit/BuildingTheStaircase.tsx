'use client';

import React, { useMemo, useState } from 'react';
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
import { chebyshevPsi, zeroWave } from '@/lib/rh/primes';
import {
  errorAwayFromJumps,
  makeWaveGrid,
  midpointValue,
  psiSmoothTerms,
  stepWaveGrid,
  uniformGrid,
} from '@/lib/rh/explicit-formula';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, drawStaircase, grouped, hairline, useZeros, usePlayClock } from './shared';

/**
 * Chebyshev's staircase ψ(x) and von Mangoldt's explicit formula for it,
 * built up one pair of zeros at a time from zeros this browser found. Below
 * it, the wave the latest zero contributed and the error after each zero.
 */

const MAX_ZEROS = 2000;
const X_LIMIT = 1000;

const WINDOWS = [
  { value: 0, label: '2 – 30', from: 2, to: 30 },
  { value: 1, label: '2 – 50', from: 2, to: 50 },
  { value: 2, label: '2 – 100', from: 2, to: 100 },
  { value: 3, label: '100 – 200', from: 100, to: 200 },
  { value: 4, label: '2 – 1,000', from: 2, to: 1000 },
  { value: 5, label: '900 – 1,000', from: 900, to: 1000 },
];

const MAIN_MARGIN = { left: 46, right: 14, top: 16, bottom: 36 };
const STRIP_MARGIN = { left: 46, right: 14, top: 22, bottom: 30 };

export function BuildingTheStaircase() {
  const { zeros, found, ready } = useZeros(MAX_ZEROS);
  const [windowId, setWindowId] = useState(1);
  const [target, setTarget] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [includeSmall, setIncludeSmall] = useState(true);
  const [cursor, setCursor] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const playClock = usePlayClock(5, 0.35);

  const { from, to } = WINDOWS[windowId];
  const psi = useMemo(() => chebyshevPsi(X_LIMIT), []);

  // The grid for this window, the running sum over it, and the error after each number of zeros.
  const work = useMemo(() => {
    const span = to - from;
    const perUnit = Math.max(2, Math.min(64, 2 * Math.round(700 / span)));
    const xs = uniformGrid(from, to, perUnit);
    const small = new Float64Array(xs.length);
    for (let i = 0; i < xs.length; i++) {
      const terms = psiSmoothTerms(xs[i]);
      small[i] = terms.constant + terms.trivial;
    }
    return { xs, small, grid: makeWaveGrid(xs), errors: new Float64Array(MAX_ZEROS + 1).fill(NaN) };
  }, [from, to]);
  const { xs, small, grid, errors } = work;

  const available = Math.min(found, MAX_ZEROS);
  const goal = Math.min(target, available);
  const K = grid.count;

  const errorNow = (withSmall: boolean) =>
    errorAwayFromJumps(
      xs,
      (i) => xs[i] + (withSmall ? small[i] : 0) + grid.sum[i],
      (x) => midpointValue(psi, x),
    );
  if (Number.isNaN(errors[0])) errors[0] = errorNow(true).max;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      if (playing && grid.count === goal) {
        const next = Math.min(available, playClock(target, true));
        if (next !== target) setTarget(next);
        if (next >= available && ready) setPlaying(false);
      }
      while (grid.count !== goal && performance.now() - start < budgetMs) {
        stepWaveGrid(grid, zeros, goal, 1);
        if (Number.isNaN(errors[grid.count])) errors[grid.count] = errorNow(true).max;
      }
      setTick((t) => t + 1);
    },
    playing || K !== goal,
    { budgetMs: 8 },
  );

  const error = errorNow(includeSmall);
  const gamma = K > 0 ? zeros[K - 1] : NaN;
  const formulaAt = (i: number) => xs[i] + (includeSmall ? small[i] : 0) + grid.sum[i];
  const cursorIndex =
    cursor === null ? -1 : Math.max(0, Math.min(xs.length - 1, Math.round(((cursor - from) / (to - from)) * (xs.length - 1))));
  const cursorX = cursorIndex >= 0 ? xs[cursorIndex] : NaN;

  // --- The staircase and the formula -------------------------------------------------

  const yLow = Math.min(from, psi[from]) - 0.05 * (to - from) - 1.5;
  const yHigh = Math.max(to, psi[to]) + 0.05 * (to - from) + 1.5;

  const mainRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [from, to], [yLow, yHigh], MAIN_MARGIN);
      drawAxes(ctx, plot, niceTicks(from, to, width < 480 ? 4 : 8), niceTicks(yLow, yHigh, 5), {
        xLabel: 'x',
        fmtX: grouped,
        fmtY: grouped,
      });
      // The main term: the straight line x.
      drawCurve(ctx, plot, [[from, from], [to, to]], INK.smooth, 1.2, [5, 4]);
      drawStaircase(ctx, plot, psi, from, to, INK.prime, { width: 2 });
      // Midpoints of the jumps, where the formula is heading.
      if (to - from <= 100) {
        for (let n = Math.max(2, from); n <= to; n++) {
          if (psi[n] !== psi[n - 1]) disc(ctx, plot.x(n), plot.y((psi[n] + psi[n - 1]) / 2), 2.2, INK.prime);
        }
      }
      const pts: [number, number][] = [];
      for (let i = 0; i < xs.length; i++) pts.push([xs[i], formulaAt(i)]);
      drawCurve(ctx, plot, pts, INK.zero, 1.6);
      if (cursorIndex >= 0) {
        hairline(ctx, plot, cursorX, INK.dim);
        disc(ctx, plot.x(cursorX), plot.y(midpointValue(psi, cursorX)), 3.5, INK.prime);
        disc(ctx, plot.x(cursorX), plot.y(formulaAt(cursorIndex)), 3.5, INK.zero);
      }
      label(ctx, `ψ(x) and the formula with ${grouped(K)} ${K === 1 ? 'pair' : 'pairs'} of zeros`, plot.left + 6, plot.top + 10, INK.dim);
    },
    [work, K, includeSmall, cursorIndex, psi],
  );

  const moveCursor = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, [from, to], [yLow, yHigh], MAIN_MARGIN);
    setCursor(Math.max(from, Math.min(to, plot.xInv(px))));
  };

  // --- The wave from the latest zero ---------------------------------------------------

  const waveRef = useCanvas(
    (ctx, width, height) => {
      const g = K > 0 ? gamma : zeros[0] ?? 14.134725;
      const top = (2 * Math.sqrt(to)) / Math.hypot(0.5, g);
      const plot = makePlot(width, height, [from, to], [-1.15 * top, 1.15 * top], STRIP_MARGIN);
      drawAxes(ctx, plot, niceTicks(from, to, width < 480 ? 4 : 6), [-top, 0, top], {
        xLabel: 'x',
        fmtX: grouped,
        fmtY: (v) => (v === 0 ? '0' : sig(v, 2)),
      });
      // The envelope ± 2√x/|ρ|.
      const upper: [number, number][] = [];
      const lower: [number, number][] = [];
      const wave: [number, number][] = [];
      for (let i = 0; i < xs.length; i++) {
        const envelope = (2 * Math.sqrt(xs[i])) / Math.hypot(0.5, g);
        upper.push([xs[i], envelope]);
        lower.push([xs[i], -envelope]);
        wave.push([xs[i], zeroWave(xs[i], g)]);
      }
      drawCurve(ctx, plot, upper, INK.open, 1, [4, 4]);
      drawCurve(ctx, plot, lower, INK.open, 1, [4, 4]);
      drawCurve(ctx, plot, wave, K > 0 ? INK.zero : INK.zeroSoft, 1.5);
      if (cursorIndex >= 0) hairline(ctx, plot, cursorX, INK.dim);
      label(
        ctx,
        K > 0 ? `wave ${grouped(K)}, the last one added: γ = ${fixed(g, 3)}` : `the first wave, not yet added: γ = ${fixed(g, 3)}`,
        plot.left + 2,
        10,
        INK.dim,
      );
    },
    [work, K, gamma, cursorIndex, zeros.length > 0],
  );

  // --- The error after each zero -----------------------------------------------------

  const errorRef = useCanvas(
    (ctx, width, height) => {
      const pts: [number, number][] = [];
      let low = Infinity;
      let high = -Infinity;
      for (let k = 1; k <= MAX_ZEROS; k++) {
        if (Number.isNaN(errors[k])) continue;
        const y = Math.log10(Math.max(errors[k], 1e-6));
        pts.push([Math.log10(k), y]);
        if (y < low) low = y;
        if (y > high) high = y;
      }
      const start = Math.log10(Math.max(errors[0], 1e-6));
      if (!Number.isFinite(low)) low = start - 1;
      high = Math.max(high, start);
      const yRange: [number, number] = [Math.floor(Math.min(low, high - 1) - 0.1), Math.ceil(high + 0.05)];
      const plot = makePlot(width, height, [0, Math.log10(MAX_ZEROS)], yRange, STRIP_MARGIN);
      const yTicks: number[] = [];
      for (let v = yRange[0]; v <= yRange[1]; v++) yTicks.push(v);
      drawAxes(ctx, plot, [0, 1, 2, 3], yTicks, {
        xLabel: 'pairs of zeros K',
        fmtX: (v) => grouped(10 ** v),
        fmtY: (v) => String(Number((10 ** v).toPrecision(1))),
      });
      // With no zeros at all.
      drawCurve(ctx, plot, [[0, start], [Math.log10(MAX_ZEROS), start]], INK.smooth, 1, [5, 4]);
      drawCurve(ctx, plot, pts, INK.error, 1.6);
      if (K > 0) {
        hairline(ctx, plot, Math.log10(K), INK.accent);
        disc(ctx, plot.x(Math.log10(K)), plot.y(Math.log10(Math.max(errors[K], 1e-6))), 3.5, INK.error);
      }
      label(ctx, 'largest error between the jumps, after each zero', plot.left + 2, 10, INK.dim);
    },
    [work, K],
  );

  // --- What is happening, in words -----------------------------------------------------

  const story =
    K === 0
      ? 'With no zeros the formula is the straight line x, lowered by ln 2π. It knows how many primes to expect and nothing about where they are. Press Play, or step in the first zero.'
      : K === 1
        ? `One pair of zeros, at ½ ± ${fixed(gamma, 3)}i, adds one wave. It is periodic in ln x, so its crests spread out as x grows, and already it rises towards 2, 3 and 5.`
        : K < 30
          ? `${K} waves. The curve is beginning to rise at the prime powers and to level off between them. Each new wave is faster and smaller than the last: wave ${K} has amplitude 2√x/|ρ|, about ${sig((2 * Math.sqrt(to)) / Math.hypot(0.5, gamma), 2)} at the right-hand edge.`
          : K < 400
            ? `${grouped(K)} waves, and the steps are recognisable: the curve climbs by ln p at each prime power and runs level in between, passing through the midpoint of every jump. Beside each jump it overshoots and rings. That is the Gibbs phenomenon, the same one a Fourier series shows at a jump.`
            : `${grouped(K)} waves. The staircase is sharp. The overshoot beside each jump has become narrower, not smaller, which is how the Gibbs phenomenon always behaves. In the limit of all the zeros, taken in order of height, the formula is exact: Hans von Mangoldt proved it in 1895. Where every prime is, is written in the zeros.`;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[320px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom sm:h-[400px]"
          role="img"
          aria-label={`Chebyshev’s staircase from ${from} to ${to} and the explicit formula using ${K} pairs of zeros; the largest error between jumps is ${sig(error.max, 2)}`}
          onPointerMove={moveCursor}
          onPointerDown={moveCursor}
          onPointerLeave={() => setCursor(null)}
        />
        <div className="grid sm:grid-cols-2">
          <canvas
            ref={waveRef}
            className="h-[170px] w-full"
            role="img"
            aria-label={`The wave contributed by zero number ${Math.max(K, 1)} across the window`}
          />
          <canvas
            ref={errorRef}
            className="h-[170px] w-full"
            role="img"
            aria-label="The largest error of the formula between jumps, against the number of zeros used, on logarithmic axes"
          />
        </div>
      </div>

      <DemoControls>
        {!ready && (
          <Progress fraction={found / MAX_ZEROS} name="Zeros found so far">
            finding zeros: {grouped(available)} of {grouped(MAX_ZEROS)}
          </Progress>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && target >= available) setTarget(0);
              setPlaying((p) => !p);
            }}
            disabled={available === 0}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setTarget(Math.min(available, K + 1));
            }}
            disabled={K >= available}
          >
            Step: one more zero
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setTarget(0);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={includeSmall} onPressedChange={setIncludeSmall}>
            Include the two small terms
          </ToggleButton>
        </div>

        <LabeledSlider
          label={`Pairs of zeros K (cap ${grouped(MAX_ZEROS)})`}
          value={Math.min(target, MAX_ZEROS)}
          displayValue={`K = ${grouped(K)}${K !== goal ? ` → ${grouped(goal)}` : ''}`}
          min={0}
          max={MAX_ZEROS}
          step={1}
          onValueChange={(value) => {
            setPlaying(false);
            setTarget(value);
          }}
        />

        <div>
          <div className="mb-1 text-xs text-muted-foreground">Window of x</div>
          <OptionGroup options={WINDOWS} value={windowId} onValueChange={setWindowId} aria-label="Window of x" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(K)} label="pairs of zeros in the sum" />
          <DemoStat value={K > 0 ? fixed(gamma, 4) : '—'} label="height γ of the last zero used" />
          <DemoStat
            value={sig(error.max, 3)}
            label={`largest error between jumps${Number.isFinite(error.at) ? `, at x = ${error.at}` : ''}`}
            tone="rose"
          />
          <DemoStat
            value={cursorIndex >= 0 ? `${fixed(formulaAt(cursorIndex), 3)} / ${fixed(midpointValue(psi, cursorX), 3)}` : '—'}
            label={cursorIndex >= 0 ? `formula / ψ at x = ${fixed(cursorX, 2)}` : 'formula / ψ: point at the chart'}
            tone="amber"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(psiSmoothTerms(from).constant, 4)} label="the constant term, −ln 2π" tone="blue" />
          <DemoStat
            value={sig(psiSmoothTerms(Number.isFinite(cursorX) ? cursorX : from).trivial, 3)}
            label={`the trivial zeros’ term, −½ ln(1 − x^(−2)), at x = ${Number.isFinite(cursorX) ? fixed(cursorX, 2) : from}`}
            tone="blue"
          />
        </div>

        <DemoCallout>{story}</DemoCallout>

        <Legend>
          <Key colour={INK.prime}>ψ(x), from a sieve: a jump of ln p at each power of a prime p</Key>
          <Key colour={INK.zero}>the explicit formula with K pairs of zeros</Key>
          <Key colour={INK.smooth} dashed>
            the main term x
          </Key>
          <Key colour={INK.error}>largest error</Key>
          <Key colour={INK.open} dashed>
            ± 2√x/|ρ|, the size of one wave
          </Key>
        </Legend>
        <DemoNote>
          The fuchsia curve is x − ∑ x<sup>ρ</sup>/ρ − ln 2π − ½ ln(1 − x<sup>−2</sup>), with the sum taken over the
          first K zeros above the real axis and their mirror images below, in order of height. The zeros are found by
          this browser, to about ten decimal places, and each one costs two trigonometric evaluations for every point of
          the curve. The error is measured half-way between whole numbers, where ψ has no jump; on the widest
          window the curve is drawn at whole and half numbers only. The amber dots mark the midpoint of each jump.
          Switch off the two small terms to see what they are worth: the curve floats about 1.84 too high.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
