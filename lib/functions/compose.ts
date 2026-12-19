import type { Fn, Point } from './formula';
import type { Line } from './lines';

/** Chaining functions, and applying one to its own output over and over. */
export const compose = (outer: Fn, inner: Fn): Fn => (x) => outer(inner(x));

/** Inputs in [lo, hi] where the two orders agree, up to rounding, checked on an even grid. */
export function ordersAgree(f: Fn, g: Fn, lo: number, hi: number, n = 200): { same: number; compared: number } {
  let same = 0;
  let compared = 0;
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n;
    const p = f(g(x));
    const q = g(f(x));
    if (!Number.isFinite(p) || !Number.isFinite(q)) continue;
    compared++;
    if (Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(p), Math.abs(q))) same++;
  }
  return { same, compared };
}

/** Compose two straight-line functions: first `p`, then `q`. */
export const lineThen = (p: Line, q: Line): Line => ({ m: p.m * q.m, c: q.m * p.c + q.c });

/** The input a line leaves alone, or null when there is none (or every input is). */
export const fixedPoint = ({ m, c }: Line): number | null => (m === 1 ? null : c / (1 - m) + 0);

export type Fate =
  | { kind: 'settles'; at: number; steps: number }
  | { kind: 'cycles'; points: number[]; steps: number }
  | { kind: 'escapes'; steps: number }
  | { kind: 'stuck'; steps: number }
  /** Still moving steadily one way (or closing in from both sides) when the steps ran out. */
  | { kind: 'drifts'; at: number }
  | { kind: 'wanders' };

/** x, f(x), f(f(x)), …: at most n + 1 values, stopping when one is undefined or astronomically large. */
export function orbit(f: Fn, x0: number, n: number): number[] {
  const out = [x0];
  for (let i = 0; i < n; i++) {
    const y = f(out[i]);
    if (!Number.isFinite(y)) break;
    out.push(y);
    if (Math.abs(y) > 1e12) break;
  }
  return out;
}

/** What becomes of an orbit after many steps. */
export function fateOf(f: Fn, x0: number, n = 5000): Fate {
  const xs = orbit(f, x0, n);
  const last = xs[xs.length - 1];
  if (Math.abs(last) > 1e12) return { kind: 'escapes', steps: xs.length - 1 };
  if (xs.length <= n) return { kind: 'stuck', steps: xs.length - 1 };
  const tolerance = 1e-9 * Math.max(1, Math.abs(last));
  for (let p = 1; p <= 16; p++) {
    let repeats = true;
    for (let k = 0; k < 2 * p && repeats; k++) repeats = Math.abs(xs[n - k] - xs[n - k - p]) <= tolerance;
    if (!repeats) continue;
    const points = xs.slice(n - p + 1);
    const near = Math.max(1e-3, tolerance);
    let steps = 0;
    for (let k = n - p; k >= 0; k--) {
      if (Math.abs(xs[k] - xs[k + p]) > near) {
        steps = k + 1;
        break;
      }
    }
    return p === 1 ? { kind: 'settles', at: last, steps } : { kind: 'cycles', points: points.sort((a, b) => a - b), steps };
  }
  // Compare each value with the one p steps before, over the last stretch: a slow approach or a slow
  // climb moves the same way every time, which a truly wandering orbit does not.
  for (const p of [1, 2]) {
    let steady = true;
    for (let k = 0; k < 200 && steady; k++) steady = Math.sign(xs[n - k] - xs[n - k - p]) === Math.sign(xs[n - k - p] - xs[n - k - 2 * p]);
    if (steady) return { kind: 'drifts', at: last };
  }
  return { kind: 'wanders' };
}

/** The staircase of an orbit between y = f(x) and y = x. */
export function cobweb(xs: readonly number[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i + 1 < xs.length; i++) out.push([xs[i], i === 0 ? 0 : xs[i]], [xs[i], xs[i + 1]], [xs[i + 1], xs[i + 1]]);
  return out;
}
