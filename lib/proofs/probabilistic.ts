/**
 * Erdős’s probabilistic lower bound for Ramsey numbers (Bull. AMS 53, 1947).
 *
 * Colour each edge of Kₙ red or blue by a fair coin. A fixed set of k vertices is monochromatic
 * with probability 2 · 2^(−C(k,2)), so the expected number of monochromatic k-cliques is
 *   E(n, k) = C(n, k) · 2^(1 − C(k, 2)).
 * If E < 1, some colouring has fewer than one, that is none, so R(k, k) > n. The expectation is
 * computed here exactly as a fraction of BigInts; the sampling counts cliques in actual random
 * colourings, with a seeded generator so runs are reproducible.
 */
import { seededRandom } from '@/lib/topology/plane-curves';

const ONE = BigInt(1);
const TWO = BigInt(2);
const ZERO = BigInt(0);

export function binomialBig(n: number, k: number): bigint {
  if (k < 0 || k > n) return ZERO;
  const kk = Math.min(k, n - k);
  let r = ONE;
  for (let i = 1; i <= kk; i++) r = (r * BigInt(n - kk + i)) / BigInt(i);
  return r;
}

const gcdBig = (a: bigint, b: bigint): bigint => {
  while (b !== ZERO) [a, b] = [b, a % b];
  return a < ZERO ? -a : a;
};

export interface Ratio {
  num: bigint;
  den: bigint;
}

/** E(n, k) = C(n, k) · 2 / 2^C(k, 2), in lowest terms. */
export function expectedMonochromatic(n: number, k: number): Ratio {
  const num = binomialBig(n, k) * TWO;
  const den = TWO ** BigInt((k * (k - 1)) / 2);
  const g = gcdBig(num, den) || ONE;
  return { num: num / g, den: den / g };
}

export const lessThanOne = (r: Ratio) => r.num < r.den;

/** A positive ratio to 4 significant figures, in scientific notation when very large or small. */
export function ratioText(r: Ratio): string {
  if (r.num <= ZERO) return '0';
  const TEN = BigInt(10);
  let e = r.num.toString().length - r.den.toString().length - 4;
  const scaledAt = (x: number) => (x >= 0 ? r.num / (r.den * TEN ** BigInt(x)) : (r.num * TEN ** BigInt(-x)) / r.den);
  let m = scaledAt(e);
  while (m >= BigInt(10000)) m = scaledAt(++e);
  while (m < BigInt(1000)) m = scaledAt(--e);
  // value ≈ m × 10^e with 1000 ≤ m < 10000, so the leading digit sits at 10^(e + 3).
  const lead = e + 3;
  if (lead >= -3 && lead <= 6) return Number((Number(m) * 10 ** e).toPrecision(4)).toString();
  const s = m.toString();
  return `${s[0]}.${s.slice(1)} × 10^${lead < 0 ? '−' : ''}${Math.abs(lead)}`;
}

/** The largest n with E(n, k) < 1: Erdős’s argument certifies R(k, k) > n for it. */
export function erdosBound(k: number): number {
  if (k < 3) return 1;
  let lo = k - 1; // E(k − 1, k) = 0 < 1
  let hi = k;
  while (lessThanOne(expectedMonochromatic(hi, k))) hi *= 2;
  // E is increasing in n, so binary search for the last n with E < 1.
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (lessThanOne(expectedMonochromatic(mid, k))) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** A random colouring: red[i] is the bit mask of red neighbours of vertex i (n ≤ 30). */
export function randomColouring(n: number, rand: () => number): number[] {
  const red = new Array(n).fill(0);
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (rand() < 0.5) {
        red[i] |= 1 << j;
        red[j] |= 1 << i;
      }
  return red;
}

/** The complement graph: blue neighbours. */
export function complement(n: number, red: readonly number[]): number[] {
  const all = n >= 31 ? -1 : (1 << n) - 1;
  return red.map((m, i) => all & ~m & ~(1 << i));
}

const popcount = (x: number) => {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};

/**
 * The number of k-cliques in the graph with adjacency masks `adj`, by extending cliques one vertex
 * at a time among common neighbours of higher index. `budget` caps the work; the result says
 * whether the count is complete.
 */
export function countCliques(adj: readonly number[], k: number, budget = 2_000_000): { count: number; complete: boolean } {
  const n = adj.length;
  let count = 0;
  let work = 0;
  const extend = (candidates: number, size: number) => {
    if (work > budget) return;
    if (size === k - 1) {
      count += popcount(candidates);
      return;
    }
    let c = candidates;
    while (c) {
      const low = c & -c;
      const v = 31 - Math.clz32(low);
      c ^= low;
      work++;
      // Only higher-indexed vertices, so each clique is counted once.
      extend(candidates & adj[v] & ~((low << 1) - 1), size + 1);
      if (work > budget) return;
    }
  };
  if (k <= 0) return { count: 1, complete: true };
  if (k === 1) return { count: n, complete: true };
  for (let v = 0; v < n; v++) {
    extend(adj[v] & ~((1 << (v + 1)) - 1), 1);
    if (work > budget) return { count, complete: false };
  }
  return { count, complete: true };
}

/** Monochromatic k-cliques: red ones plus blue ones. */
export function monochromaticCliques(n: number, red: readonly number[], k: number): { red: number; blue: number; complete: boolean } {
  const r = countCliques(red, k);
  const b = countCliques(complement(n, red), k);
  return { red: r.count, blue: b.count, complete: r.complete && b.complete };
}

export const MAX_SAMPLE_N = 30;
export const MAX_SAMPLE_K = 8;

export interface SampleState {
  n: number;
  k: number;
  target: number;
  done: number;
  /** Sum of monochromatic clique counts, for the sample mean. */
  total: number;
  /** Colourings with no monochromatic k-clique. */
  free: number;
  /** The first such colouring, as red masks. */
  firstFree: number[] | null;
  /** The most recent colouring and its counts. */
  last: { red: number[]; redCliques: number; blueCliques: number } | null;
  seed: number;
  /** Any count stopped by the work cap. */
  truncated: boolean;
}

export function startSampling(nInput: number, kInput: number, target: number, seed: number): SampleState {
  const n = Math.max(3, Math.min(MAX_SAMPLE_N, Math.floor(nInput)));
  const k = Math.max(3, Math.min(MAX_SAMPLE_K, n, Math.floor(kInput)));
  return { n, k, target: Math.max(1, Math.min(5000, Math.floor(target))), done: 0, total: 0, free: 0, firstFree: null, last: null, seed: seed >>> 0, truncated: false };
}

/** Draw and count up to `chunk` more colourings. Sample i uses seed + i, so runs reproduce. */
export function continueSampling(s: SampleState, chunk: number): SampleState {
  let { done, total, free, firstFree, last, truncated } = s;
  const end = Math.min(s.target, done + Math.max(1, Math.floor(chunk)));
  for (; done < end; done++) {
    const red = randomColouring(s.n, seededRandom(s.seed * 7919 + done * 104729 + 1));
    const m = monochromaticCliques(s.n, red, s.k);
    if (!m.complete) truncated = true;
    const c = m.red + m.blue;
    total += c;
    if (c === 0) {
      free++;
      if (!firstFree) firstFree = red;
    }
    last = { red, redCliques: m.red, blueCliques: m.blue };
  }
  return { ...s, done, total, free, firstFree, last, truncated };
}
