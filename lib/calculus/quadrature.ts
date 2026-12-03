/**
 * Numerical integration as an experiment: the interpolating parabolas behind
 * Simpson’s rule, error tables as n doubles, the empirical order of a rule
 * (the slope of log error against log n), and hit-or-miss Monte Carlo.
 */

import { riemannSum, type Fn1 } from './numeric';

export type QuadratureRule = 'left' | 'right' | 'midpoint' | 'trapezoid' | 'simpson';

/** The rule’s estimate of ∫ₐᵇ f with n panels (Simpson rounds n up to even). */
export function quadrature(f: Fn1, a: number, b: number, n: number, rule: QuadratureRule): number {
  return riemannSum(f, a, b, n, rule);
}

/** The parabola through three points (Lagrange form), as a function. */
export function parabolaThrough(
  x0: number, y0: number, x1: number, y1: number, x2: number, y2: number
): Fn1 {
  return (x) =>
    (y0 * (x - x1) * (x - x2)) / ((x0 - x1) * (x0 - x2)) +
    (y1 * (x - x0) * (x - x2)) / ((x1 - x0) * (x1 - x2)) +
    (y2 * (x - x0) * (x - x1)) / ((x2 - x0) * (x2 - x1));
}

/** n = 2, 4, 8, …, 1024. */
export const DOUBLINGS = Array.from({ length: 10 }, (_, i) => 2 ** (i + 1));

/** |estimate − exact| for each n. */
export function errorSeries(
  f: Fn1, a: number, b: number, exact: number, rule: QuadratureRule, ns: readonly number[] = DOUBLINGS
): number[] {
  return ns.map((n) => Math.abs(quadrature(f, a, b, n, rule) - exact));
}

/**
 * The empirical order p in error ≈ C·n⁻ᵖ: minus the least-squares slope of
 * log error against log n, ignoring errors at the rounding floor. Returns
 * NaN when fewer than two points are usable.
 */
export function empiricalOrder(ns: readonly number[], errors: readonly number[], floor = 1e-13): number {
  const pts: [number, number][] = [];
  ns.forEach((n, i) => {
    if (errors[i] > floor && Number.isFinite(errors[i])) pts.push([Math.log(n), Math.log(errors[i])]);
  });
  if (pts.length < 2) return NaN;
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let sxy = 0;
  let sxx = 0;
  for (const [x, y] of pts) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
  }
  return -sxy / sxx;
}

/**
 * Hit-or-miss Monte Carlo with a box of area `box` and hit probability p:
 * the estimate box·(hits/N) has standard error box·√(p(1 − p)/N).
 */
export function monteCarloStandardError(box: number, p: number, n: number): number {
  return (box * Math.sqrt(p * (1 - p))) / Math.sqrt(Math.max(1, n));
}

/** Darts needed for the standard error to fall to `target`. */
export function dartsToReach(box: number, p: number, target: number): number {
  const s = box * Math.sqrt(p * (1 - p));
  return Math.ceil((s / target) ** 2);
}
