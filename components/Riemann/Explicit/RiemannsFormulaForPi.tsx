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
import { primeCounts } from '@/lib/rh/primes';
import {
  errorAwayFromJumps,
  makePiGrid,
  midpointValue,
  mobiusTerms,
  riemannPiSmooth,
  stepPiGrid,
  uniformGrid,
  zeroTermAmplitude,
} from '@/lib/rh/explicit-formula';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, drawStaircase, grouped, hairline, useZeros, usePlayClock } from './shared';

/**
 * The formula of Riemann's 1859 paper for the prime-counting function itself:
 * π(x) = Σ μ(n)/n · J(x^(1/n)) with J(x) = li(x) − Σ li(x^ρ) − ln 2 + ∫…,
 * stacked up ingredient by ingredient and zero by zero against the true
 * staircase, with a table of values and the zero terms on their own below.
 */

const MAX_ZEROS = 500;
const X_LIMIT = 1000;
/** Riemann's R(x), as in The Prime Staircase. */
const R_COLOUR = SERIES[6];

const WINDOWS = [
  { value: 0, label: '2 – 50', from: 2, to: 50 },
  { value: 1, label: '2 – 100', from: 2, to: 100 },
  { value: 2, label: '100 – 200', from: 100, to: 200 },
  { value: 3, label: '2 – 1,000', from: 2, to: 1000 },
  { value: 4, label: '900 – 1,000', from: 900, to: 1000 },
];

const TABLE_X = [20, 50, 100, 500, 1000];

const MAIN_MARGIN = { left: 46, right: 14, top: 16, bottom: 36 };
const STRIP_MARGIN = { left: 46, right: 14, top: 22, bottom: 30 };

export function RiemannsFormulaForPi() {
  const { zeros, found, ready } = useZeros(MAX_ZEROS);
  const [windowId, setWindowId] = useState(1);
  const [target, setTarget] = useState(40);
  const [playing, setPlaying] = useState(false);
  const [useCorrection, setUseCorrection] = useState(true);
  const [useZeroTerms, setUseZeroTerms] = useState(true);
  const [useSmall, setUseSmall] = useState(true);
  const [cursor, setCursor] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const playClock = usePlayClock(4, 0.4);

  const { from, to } = WINDOWS[windowId];
  const counts = useMemo(() => primeCounts(X_LIMIT), []);

  // The grid for this window with the smooth ingredients at every point, and the running sum over zeros.
  const work = useMemo(() => {
    const span = to - from;
    const perUnit = Math.max(2, Math.min(12, 2 * Math.round(300 / span)));
    const xs = uniformGrid(from, to, perUnit);
    const liPart = new Float64Array(xs.length);
    const correction = new Float64Array(xs.length);
    const small = new Float64Array(xs.length);
    for (let i = 0; i < xs.length; i++) {
      const smooth = riemannPiSmooth(xs[i]);
      liPart[i] = smooth.li;
      correction[i] = smooth.correction;
      small[i] = smooth.small;
    }
    return { xs, liPart, correction, small, grid: makePiGrid(xs) };
  }, [from, to]);
  const { xs, liPart, correction, small, grid } = work;

  // The table's own five points, carried along with the same number of zeros.
  const table = useMemo(() => ({ smooth: TABLE_X.map((x) => riemannPiSmooth(x)), grid: makePiGrid(TABLE_X) }), []);

  const available = Math.min(found, MAX_ZEROS);
  const goal = Math.min(target, available);
  const K = grid.count;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      if (playing && grid.count === goal) {
        const next = Math.min(available, playClock(target, true));
        if (next !== target) setTarget(next);
        if (next >= available && ready) setPlaying(false);
      }
      while (grid.count !== goal && performance.now() - start < budgetMs) stepPiGrid(grid, zeros, goal, 1);
      stepPiGrid(table.grid, zeros, grid.count);
      setTick((t) => t + 1);
    },
    playing || K !== goal || table.grid.count !== K,
    { budgetMs: 8 },
  );

  const formulaAt = (i: number) =>
    liPart[i] + (useCorrection ? correction[i] : 0) + (useZeroTerms ? grid.sum[i] : 0) + (useSmall ? small[i] : 0);
  const error = errorAwayFromJumps(xs, formulaAt, (x) => midpointValue(counts, x));
  const gamma = K > 0 ? zeros[K - 1] : NaN;
  const cursorIndex =
    cursor === null ? -1 : Math.max(0, Math.min(xs.length - 1, Math.round(((cursor - from) / (to - from)) * (xs.length - 1))));
  const cursorX = cursorIndex >= 0 ? xs[cursorIndex] : NaN;
  const everything = useCorrection && useZeroTerms && useSmall;

  // --- The staircase and the formula -------------------------------------------------

  const yLow = counts[from] - 0.06 * (counts[to] - counts[from]) - 1;
  const yHigh = counts[to] + 0.06 * (counts[to] - counts[from]) + 1.5;

  const mainRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [from, to], [yLow, yHigh], MAIN_MARGIN);
      drawAxes(ctx, plot, niceTicks(from, to, width < 480 ? 4 : 8), niceTicks(yLow, yHigh, 5), {
        xLabel: 'x',
        fmtX: grouped,
        fmtY: grouped,
      });
      const liCurve: [number, number][] = [];
      const rCurve: [number, number][] = [];
      const formula: [number, number][] = [];
      for (let i = 0; i < xs.length; i++) {
        liCurve.push([xs[i], liPart[i]]);
        rCurve.push([xs[i], liPart[i] + correction[i]]);
        formula.push([xs[i], formulaAt(i)]);
      }
      drawCurve(ctx, plot, liCurve, INK.smooth, 1.2, [5, 4]);
      drawCurve(ctx, plot, rCurve, R_COLOUR, 1.2, [2, 3]);
      drawStaircase(ctx, plot, counts, from, to, INK.prime, { width: 2 });
      drawCurve(ctx, plot, formula, INK.zero, 1.7);
      if (cursorIndex >= 0) {
        hairline(ctx, plot, cursorX, INK.dim);
        disc(ctx, plot.x(cursorX), plot.y(midpointValue(counts, cursorX)), 3.5, INK.prime);
        disc(ctx, plot.x(cursorX), plot.y(formulaAt(cursorIndex)), 3.5, INK.zero);
      }
      label(
        ctx,
        `π(x) and Riemann’s formula with ${grouped(useZeroTerms ? K : 0)} ${K === 1 && useZeroTerms ? 'pair' : 'pairs'} of zeros`,
        plot.left + 6,
        plot.top + 10,
        INK.dim,
      );
    },
    [work, K, useCorrection, useZeroTerms, useSmall, cursorIndex, counts],
  );

  const moveCursor = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, [from, to], [yLow, yHigh], MAIN_MARGIN);
    setCursor(Math.max(from, Math.min(to, plot.xInv(px))));
  };

  // --- The zero terms on their own, against what they have to account for -------------

  const stripRef = useCanvas(
    (ctx, width, height) => {
      let low = -1;
      let high = 1;
      const smoothAt = (i: number) => liPart[i] + correction[i] + small[i];
      for (let i = 0; i < xs.length; i++) {
        const gap = midpointValue(counts, xs[i]) - smoothAt(i);
        low = Math.min(low, gap, grid.sum[i]);
        high = Math.max(high, gap, grid.sum[i]);
      }
      const plot = makePlot(width, height, [from, to], [low - 0.25, high + 0.25], STRIP_MARGIN);
      drawAxes(ctx, plot, niceTicks(from, to, width < 480 ? 4 : 8), niceTicks(low, high, 3), {
        xLabel: 'x',
        fmtX: grouped,
        fmtY: (v) => fixed(v, Number.isInteger(v) ? 0 : 1),
      });
      drawCurve(ctx, plot, [[from, 0], [to, 0]], INK.axis, 1);
      // π(x) less every smooth term: a sawtooth that drops along the smooth curve and jumps by 1 at each prime.
      const gap: [number, number][] = [];
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i];
        if (Number.isInteger(x) && counts[x] !== counts[x - 1]) {
          gap.push([x, counts[x - 1] - smoothAt(i)]);
          gap.push([x, counts[x] - smoothAt(i)]);
        } else {
          gap.push([x, counts[Math.floor(x)] - smoothAt(i)]);
        }
      }
      drawCurve(ctx, plot, gap, INK.prime, 1.4);
      const waves: [number, number][] = [];
      for (let i = 0; i < xs.length; i++) waves.push([xs[i], grid.sum[i]]);
      drawCurve(ctx, plot, waves, INK.zero, 1.6);
      if (cursorIndex >= 0) hairline(ctx, plot, cursorX, INK.dim);
      label(ctx, 'π(x) less the smooth terms, and the sum of the zero terms', plot.left + 2, 10, INK.dim);
    },
    [work, K, cursorIndex, counts],
  );

  // --- What is happening, in words -----------------------------------------------------

  const story = !everything
    ? `An ingredient is switched off, so the curve is no longer Riemann’s formula. ${
        !useCorrection
          ? 'Without the prime-power correction the smooth part is li(x), which runs above the staircase.'
          : !useZeroTerms
            ? 'Without the zeros it is the smooth curve R(x), which follows the trend of the staircase and knows nothing of the steps.'
            : 'Without the small terms it sits a little too high near the start, by about 1/ln x.'
      }`
    : K === 0
      ? 'With no zeros the formula is Riemann’s smooth curve R(x), give or take the small terms. It runs through the middle of the staircase and has no steps of its own. Press Play to add the zeros.'
      : K < 20
        ? `${K} ${K === 1 ? 'pair' : 'pairs'} of zeros. The curve has begun to bend towards the staircase. In the lower chart the fuchsia waves are starting to follow the amber sawtooth, which is everything the smooth terms leave unexplained.`
        : K < 200
          ? `${grouped(K)} pairs of zeros. The curve now steps up by one at each prime and runs level in between, passing through the midpoint of every step. It is counting primes, not weighing them.`
          : `${grouped(K)} pairs of zeros. Between the steps the formula is within ${sig(error.max, 2)} of the true count on this window, so ${error.max < 0.5 ? 'rounding it gives π(x) exactly' : 'rounding it gives π(x) at most points, though not yet at all of them'}. Riemann wrote this formula down in 1859; it was proved by von Mangoldt in 1895.`;

  const tableRows = TABLE_X.map((x, j) => {
    const smooth = table.smooth[j];
    const r = smooth.li + smooth.correction;
    const full = smooth.total + table.grid.sum[j];
    return { x, pi: counts[x], r, full };
  });

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[320px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom sm:h-[400px]"
          role="img"
          aria-label={`The prime-counting staircase from ${from} to ${to} and Riemann’s formula using ${K} pairs of zeros; the largest error between steps is ${sig(error.max, 2)}`}
          onPointerMove={moveCursor}
          onPointerDown={moveCursor}
          onPointerLeave={() => setCursor(null)}
        />
        <canvas
          ref={stripRef}
          className="h-[180px] w-full"
          role="img"
          aria-label="The prime-counting function less its smooth approximation, a sawtooth, and the sum of the terms from the zeros, which follows it"
        />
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
              setUseZeroTerms(true);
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
          <div className="mb-1 text-xs text-muted-foreground">
            Ingredients of the formula (li(x) is always in; switch the others on and off)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ToggleButton pressed onPressedChange={() => undefined} disabled tone="blue">
              li(x)
            </ToggleButton>
            <ToggleButton pressed={useCorrection} onPressedChange={setUseCorrection} tone="violet">
              Prime-power correction: li → R
            </ToggleButton>
            <ToggleButton pressed={useZeroTerms} onPressedChange={setUseZeroTerms}>
              The zeros
            </ToggleButton>
            <ToggleButton pressed={useSmall} onPressedChange={setUseSmall}>
              The small terms
            </ToggleButton>
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">Window of x</div>
          <OptionGroup options={WINDOWS} value={windowId} onValueChange={setWindowId} aria-label="Window of x" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(K)} label="pairs of zeros in the sum" />
          <DemoStat
            value={K > 0 ? sig(zeroTermAmplitude(to, gamma), 3) : '—'}
            label={K > 0 ? `size of zero term ${grouped(K)} (γ = ${fixed(gamma, 2)}) at x = ${grouped(to)}` : 'size of the last zero term'}
          />
          <DemoStat value={sig(error.max, 3)} label={`largest error between steps${Number.isFinite(error.at) ? `, at x = ${error.at}` : ''}`} tone="rose" />
          <DemoStat
            value={cursorIndex >= 0 ? `${fixed(formulaAt(cursorIndex), 3)} / ${fixed(midpointValue(counts, cursorX), 1)}` : '—'}
            label={cursorIndex >= 0 ? `formula / π at x = ${fixed(cursorX, 2)}` : 'formula / π: point at the chart'}
            tone="amber"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-right font-mono text-xs tabular-nums">
            <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">
              The whole formula, every ingredient on, with {grouped(table.grid.count)} {table.grid.count === 1 ? 'pair' : 'pairs'} of zeros
            </caption>
            <thead>
              <tr className="border-b text-muted-foreground">
                <th scope="col" className="px-2 py-1 font-normal">x</th>
                <th scope="col" className="px-2 py-1 font-normal">π(x)</th>
                <th scope="col" className="px-2 py-1 font-normal">R(x)</th>
                <th scope="col" className="px-2 py-1 font-normal">R(x) − π(x)</th>
                <th scope="col" className="px-2 py-1 font-normal">formula</th>
                <th scope="col" className="px-2 py-1 font-normal">formula − π(x)</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr key={row.x} className="border-b border-border/50">
                  <th scope="row" className="px-2 py-1 font-normal">{grouped(row.x)}</th>
                  <td className="px-2 py-1" style={{ color: INK.prime }}>{row.pi}</td>
                  <td className="px-2 py-1">{fixed(row.r, 3)}</td>
                  <td className="px-2 py-1">{fixed(row.r - row.pi, 3)}</td>
                  <td className="px-2 py-1" style={{ color: INK.zero }}>{fixed(row.full, 3)}</td>
                  <td className="px-2 py-1">{fixed(row.full - row.pi, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <DemoCallout>{story}</DemoCallout>

        <Legend>
          <Key colour={INK.prime}>π(x), from a sieve</Key>
          <Key colour={INK.zero}>Riemann’s formula with the ingredients switched on</Key>
          <Key colour={INK.smooth} dashed>
            li(x)
          </Key>
          <Key colour={R_COLOUR} dashed>
            R(x)
          </Key>
        </Legend>
        <DemoNote>
          Riemann’s J(x) counts each prime power p<sup>k</sup> ≤ x with weight 1/k, and π(x) = ∑ μ(n)/n · J(x
          <sup>1/n</sup>) over the whole numbers n with x<sup>1/n</sup> ≥ 2: here n = {mobiusTerms(to).map((term) => term.n).join(', ')} at
          x = {grouped(to)}. Each zero costs one complex exponential integral for every such n at every point of the
          curve. “The small terms” are the −ln 2 and the integral from the trivial zeros in each J, together with the
          difference between stopping the sum over n there and running it for ever, as R(x) does; that is why the
          K = 0 curve has a faint step at each power of 2. All of it is computed in double precision from zeros found
          to about ten decimal places: a demonstration that the formula works, not a rigorous count.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
