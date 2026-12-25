import { compare, frac, type Fraction } from './fraction';

/** The middle-thirds Cantor set and its staircase, in exact arithmetic at any depth. */

export interface TernaryDigits {
  /** Digits before the pattern starts to repeat. */
  head: number[];
  /** The repeating digits; empty when the expansion ends. */
  cycle: number[];
}

/**
 * Base-three digits of a fraction in [0, 1]. A fraction with two expansions gets the one without a
 * digit 1 where there is one, which is the one the Cantor set cares about.
 */
export function ternary(x: Fraction, limit = 4000): TernaryDigits | null {
  if (x.n < 0n || x.n > x.d) throw new Error('Outside the interval from 0 to 1');
  if (x.n === x.d) return { head: [], cycle: [2] };
  const seen = new Map<bigint, number>();
  const head: number[] = [];
  let r = x.n;
  while (r !== 0n) {
    const at = seen.get(r);
    if (at !== undefined) return { head: head.slice(0, at), cycle: head.slice(at) };
    if (head.length >= limit) return null;
    seen.set(r, head.length);
    r *= 3n;
    const digit = r / x.d;
    head.push(Number(digit));
    r -= digit * x.d;
  }
  // 0.…1 ends here, and is the same number as 0.…0222…
  if (head[head.length - 1] === 1) return { head: [...head.slice(0, -1), 0], cycle: [2] };
  return { head, cycle: [] };
}

/** The round that removes x, or 0 if it is never removed. null when the pattern is too long to find. */
export function removedInRound(x: Fraction): number | null {
  const t = ternary(x);
  if (!t) return null;
  const at = [...t.head, ...t.cycle].indexOf(1);
  return at + 1;
}

/** The height of the staircase over a fraction, as an exact fraction. */
export function staircase(x: Fraction): Fraction | null {
  if (x.n <= 0n) return frac(0);
  if (x.n >= x.d) return frac(1);
  const t = ternary(x);
  if (!t) return null;
  const all = [...t.head, ...t.cycle];
  const one = all.indexOf(1);
  let n = 0n;
  if (one >= 0) {
    for (let i = 0; i < one; i++) n = 2n * n + (all[i] === 2 ? 1n : 0n);
    return frac(2n * n + 1n, 1n << BigInt(one + 1));
  }
  for (const d of t.head) n = 2n * n + (d === 2 ? 1n : 0n);
  if (!t.cycle.length) return frac(n, 1n << BigInt(t.head.length));
  let c = 0n;
  for (const d of t.cycle) c = 2n * c + (d === 2 ? 1n : 0n);
  const period = (1n << BigInt(t.cycle.length)) - 1n;
  return frac(n * period + c, period << BigInt(t.head.length));
}

export interface Window3 {
  /** The window is [left / 3^depth, (left + width) / 3^depth]. */
  left: bigint;
  depth: number;
}

export interface CantorPiece {
  /** Ends as shares of the window. */
  a: number;
  b: number;
  /** Rounds of removal this piece has survived, or the round that removed it. */
  round: number;
}

/**
 * The pieces of the round-n approximation that meet [x0, x0 + size], given as exact fractions, and
 * the gaps between them. Pieces narrower than `finest` of the window are not cut any further.
 */
export function piecesInWindow(x0: Fraction, size: Fraction, round: number, finest = 0.002): { kept: CantorPiece[]; gaps: CantorPiece[] } {
  const kept: CantorPiece[] = [];
  const gaps: CantorPiece[] = [];
  // Work in units of 1 / (3^k · D), with D the common denominator of the window.
  const D = x0.d * size.d;
  const L = x0.n * size.d;
  const W = size.n * x0.d;
  const share = (num: bigint, pow: bigint) => {
    // (num / 3^k − L / D) / (W / D), as a double
    const top = num * D - L * pow;
    const bottom = W * pow;
    return ratio(top, bottom);
  };
  const go = (index: bigint, k: number, pow: bigint) => {
    const a = share(index, pow);
    const b = share(index + 1n, pow);
    if (b < 0 || a > 1) return;
    if (k >= round || b - a < finest) {
      kept.push({ a, b, round: k });
      return;
    }
    const p = pow * 3n;
    go(3n * index, k + 1, p);
    const [g0, g1] = [share(3n * index + 1n, p), share(3n * index + 2n, p)];
    if (g1 >= 0 && g0 <= 1) gaps.push({ a: g0, b: g1, round: k + 1 });
    go(3n * index + 2n, k + 1, p);
  };
  go(0n, 0, 1n);
  return { kept, gaps };
}

function ratio(top: bigint, bottom: bigint): number {
  const scale = 1n << 60n;
  const q = (top * scale) / bottom;
  return Number(q) / 2 ** 60;
}

/** Digits 0, 1 or 2 averaged two Cantor points at a time: x + y = s with x and y in the Cantor set. */
export function splitIntoCantor(s: Fraction, digits = 40): { x: number[]; y: number[] } {
  // s/2 lies in [0, 1]; a digit 0, 1 or 2 of s/2 is (0+0)/2, (0+2)/2 or (2+2)/2.
  let r = frac(s.n, 2n * s.d);
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < digits; i++) {
    const n = r.n * 3n;
    let d = n / r.d;
    if (d > 2n) d = 2n;
    r = frac(n - d * r.d, r.d);
    x.push(d === 0n ? 0 : 2);
    y.push(d === 2n ? 2 : 0);
  }
  return { x, y };
}

export const fromDigits = (digits: readonly number[], base: number) => digits.reduceRight((sum, d) => (sum + d) / base, 0);

/** Whether a closed interval contains a point of the Cantor set, by exact descent on doubles. */
export function meetsCantor(a: number, b: number): boolean {
  let [lo, hi] = [0, 1];
  for (let k = 0; k < 60; k++) {
    if (b < lo || a > hi) return false;
    // An end of a piece is a point of the set.
    if ((a <= lo && lo <= b) || (a <= hi && hi <= b)) return true;
    const third = (hi - lo) / 3;
    if (b < hi - third) hi = lo + third;
    else if (a > lo + third) lo = hi - third;
    else return a <= lo + third || b >= hi - third;
  }
  return true;
}

/** Cantor's function on a double, good to rounding error. */
export function cantorFunction(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let y = 0;
  let half = 0.5;
  let r = x;
  for (let k = 0; k < 52; k++) {
    r *= 3;
    if (r >= 2) {
      y += half;
      r -= 2;
    } else if (r >= 1) return y + half;
    half /= 2;
  }
  return y;
}

// ------------------------------------------------------------------ fat Cantor sets

/**
 * A Cantor set of measure m, 0 ≤ m < 1. Round k removes from the middle of each of the 2^(k−1)
 * pieces a gap of length 2(1 − m)/4^k, so round k removes (1 − m)/2^k altogether.
 */
export const fatPiece = (m: number, k: number) => m * 2 ** -k + (1 - m) * 4 ** -k;
export const fatGap = (m: number, k: number) => 2 * (1 - m) * 4 ** -k;

/** Measure of the part of the fat Cantor set to the left of x. */
export function fatCumulative(m: number, x: number, depth = 60): number {
  if (x <= 0) return 0;
  if (x >= 1) return m;
  let lo = 0;
  let sum = 0;
  for (let k = 1; k <= depth; k++) {
    const piece = fatPiece(m, k);
    const right = lo + piece + fatGap(m, k);
    if (x < lo + piece) continue;
    sum += m * 2 ** -k;
    if (x <= right) return sum;
    lo = right;
  }
  return sum;
}

/** The pieces left after k rounds. */
export function fatPieces(m: number, k: number): [number, number][] {
  let starts = [0];
  for (let j = 1; j <= k; j++) starts = starts.flatMap((s) => [s, s + fatPiece(m, j) + fatGap(m, j)]);
  const w = fatPiece(m, k);
  return starts.map((s) => [s, s + w]);
}

/** The point of the fat Cantor set reached by the given turns (0 left, 1 right). */
export function fatPoint(m: number, turns: readonly number[]): number {
  let lo = 0;
  turns.forEach((t, i) => {
    if (t) lo += fatPiece(m, i + 1) + fatGap(m, i + 1);
  });
  return lo;
}

/** Whether a closed interval contains a point of the fat Cantor set. */
export function meetsFat(m: number, a: number, b: number): boolean {
  let lo = 0;
  let w = 1;
  for (let k = 1; k <= 45; k++) {
    if (b < lo || a > lo + w) return false;
    if ((a <= lo && lo <= b) || (a <= lo + w && lo + w <= b)) return true;
    const piece = fatPiece(m, k);
    const right = lo + piece + fatGap(m, k);
    if (b < right) {
      if (a > lo + piece) return false;
    } else lo = right;
    w = piece;
  }
  return true;
}

export const inOrder = (a: Fraction, b: Fraction) => compare(a, b) <= 0;
