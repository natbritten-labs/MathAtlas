'use client';

/**
 * Small pieces shared by the three "The Local Pieces" demos: a window onto a real curve
 * fitted to its roots (x and y at different scales), nice tick steps, and the number
 * formatting of the L-function lesson (never NaN, real minus signs).
 */
import { realRoots, twoTorsionCubic, yValues, type Curve } from '@/lib/bsd/curve';

export { fixed, num, useAfterMount } from '../LFunction/shared';

export interface CurveWindow {
  x: [number, number];
  y: [number, number];
  xTicks: number[];
  yTicks: number[];
}

/** A tick step of 1, 2 or 5 times a power of ten giving about `count` ticks over `span`. */
function niceStep(span: number, count = 5): number {
  if (!(span > 0) || !Number.isFinite(span)) return 1;
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const m = raw / power;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * power;
}

function ticks(lo: number, hi: number, step: number): number[] {
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9 * step; t += step) out.push(Math.round(t / step) * step);
  return out;
}

/** A window showing the egg (if any) and the start of the branch, with room around them. */
export function curveWindow(E: Curve): CurveWindow {
  // The real roots of the cubic and its turning points, where the shape of the curve is decided.
  const [A, B, C] = twoTorsionCubic(E);
  const turning = cubicDerivativeRoots(A, B, C);
  const marks = [...realRoots(E), ...turning];
  const lo = Math.min(...marks);
  const hi = Math.max(...marks);
  const span = Math.max(hi - lo, 2);
  const x0 = lo - 0.35 * span;
  const x1 = hi + 1.2 * span;
  let yMin = 0;
  let yMax = 0;
  for (let i = 0; i <= 400; i++) {
    const x = x0 + ((x1 - x0) * i) / 400;
    for (const y of yValues(E, x)) {
      yMin = Math.min(yMin, y);
      yMax = Math.max(yMax, y);
    }
  }
  const pad = 0.08 * Math.max(1, yMax - yMin);
  const y: [number, number] = [yMin - pad, yMax + pad];
  const x: [number, number] = [x0, x1];
  return { x, y, xTicks: ticks(x0, x1, niceStep(x1 - x0, 6)), yTicks: ticks(y[0], y[1], niceStep(y[1] - y[0], 5)) };
}

/** Real roots of the derivative 3Ax² + 2Bx + C of Ax³ + Bx² + Cx + D. */
function cubicDerivativeRoots(A: number, B: number, C: number): number[] {
  const disc = 4 * B * B - 12 * A * C;
  if (disc < 0) return [];
  const s = Math.sqrt(disc);
  return [(-2 * B - s) / (6 * A), (-2 * B + s) / (6 * A)];
}

/** Format a tick value without float noise, with a real minus sign. */
export function tickLabel(v: number): string {
  const s = Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-GB') : String(Number(v.toPrecision(6)));
  return s.replace(/^-/, '−');
}
