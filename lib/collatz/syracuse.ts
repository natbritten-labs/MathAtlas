/**
 * The Syracuse map and the random variables behind Tao's 2019 theorem, for the Almost All lesson.
 *
 * Syr(N), for odd N, is the largest odd number dividing 3N + 1: Syr(N) = (3N + 1)/2^a with
 * a = ν₂(3N + 1). Each Syracuse step does exactly one multiplication by 3, so
 *   Syrⁿ(N) = 3ⁿ 2^{−(a₁+…+aₙ)} N + (a small offset),
 * and the orbit is governed by the valuations a₁, a₂, …. Among odd N, a = ν₂(3N + 1) equals k for a
 * proportion 2^{−k} (exactly, over any 2^{k+1} consecutive odd numbers), and Tao's Proposition 1.9
 * makes precise the heuristic that for typical N the first n valuations behave like n independent
 * Geom(2) variables (T. Tao, "Almost all orbits of the Collatz map attain almost bounded values",
 * Forum Math. Pi 10 (2022) e12, arXiv:1909.03562, Definition 1.7 and Heuristic 1.8).
 *
 * Each step then multiplies by 3/2^a, whose logarithm has mean log 3 − 2 log 2 = log(3/4) < 0.
 */

import { ONE, ZERO, THREE, TWO, logBig } from './core';
import type { Rng } from '@/lib/rl/random';

/** The 2-adic valuation of a non-zero BigInt: how many times 2 divides it. */
export function nu2(n: bigint): number {
  if (n === ZERO) throw new RangeError('ν₂(0) is infinite');
  let x = n < ZERO ? -n : n;
  let k = 0;
  // Strip 32 bits at a time while possible, then single bits.
  const MASK = BigInt(0xffffffff);
  const SHIFT = BigInt(32);
  while ((x & MASK) === ZERO) {
    x >>= SHIFT;
    k += 32;
  }
  while ((x & ONE) === ZERO) {
    x >>= ONE;
    k++;
  }
  return k;
}

/** The odd part of a positive integer. */
export function oddPart(n: bigint): bigint {
  if (n <= ZERO) throw new RangeError('oddPart needs a positive integer');
  return n >> BigInt(nu2(n));
}

/** One Syracuse step from an odd positive N: the next odd value and the valuation a = ν₂(3N + 1). */
export function syracuseStep(n: bigint): { next: bigint; a: number } {
  if (n <= ZERO || (n & ONE) === ZERO) throw new RangeError('syracuseStep needs an odd positive integer');
  const m = THREE * n + ONE;
  const a = nu2(m);
  return { next: m >> BigInt(a), a };
}

/**
 * The valuations a₁, a₂, … along the Syracuse orbit of the odd part of `start`, stopping when the
 * orbit reaches 1 (the step from 1 to itself, with a = 2, is not counted) or after `maxSteps`.
 */
export function orbitValuations(start: bigint, maxSteps = 100_000): { valuations: number[]; reachedOne: boolean } {
  let x = oddPart(start);
  const valuations: number[] = [];
  while (x !== ONE && valuations.length < maxSteps) {
    const { next, a } = syracuseStep(x);
    valuations.push(a);
    x = next;
  }
  return { valuations, reachedOne: x === ONE };
}

/** ν₂(3N + 1) for `count` consecutive odd N, starting at the first odd number ≥ `from`. */
export function valuationsOfOddRange(from: bigint, count: number): number[] {
  let n = from < ONE ? ONE : from;
  if ((n & ONE) === ZERO) n += ONE;
  const out: number[] = [];
  for (let i = 0; i < count; i++, n += TWO) out.push(nu2(THREE * n + ONE));
  return out;
}

/** P(Geom(2) = a) = 2^{−a} for a ≥ 1. */
export function geometricPmf(a: number): number {
  return a >= 1 && Number.isInteger(a) ? 2 ** -a : 0;
}

/**
 * Proportions of the values 1, 2, …, maxA − 1 and "maxA or more", in an array indexed 1..maxA
 * (index 0 unused), with the Geom(2) probabilities in the same layout.
 */
export function valuationTable(values: readonly number[], maxA = 8): { observed: number[]; expected: number[] } {
  const observed = new Array(maxA + 1).fill(0);
  for (const a of values) observed[Math.min(Math.max(a, 1), maxA)]++;
  const total = Math.max(1, values.length);
  for (let a = 1; a <= maxA; a++) observed[a] /= total;
  const expected = new Array(maxA + 1).fill(0);
  for (let a = 1; a < maxA; a++) expected[a] = geometricPmf(a);
  expected[maxA] = 2 ** -(maxA - 1);
  return { observed, expected };
}

/** Total variation distance ½ Σ |p − q| between two distributions in the same layout. */
export function totalVariation(p: readonly number[], q: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < Math.max(p.length, q.length); i++) s += Math.abs((p[i] ?? 0) - (q[i] ?? 0));
  return s / 2;
}

/**
 * Independence check for consecutive valuations: the proportion of pairs (aᵢ, aᵢ₊₁) in each cell of
 * a 3 × 3 table (values 1, 2 and "3 or more"), against the product 2^{−a} 2^{−b} that independent
 * Geom(2) variables would give.
 */
export function pairTable(values: readonly number[]): { observed: number[][]; expected: number[][]; pairs: number } {
  const cell = (a: number) => Math.min(Math.max(a, 1), 3) - 1;
  const observed = [0, 1, 2].map(() => [0, 0, 0]);
  let pairs = 0;
  for (let i = 0; i + 1 < values.length; i++) {
    observed[cell(values[i])][cell(values[i + 1])]++;
    pairs++;
  }
  for (const row of observed) for (let j = 0; j < 3; j++) row[j] /= Math.max(1, pairs);
  const marginal = [0.5, 0.25, 0.25];
  const expected = marginal.map((p) => marginal.map((q) => p * q));
  return { observed, expected, pairs };
}

/** Mean and variance of a list of numbers (0 and 0 for an empty list). */
export function meanVariance(values: readonly number[]): { mean: number; variance: number } {
  if (values.length === 0) return { mean: 0, variance: 0 };
  let s = 0;
  for (const v of values) s += v;
  const mean = s / values.length;
  let q = 0;
  for (const v of values) q += (v - mean) ** 2;
  return { mean, variance: q / values.length };
}

/** A uniformly random integer with exactly `digits` decimal digits (digits ≥ 1). */
export function randomWithDigits(rng: Rng, digits: number): bigint {
  const d = Math.max(1, Math.floor(digits));
  let s = String(1 + Math.floor(rng() * 9));
  while (s.length < d) {
    // Up to 9 digits at a time from one draw.
    const chunk = Math.min(9, d - s.length);
    s += String(Math.floor(rng() * 10 ** chunk)).padStart(chunk, '0');
  }
  return BigInt(s);
}

/**
 * A random integer N with log₁₀ N uniform on [lo, hi): the logarithmic distribution Tao calls
 * Log. The leading 15 significant digits come from the draw and the rest are uniform random
 * digits, so N mod 2ᵏ is uniform for every small k.
 */
export function logUniformBig(rng: Rng, lo: number, hi: number): bigint {
  const t = lo + rng() * Math.max(0, hi - lo);
  const intDigits = Math.floor(t) + 1;
  if (intDigits <= 15) return BigInt(Math.max(1, Math.floor(10 ** t)));
  const head = Math.floor(10 ** (t - Math.floor(t) + 14)); // 15 significant digits
  let tail = '';
  while (tail.length < intDigits - 15) {
    const chunk = Math.min(9, intDigits - 15 - tail.length);
    tail += String(Math.floor(rng() * 10 ** chunk)).padStart(chunk, '0');
  }
  return BigInt(String(head) + tail);
}

/** floor(e^L) for a real L ≥ 0, to double precision in its leading digits, as a BigInt. */
export function bigFromLog(L: number): bigint {
  if (!Number.isFinite(L) || L <= 0) return ONE;
  if (L < 36) return BigInt(Math.max(1, Math.floor(Math.exp(L)))); // e^36 < 2⁵³
  const k = Math.floor(L / Math.LN2) - 52;
  return BigInt(Math.floor(Math.exp(L - k * Math.LN2))) << BigInt(k);
}

/** The slow-growing bounds f(N) the reader can choose from, as functions of ln N. */
export type SlowBound = 'log-log' | 'sqrt-log' | 'log' | 'korec' | 'terras';

export const SLOW_BOUNDS: readonly { id: SlowBound; label: string; formula: string; logF: (lnN: number) => number }[] = [
  { id: 'log-log', label: 'log log N', formula: 'f(N) = log log N', logF: (L) => Math.log(Math.max(1, Math.log(Math.max(Math.E, L)))) },
  { id: 'sqrt-log', label: '√(log N)', formula: 'f(N) = √(log N)', logF: (L) => 0.5 * Math.log(Math.max(1, L)) },
  { id: 'log', label: 'log N', formula: 'f(N) = log N', logF: (L) => Math.log(Math.max(1, L)) },
  { id: 'korec', label: 'N^0.7925', formula: 'f(N) = N^0.7925 (Korec)', logF: (L) => 0.7925 * L },
  { id: 'terras', label: 'N', formula: 'f(N) = N (Terras)', logF: (L) => L },
];

/** f(N) as a BigInt threshold (at least 2, so that "below f(N)" is never vacuous). */
export function slowBoundValue(bound: SlowBound, n: bigint): bigint {
  const spec = SLOW_BOUNDS.find((b) => b.id === bound) ?? SLOW_BOUNDS[0];
  const t = bigFromLog(spec.logF(logBig(n)));
  return t < TWO ? TWO : t;
}

/**
 * The first Collatz step at which the orbit of n falls below `threshold`, with the value it lands
 * on; steps is null if that does not happen within `maxSteps` steps.
 */
export function firstPassage(n: bigint, threshold: bigint, maxSteps = 200_000): { steps: number | null; value: bigint } {
  let x = n;
  let k = 0;
  while (x >= threshold) {
    if (k >= maxSteps) return { steps: null, value: x };
    x = (x & ONE) === ZERO ? x >> ONE : THREE * x + ONE;
    k++;
  }
  return { steps: k, value: x };
}

/**
 * The random-walk prediction for that first passage, in Collatz steps. Under the heuristic each
 * shortcut step T multiplies by 3/2 or 1/2 with equal chance, so ln x falls by ½ ln(4/3) per
 * T-step on average, and each T-step is 1.5 Collatz steps on average: about 3/ln(4/3) ≈ 10.43
 * Collatz steps for each unit that ln x must fall.
 */
const COLLATZ_STEPS_PER_LOG = 3 / Math.log(4 / 3);

export function predictedPassage(n: bigint, threshold: bigint): number {
  return Math.max(0, (logBig(n) - logBig(threshold)) * COLLATZ_STEPS_PER_LOG);
}
