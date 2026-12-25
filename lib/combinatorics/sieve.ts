import { binomial, factorial } from './exact';
import { popcount } from './pigeons';

/** Inclusion and exclusion. */

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface Term {
  /** Which circles are intersected, as a bit mask. */
  mask: number;
  count: number;
  /** +1 for an odd number of circles, −1 for an even number. */
  sign: 1 | -1;
}

/** For every non-empty choice of circles, how many dots lie in all of them. */
export function overlapTerms(circles: readonly Circle[], dots: readonly (readonly [number, number])[]): { terms: Term[]; inAny: number; masks: number[] } {
  const masks = dots.map(([x, y]) => circles.reduce((m, c, i) => (Math.hypot(x - c.x, y - c.y) <= c.r ? m | (1 << i) : m), 0));
  const terms = Array.from({ length: (1 << circles.length) - 1 }, (_, i): Term => {
    const mask = i + 1;
    return { mask, count: masks.filter((m) => (m & mask) === mask).length, sign: popcount(mask) % 2 ? 1 : -1 };
  }).sort((a, b) => popcount(a.mask) - popcount(b.mask) || a.mask - b.mask);
  return { terms, inAny: masks.filter(Boolean).length, masks };
}

/* Permutations that avoid forbidden squares: rook placements. */

/**
 * rooks[k] is the number of ways to put k rooks on the forbidden squares with no two in a row or
 * column. Squares are listed as row masks of forbidden columns.
 */
export function rookNumbers(rows: readonly number[], n: number): bigint[] {
  let state = new Map<number, bigint>([[0, BigInt(1)]]);
  for (const row of rows) {
    const next = new Map(state);
    for (const [used, ways] of state) for (let c = 0; c < n; c++) {
      if (!(row & (1 << c)) || used & (1 << c)) continue;
      const u = used | (1 << c);
      next.set(u, (next.get(u) ?? BigInt(0)) + ways);
    }
    state = next;
  }
  const out = new Array<bigint>(n + 1).fill(BigInt(0));
  for (const [used, ways] of state) out[popcount(used)] += ways;
  return out;
}

/** The running totals of n! r₀ − (n−1)! r₁ + (n−2)! r₂ − …; the last is the number of permutations that miss every forbidden square. */
export function avoidingSums(rooks: readonly bigint[]): bigint[] {
  const n = rooks.length - 1;
  let s = BigInt(0);
  return rooks.map((r, k) => (s += (k % 2 ? -BigInt(1) : BigInt(1)) * r * factorial(n - k)));
}

/** The same count by going through the rows directly, as a check that uses no subtraction. */
export function countAvoiding(rows: readonly number[], n: number): bigint {
  const ways = new Array<bigint>(1 << n).fill(BigInt(0));
  ways[0] = BigInt(1);
  for (let used = 0; used < 1 << n; used++) {
    if (!ways[used]) continue;
    const r = popcount(used);
    if (r === n) break;
    for (let c = 0; c < n; c++) if (!(used & (1 << c)) && !(rows[r] & (1 << c))) ways[used | (1 << c)] += ways[used];
  }
  return ways[(1 << n) - 1];
}

/** A permutation missing every forbidden square, all equally likely, or null when there is none. */
export function randomAvoiding(rows: readonly number[], n: number, rng: () => number): number[] | null {
  // finish[used]: the ways to complete the later rows once these columns are taken.
  const finish = new Array<number>(1 << n).fill(0);
  finish[(1 << n) - 1] = 1;
  for (let used = (1 << n) - 2; used >= 0; used--) {
    const r = popcount(used);
    for (let c = 0; c < n; c++) if (!(used & (1 << c)) && !(rows[r] & (1 << c))) finish[used] += finish[used | (1 << c)];
  }
  if (!finish[0]) return null;
  const out: number[] = [];
  for (let used = 0; out.length < n; ) {
    let u = rng() * finish[used];
    let pick = -1;
    for (let c = 0; c < n; c++) {
      if (used & (1 << c) || rows[out.length] & (1 << c)) continue;
      const w = finish[used | (1 << c)];
      if (!w) continue;
      pick = c;
      if ((u -= w) < 0) break;
    }
    out.push(pick);
    used |= 1 << pick;
  }
  return out;
}

/** Lucas's problem of the couples (Touchard's formula, 1934): seatings of n couples round a table with nobody beside a partner, the first sex already seated. */
export const menage = (n: number): bigint => {
  if (n < 2) return n === 0 ? BigInt(1) : BigInt(0);
  let s = BigInt(0);
  for (let k = 0; k <= n; k++) s += (k % 2 ? -BigInt(1) : BigInt(1)) * ((BigInt(2 * n) * binomial(2 * n - k, k)) / BigInt(2 * n - k)) * factorial(n - k);
  return s;
};

/* Numbers with no factor in common with n. */

export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) if (m % p === 0) {
    out.push(p);
    while (m % p === 0) m /= p;
  }
  if (m > 1) out.push(m);
  return out;
}

/** Each step of the sieve on 1, …, n: strike the multiples of one prime, and count what is left. */
export function sieveSteps(n: number, primes: readonly number[]): { left: number[]; struckBy: Int16Array } {
  const struckBy = new Int16Array(n + 1).fill(-1);
  const left = [n];
  primes.forEach((p, i) => {
    let gone = 0;
    for (let m = p; m <= n; m += p) if (struckBy[m] < 0) {
      struckBy[m] = i;
      gone++;
    }
    left.push(left[left.length - 1] - gone);
  });
  return { left, struckBy };
}

/** The alternating sum for the same count: n − Σ⌊n/p⌋ + Σ⌊n/pq⌋ − …, grouped by the number of primes. */
export function sieveTerms(n: number, primes: readonly number[]): number[] {
  const out = new Array<number>(primes.length + 1).fill(0);
  for (let m = 0; m < 1 << primes.length; m++) {
    const d = primes.reduce((a, p, i) => (m & (1 << i) ? a * p : a), 1);
    out[popcount(m)] += Math.floor(n / d);
  }
  return out;
}
