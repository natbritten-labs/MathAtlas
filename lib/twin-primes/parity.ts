/**
 * The parity problem (Selberg, 1949): a sieve only ever learns how many members of a set are
 * divisible by each d, and that information cannot tell numbers with an odd number of prime
 * factors from numbers with an even number.
 *
 * Selberg’s example. Split the integers up to x by Liouville’s λ(n) = (−1)^Ω(n). Each half has
 * almost exactly half of the multiples of every d, because Σ λ(n) over n ≤ x/d is small, so a
 * sieve sees the two halves as the same set at half the density. Yet the λ = −1 half contains
 * every prime and the λ = +1 half none. Sifting each half by the primes below √x leaves the
 * primes in one and only 1 in the other: the best possible sieve bounds are attained, and the
 * lower bound is 0.
 *
 * The linear sieve functions F(s) and f(s) (Jurkat–Richert, Iwaniec) give the best upper and lower
 * bounds for S(x, z), the count of n ≤ x free of primes below z = x^(1/s), relative to the
 * expected x·∏(1 − 1/p): f(s) ≤ S/(x V(z)) ≤ F(s) asymptotically. Buchstab’s function ω(s) gives
 * the true value for the integers, e^γ ω(s).
 */
import { primesUpTo } from '@/lib/abc/factor';

const EULER_GAMMA = 0.5772156649015329;

export interface DivisorSplit {
  d: number;
  /** Multiples of d up to x with λ = +1, and with λ = −1. */
  even: number;
  odd: number;
  /** Primes among the multiples of d (all of them have λ = −1). */
  primes: number;
}

/** Squarefree numbers 1 ≤ d ≤ max. */
export function squarefreeUpTo(max: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= max; d++) {
    let m = d;
    let ok = true;
    for (let p = 2; p * p <= m; p++) {
      if (m % (p * p) === 0) {
        ok = false;
        break;
      }
      if (m % p === 0) m /= p;
    }
    if (ok) out.push(d);
  }
  return out;
}

/** For each d, how the multiples of d up to x split by λ. `omega` must cover x. */
export function splitByParity(omega: Uint8Array, x: number, ds: readonly number[]): DivisorSplit[] {
  const X = Math.min(Math.floor(x), omega.length - 1);
  return ds.map((d) => {
    let even = 0;
    let odd = 0;
    let primes = 0;
    for (let n = d; n <= X; n += d) {
      const w = omega[n];
      if (w % 2 === 0) even++;
      else {
        odd++;
        if (w === 1) primes++;
      }
    }
    return { d, even, odd, primes };
  });
}

/** Least prime factor of each n ≤ x (0 for n < 2, n itself for a prime). For x up to a few million. */
export function leastPrimeFactors(x: number): Uint32Array {
  const X = Math.max(1, Math.floor(x));
  const lpf = new Uint32Array(X + 1);
  for (let i = 2; i <= X; i++) {
    if (lpf[i]) continue;
    lpf[i] = i;
    if (i * i > X) continue;
    for (let j = i * i; j <= X; j += i) if (!lpf[j]) lpf[j] = i;
  }
  return lpf;
}

export interface SiftedPoint {
  s: number;
  z: number;
  /** n ≤ x with no prime factor below z (n = 1 included). */
  all: number;
  /** The same, split by λ. */
  even: number;
  odd: number;
  /** x·∏_{p<z}(1 − 1/p). */
  expected: number;
}

/**
 * S(x, z) for z = x^(1/s) at the given s values, overall and in each λ half.
 * Needs the least-prime-factor table and Ω table up to x.
 */
export function siftedCounts(lpf: Uint32Array, omega: Uint8Array, x: number, ss: readonly number[]): SiftedPoint[] {
  const X = Math.min(Math.floor(x), lpf.length - 1, omega.length - 1);
  // Count n by least prime factor and parity, then accumulate from the top.
  const evenBy = new Map<number, number>();
  const oddBy = new Map<number, number>();
  for (let n = 2; n <= X; n++) {
    const p = lpf[n];
    if (omega[n] % 2 === 0) evenBy.set(p, (evenBy.get(p) ?? 0) + 1);
    else oddBy.set(p, (oddBy.get(p) ?? 0) + 1);
  }
  const keys = [...new Set([...evenBy.keys(), ...oddBy.keys()])].sort((a, b) => a - b);
  const primes = primesUpTo(X);
  return ss.map((s) => {
    const z = X ** (1 / Math.max(1, s));
    let even = 1; // n = 1 has λ = +1
    let odd = 0;
    for (const p of keys) {
      if (p < z) continue;
      even += evenBy.get(p) ?? 0;
      odd += oddBy.get(p) ?? 0;
    }
    let V = 1;
    for (const p of primes) {
      if (p >= z) break;
      V *= 1 - 1 / p;
    }
    return { s, z, all: even + odd, even, odd, expected: X * V };
  });
}

export interface SieveFunctions {
  s: number[];
  F: number[];
  f: number[];
  /** e^γ ω(s), the true asymptotic ratio for the integers (Buchstab’s ω). */
  truth: number[];
}

/**
 * The linear sieve functions F, f and Buchstab’s ω on [1, sMax], by integrating
 * (sF(s))′ = f(s − 1) for s > 3, (sf(s))′ = F(s − 1) for s > 2, sF = 2e^γ on [1, 3], f = 0 on [1, 2];
 * and (sω(s))′ = ω(s − 1) for s > 2 with ω = 1/s on [1, 2].
 */
export function linearSieveFunctions(sMax = 8, step = 0.001): SieveFunctions {
  const n = Math.round((sMax - 1) / step) + 1;
  const s: number[] = [];
  const F: number[] = [];
  const f: number[] = [];
  const w: number[] = [];
  const back = Math.round(1 / step);
  const eg = Math.exp(EULER_GAMMA);
  let sF = 0;
  let sf = 0;
  let sw = 0;
  for (let i = 0; i < n; i++) {
    const si = 1 + i * step;
    s.push(si);
    if (si <= 3 + 1e-12) {
      sF = 2 * eg;
    } else {
      // Trapezoid on f(s − 1).
      sF += (step / 2) * (f[i - back] + f[i - 1 - back]);
    }
    if (si <= 2 + 1e-12) {
      sf = 0;
      sw = 1;
    } else {
      sf += (step / 2) * (F[i - back] + F[i - 1 - back]);
      sw += (step / 2) * (w[i - back] + w[i - 1 - back]);
    }
    F.push(sF / si);
    f.push(sf / si);
    w.push(sw / si);
  }
  return { s, F, f, truth: w.map((v) => eg * v) };
}

/** Value of a tabulated function at s by linear interpolation. */
export function sampleAt(fns: SieveFunctions, key: 'F' | 'f' | 'truth', s: number): number {
  const xs = fns.s;
  if (s <= xs[0]) return fns[key][0];
  if (s >= xs[xs.length - 1]) return fns[key][xs.length - 1];
  const h = xs[1] - xs[0];
  const i = Math.floor((s - xs[0]) / h);
  const t = (s - xs[i]) / h;
  return fns[key][i] * (1 - t) + fns[key][i + 1] * t;
}

export interface PairGrid {
  /** counts[a][b]: pairs (n, n + 2), both free of primes below z, with Ω(n) = a and Ω(n + 2) = b (4 means 4 or more). */
  counts: number[][];
  total: number;
  /** Σ λ(n) λ(n + 2) over those pairs. */
  lambdaSum: number;
  /** Pairs with Ω(n) + Ω(n + 2) even, and odd, using the true Ω (not the capped grid index). */
  even: number;
  odd: number;
}

/** Pairs (n, n + 2) with n ≤ x, both free of prime factors below z, by Ω. Needs lpf and Ω up to x + 2. */
export function roughPairGrid(lpf: Uint32Array, omega: Uint8Array, x: number, z: number): PairGrid {
  const X = Math.min(Math.floor(x), lpf.length - 3, omega.length - 3);
  const counts = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
  let total = 0;
  let lambdaSum = 0;
  let even = 0;
  for (let n = 2; n <= X; n++) {
    if (lpf[n] < z || lpf[n + 2] < z) continue;
    const a = Math.min(4, omega[n]);
    const b = Math.min(4, omega[n + 2]);
    counts[a][b]++;
    total++;
    const isEven = (omega[n] + omega[n + 2]) % 2 === 0;
    if (isEven) even++;
    lambdaSum += isEven ? 1 : -1;
  }
  return { counts, total, lambdaSum, even, odd: total - even };
}
