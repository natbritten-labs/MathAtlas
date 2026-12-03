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
} from '@/components/shared/DemoControls';
import { li, primeCounts, zeroWave } from '@/lib/rh/primes';
import { makeWaveGrid, psiSmoothTerms, stepWaveGrid } from '@/lib/rh/explicit-formula';
import {
  chorusAmplitude,
  largestRealPart,
  quartetWave,
  rogueShift,
  rogueShiftOfPi,
  takeoverLog10,
  waveAmplitude,
} from '@/lib/rh/hypothesis';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline, useZeros } from '../Explicit/shared';
import { powerOfTen } from './shared';

/**
 * A what-if. One pair of zeros is taken off the critical line; the functional
 * equation supplies its mirror image, and the explicit formula says what the
 * primes would then have to do. No such zero is known.
 */

const ZEROS = 500;
const SHOWN = 20;
const POINTS = 900;
const LOG_FROM = 1;
const LOG_TO = 12;
const SIEVE_LIMIT = 1_000_000;

const STRIP_SIGMA: [number, number] = [-0.3, 1.3];
const STRIP_T: [number, number] = [0, 84];
const STRIP_MARGIN = { left: 44, right: 10, top: 14, bottom: 36 };
const CHART_MARGIN = { left: 50, right: 12, top: 22, bottom: 34 };

function snapBeta(value: number): number {
  const rounded = Math.round(value * 200) / 200;
  if (Math.abs(rounded - 0.5) < 0.0125) return 0.5;
  return Math.max(0.02, Math.min(0.98, rounded));
}

export function MoveAZero() {
  const { zeros, found, ready } = useZeros(ZEROS);
  const [index, setIndex] = useState(0);
  const [beta, setBeta] = useState(0.75);
  const [counts, setCounts] = useState<Uint32Array | null>(null);
  const [, setTick] = useState(0);
  const drag = useRef<{ startX: number; moved: boolean } | null>(null);

  useEffect(() => setCounts(primeCounts(SIEVE_LIMIT)), []);

  // The honest explicit formula on a grid of x from 10 to 10¹², equally spaced in ln x.
  const grid = useMemo(() => {
    const xs = new Float64Array(POINTS);
    for (let i = 0; i < POINTS; i++) xs[i] = Math.pow(10, LOG_FROM + ((LOG_TO - LOG_FROM) * i) / (POINTS - 1));
    return makeWaveGrid(xs);
  }, []);
  const available = Math.min(found, ZEROS);
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (grid.count < available && performance.now() - start < budgetMs) stepWaveGrid(grid, zeros, available, 8);
      setTick((t) => t + 1);
      return grid.count < available;
    },
    grid.count < available,
    { budgetMs: 5 },
  );
  const K = grid.count;

  const have = zeros.length >= SHOWN;
  const gamma = have ? zeros[index] : NaN;
  const moved = beta !== 0.5;
  const theta = largestRealPart(beta);
  const rogueWave = (x: number) => (moved ? quartetWave(x, gamma, beta) : zeroWave(x, gamma));

  const takeover = have && K > 1 ? takeoverLog10(zeros, K, index, beta) : NaN;
  const miscount = have ? rogueShiftOfPi(SIEVE_LIMIT, gamma, beta) : 0;

  // --- The critical strip ----------------------------------------------------------------

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, STRIP_SIGMA, STRIP_T, STRIP_MARGIN);
      ctx.fillStyle = INK.strip;
      ctx.fillRect(plot.x(0), plot.top, plot.x(1) - plot.x(0), plot.height);
      drawAxes(ctx, plot, [0, 0.5, 1], [0, 20, 40, 60, 80], {
        xLabel: 'real part σ',
        yLabel: 'height t',
        fmtX: (v) => (v === 0.5 ? '½' : String(v)),
      });
      drawCurve(ctx, plot, [[0.5, STRIP_T[0]], [0.5, STRIP_T[1]]], INK.line, 2);
      if (!have) {
        label(ctx, 'finding the first zeros…', plot.left + 8, plot.top + 14, INK.dim);
        return;
      }
      for (let j = 0; j < SHOWN; j++) if (j !== index) disc(ctx, plot.x(0.5), plot.y(zeros[j]), 3.5, INK.zero);
      const py = plot.y(gamma);
      if (moved) {
        ctx.save();
        ctx.strokeStyle = INK.error;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(plot.x(beta), py);
        ctx.lineTo(plot.x(1 - beta), py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.zero;
        ctx.beginPath();
        ctx.arc(plot.x(0.5), py, 4.5, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
        disc(ctx, plot.x(1 - beta), py, 5, INK.error);
        disc(ctx, plot.x(beta), py, 7, INK.error);
        const above = py - 16 > plot.top + 8 ? py - 16 : py + 18;
        label(ctx, `β = ${fixed(beta, 3)}`, plot.x(beta), above, INK.error, 'center');
        label(ctx, 'mirror, 1 − β', plot.x(1 - beta), above === py - 16 ? py + 18 : py + 34, INK.dim, 'center');
      } else {
        disc(ctx, plot.x(0.5), py, 9, INK.accentSoft);
        disc(ctx, plot.x(0.5), py, 5.5, INK.accent);
        label(ctx, '← drag →', plot.x(0.5) + 14, py, INK.dim);
      }
    },
    [have, index, beta, gamma],
  );

  const stripPlot = (canvas: HTMLCanvasElement) =>
    makePlot(canvas.clientWidth, canvas.clientHeight, STRIP_SIGMA, STRIP_T, STRIP_MARGIN);

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!have) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [px, py] = pointerPos(e);
    const plot = stripPlot(e.currentTarget);
    let nearest = 0;
    for (let j = 1; j < SHOWN; j++) {
      if (Math.abs(plot.y(zeros[j]) - py) < Math.abs(plot.y(zeros[nearest]) - py)) nearest = j;
    }
    setIndex(nearest);
    drag.current = { startX: px, moved: false };
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = drag.current;
    if (!state) return;
    const [px] = pointerPos(e);
    if (!state.moved && Math.abs(px - state.startX) < 4) return;
    state.moved = true;
    setBeta(snapBeta(stripPlot(e.currentTarget).xInv(px)));
  };
  const onUp = () => {
    drag.current = null;
  };

  // --- (a) How loud the wave is ----------------------------------------------------------

  const waveRef = useCanvas(
    (ctx, width, height) => {
      if (!have) return;
      const others = chorusAmplitude(1, zeros, Math.max(K, 1), index);
      const top = Math.ceil(
        Math.max(Math.log10(waveAmplitude(10 ** LOG_TO, gamma, theta)), Math.log10(Math.max(others, 1e-9)) + LOG_TO / 2) + 0.4,
      );
      const plot = makePlot(width, height, [LOG_FROM, LOG_TO], [-1.5, top], CHART_MARGIN);
      drawAxes(ctx, plot, [2, 4, 6, 8, 10, 12], niceTicks(0, top, 4).filter(Number.isInteger), {
        xLabel: 'x',
        fmtX: powerOfTen,
        fmtY: powerOfTen,
      });
      // The largest |wave| in each two-pixel column: the wave itself turns over too fast to draw as a line.
      const columns = Math.max(2, Math.floor(plot.width / 2));
      const fill = (wave: (x: number) => number, colour: string) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.top + plot.height);
        for (let c = 0; c < columns; c++) {
          let peak = 0;
          for (let k = 0; k < 10; k++) {
            const u = LOG_FROM + ((LOG_TO - LOG_FROM) * (c + k / 10)) / columns;
            peak = Math.max(peak, Math.abs(wave(Math.pow(10, u))));
          }
          const u = LOG_FROM + ((LOG_TO - LOG_FROM) * (c + 0.5)) / columns;
          ctx.lineTo(plot.x(u), plot.y(Math.max(-1.5, Math.log10(peak))));
        }
        ctx.lineTo(plot.left + plot.width, plot.top + plot.height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      if (moved) fill(rogueWave, INK.errorSoft);
      fill((x) => zeroWave(x, gamma), INK.zeroSoft);
      const line = (size: (x: number) => number): [number, number][] => [
        [LOG_FROM, Math.log10(size(10 ** LOG_FROM))],
        [LOG_TO, Math.log10(size(10 ** LOG_TO))],
      ];
      drawCurve(ctx, plot, line((x) => others * Math.sqrt(x)), INK.dim, 1.2);
      drawCurve(ctx, plot, line((x) => waveAmplitude(x, gamma)), INK.zero, 1.6);
      if (moved) {
        drawCurve(ctx, plot, line((x) => waveAmplitude(x, gamma, theta)), INK.error, 1.8);
        if (takeover <= LOG_TO) {
          hairline(ctx, plot, Math.max(takeover, LOG_FROM), INK.error);
          label(ctx, 'takes over', plot.x(Math.max(takeover, LOG_FROM)) + 5, plot.top + plot.height - 10, INK.error);
        }
      }
      label(ctx, `size of the wave from zero ${index + 1}: grows like ${moved ? `x^${fixed(theta, 3)}` : '√x'}`,plot.left + 2, 10, INK.dim);
    },
    [have, index, beta, gamma, K, takeover],
  );

  // --- (b) The error in ψ, over √x -----------------------------------------------------

  const errorRef = useCanvas(
    (ctx, width, height) => {
      if (!have) return;
      const honest: [number, number][] = [];
      const broken: [number, number][] = [];
      let size = 1.4;
      for (let i = 0; i < POINTS; i++) {
        const x = grid.xs[i];
        const u = Math.log10(x);
        const small = psiSmoothTerms(x);
        const value = (grid.sum[i] + small.constant + small.trivial) / grid.roots[i];
        honest.push([u, value]);
        if (moved) {
          const other = value + rogueShift(x, gamma, beta) / grid.roots[i];
          broken.push([u, other]);
          size = Math.max(size, Math.abs(other) * 1.08);
        }
      }
      const plot = makePlot(width, height, [LOG_FROM, LOG_TO], [-size, size], CHART_MARGIN);
      drawAxes(ctx, plot, [2, 4, 6, 8, 10, 12], niceTicks(-size, size, 4), {
        xLabel: 'x',
        fmtX: powerOfTen,
        fmtY: (v) => sig(v, 2),
      });
      if (moved) drawCurve(ctx, plot, broken, INK.error, 1.3);
      drawCurve(ctx, plot, honest, INK.zero, 1.3);
      label(ctx, `(ψ(x) − x) / √x from the explicit formula, ${grouped(K)} pairs of zeros`, plot.left + 2, 10, INK.dim);
    },
    [have, index, beta, gamma, K, grid],
  );

  // --- (c) Against the primes there really are ------------------------------------------

  const countRef = useCanvas(
    (ctx, width, height) => {
      if (!have || !counts) return;
      const truth: [number, number][] = [];
      const broken: [number, number][] = [];
      let low = -1;
      let high = 1;
      const n = 420;
      for (let i = 0; i <= n; i++) {
        const u = 1 + (5 * i) / n;
        const x = Math.min(SIEVE_LIMIT, Math.pow(10, u));
        const value = counts[Math.floor(x)] - li(x);
        truth.push([u, value]);
        low = Math.min(low, value);
        high = Math.max(high, value);
        if (moved) {
          const other = value + rogueShiftOfPi(x, gamma, beta);
          broken.push([u, other]);
          low = Math.min(low, other);
          high = Math.max(high, other);
        }
      }
      const pad = 0.08 * (high - low);
      const plot = makePlot(width, height, [1, 6], [low - pad, high + pad], CHART_MARGIN);
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6], niceTicks(low - pad, high + pad, 4), {
        xLabel: 'x',
        fmtX: powerOfTen,
        fmtY: (v) => sig(v, 2),
      });
      drawCurve(ctx, plot, [[1, 0], [6, 0]], INK.smooth, 1.2, [5, 4]);
      if (moved) drawCurve(ctx, plot, broken, INK.error, 1.5);
      drawCurve(ctx, plot, truth, INK.prime, 1.6);
      label(ctx, 'primes up to x, less li(x): sieved, and in the what-if', plot.left + 2, 10, INK.dim);
    },
    [have, counts, index, beta, gamma],
  );

  const takeoverText = !moved
    ? 'never'
    : !Number.isFinite(takeover)
      ? '—'
      : takeover < 60
        ? sig(10 ** takeover, 2)
        : `10^${Math.round(takeover)}`;
  const truePi = counts ? counts[SIEVE_LIMIT] : NaN;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]" style={{ background: INK.background }}>
        <canvas
          ref={stripRef}
          className="h-[340px] w-full cursor-ew-resize touch-none lg:h-[570px]"
          role="img"
          aria-label={`The critical strip with the first twenty zeros of zeta on the critical line. Zero number ${index + 1} is ${moved ? `moved to real part ${fixed(beta, 3)}, with its mirror image at ${fixed(1 - beta, 3)}` : 'on the line'}.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <div>
          <canvas
            ref={waveRef}
            className="h-[190px] w-full"
            role="img"
            aria-label="The size of the wave from the chosen zero against x on logarithmic axes, with the combined size of all the other waves"
          />
          <canvas
            ref={errorRef}
            className="h-[190px] w-full"
            role="img"
            aria-label="The error in Chebyshev’s function divided by the square root of x, from the explicit formula, with every zero on the line and with one moved"
          />
          <canvas
            ref={countRef}
            className="h-[190px] w-full"
            role="img"
            aria-label="The count of primes up to x less the logarithmic integral, for the real primes up to a million and for the what-if"
          />
        </div>
      </div>

      <DemoControls>
        {!ready && (
          <Progress fraction={found / ZEROS} name="Zeros found so far">
            finding zeros: {grouped(available)} of {grouped(ZEROS)}
          </Progress>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Real part β of the chosen zero"
            value={beta}
            displayValue={moved ? `β = ${fixed(beta, 3)}` : 'β = ½, on the line'}
            min={0.02}
            max={0.98}
            step={0.005}
            onValueChange={(value) => setBeta(snapBeta(value))}
            tone="rose"
          />
          <LabeledSlider
            label="Which zero to move (counting up from the real axis)"
            value={index + 1}
            displayValue={have ? `zero ${index + 1}, γ = ${fixed(gamma, 4)}` : '—'}
            min={1}
            max={SHOWN}
            step={1}
            onValueChange={(value) => setIndex(value - 1)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setBeta(0.5)} disabled={!moved}>
            Put it back on the line
          </ActionButton>
          <ActionButton onClick={() => setBeta(0.55)}>β = 0.55</ActionButton>
          <ActionButton onClick={() => setBeta(0.75)}>β = 0.75</ActionButton>
          <ActionButton onClick={() => setBeta(0.95)}>β = 0.95</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={moved ? fixed(beta, 3) : '½'} label="real part β of the chosen zero" alarming={moved} />
          <DemoStat
            value={moved ? fixed(theta, 3) : '½'}
            label="Θ = max(β, 1 − β): the error grows like x^Θ"
            alarming={moved}
          />
          <DemoStat
            value={takeoverText}
            label={`x beyond which this one wave is larger than the other ${grouped(Math.max(K - 1, 0))} could be together`}
            alarming={moved}
          />
          <DemoStat
            value={moved && counts ? `${miscount > 0 ? '+' : '−'}${grouped(Math.abs(miscount))}` : '0'}
            label={`primes below a million, against the true ${Number.isFinite(truePi) ? grouped(truePi) : '…'}`}
            alarming={moved}
          />
        </div>

        <DemoCallout tone={moved ? 'rose' : undefined}>
          {moved ? (
            <>
              This is a what-if: the theorem proved in 2026 says there is no such zero. With a zero at real part {fixed(beta, 3)} and height{' '}
              {fixed(gamma, 2)}, its wave would grow like x<sup>{fixed(theta, 3)}</sup> where every other wave grows like √x,
              so sooner or later it would be the whole error. This version of arithmetic has about{' '}
              {grouped(Math.abs(miscount))} too {miscount > 0 ? 'many' : 'few'} primes below a million, and the
              miscount swings between too many and too few for ever, wider each time. In general the error in the
              prime number theorem is O(x<sup>Θ + ε</sup>), where Θ is the least upper bound of the real parts of the
              zeros, and the mirror image forces Θ ≥ ½.
            </>
          ) : (
            <>
              Every zero is on the line, as the Riemann hypothesis, proved in November 2026, says it must be. Each wave grows like √x and none
              outgrows the rest. The error in the prime number theorem is O(x<sup>Θ + ε</sup>), where Θ is the least
              upper bound of the real parts of the zeros; the symmetry of ζ makes Θ ≥ ½, and the Riemann hypothesis is
              the statement that Θ = ½ exactly: the primes are as evenly spread as that symmetry permits. Drag a zero
              sideways to see what the theorem rules out.
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.line}>the critical line, real part ½</Key>
          <Key colour={INK.zero}>zeros found by this browser, and what they predict</Key>
          <Key colour={INK.error}>the moved zero, its mirror image, and what they would cause</Key>
          <Key colour={INK.prime}>the primes there really are (sieved to a million)</Key>
          <Key colour={INK.smooth} dashed>
            li(x)
          </Key>
          <Key colour={INK.dim}>all the other waves at once, at most</Key>
        </Legend>
        <DemoNote>
          Left: drag any of the first twenty zeros sideways. The functional equation gives a zero at β + iγ a companion
          at 1 − β + iγ, so the pair ½ ± iγ is replaced by four zeros (the two below the real axis are not drawn). That
          is two waves where there was one, which is why even a small move changes the counts a little. Top right: the
          size of the chosen wave, 2x<sup>β</sup>/|ρ| at most, on logarithmic axes. Middle: the error ψ(x) − x from
          von Mangoldt’s formula with the first {grouped(ZEROS)} pairs of zeros, divided by √x and sampled at{' '}
          {grouped(POINTS)} values of x; it wiggles faster than a screen can show. Bottom: π(x) − li(x) from a sieve,
          and the same with the change carried through Riemann’s formula for π(x). Everything is double-precision
          arithmetic in this browser.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
