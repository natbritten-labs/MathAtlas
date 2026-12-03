/**
 * Area as a function: Riemann rectangles for drawing, the accumulation
 * function A(x) = ∫ₐˣ f(t) dt tabulated on a grid, and a check that a
 * claimed antiderivative really differentiates back to f.
 */

import { compile1, diff, simplify, type Expr } from './expr';
import type { Fn1, RiemannRule } from './numeric';

export interface RiemannPiece {
  x0: number;
  x1: number;
  /** height of the rectangle (for the trapezoid rule, the left height) */
  y0: number;
  /** right height for a trapezoid; equals y0 for rectangles */
  y1: number;
}

/**
 * The rectangles (or trapezoids) of an n-piece Riemann sum, for drawing.
 * Upper and lower sums sample 17 points per piece, as `riemannSum` does,
 * so the pictures and the sum agree.
 */
export function riemannPieces(f: Fn1, a: number, b: number, n: number, rule: Exclude<RiemannRule, 'simpson'>): RiemannPiece[] {
  const h = (b - a) / n;
  const out: RiemannPiece[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = a + i * h;
    const x1 = x0 + h;
    let y0: number;
    let y1: number;
    switch (rule) {
      case 'left':
        y0 = y1 = f(x0);
        break;
      case 'right':
        y0 = y1 = f(x1);
        break;
      case 'midpoint':
        y0 = y1 = f((x0 + x1) / 2);
        break;
      case 'trapezoid':
        y0 = f(x0);
        y1 = f(x1);
        break;
      default: {
        let best = rule === 'upper' ? -Infinity : Infinity;
        for (let k = 0; k <= 16; k++) {
          const y = f(x0 + (h * k) / 16);
          best = rule === 'upper' ? Math.max(best, y) : Math.min(best, y);
        }
        y0 = y1 = best;
      }
    }
    out.push({ x0, x1, y0, y1 });
  }
  return out;
}

/** The signed area of the pieces: ∑ (y0 + y1)/2 · Δx. */
export function piecesSum(pieces: RiemannPiece[]): number {
  return pieces.reduce((s, p) => s + ((p.y0 + p.y1) / 2) * (p.x1 - p.x0), 0);
}

/**
 * A(x) = ∫ₐˣ f(t) dt at n + 1 evenly spaced points from x0 to x1, by
 * Simpson’s rule on each grid cell (error O(h⁴) per unit length), shifted so
 * that A(a) = 0. Non-finite samples count as 0.
 */
export function accumulationTable(f: Fn1, a: number, x0: number, x1: number, n = 600): { xs: Float64Array; A: Float64Array } {
  const xs = new Float64Array(n + 1);
  const A = new Float64Array(n + 1);
  const h = (x1 - x0) / n;
  const g = (x: number) => {
    const y = f(x);
    return Number.isFinite(y) ? y : 0;
  };
  let prev = g(x0);
  xs[0] = x0;
  for (let i = 1; i <= n; i++) {
    const x = x0 + i * h;
    const next = g(x);
    xs[i] = x;
    A[i] = A[i - 1] + (h / 6) * (prev + 4 * g(x - h / 2) + next);
    prev = next;
  }
  const base = interpolate(xs, A, a);
  for (let i = 0; i <= n; i++) A[i] -= base;
  return { xs, A };
}

/** Linear interpolation in a table on an even grid (clamped at the ends). */
export function interpolate(xs: Float64Array, ys: Float64Array, x: number): number {
  const n = xs.length - 1;
  const t = ((x - xs[0]) / (xs[n] - xs[0])) * n;
  if (t <= 0) return ys[0];
  if (t >= n) return ys[n];
  const i = Math.floor(t);
  const u = t - i;
  return ys[i] * (1 - u) + ys[i + 1] * u;
}

/**
 * Check that F is an antiderivative of f: differentiate F symbolically and
 * compare with f at `samples` points across [a, b]. Returns the derivative
 * so it can be shown.
 */
export function checkAntiderivative(F: Expr, f: Expr, a: number, b: number, samples = 25): { derivative: Expr; agrees: boolean } {
  const derivative = simplify(diff(F));
  const dF = compile1(derivative);
  const g = compile1(f);
  let agrees = true;
  for (let i = 0; i <= samples; i++) {
    const x = a + ((b - a) * (i + 0.37)) / (samples + 1);
    const p = dF(x);
    const q = g(x);
    if (!(Math.abs(p - q) <= 1e-9 * (1 + Math.abs(q)))) agrees = false;
  }
  return { derivative, agrees };
}
