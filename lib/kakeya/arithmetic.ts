/**
 * Bourgain's sums and differences.
 *
 * Take finite sets of integers A and B and a set G of pairs (a, b) with a ∈ A, b ∈ B. Join (a, 0)
 * to (b, 1) by a line: it crosses height 1/2 at (a + b)/2 and has direction b − a. So for a family of
 * lines between two parallel slices, the middle slice is (A +_G B)/2 and the set of directions is
 * A −_G B, where
 *
 *   A +_G B = {a + b : (a, b) ∈ G},   A −_G B = {a − b : (a, b) ∈ G}.
 *
 * A Kakeya-type set has lines in many directions (A −_G B large) while every slice is small. Sums and
 * differences theorems say this cannot happen too well: if |A|, |B|, |A +_G B| ≤ N then
 * |A −_G B| ≲ N^(2 − c) for an absolute c > 0 (Bourgain, 1999).
 */
import { rng } from './tubes3d';

export type Pair = readonly [number, number];

interface PairFamily {
  A: number[];
  B: number[];
  G: Pair[];
}

/** Distinct values, sorted. */
function distinct(values: Iterable<number>): number[] {
  return [...new Set(values)].sort((x, y) => x - y);
}

/** A +_G B. */
export function sumsAlong(G: readonly Pair[]): number[] {
  return distinct(G.map(([a, b]) => a + b));
}

/** A −_G B (as b − a, the direction of the line from (a, 0) to (b, 1)). */
export function differencesAlong(G: readonly Pair[]): number[] {
  return distinct(G.map(([a, b]) => b - a));
}

/** Every pair of A × B. */
export function allPairs(A: readonly number[], B: readonly number[]): Pair[] {
  const out: Pair[] = [];
  for (const a of A) for (const b of B) out.push([a, b]);
  return out;
}

export type SetKind = 'progression' | 'random';
export type PairRule = 'all' | 'one-sum' | 'one-difference' | 'random-half' | 'popular-sums';

export const MIN_ARITH_SIZE = 3;
export const MAX_ARITH_SIZE = 24;

const clampSize = (n: number) => Math.max(MIN_ARITH_SIZE, Math.min(MAX_ARITH_SIZE, Math.floor(Number.isFinite(n) ? n : MIN_ARITH_SIZE)));

/**
 * A (= B) of size n: the progression {0, …, n − 1}, or n integers chosen at random from
 * {0, …, n² − 1} (which typically have almost all their sums and differences distinct).
 */
export function baseSet(kind: SetKind, n: number, seed = 1): number[] {
  const m = clampSize(n);
  if (kind === 'progression') return Array.from({ length: m }, (_, i) => i);
  const r = rng(seed);
  const range = m * m;
  const chosen = new Set<number>();
  while (chosen.size < m) chosen.add(Math.floor(r() * range));
  return [...chosen].sort((x, y) => x - y);
}

/**
 * Pairs chosen from A × A by a rule:
 *  - all: every pair;
 *  - one-sum: the pairs (A[i], A[n−1−i]), which for a progression all share one sum: a bush;
 *  - one-difference: the pairs (a, a), all with difference 0: parallel lines;
 *  - random-half: each pair kept with probability 1/2;
 *  - popular-sums: every pair whose sum is among the n most frequent sums, so |A +_G B| ≤ n.
 */
export function pairsByRule(A: readonly number[], rule: PairRule, seed = 1): Pair[] {
  const n = A.length;
  if (rule === 'one-sum') return A.map((a, i) => [a, A[n - 1 - i]] as Pair);
  if (rule === 'one-difference') return A.map((a) => [a, a] as Pair);
  const all = allPairs(A, A);
  if (rule === 'all') return all;
  if (rule === 'random-half') {
    const r = rng(seed * 7919 + 13);
    return all.filter(() => r() < 0.5);
  }
  return popularSums(A, A, n);
}

/** All pairs of A × B whose sums are among the `limit` most frequent (ties broken by smaller sum). */
export function popularSums(A: readonly number[], B: readonly number[], limit: number): Pair[] {
  const freq = new Map<number, number>();
  for (const a of A) for (const b of B) freq.set(a + b, (freq.get(a + b) ?? 0) + 1);
  const keep = new Set(
    [...freq.entries()]
      .sort((x, y) => y[1] - x[1] || x[0] - y[0])
      .slice(0, Math.max(0, Math.floor(limit)))
      .map(([s]) => s)
  );
  return allPairs(A, B).filter(([a, b]) => keep.has(a + b));
}

export interface SumDifferenceStats {
  sizeA: number;
  sizeB: number;
  pairs: number;
  sums: number;
  differences: number;
  /** N = max(|A|, |B|, |A +_G B|). */
  N: number;
  /** log |A −_G B| / log N: at most 2 always; a sums-differences theorem keeps it below 2 − c for large N. */
  exponent: number;
}

export function sumDifferenceStats(fam: PairFamily): SumDifferenceStats {
  const sums = sumsAlong(fam.G).length;
  const differences = differencesAlong(fam.G).length;
  const sizeA = new Set(fam.A).size;
  const sizeB = new Set(fam.B).size;
  const N = Math.max(sizeA, sizeB, sums);
  const exponent = N > 1 && differences > 0 ? Math.log(differences) / Math.log(N) : Number.NaN;
  return { sizeA, sizeB, pairs: fam.G.length, sums, differences, N, exponent };
}

/** Add the pair if absent, remove it if present. */
export function togglePair(G: readonly Pair[], p: Pair): Pair[] {
  const i = G.findIndex(([a, b]) => a === p[0] && b === p[1]);
  return i >= 0 ? [...G.slice(0, i), ...G.slice(i + 1)] : [...G, p];
}

/** The three slices of the line through (a, 0) and (b, 1): heights 0, 1/2 and 1. */
export function slicesOf([a, b]: Pair): [number, number, number] {
  return [a, (a + b) / 2, b];
}
