'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { euclidStepCount, euclidSteps, fibonacciUpTo, lameBound } from '@/lib/algorithms/core/euclid';
import { INK } from '../shared/palette';

/** Dark navy through indigo to yellow, for step counts 0..max. */
function heat(t: number): string {
  const stops = [
    [17, 17, 42],
    [67, 56, 202],
    [129, 140, 248],
    [253, 224, 71],
  ];
  const x = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const c = stops[i].map((v, k) => Math.round(v + f * (stops[i + 1][k] - v)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/**
 * Euclid's step count for every pair (a, b) with 1 ≤ a, b ≤ N, as a picture. Rays of fast pairs
 * fan out from the corner (b dividing a, or nearly), and the slowest pairs, consecutive Fibonacci
 * numbers, sit near the line of the golden ratio.
 */
export function EuclidMapDemo() {
  const [N, setN] = useState(60);
  const [pick, setPick] = useState<[number, number]>([55, 34]);
  const [wrapRef, width] = useWidth<HTMLDivElement>(480);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Leave room for the padding and the vertical axis label beside the canvas.
  const size = Math.max(200, Math.min(520, width - 40));

  const grid = useMemo(() => {
    const steps = new Uint8Array(N * N);
    let max = 0;
    let sum = 0;
    let worst: [number, number] = [1, 1];
    for (let b = 1; b <= N; b++)
      for (let a = 1; a <= N; a++) {
        const s = euclidStepCount(a, b);
        steps[(b - 1) * N + (a - 1)] = s;
        sum += s;
        if (s > max) {
          max = s;
          worst = [a, b];
        }
      }
    return { steps, max, mean: sum / (N * N), worst };
  }, [N]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, size, size);
    const cell = size / N;
    for (let b = 1; b <= N; b++)
      for (let a = 1; a <= N; a++) {
        ctx.fillStyle = heat(grid.steps[(b - 1) * N + (a - 1)] / Math.max(1, grid.max));
        // b grows upwards, a to the right.
        ctx.fillRect((a - 1) * cell, size - b * cell, Math.ceil(cell), Math.ceil(cell));
      }
    const [pa, pb] = pick;
    if (pa <= N && pb <= N) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect((pa - 1) * cell - 1, size - pb * cell - 1, cell + 2, cell + 2);
    }
  }, [grid, size, N, pick]);

  const choose = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = getCanvasPoint(e, e.currentTarget, size, size);
    const a = Math.floor(p.x / (size / N)) + 1;
    const b = Math.floor((size - p.y) / (size / N)) + 1;
    if (a >= 1 && a <= N && b >= 1 && b <= N) setPick([a, b]);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    setPick(([a, b]) => [Math.max(1, Math.min(N, a + m[0])), Math.max(1, Math.min(N, b + m[1]))]);
  };

  const [a, b] = [Math.min(pick[0], N), Math.min(pick[1], N)];
  const run = euclidSteps(a, b);
  const fib = fibonacciUpTo(N);
  const isFibPair = fib.some((f, i) => i > 1 && i + 1 < fib.length && ((a === fib[i + 1] && b === f) || (b === fib[i + 1] && a === f)));
  const big = Math.max(a, b);
  const small = Math.min(a, b);

  return (
    <DemoFrame>
      <div ref={wrapRef} className="flex flex-col items-center p-2" style={{ background: INK.background }}>
        <div className="flex items-end gap-1">
          <span className="pb-1 text-[11px]" style={{ color: INK.dim, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
            b = 1 … {N}
          </span>
          <canvas
            ref={canvasRef}
            data-keyboard-scope
            tabIndex={0}
            role="img"
            aria-label={`Euclid step counts for a and b up to ${N}; selected a = ${a}, b = ${b}`}
            style={{ width: size, height: size, touchAction: 'pinch-zoom', cursor: 'crosshair' }}
            onPointerDown={choose}
            onPointerMove={(e) => e.buttons && choose(e)}
            onKeyDown={onKey}
          />
        </div>
        <span className="text-[11px]" style={{ color: INK.dim }}>
          a = 1 … {N}
        </span>
        <div className="mt-1 flex items-center gap-2 text-[11px]" style={{ color: INK.dim }}>
          1 step
          <span className="inline-block h-2 w-24 rounded" style={{ background: `linear-gradient(to right, ${heat(0)}, ${heat(0.33)}, ${heat(0.66)}, ${heat(1)})` }} />
          {grid.max} steps
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Largest number N" value={N} min={10} max={200} step={10} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`(${a}, ${b})`} label="selected pair (tap or use arrows)" />
          <DemoStat value={run.steps.length} label="its steps" />
          <DemoStat value={grid.mean.toFixed(2)} label="average steps on the grid" />
          <DemoStat value={`${grid.max} at (${grid.worst[0]}, ${grid.worst[1]})`} label="slowest pair" />
        </div>
        <DemoCallout>
          {isFibPair ? (
            <>
              ({a}, {b}) are consecutive Fibonacci numbers, Euclid’s worst case: every quotient is 1, so each step removes as little as possible. It takes {run.steps.length} steps,
              exactly Lamé’s bound for {small}.
            </>
          ) : big % small === 0 ? (
            <>
              {small} divides {big}, so one division finishes the job. The bright rays from the corner are pairs like this, and pairs where a small remainder appears quickly.
            </>
          ) : (
            <>
              ({a}, {b}) takes {run.steps.length} {run.steps.length === 1 ? 'step' : 'steps'}, with quotients {run.steps.map((s) => s.quotient).join(', ')}. Lamé’s bound allows up to{' '}
              {lameBound(small) + (a < b ? 1 : 0)}. The slowest pair on this grid is ({grid.worst[0]}, {grid.worst[1]}).
            </>
          )}
        </DemoCallout>
        <DemoNote>Every cell is computed by running Euclid’s algorithm. Even at N = 200 no pair needs more than a dozen steps: the count grows with the number of digits, not with the numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
