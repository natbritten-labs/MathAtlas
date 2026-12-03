/**
 * Limits, numerically and honestly. Approach a point along h = 10⁻¹, 10⁻²,
 * … and classify what the values do: settle to a number, run off to ±∞,
 * keep oscillating, or stop being defined. Also the ε–δ machinery: the
 * largest δ that works for a given ε, found by scanning the punctured
 * neighbourhood and refining the first failure by bisection.
 *
 * These are numerical experiments, not proofs: a sampled scan can miss a
 * spike narrower than its sample spacing. The demos say so.
 */

import type { Fn1 } from './numeric';

export type LimitResult =
  | { kind: 'finite'; value: number }
  | { kind: 'infinite'; sign: 1 | -1 }
  | { kind: 'oscillates' }
  | { kind: 'undefined' };

/** Step sizes used when approaching a point: scale · 10⁻ᵏ for k = 1 … 8. */
const APPROACH_STEPS = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-8];

/** Snap values that are a rounding error away from an integer: 1.9999999 → 2. */
function snap(v: number): number {
  const r = Math.round(v);
  return Math.abs(v - r) < 1e-6 * Math.max(1, Math.abs(v)) ? r : v;
}

/**
 * The one-sided limit of f at a from the right (side = 1) or left (side = −1),
 * estimated from f(a ± h) for h = scale·10⁻¹ … scale·10⁻⁸.
 */
export function oneSidedLimit(f: Fn1, a: number, side: 1 | -1, scale = 1): LimitResult {
  const values = APPROACH_STEPS.map((h) => f(a + side * h * scale));
  if (values.slice(-4).some((v) => Number.isNaN(v))) return { kind: 'undefined' };
  const last = values[values.length - 1];
  if (!Number.isFinite(last)) return { kind: 'infinite', sign: last > 0 ? 1 : -1 };
  const diffs = values.slice(1).map((v, i) => Math.abs(v - values[i]));
  const n = diffs.length;
  const size = 1 + Math.abs(last);
  // settled: the last two steps barely moved, and the movement is shrinking
  if (diffs[n - 1] < 1e-5 * size && diffs[n - 2] < 1e-4 * size) return { kind: 'finite', value: snap(last) };
  // settling slowly but geometrically (√h-type convergence): Aitken-extrapolate the tail
  const geometric = [1, 2, 3].every((k) => diffs[n - k] <= 0.5 * diffs[n - k - 1]);
  if (geometric && diffs[n - 1] < 1e-2 * size) {
    const [x0, x1, x2] = values.slice(-3);
    const denom = x2 - 2 * x1 + x0;
    const value = Math.abs(denom) > 1e-300 ? x2 - ((x2 - x1) * (x2 - x1)) / denom : x2;
    return { kind: 'finite', value: snap(Math.abs(value) < 1e-9 * (1 + Math.abs(values[0])) ? 0 : value) };
  }
  // growing without bound: one sign, magnitudes increasing, steps not shrinking
  const tail = values.slice(-4);
  const oneSign = tail.every((v) => Math.sign(v) === Math.sign(last) && v !== 0);
  const growing = tail.every((v, i) => i === 0 || Math.abs(v) > Math.abs(tail[i - 1]));
  const notShrinking = diffs[n - 1] >= 0.5 * diffs[n - 2] && diffs[n - 2] >= 0.5 * diffs[n - 3];
  if (oneSign && growing && notShrinking && Math.abs(last) > 4 * Math.abs(values[0])) return { kind: 'infinite', sign: last > 0 ? 1 : -1 };
  return { kind: 'oscillates' };
}

/** Do two one-sided results describe the same limit? */
function sameLimit(l: LimitResult, r: LimitResult): boolean {
  if (l.kind === 'finite' && r.kind === 'finite') return Math.abs(l.value - r.value) < 1e-4 * (1 + Math.abs(l.value));
  if (l.kind === 'infinite' && r.kind === 'infinite') return l.sign === r.sign;
  return false;
}

/** Both one-sided limits, and the two-sided limit when they agree. */
export function twoSidedLimit(f: Fn1, a: number, scale = 1): { left: LimitResult; right: LimitResult; limit: LimitResult | null } {
  const left = oneSidedLimit(f, a, -1, scale);
  const right = oneSidedLimit(f, a, 1, scale);
  return { left, right, limit: sameLimit(left, right) ? (left.kind === 'finite' && right.kind === 'finite' ? { kind: 'finite', value: snap((left.value + right.value) / 2) } : left) : null };
}

/** A readable description of a limit result. */
export function describeLimit(r: LimitResult, format: (v: number) => string = String): string {
  switch (r.kind) {
    case 'finite':
      return format(r.value);
    case 'infinite':
      return r.sign > 0 ? '+∞' : '−∞';
    case 'oscillates':
      return 'does not exist';
    case 'undefined':
      return 'undefined';
  }
}

/** The difference quotient [f(a + h) − f(a)]/h. */
export function differenceQuotient(f: Fn1, a: number, h: number): number {
  return (f(a + h) - f(a)) / h;
}

/**
 * The derivative at a as the limit of difference quotients from each side.
 * Returns both sides so a corner (|x| at 0) shows up as disagreement.
 */
export function derivativeLimits(f: Fn1, a: number): { left: LimitResult; right: LimitResult; value: number | null } {
  const fa = f(a);
  if (!Number.isFinite(fa)) return { left: { kind: 'undefined' }, right: { kind: 'undefined' }, value: null };
  const q = (x: number) => (f(x) - fa) / (x - a);
  const left = oneSidedLimit(q, a, -1, 0.1);
  const right = oneSidedLimit(q, a, 1, 0.1);
  const value = left.kind === 'finite' && right.kind === 'finite' && sameLimit(left, right) ? snap((left.value + right.value) / 2) : null;
  return { left, right, value };
}

/**
 * Wrap f so that a point where it is undefined but the function is
 * continuous around it (sin x/x at 0, x sin(1/x) at 0) gets the value of the
 * surrounding curve. Genuine poles stay non-finite.
 */
export function fillRemovable(f: Fn1): Fn1 {
  return (x) => {
    const y = f(x);
    if (Number.isFinite(y)) return y;
    const { limit } = twoSidedLimit(f, x, 0.01 * Math.max(1, Math.abs(x)));
    return limit?.kind === 'finite' ? limit.value : y;
  };
}

// ---------------------------------------------------------------- ε–δ

/** Offsets (as fractions of δ_max) scanned outward from a: log-spaced near a, then even. */
const OFFSETS: number[] = (() => {
  const out: number[] = [];
  for (let i = 0; i < 1500; i++) out.push(10 ** (-9 + (9 * i) / 1500));
  for (let i = 1; i <= 2000; i++) out.push(i / 2000);
  return out.sort((p, q) => p - q);
})();

/**
 * The largest δ ≤ δ_max such that every x with 0 < |x − a| < δ has
 * |f(x) − L| < ε, or 0 when none works (the first failure is closer than
 * 10⁻⁹ δ_max). Also reports each side separately.
 */
export function largestDelta(
  f: Fn1,
  a: number,
  L: number,
  eps: number,
  deltaMax = 1
): { delta: number; left: number; right: number } {
  const fails = (x: number) => {
    const y = f(x);
    return !(Math.abs(y - L) < eps);
  };
  const side = (s: 1 | -1) => {
    let good = 0;
    for (const t of OFFSETS) {
      const d = t * deltaMax;
      if (fails(a + s * d)) {
        if (good === 0) return 0;
        // refine the boundary between the last good offset and this bad one
        let lo = good;
        let hi = d;
        for (let i = 0; i < 50; i++) {
          const mid = (lo + hi) / 2;
          if (fails(a + s * mid)) hi = mid;
          else lo = mid;
        }
        return lo;
      }
      good = d;
    }
    return deltaMax;
  };
  const left = side(-1);
  const right = side(1);
  return { delta: Math.min(left, right), left, right };
}

/**
 * Check a proposed δ: the point in 0 < |x − a| < δ where f strays furthest
 * from L (sampled), and whether everything stays within ε.
 */
export function checkDelta(f: Fn1, a: number, L: number, eps: number, delta: number, n = 1200): { works: boolean; worstX: number; worstGap: number } {
  let worstX = a;
  let worstGap = 0;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    // denser near a, where trouble usually lives
    const d = delta * t * t;
    for (const x of [a - d, a + d]) {
      const y = f(x);
      const gap = Number.isFinite(y) ? Math.abs(y - L) : Infinity;
      if (gap > worstGap) {
        worstGap = gap;
        worstX = x;
      }
    }
  }
  return { works: worstGap < eps, worstX, worstGap };
}

// ---------------------------------------------------------------- plotting help

/**
 * A y-range that shows the bulk of f on [xMin, xMax] without letting a pole
 * flatten everything: the 4th to 96th percentile of sampled values, padded.
 */
export function autoRange(f: Fn1, xMin: number, xMax: number, n = 400): [number, number] {
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) {
    const y = f(xMin + ((xMax - xMin) * i) / n);
    if (Number.isFinite(y)) ys.push(y);
  }
  if (ys.length < 2) return [-1, 1];
  ys.sort((p, q) => p - q);
  let lo = ys[Math.floor(ys.length * 0.04)];
  let hi = ys[Math.ceil(ys.length * 0.96) - 1];
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.15;
  return [lo - pad, hi + pad];
}
