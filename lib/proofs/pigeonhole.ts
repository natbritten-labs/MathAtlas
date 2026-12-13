/**
 * The pigeonhole principle, computed: box counts and the generalised bound ⌈n/k⌉, equal-sum
 * subsets among a few numbers (IMO 1972, Problem 1), and the boxes in Dirichlet's
 * approximation theorem.
 */
import { seededRandom } from '@/lib/topology/plane-curves';

/** ⌈n/k⌉ for whole numbers n ≥ 0 and k ≥ 1: the fullest box always holds at least this many. */
export function ceilDiv(n: number, k: number): number {
  return Math.floor((n + k - 1) / k);
}

/** How many objects sit in each of k boxes, given the box of each object. */
export function boxCounts(boxes: readonly number[], k: number): number[] {
  const counts = new Array<number>(k).fill(0);
  for (const b of boxes) if (b >= 0 && b < k) counts[b]++;
  return counts;
}

/** Put n objects into k boxes as evenly as possible: object i goes in box i mod k. */
export function spreadEvenly(n: number, k: number): number[] {
  return Array.from({ length: n }, (_, i) => i % k);
}

export type NumberListResult = { ok: true; values: number[] } | { ok: false; error: string };

/**
 * Read a list of whole numbers typed by the reader, separated by commas or spaces. Each must lie
 * in [min, max]; at most `maxCount` of them; `distinct` refuses repeats.
 */
export function parseNumberList(
  text: string,
  { min, max, maxCount, minCount = 1, distinct = false }: { min: number; max: number; maxCount: number; minCount?: number; distinct?: boolean },
): NumberListResult {
  const parts = text
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < minCount) return { ok: false, error: minCount === 1 ? 'type at least one number' : `type at least ${minCount} numbers` };
  if (parts.length > maxCount) return { ok: false, error: `at most ${maxCount} numbers here` };
  const values: number[] = [];
  for (const p of parts) {
    if (!/^[-−]?\d+$/.test(p)) return { ok: false, error: `“${p.length > 12 ? p.slice(0, 12) + '…' : p}” is not a whole number` };
    const v = Number(p.replace('−', '-'));
    if (!Number.isSafeInteger(v) || v < min || v > max) return { ok: false, error: `use whole numbers from ${min} to ${max}` };
    values.push(v);
  }
  if (distinct) {
    const seen = new Set<number>();
    for (const v of values) {
      if (seen.has(v)) return { ok: false, error: `${v} appears twice; the numbers must be distinct` };
      seen.add(v);
    }
  }
  return { ok: true, values };
}

/** Largest list the subset search accepts: 2¹⁴ subsets is instant. */
export const MAX_SUBSET_NUMBERS = 14;

export interface EqualSums {
  /** Number of non-empty subsets, 2ⁿ − 1: the pigeons. */
  subsets: number;
  /** The largest possible subset sum (all numbers): sums lie in 1..maxSum, the boxes. */
  maxSum: number;
  /** How many different sums actually occur. */
  distinctSums: number;
  /** Two disjoint non-empty subsets with the same total (indices into the list), or null. */
  pair: { a: number[]; b: number[]; sum: number; firstA: number[]; firstB: number[] } | null;
}

/**
 * Look through the non-empty subsets of positive numbers for two with the same total. The first
 * collision found gives subsets A and B; removing their common elements leaves two disjoint,
 * still non-empty sets with equal sums.
 */
export function equalSumSubsets(values: readonly number[]): EqualSums {
  const n = Math.min(values.length, MAX_SUBSET_NUMBERS);
  const bySum = new Map<number, number>();
  let pair: EqualSums['pair'] = null;
  const indices = (mask: number) => Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i));
  for (let mask = 1; mask < 1 << n; mask++) {
    let sum = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) sum += values[i];
    const earlier = bySum.get(sum);
    if (earlier === undefined) bySum.set(sum, mask);
    else if (!pair) {
      const common = earlier & mask;
      pair = { a: indices(earlier & ~common), b: indices(mask & ~common), sum: sum - indices(common).reduce((s, i) => s + values[i], 0), firstA: indices(earlier), firstB: indices(mask) };
    }
  }
  return { subsets: 2 ** n - 1, maxSum: values.slice(0, n).reduce((s, v) => s + v, 0), distinctSums: bySum.size, pair };
}

/** Ten distinct two-digit numbers from a seeded generator. */
export function randomTwoDigit(seed: number, count = 10): number[] {
  const rand = seededRandom(seed);
  const out = new Set<number>();
  while (out.size < count) out.add(10 + Math.floor(rand() * 90));
  return [...out];
}

export interface DirichletBoxes {
  N: number;
  /** For q = 0..N: the fractional part {qα} and the box (of N, each of width 1/N) it falls in. */
  points: { q: number; frac: number; box: number }[];
  /** The first two multiples, in order of q, found sharing a box. */
  q1: number;
  q2: number;
  /** q = q2 − q1 and p = ⌊q2 α⌋ − ⌊q1 α⌋, with |qα − p| < 1/N. */
  q: number;
  p: number;
  error: number;
  /** The best q ≤ N, by direct search: the smallest |qα − p| over 1 ≤ q ≤ N. */
  best: { q: number; p: number; error: number };
}

export const MAX_DIRICHLET_N = 200;

/**
 * Dirichlet's argument run on α: the N + 1 numbers {0·α}, {1·α}, …, {Nα} fall into N boxes
 * [j/N, (j+1)/N), so two share a box, and their difference gives q ≤ N with |qα − p| < 1/N.
 */
export function dirichletBoxes(alpha: number, N: number): DirichletBoxes {
  const n = Math.max(1, Math.min(MAX_DIRICHLET_N, Math.floor(N)));
  const points = Array.from({ length: n + 1 }, (_, q) => {
    const x = q * alpha;
    const frac = x - Math.floor(x);
    return { q, frac, box: Math.min(n - 1, Math.floor(frac * n)) };
  });
  const firstIn = new Map<number, number>();
  let q1 = 0;
  let q2 = 0;
  for (const pt of points) {
    const earlier = firstIn.get(pt.box);
    if (earlier !== undefined) {
      q1 = earlier;
      q2 = pt.q;
      break;
    }
    firstIn.set(pt.box, pt.q);
  }
  const q = q2 - q1;
  const p = Math.floor(q2 * alpha) - Math.floor(q1 * alpha);
  let best = { q: 1, p: Math.round(alpha), error: Math.abs(alpha - Math.round(alpha)) };
  for (let k = 2; k <= n; k++) {
    const pk = Math.round(k * alpha);
    const e = Math.abs(k * alpha - pk);
    if (e < best.error - 1e-12) best = { q: k, p: pk, error: e };
  }
  return { N: n, points, q1, q2, q, p, error: Math.abs(q * alpha - p), best };
}

export type RealResult = { ok: true; value: number } | { ok: false; error: string };

/** Read a real number typed as a decimal (3.14159) or a fraction (22/7), of size at most 10⁶. */
export function parseReal(text: string): RealResult {
  const s = text.trim().replace(/−/g, '-');
  if (!s) return { ok: false, error: 'type a number such as 0.618 or 22/7' };
  const frac = /^(-?\d+)\s*\/\s*(\d+)$/.exec(s);
  let value: number;
  if (frac) {
    const den = Number(frac[2]);
    if (den === 0) return { ok: false, error: 'a fraction cannot have denominator 0' };
    value = Number(frac[1]) / den;
  } else if (/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s)) value = Number(s);
  else return { ok: false, error: 'use a decimal such as 0.618 or a fraction such as 22/7' };
  if (!Number.isFinite(value) || Math.abs(value) > 1e6) return { ok: false, error: 'keep the number between −1,000,000 and 1,000,000' };
  return { ok: true, value };
}
