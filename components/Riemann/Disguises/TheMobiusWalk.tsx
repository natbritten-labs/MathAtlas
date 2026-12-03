'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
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
import type { Plot } from '@/components/Complexity/shared/canvas';
import { makeRng, type Rng } from '@/lib/rh/numerics';
import {
  RATIO_FROM,
  extendMobiusWalk,
  extendRandomWalk,
  makeWalk,
  redhefferDeterminant,
  redhefferMatrix,
  walkAt,
  walkRange,
  type Walk,
} from '@/lib/rh/equivalents';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';

/**
 * Mertens' function M(x) as a walk, sieved here up to ten million, inside the
 * envelope ±√x and beside a coin-flipping walk that steps at the same places;
 * below it M(x)/√x on a logarithmic axis, and the Redheffer matrix whose
 * determinant is M(n).
 */

const LIMIT = 10_000_000;
const SLICE = 100_000;
const MIN_SPAN = 40;
const MAX_MATRIX = 300;
const MARGIN = { left: 52, right: 14, top: 16, bottom: 36 };
const RATIO_MARGIN = { left: 52, right: 14, top: 22, bottom: 36 };
/** The lower plot runs from x = 10 to x = 10⁷ on a logarithmic axis. */
const LOG_FROM = 1;
const LOG_TO = 7;
const RATIO_RANGE: [number, number] = [-1.25, 1.25];

const PRESETS = [
  { value: 0, label: '1 – 100', to: 100 },
  { value: 1, label: '1 – 10,000', to: 10_000 },
  { value: 2, label: '1 – 10⁶', to: 1_000_000 },
  { value: 3, label: '1 – 10⁷', to: LIMIT },
];

const SCALES = [
  { value: 'envelope' as const, label: 'Show the whole ±√x envelope' },
  { value: 'fit' as const, label: 'Fit the walk' },
];

function clampWindow(a: number, b: number): [number, number] {
  let span = Math.max(MIN_SPAN, Math.min(LIMIT, b - a));
  if (!Number.isFinite(span)) span = LIMIT;
  let from = a;
  if (from < 0) from = 0;
  if (from + span > LIMIT) from = LIMIT - span;
  return [from, from + span];
}

/** Stroke a walk across the window: every step when there is room, otherwise its range in each pixel column. */
function strokeWalk(ctx: CanvasRenderingContext2D, plot: Plot, walk: Walk, a: number, b: number, colour: string, width: number) {
  const end = Math.min(b, walk.filled);
  if (end <= a) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (b - a <= 2 * plot.width) {
    const first = Math.floor(a);
    let value = walkAt(walk, first);
    ctx.moveTo(plot.x(a), plot.y(value));
    for (let n = first + 1; n <= end; n++) {
      ctx.lineTo(plot.x(n), plot.y(value));
      value += walk.steps[n];
      ctx.lineTo(plot.x(n), plot.y(value));
    }
    ctx.lineTo(plot.x(end), plot.y(value));
  } else {
    const columns = Math.ceil(plot.width);
    for (let c = 0; c < columns; c++) {
      const x0 = a + ((b - a) * c) / columns;
      const x1 = a + ((b - a) * (c + 1)) / columns;
      if (x0 > walk.filled) break;
      const [low, high] = walkRange(walk, Math.floor(x0), Math.min(x1, walk.filled));
      const px = plot.left + c + 0.5;
      const top = plot.y(high);
      const bottom = plot.y(low);
      if (c === 0) ctx.moveTo(px, top);
      else ctx.lineTo(px, top);
      ctx.lineTo(px, Math.max(bottom, top + 0.75));
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** Stroke W(x)/√x against log₁₀ x, as the range of the ratio within each pixel column. */
function strokeRatio(ctx: CanvasRenderingContext2D, plot: Plot, walk: Walk, colour: string, width: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const columns = Math.ceil(plot.width);
  let started = false;
  for (let c = 0; c < columns; c++) {
    const x0 = 10 ** (LOG_FROM + ((LOG_TO - LOG_FROM) * c) / columns);
    const x1 = 10 ** (LOG_FROM + ((LOG_TO - LOG_FROM) * (c + 1)) / columns);
    if (x0 > walk.filled) break;
    const from = Math.floor(x0);
    const to = Math.min(Math.max(from, Math.floor(x1)), walk.filled);
    const [low, high] = walkRange(walk, from, to);
    // A value of one sign is largest in size, as a ratio, at the left of the column.
    const top = plot.y(high / Math.sqrt(high > 0 ? from : to));
    const bottom = plot.y(low / Math.sqrt(low < 0 ? from : to));
    const px = plot.left + c + 0.5;
    if (started) ctx.lineTo(px, top);
    else ctx.moveTo(px, top);
    ctx.lineTo(px, Math.max(bottom, top + 0.75));
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

export function TheMobiusWalk() {
  const walkRef = useRef<Walk | null>(null);
  const twinRef = useRef<{ walk: Walk; rng: Rng } | null>(null);
  const [mounted, setMounted] = useState(false);
  const [, setTick] = useState(0);
  const [range, setRange] = useState<[number, number]>([0, LIMIT]);
  const [scale, setScale] = useState<'envelope' | 'fit'>('envelope');
  const [showTwin, setShowTwin] = useState(true);
  const [seed, setSeed] = useState(1);
  const [matrixSize, setMatrixSize] = useState(24);
  const [elapsed, setElapsed] = useState(0);
  const drag = useRef<{ px: number; from: number; span: number } | null>(null);

  useEffect(() => {
    walkRef.current = makeWalk(LIMIT);
    setMounted(true);
    return () => {
      walkRef.current = null;
      twinRef.current = null;
    };
  }, []);

  // A fresh coin-flipping walk for each seed.
  useEffect(() => {
    if (!mounted) return;
    twinRef.current = { walk: makeWalk(LIMIT), rng: makeRng(seed) };
    setTick((t) => t + 1);
  }, [mounted, seed]);

  const walk = walkRef.current;
  const twin = twinRef.current?.walk ?? null;
  const filled = walk?.filled ?? 0;
  const twinFilled = twin?.filled ?? 0;
  const sieving = mounted && filled < LIMIT;
  const flipping = mounted && showTwin && twinFilled < filled;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const w = walkRef.current;
      if (!w) return false;
      const sievedBefore = w.filled;
      while (w.filled < LIMIT && performance.now() - start < budgetMs) extendMobiusWalk(w, w.filled + SLICE);
      const spent = performance.now() - start;
      if (w.filled > sievedBefore) setElapsed((e) => e + spent);
      const t = twinRef.current;
      if (showTwin && t) {
        while (t.walk.filled < w.filled && performance.now() - start < budgetMs) {
          extendRandomWalk(t.walk, w.steps, t.rng, Math.min(w.filled, t.walk.filled + SLICE));
        }
      }
      setTick((n) => n + 1);
      return w.filled < LIMIT || (showTwin && !!t && t.walk.filled < w.filled);
    },
    sieving || flipping,
    { budgetMs: 8 },
  );

  const [a, b] = range;
  const twinShown = showTwin && twin !== null;

  // --- The walk --------------------------------------------------------------------------

  const yRange = (): [number, number] => {
    if (scale === 'envelope' || !walk) {
      const top = 1.12 * Math.sqrt(b);
      return [-top, top];
    }
    let [low, high] = walkRange(walk, a, b);
    if (twinShown && twin) {
      const [l, h] = walkRange(twin, a, Math.min(b, twin.filled));
      low = Math.min(low, l);
      high = Math.max(high, h);
    }
    const pad = Math.max(1.5, 0.12 * (high - low));
    return [low - pad, high + pad];
  };

  const mainRef = useCanvas(
    (ctx, width, height) => {
      const [yLow, yHigh] = yRange();
      const plot = makePlot(width, height, [a, b], [yLow, yHigh], MARGIN);
      drawAxes(ctx, plot, niceTicks(a, b, width < 480 ? 3 : 6), niceTicks(yLow, yHigh, 5), {
        xLabel: 'x',
        fmtX: grouped,
        fmtY: (v) => (v < 0 ? `−${grouped(-v)}` : grouped(v)),
      });
      drawCurve(ctx, plot, [[a, 0], [b, 0]], INK.axis, 1);
      const upper: [number, number][] = [];
      const lower: [number, number][] = [];
      for (let i = 0; i <= 240; i++) {
        const x = a + ((b - a) * i) / 240;
        upper.push([x, Math.sqrt(x)]);
        lower.push([x, -Math.sqrt(x)]);
      }
      drawCurve(ctx, plot, upper, INK.open, 1.2, [5, 4]);
      drawCurve(ctx, plot, lower, INK.open, 1.2, [5, 4]);
      if (twinShown && twin) strokeWalk(ctx, plot, twin, a, b, INK.smooth, 1.1);
      if (walk) strokeWalk(ctx, plot, walk, a, b, INK.prime, 1.4);
      if (scale === 'envelope') label(ctx, '+√x', plot.left + plot.width - 6, plot.y(Math.sqrt(b)) + 12, INK.open, 'right');
      label(ctx, 'M(x), the sum of μ(n) for n ≤ x', plot.left + 6, plot.top + 10, INK.dim);
    },
    [a, b, scale, filled, twinFilled, twinShown, seed, mounted],
  );

  const plotWidthOf = (canvas: HTMLCanvasElement) => Math.max(1, canvas.clientWidth - MARGIN.left - MARGIN.right);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: pointerPos(e)[0], from: a, span: b - a };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const shift = (-(pointerPos(e)[0] - d.px) / plotWidthOf(e.currentTarget)) * d.span;
    setRange(clampWindow(d.from + shift, d.from + shift + d.span));
  };
  const endDrag = () => {
    drag.current = null;
  };

  const zoom = (factor: number) => {
    const span = Math.max(MIN_SPAN, Math.min(LIMIT, (b - a) * factor));
    // Keep the left edge fixed when the window starts at the origin; otherwise zoom about the centre.
    if (a === 0) setRange(clampWindow(0, span));
    else setRange(clampWindow((a + b) / 2 - span / 2, (a + b) / 2 + span / 2));
  };

  // --- M(x)/√x on a logarithmic axis ----------------------------------------------------

  const ratioRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_FROM, LOG_TO], RATIO_RANGE, RATIO_MARGIN);
      // The window of the upper plot.
      const left = Math.max(plot.left, plot.x(Math.log10(Math.max(a, 10))));
      const right = Math.min(plot.left + plot.width, plot.x(Math.log10(Math.max(b, 10))));
      ctx.fillStyle = INK.accentSoft;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(left, plot.top, Math.max(1.5, right - left), plot.height);
      ctx.globalAlpha = 1;
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], [-1, -0.5, 0, 0.5, 1], {
        xLabel: 'x (logarithmic)',
        fmtX: (v) => (v <= 4 ? grouped(10 ** v) : `10^${v}`),
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[LOG_FROM, 1], [LOG_TO, 1]], INK.open, 1.2, [5, 4]);
      drawCurve(ctx, plot, [[LOG_FROM, -1], [LOG_TO, -1]], INK.open, 1.2, [5, 4]);
      if (twinShown && twin) strokeRatio(ctx, plot, twin, INK.smooth, 1);
      if (walk) {
        strokeRatio(ctx, plot, walk, INK.prime, 1.3);
        const { max, maxAt, min, minAt } = walk.extremes;
        if (maxAt > 0) {
          disc(ctx, plot.x(Math.log10(maxAt)), plot.y(max), 3.5, INK.computed);
          label(ctx, fixed(max, 3), plot.x(Math.log10(maxAt)), plot.y(max) - 11, INK.computed, 'center');
        }
        if (minAt > 0) {
          disc(ctx, plot.x(Math.log10(minAt)), plot.y(min), 3.5, INK.computed);
          label(ctx, fixed(min, 3), plot.x(Math.log10(minAt)) + 7, plot.y(min) + 11, INK.computed);
        }
      }
      label(ctx, 'M(x)/√x. Tap to move the window there', plot.left + 2, 10, INK.dim);
    },
    [a, b, filled, twinFilled, twinShown, seed, mounted],
  );

  const jumpTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, [LOG_FROM, LOG_TO], RATIO_RANGE, RATIO_MARGIN);
    const x = 10 ** Math.max(LOG_FROM, Math.min(LOG_TO, plot.xInv(pointerPos(e)[0])));
    const span = Math.min(b - a, Math.max(MIN_SPAN, x));
    setRange(clampWindow(x - span / 2, x + span / 2));
  };

  // --- The Redheffer matrix --------------------------------------------------------------

  const matrix = useMemo(() => redhefferMatrix(matrixSize), [matrixSize]);
  const determinant = useMemo(() => redhefferDeterminant(matrixSize), [matrixSize]);
  const mertensAtSize = walk && filled >= matrixSize ? walkAt(walk, matrixSize) : null;

  const matrixRef = useCanvas(
    (ctx, width, height) => {
      const n = matrix.length;
      const side = Math.min(width, height) - 12;
      const x0 = (width - side) / 2;
      const y0 = (height - side) / 2;
      const cell = side / n;
      const gap = cell > 5 ? 1 : 0;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(x0, y0, side, side);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (matrix[i][j] === 0) continue;
          // The first column is what makes the determinant interesting; the rest is the divisibility pattern.
          ctx.fillStyle = j === 0 && i > 0 ? INK.zero : INK.prime;
          ctx.fillRect(x0 + j * cell, y0 + i * cell, Math.max(0.6, cell - gap), Math.max(0.6, cell - gap));
        }
      }
    },
    [matrix],
  );

  const preset = PRESETS.find((p) => a === 0 && b === p.to)?.value ?? -1;
  const extremes = walk?.extremes;
  const twinExtremes = twin?.extremes;
  const edge = Math.min(Math.floor(b), filled);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[300px] w-full cursor-grab touch-pan-y active:cursor-grabbing sm:h-[360px]"
          role="img"
          aria-label={`Mertens’ function M(x) for x from ${grouped(a)} to ${grouped(b)}, drawn between the curves plus and minus the square root of x${twinShown ? ', with a coin-flipping walk for comparison' : ''}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        <canvas
          ref={ratioRef}
          className="h-[190px] w-full cursor-pointer"
          role="img"
          aria-label="M(x) divided by the square root of x, for x from 10 to ten million on a logarithmic axis, with its largest and smallest values marked"
          onPointerDown={jumpTo}
        />
      </div>

      <DemoControls>
        {(sieving || flipping) && (
          <Progress fraction={(filled + (showTwin ? twinFilled : filled)) / (2 * LIMIT)} name="Sieve progress">
            {sieving ? `sieving μ(n): ${grouped(filled)} of ${grouped(LIMIT)}` : `flipping coins: ${grouped(twinFilled)} of ${grouped(LIMIT)}`}
          </Progress>
        )}

        <div>
          <div className="mb-1 text-xs text-muted-foreground">Window of x (drag the upper chart sideways to pan)</div>
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup options={PRESETS} value={preset} onValueChange={(v) => setRange([0, PRESETS[v].to])} aria-label="Window of x" />
            <ActionButton onClick={() => zoom(0.25)} disabled={b - a <= MIN_SPAN}>
              Zoom in ×4
            </ActionButton>
            <ActionButton onClick={() => zoom(4)} disabled={b - a >= LIMIT}>
              Zoom out ×4
            </ActionButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SCALES} value={scale} onValueChange={setScale} aria-label="Vertical scale" />
          <ToggleButton pressed={showTwin} onPressedChange={setShowTwin} tone="blue">
            Coin-flipping walk
          </ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={!showTwin}>
            New sample
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={walk && edge > 0 ? (walkAt(walk, edge) < 0 ? `−${grouped(-walkAt(walk, edge))}` : grouped(walkAt(walk, edge))) : '—'}
            label={`M(x) at x = ${grouped(edge)}; √x = ${fixed(Math.sqrt(edge), 1)}`}
            tone="amber"
          />
          <DemoStat
            value={extremes && extremes.maxAt > 0 ? fixed(extremes.max, 4) : '—'}
            label={`largest M(x)/√x for ${RATIO_FROM} ≤ x ≤ ${grouped(filled)}${extremes && extremes.maxAt > 0 ? `, at x = ${grouped(extremes.maxAt)}` : ''}`}
            tone="amber"
          />
          <DemoStat
            value={extremes && extremes.minAt > 0 ? fixed(extremes.min, 4) : '—'}
            label={`smallest M(x)/√x over the same range${extremes && extremes.minAt > 0 ? `, at x = ${grouped(extremes.minAt)}` : ''}`}
            tone="amber"
          />
          <DemoStat
            value={twinShown && twinExtremes && twinExtremes.maxAt > 0 ? `${fixed(twinExtremes.min, 2)} to ${fixed(twinExtremes.max, 2)}` : '—'}
            label={`range of the coin walk ÷ √x, sample ${seed}, for ${RATIO_FROM} ≤ x ≤ ${grouped(twinFilled)}`}
            tone="blue"
          />
        </div>

        <DemoCallout>
          The Riemann hypothesis is the statement that the amber walk grows no faster than x<sup>½ + ε</sup>, for every
          ε &gt; 0 (Littlewood, 1912), and since November 2026 that is a theorem. It is <strong>not</strong> the
          statement that the walk stays between the dashed curves.
          Franz Mertens guessed in 1897 that |M(x)| &lt; √x for every x &gt; 1, and it holds everywhere the browser has
          looked{filled > 0 ? ` (up to ${grouped(filled)}, in ${fixed(elapsed / 1000, 2)} s)` : ''}. It is false: Andrew
          Odlyzko and Herman te Riele proved in 1985 that M(x)/√x exceeds 1.06 somewhere, though nobody has found
          an x where it happens. See also:{' '}
          <Link href="/riemann-hypothesis/evidence-and-its-limits" className="text-primary underline underline-offset-2">
            When Evidence Misleads
          </Link>
          .
        </DemoCallout>

        <Legend>
          <Key colour={INK.prime}>M(x), from a sieve of μ(n) run here</Key>
          <Key colour={INK.smooth}>a fair ±1 coin tossed at each squarefree n (Denjoy’s model)</Key>
          <Key colour={INK.open} dashed>
            ±√x (Mertens’ bound, known to fail eventually)
          </Key>
          <Key colour={INK.computed}>the records of M(x)/√x so far</Key>
        </Legend>

        <div className="border-t pt-4">
          <div className="mb-2 text-sm font-medium">The same walk as a determinant: the Redheffer matrix</div>
          <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,280px)_1fr]">
            <div style={{ background: INK.background }} className="rounded-lg">
              <canvas
                ref={matrixRef}
                className="aspect-square w-full"
                role="img"
                aria-label={`The ${matrixSize} by ${matrixSize} Redheffer matrix: a filled cell wherever the column number is 1 or the row number divides the column number`}
              />
            </div>
            <div className="space-y-3">
              <LabeledSlider
                label={`Size n of the matrix (cap ${MAX_MATRIX})`}
                value={matrixSize}
                displayValue={`n = ${matrixSize}`}
                min={1}
                max={MAX_MATRIX}
                step={1}
                onValueChange={setMatrixSize}
              />
              <div className="grid grid-cols-2 gap-3">
                <DemoStat value={determinant < 0 ? `−${-determinant}` : String(determinant)} label={`determinant of the ${matrixSize} × ${matrixSize} matrix, by exact elimination`} tone="emerald" />
                <DemoStat
                  value={mertensAtSize === null ? '…' : mertensAtSize < 0 ? `−${-mertensAtSize}` : String(mertensAtSize)}
                  label={`M(${matrixSize}), from the sieve`}
                  tone="amber"
                  alarming={mertensAtSize !== null && mertensAtSize !== determinant}
                />
              </div>
              <DemoNote>
                Row i, column j holds a 1 when j = 1 (fuchsia) or when i divides j (amber), and a 0 otherwise. Ray
                Redheffer showed in 1977 that the determinant of this matrix is exactly M(n). So the Riemann hypothesis
                is a statement about how fast the determinants of a family of 0-and-1 matrices can grow: no faster than
                n<sup>½ + ε</sup>, as is now proved. The determinant is computed by fraction-free (Bareiss) elimination in whole numbers,
                not by adding up μ.
              </DemoNote>
            </div>
          </div>
        </div>

        <DemoNote>
          μ(n) is +1 when n is a product of an even number of distinct primes, −1 when the number is odd, and 0 when a
          square divides n; M(x) adds it up. The sky walk tosses a fair coin wherever μ(n) is not zero and stands still
          elsewhere, so it steps at exactly the same places. Its typical size is 0.78√x. That the two look alike is
          Arnaud Denjoy’s heuristic of 1931 for believing the hypothesis; it is a heuristic and not evidence of
          randomness, because μ is completely determined. The lower chart divides by √x. Its records are counted from
          x = {RATIO_FROM}, since below that a few small numbers decide everything (M(13)/√13 is −0.83). The sieve
          stops at {grouped(LIMIT)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
