/** Tails, subsequences, and the bisection that proves Bolzano and Weierstrass's theorem. */
import type { Expr } from '@/lib/calculus/expr';
import { rangeOf } from './interval';
import { tailOf } from './tail';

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

/** Certain bounds for every term from N on, by treating 1/n as a real number in (0, 1/N]. Null if a term might have no value. */
export function tailBounds(e: Expr, N: number): { lo: number; hi: number } | null {
  const tail = tailOf(e);
  if (!tail.form || !tail.defined(N)) return null;
  const r = rangeOf(tail.form, 0, (1 / N) * (1 + 2 ** -50), 1e-4, 200);
  return r && { lo: r.minLo, hi: r.maxHi };
}

/**
 * The height on which the strips that hold whole tails close, if they do. One narrow strip is not
 * enough, since every term may keep jumping about inside it: it has to go on getting narrower.
 */
export function closesOn(e: Expr): number | null {
  const tail = tailOf(e);
  const strips = [1e9, 1e12, 1e15].map((N) => tail.bounds(N, 1));
  const widths = strips.map((s) => (s ? s.hi - s.lo : Infinity));
  const last = strips[2];
  if (!last || !(widths[0] < 1e-3)) return null;
  const middle = (last.lo + last.hi) / 2;
  const rounding = 1e-14 * Math.max(1e-300, Math.abs(middle));
  const closing = [1, 2].every((k) => widths[k] <= Math.max(rounding, widths[k - 1] / 4));
  return closing ? middle : null;
}

/** The highest and lowest terms far out seem to have settled at these heights. Judged from stretches of terms, so never certain. */
export function settledAt(a: Terms): { sup: number | null; inf: number | null } {
  const stretches = [1e4, 3e4, 1e5, 1e7, 1e9, 1e12].map((from) => {
    let [hi, lo] = [-Infinity, Infinity];
    for (let k = 0; k < 1500; k++) {
      const v = a(from + k);
      if (!Number.isNaN(v)) [hi, lo] = [Math.max(hi, v), Math.min(lo, v)];
    }
    return { hi, lo };
  });
  const rest = (v: number[]) => {
    const end = v[v.length - 1];
    return v.every((x) => Math.abs(x - end) < 2e-3 * Math.max(1, Math.abs(end))) ? end : null;
  };
  return { sup: rest(stretches.map((s) => s.hi)), inf: rest(stretches.map((s) => s.lo)) };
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
