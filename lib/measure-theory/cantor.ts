import { frac, type Fraction } from './fraction';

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
  if (x.n < BigInt(0) || x.n > x.d) throw new Error('Outside the interval from 0 to 1');
  if (x.n === x.d) return { head: [], cycle: [2] };
  const seen = new Map<bigint, number>();
  const head: number[] = [];
  let r = x.n;
  while (r !== BigInt(0)) {
    const at = seen.get(r);
    if (at !== undefined) return { head: head.slice(0, at), cycle: head.slice(at) };
    if (head.length >= limit) return null;
    seen.set(r, head.length);
    r *= BigInt(3);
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
  if (x.n <= BigInt(0)) return frac(0);
  if (x.n >= x.d) return frac(1);
  const t = ternary(x);
  if (!t) return null;
  const all = [...t.head, ...t.cycle];
  const one = all.indexOf(1);
  let n = BigInt(0);
  if (one >= 0) {
    for (let i = 0; i < one; i++) n = BigInt(2) * n + (all[i] === 2 ? BigInt(1) : BigInt(0));
    return frac(BigInt(2) * n + BigInt(1), BigInt(1) << BigInt(one + 1));
  }
  for (const d of t.head) n = BigInt(2) * n + (d === 2 ? BigInt(1) : BigInt(0));
  if (!t.cycle.length) return frac(n, BigInt(1) << BigInt(t.head.length));
  let c = BigInt(0);
  for (const d of t.cycle) c = BigInt(2) * c + (d === 2 ? BigInt(1) : BigInt(0));
  const period = (BigInt(1) << BigInt(t.cycle.length)) - BigInt(1);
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
    const b = share(index + BigInt(1), pow);
    if (b < 0 || a > 1) return;
    if (k >= round || b - a < finest) {
      kept.push({ a, b, round: k });
      return;
    }
    const p = pow * BigInt(3);
    go(BigInt(3) * index, k + 1, p);
    const [g0, g1] = [share(BigInt(3) * index + BigInt(1), p), share(BigInt(3) * index + BigInt(2), p)];
    if (g1 >= 0 && g0 <= 1) gaps.push({ a: g0, b: g1, round: k + 1 });
    go(BigInt(3) * index + BigInt(2), k + 1, p);
  };
  go(BigInt(0), 0, BigInt(1));
  return { kept, gaps };
}

function ratio(top: bigint, bottom: bigint): number {
  const scale = BigInt(1) << BigInt(60);
  const q = (top * scale) / bottom;
  return Number(q) / 2 ** 60;
}

/** Digits 0, 1 or 2 averaged two Cantor points at a time: x + y = s with x and y in the Cantor set. */
export function splitIntoCantor(s: Fraction, digits = 40): { x: number[]; y: number[] } {
  // s/2 lies in [0, 1]; a digit 0, 1 or 2 of s/2 is (0+0)/2, (0+2)/2 or (2+2)/2.
  let r = frac(s.n, BigInt(2) * s.d);
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < digits; i++) {
    const n = r.n * BigInt(3);
    let d = n / r.d;
    if (d > BigInt(2)) d = BigInt(2);
    r = frac(n - d * r.d, r.d);
    x.push(d === BigInt(0) ? 0 : 2);
    y.push(d === BigInt(2) ? 2 : 0);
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


/** The staircase over a fraction from 0 to 1, rounded down to `digits` binary places, as a whole number of units 2^−digits. */
export function staircaseUnits(x: Fraction, digits: number): bigint {
  if (x.n <= BigInt(0)) return BigInt(0);
  if (x.n >= x.d) return BigInt(1) << BigInt(digits);
  let [r, out] = [x.n, BigInt(0)];
  for (let i = 0; i < digits; i++) {
    r *= BigInt(3);
    const d = r / x.d;
    r -= d * x.d;
    if (d === BigInt(1)) return ((out << BigInt(1)) + BigInt(1)) << BigInt(digits - i - 1);
    out = (out << BigInt(1)) + (d === BigInt(2) ? BigInt(1) : BigInt(0));
  }
  return out;
}
