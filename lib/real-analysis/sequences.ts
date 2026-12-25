/** Tails, subsequences, and the bisection that proves Bolzano and Weierstrass's theorem. */
import type { Expr } from '@/lib/calculus/expr';
import { atInfinity } from './duel';
import { compileInterval, rangeOf } from './interval';

export type Terms = (n: number) => number;

/** sup and inf of a_N, a_{N+1}, … over the terms that were computed; sup < inf where none of them has a value. */
export function envelopes(a: Terms, count: number): { sup: Float64Array; inf: Float64Array; values: Float64Array } {
  const values = Float64Array.from({ length: count }, (_, k) => a(k + 1));
  const [sup, inf] = [new Float64Array(count), new Float64Array(count)];
  let [hi, lo] = [-Infinity, Infinity];
  for (let k = count - 1; k >= 0; k--) {
    if (!Number.isNaN(values[k])) [hi, lo] = [Math.max(hi, values[k]), Math.min(lo, values[k])];
    [sup[k], inf[k]] = [hi, lo];
  }
  return { sup, inf, values };
}

/** Certain bounds for every term from N on, by treating 1/n as a real number in (0, 1/N]. */
export function tailBounds(e: Expr, N: number): { lo: number; hi: number } | null {
  try {
    const f = compileInterval(atInfinity(e), { v: 't', zero: 0, whole: true });
    const r = rangeOf(f, 0, 1 / N, 1e-4, 200);
    return r && { lo: r.minLo, hi: r.maxHi };
  } catch {
    return null;
  }
}

export interface Hunt {
  lo: number;
  hi: number;
  /** How many of the terms looked at fall in the lower and the upper half. */
  low: number;
  high: number;
  went: 'low' | 'high';
  /** The term picked from the half that was kept: later than all picked before it. */
  pick: number | null;
}

/**
 * Halve the box again and again, each time keeping a half with infinitely many terms. A computer can
 * only count the terms it has, so it keeps the half that holds more of the first `count`.
 */
export function hunt(values: ArrayLike<number>, lo: number, hi: number, stages: number, prefer?: (stage: number) => 'low' | 'high' | null): Hunt[] {
  const out: Hunt[] = [];
  let last = 0;
  let [a, b] = [lo, hi];
  let alive = Array.from({ length: values.length }, (_, k) => k).filter((k) => values[k] >= lo && values[k] <= hi);
  for (let s = 0; s < stages; s++) {
    const m = (a + b) / 2;
    const later = alive.filter((k) => k + 1 > last);
    const lower = later.filter((k) => values[k] <= m);
    const upper = later.filter((k) => values[k] >= m);
    if (!lower.length && !upper.length) break;
    const wish = prefer?.(s) ?? null;
    const went = wish === 'low' && lower.length ? 'low' : wish === 'high' && upper.length ? 'high' : lower.length >= upper.length ? 'low' : 'high';
    alive = went === 'low' ? lower : upper;
    const pick = alive.length ? alive[0] + 1 : null;
    out.push({ lo: a, hi: b, low: lower.length, high: upper.length, went, pick });
    if (pick) last = pick;
    if (went === 'low') b = m;
    else a = m;
  }
  return out;
}

/** Record-close returns: the terms that come closer to `target` than every term before them. */
export function closing(a: Terms, target: number, count: number): { n: number; gap: number }[] {
  const out: { n: number; gap: number }[] = [];
  let best = Infinity;
  for (let n = 1; n <= count; n++) {
    const gap = Math.abs(a(n) - target);
    if (gap < best) out.push({ n, gap: (best = gap) });
  }
  return out;
}

/** x, g(x), g(g(x)), … until it leaves the reals. */
export function iterate(g: (x: number) => number, x0: number, steps: number): number[] {
  const out = [x0];
  for (let k = 0; k < steps; k++) {
    const y = g(out[k]);
    if (!Number.isFinite(y) || Math.abs(y) > 1e12) break;
    out.push(y);
  }
  return out;
}

/** Is a computed run rising, falling, or neither? Differences at rounding level count as standing still. */
export function trend(run: readonly number[]): 'up' | 'down' | 'still' | 'mixed' {
  let [up, down] = [false, false];
  for (let k = 1; k < run.length; k++) {
    const d = run[k] - run[k - 1];
    if (Math.abs(d) <= 4e-16 * Math.max(1, Math.abs(run[k]))) continue;
    if (d > 0) up = true;
    else down = true;
  }
  return up && down ? 'mixed' : up ? 'up' : down ? 'down' : 'still';
}
