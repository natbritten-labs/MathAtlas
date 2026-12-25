import type { Rng } from './random';

/** Partitions of whole numbers, as parts from largest to smallest. */
export type Partition = readonly number[];

export const size = (p: Partition): number => p.reduce((a, b) => a + b, 0);

export const conjugate = (p: Partition): number[] => Array.from({ length: p[0] ?? 0 }, (_, i) => p.filter((v) => v > i).length);

/** The side of the largest square that fits in the corner of the diagram. */
export const durfee = (p: Partition): number => p.filter((v, i) => v > i).length;

export function partitionsOf(n: number, largest = n): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  for (let first = Math.min(n, largest); first >= 1; first--) for (const rest of partitionsOf(n - first, first)) out.push([first, ...rest]);
  return out;
}

const COUNTS: bigint[] = [BigInt(1)];
/** p(n), from Euler's pentagonal number recurrence. */
export function partitionCount(n: number): bigint {
  if (n < 0) return BigInt(0);
  for (let m = COUNTS.length; m <= n; m++) {
    let s = BigInt(0);
    for (let k = 1; ; k++) {
      const a = m - (k * (3 * k - 1)) / 2;
      if (a < 0) break;
      const both = COUNTS[a] + (a >= k ? COUNTS[a - k] : BigInt(0));
      s += k % 2 ? both : -both;
    }
    COUNTS.push(s);
  }
  return COUNTS[n];
}

/** log₁₀ of the first estimate of Hardy and Ramanujan (1918), e^(π√(2n/3)) / (4n√3). */
export const hardyRamanujan = (n: number): number => (Math.PI * Math.sqrt((2 * n) / 3)) / Math.LN10 - Math.log10(4 * n * Math.sqrt(3));

/* Odd parts and different parts. */

/** Glaisher's rule: merge equal parts in pairs until all are different. Odd parts in, different parts out. */
export function mergeEqual(p: Partition): number[] {
  const count = new Map<number, number>();
  for (const v of p) count.set(v, (count.get(v) ?? 0) + 1);
  const out: number[] = [];
  for (const [v, c] of count) for (let bit = 0; c >> bit; bit++) if ((c >> bit) & 1) out.push(v << bit);
  return out.sort((a, b) => b - a);
}

/** And back: halve every even part until all are odd. */
export const splitEven = (p: Partition): number[] => p.flatMap((v) => {
  let odd = v;
  while (odd % 2 === 0) odd /= 2;
  return new Array<number>(v / odd).fill(odd);
}).sort((a, b) => b - a);

export const allOdd = (p: Partition): boolean => p.every((v) => v % 2 === 1);
export const allDifferent = (p: Partition): boolean => new Set(p).size === p.length;

/** Counts of the partitions of n into odd parts and into different parts, by separate recurrences. */
export function oddAndDistinct(n: number): [bigint, bigint] {
  const odd = new Array<bigint>(n + 1).fill(BigInt(0));
  const distinct = new Array<bigint>(n + 1).fill(BigInt(0));
  odd[0] = distinct[0] = BigInt(1);
  for (let v = 1; v <= n; v++) {
    if (v % 2) for (let s = v; s <= n; s++) odd[s] += odd[s - v];
    for (let s = n; s >= v; s--) distinct[s] += distinct[s - v];
  }
  return [odd[n], distinct[n]];
}

/* Ramanujan's congruences. */

/** Dyson's rank (1944): the largest part minus the number of parts. */
export const rank = (p: Partition): number => (p[0] ?? 0) - p.length;

/** The crank of Andrews and Garvan (1988). */
export function crank(p: Partition): number {
  const ones = p.filter((v) => v === 1).length;
  return ones ? p.filter((v) => v > ones).length - ones : (p[0] ?? 0);
}

/** Split all partitions of n into m boxes by the remainder of a statistic. */
export function sortByRemainder(n: number, m: number, statistic: (p: Partition) => number): number[][][] {
  const boxes: number[][][] = Array.from({ length: m }, () => []);
  for (const p of partitionsOf(n)) boxes[((statistic(p) % m) + m) % m].push(p);
  return boxes;
}

/* Large random partitions. */

/**
 * A partition of n, all p(n) of them equally likely. Independent numbers of 2s, 3s, … are drawn
 * with the right odds (Fristedt), the 1s fill what is missing, and the draw is kept with the odds
 * of that many 1s (Arratia and DeSalvo). Returns null in the unlikely event that `tries` draws fail.
 */
export function randomPartition(n: number, rng: Rng, tries = 200_000): number[] | null {
  if (n <= 0) return [];
  const c = Math.PI / Math.sqrt(6 * n);
  const biggest = Math.min(n, Math.ceil(45 / c));
  // P(no part of size v) = 1 − e^(−cv). Jump from one size that is present to the next.
  const absent = new Float64Array(biggest + 2);
  absent[1] = 0;
  for (let v = 2; v <= biggest; v++) absent[v] = absent[v - 1] + Math.log1p(-Math.exp(-c * v));
  for (let t = 0; t < tries; t++) {
    let left = n;
    const parts: [number, number][] = [];
    let v = 1;
    while (left >= 0) {
      const target = absent[v] + Math.log(1 - rng());
      if (target <= absent[biggest]) break;
      let [lo, hi] = [v + 1, biggest];
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (absent[mid] < target) hi = mid;
        else lo = mid + 1;
      }
      v = lo;
      const many = 1 + Math.floor(Math.log(1 - rng()) / (-c * v));
      parts.push([v, many]);
      left -= v * many;
      if (v >= biggest) break;
    }
    if (left < 0 || rng() >= Math.exp(-c * left)) continue;
    const out: number[] = [];
    for (let i = parts.length - 1; i >= 0; i--) for (let k = 0; k < parts[i][1]; k++) out.push(parts[i][0]);
    for (let k = 0; k < left; k++) out.push(1);
    return out;
  }
  return null;
}

/** Height of the limit curve e^(−cx) + e^(−cy) = 1, c = π/√6, for a diagram scaled to area 1. */
export const limitCurve = (x: number): number => -Math.log(1 - Math.exp((-Math.PI / Math.sqrt(6)) * x)) / (Math.PI / Math.sqrt(6));
