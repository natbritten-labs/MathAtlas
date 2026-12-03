/**
 * Local approximation: the tangent line and its quadratic error, the
 * second-order Taylor polynomial, and l’Hôpital’s rule applied symbolically
 * as many times as a 0/0 form demands.
 */

import { compile1, diff, simplify, type Expr } from './expr';
import type { Fn1 } from './numeric';

/** L(x) = f(a) + f′(a)(x − a). */
export function linearization(fa: number, dfa: number, a: number): Fn1 {
  return (x) => fa + dfa * (x - a);
}

/** Q(x) = f(a) + f′(a)(x − a) + f″(a)(x − a)²/2. */
export function quadraticApproximation(fa: number, dfa: number, ddfa: number, a: number): Fn1 {
  return (x) => fa + dfa * (x - a) + (ddfa * (x - a) ** 2) / 2;
}

/**
 * The slope of log|E| against log|Δx| for the tangent-line error
 * E(Δx) = f(a + Δx) − L(a + Δx), fitted by least squares over Δx from
 * `lo` to `hi` (log-spaced). For a smooth f with f″(a) ≠ 0 it is 2.
 */
export function errorOrder(f: Fn1, fa: number, dfa: number, a: number, lo = 1e-3, hi = 1e-1, n = 24): number {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < n; i++) {
    const dx = lo * (hi / lo) ** (i / (n - 1));
    const e = Math.abs(f(a + dx) - fa - dfa * dx);
    if (e > 0 && Number.isFinite(e)) {
      xs.push(Math.log(dx));
      ys.push(Math.log(e));
    }
  }
  const m = xs.length;
  if (m < 2) return NaN;
  const mx = xs.reduce((s, v) => s + v, 0) / m;
  const my = ys.reduce((s, v) => s + v, 0) / m;
  let num = 0;
  let den = 0;
  for (let i = 0; i < m; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return num / den;
}

export interface LHopitalStage {
  /** how many times both sides have been differentiated */
  order: number;
  num: Expr;
  den: Expr;
  /** values at a */
  numAt: number;
  denAt: number;
}

const ZERO_TOL = 1e-9;

/**
 * Apply l’Hôpital’s rule at x = a: differentiate numerator and denominator
 * (separately, not as a quotient) until they are no longer both zero.
 * The last stage holds the limit numAt/denAt. Capped at `maxOrder`.
 */
export function lhopitalStages(num: Expr, den: Expr, a: number, maxOrder = 4): LHopitalStage[] {
  const stages: LHopitalStage[] = [];
  let p = num;
  let q = den;
  for (let order = 0; order <= maxOrder; order++) {
    const numAt = compile1(p)(a);
    const denAt = compile1(q)(a);
    stages.push({ order, num: p, den: q, numAt, denAt });
    const bothZero = Math.abs(numAt) < ZERO_TOL && Math.abs(denAt) < ZERO_TOL;
    if (!bothZero) break;
    p = simplify(diff(p));
    q = simplify(diff(q));
  }
  return stages;
}
