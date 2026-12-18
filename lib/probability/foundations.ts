/**
 * Foundations: the problem of points that Pascal and Fermat solved in 1654, Kolmogorov's axioms
 * on a finite space, and why the axioms ask for countable additivity: the rational numbers can be
 * covered by intervals of total length as small as you like.
 */

import { choose } from '@/lib/statistics/distributions';
import type { Rng } from './random';

/**
 * The problem of points: a game to a fixed score is stopped when player A needs `a` more wins and
 * B needs `b`. Each round A wins with probability p. Fermat's answer: imagine a + b − 1 more
 * rounds; A takes the stakes if A wins at least a of them.
 */
export function pointsShare(a: number, b: number, p = 0.5): number {
  if (a <= 0) return 1;
  if (b <= 0) return 0;
  const n = a + b - 1;
  let s = 0;
  for (let k = a; k <= n; k++) s += choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
  return s;
}

/** Pascal's way: the value of a position is the average of the two positions after one more round. */
export function pointsShareRecursive(a: number, b: number, p = 0.5, memo = new Map<string, number>()): number {
  if (a <= 0) return 1;
  if (b <= 0) return 0;
  const key = `${a},${b}`;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const v = p * pointsShareRecursive(a - 1, b, p, memo) + (1 - p) * pointsShareRecursive(a, b - 1, p, memo);
  memo.set(key, v);
  return v;
}

/** Play the interrupted game out: does A win? */
export function playOut(rng: Rng, a: number, b: number, p = 0.5): boolean {
  let x = a;
  let y = b;
  while (x > 0 && y > 0) {
    if (rng() < p) x--;
    else y--;
  }
  return x <= 0;
}

// ---------------------------------------------------------------------------
// A finite probability space
// ---------------------------------------------------------------------------

/**
 * Check Kolmogorov's axioms for weights on a finite set: every probability non-negative, total 1.
 * (Additivity then holds automatically when events get the sum of their outcomes' weights.)
 */
export function axiomCheck(weights: readonly number[]) {
  const total = weights.reduce((a, b) => a + b, 0);
  return {
    nonNegative: weights.every((w) => w >= 0),
    total,
    normalised: Math.abs(total - 1) < 1e-9,
  };
}

/** P(event) for an event given as a set of outcome indices. */
export function measure(weights: readonly number[], event: ReadonlySet<number>): number {
  let s = 0;
  event.forEach((i) => (s += weights[i] ?? 0));
  return s;
}

// ---------------------------------------------------------------------------
// Covering the rationals
// ---------------------------------------------------------------------------

/** The first `count` distinct rationals in [0, 1], listed by denominator: 0, 1, 1/2, 1/3, 2/3, 1/4, … */
export function rationals(count: number): { p: number; q: number; value: number }[] {
  const out: { p: number; q: number; value: number }[] = [];
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
  for (let q = 1; out.length < count; q++)
    for (let p = 0; p <= q && out.length < count; p++) if (gcd(p, q) === 1) out.push({ p, q, value: p / q });
  return out;
}

/**
 * Cover the k-th listed rational (k = 1, 2, …) by an interval of length ε/2ᵏ. The total length is
 * below ε however many rationals are listed, so a uniform random point lands in the cover with
 * probability at most ε: the rationals together have probability 0.
 */
export function coverIntervals(count: number, eps: number) {
  return rationals(count).map((r, i) => {
    const len = eps / 2 ** (i + 1);
    return { ...r, lo: r.value - len / 2, hi: r.value + len / 2, length: len };
  });
}

/** Total length of the union of intervals, clipped to [0, 1]. */
export function unionLength(intervals: readonly { lo: number; hi: number }[]): number {
  const xs = intervals
    .map((iv) => [Math.max(0, iv.lo), Math.min(1, iv.hi)] as const)
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let curLo = -1;
  let curHi = -1;
  for (const [a, b] of xs) {
    if (a > curHi) {
      if (curHi > curLo) total += curHi - curLo;
      curLo = a;
      curHi = b;
    } else curHi = Math.max(curHi, b);
  }
  if (curHi > curLo) total += curHi - curLo;
  return total;
}
