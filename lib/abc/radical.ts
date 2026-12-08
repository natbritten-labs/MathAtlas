/**
 * The radical rad(n): the product of the distinct primes dividing n, its squarefree kernel.
 * rad(72) = rad(2³·3²) = 6, and rad(n) = n exactly when n is squarefree.
 */
import { ONE } from './bigint';
import { factor, type Factorisation, type PrimePower } from './factor';

export function radFromFactors(factors: readonly PrimePower[]): bigint {
  return factors.reduce((acc, { p }) => acc * p, ONE);
}

/** rad(n) for a BigInt, by factoring. Returns null if the factorisation could not be completed. */
export function rad(n: bigint): bigint | null {
  const f: Factorisation = factor(n);
  return f.complete ? radFromFactors(f.factors) : null;
}

/**
 * rad(n) for every n ≤ N at once: start with all ones and multiply each multiple of each prime p
 * by p. One pass of a sieve, about N log log N steps. Index 0 is unused (set to 0).
 */
export function radicalSieve(N: number): Uint32Array {
  const r = new Uint32Array(N + 1).fill(1);
  r[0] = 0;
  for (let p = 2; p <= N; p++) {
    if (r[p] !== 1) continue; // p has a smaller prime factor, so it is not prime
    for (let m = p; m <= N; m += p) r[m] *= p;
  }
  return r;
}

/**
 * The same sieve, stopped after the primes up to `upTo`: every n then holds the product of its
 * prime factors no larger than `upTo`. Used to animate the sieve one prime at a time.
 */
export function partialRadicalSieve(N: number, upTo: number): Uint32Array {
  const r = new Uint32Array(N + 1).fill(1);
  r[0] = 0;
  for (let p = 2; p <= Math.min(N, upTo); p++) {
    if (r[p] !== 1) continue;
    for (let m = p; m <= N; m += p) r[m] *= p;
  }
  return r;
}

export function isSquarefreeFromRad(n: number, radN: number): boolean {
  return n === radN;
}

/** n is powerful when every prime dividing it divides it at least twice: 1, 4, 8, 9, 16, 25, 27, 32, 36, … */
export function powerfulNumbers(N: number, radTable: Uint32Array = radicalSieve(N)): number[] {
  const out: number[] = [];
  for (let n = 1; n <= N; n++) {
    const r = radTable[n];
    // n is powerful iff rad(n)² divides n... equivalently every p | n has p² | n.
    if (isPowerful(n, r)) out.push(n);
  }
  return out;
}

function isPowerful(n: number, r: number): boolean {
  if (n === 1) return true;
  // For each prime p of r, p² must divide n. Peel primes off r by trial division (r is small).
  let m = r;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      if (n % (p * p) !== 0) return false;
      while (m % p === 0) m /= p;
    }
  }
  if (m > 1 && n % (m * m) !== 0) return false;
  return true;
}

/** The asymptotic count of powerful numbers up to N: (ζ(3/2)/ζ(3))·√N (Erdős–Szekeres, 1935; Bateman–Grosswald, 1958). */
export const POWERFUL_CONSTANT = 2.1732543125195541; // ζ(3/2)/ζ(3)

/** Consecutive pairs (n, n + 1) of powerful numbers up to N. */
export function consecutivePowerful(N: number, radTable: Uint32Array = radicalSieve(N + 1)): [number, number][] {
  const out: [number, number][] = [];
  for (let n = 1; n < N; n++) {
    if (isPowerful(n, radTable[n]) && isPowerful(n + 1, radTable[n + 1])) out.push([n, n + 1]);
  }
  return out;
}

export interface RadRatioStats {
  /** Histogram of rad(n)/n over (0, 1], in `bins` equal bins (the last bin includes 1). */
  histogram: number[];
  squarefree: number;
  mean: number;
  count: number;
}

/** The distribution of rad(n)/n for 1 ≤ n ≤ N. */
export function radRatioStats(N: number, bins = 20, radTable: Uint32Array = radicalSieve(N)): RadRatioStats {
  const histogram = new Array(bins).fill(0);
  let squarefree = 0;
  let sum = 0;
  for (let n = 1; n <= N; n++) {
    const ratio = radTable[n] / n;
    sum += ratio;
    if (radTable[n] === n) squarefree++;
    histogram[Math.min(bins - 1, Math.floor(ratio * bins - 1e-12))]++;
  }
  return { histogram, squarefree, mean: N > 0 ? sum / N : 0, count: N };
}

/** 6/π², the density of squarefree numbers. */
export const SQUAREFREE_DENSITY = 6 / Math.PI ** 2;

/**
 * The mean value of rad(n)/n: ∏ over primes of (1 − 1/(p(p + 1))) ≈ 0.7044 (the multiplicative
 * function rad(n)/n has this mean, by Wintner's theorem). Computed over the primes below `limit`.
 */
export function meanRadRatioConstant(limit = 100_000): number {
  let prod = 1;
  const composite = new Uint8Array(limit + 1);
  for (let p = 2; p <= limit; p++) {
    if (composite[p]) continue;
    for (let j = p * p; j <= limit; j += p) composite[j] = 1;
    prod *= 1 - 1 / (p * (p + 1));
  }
  return prod;
}
