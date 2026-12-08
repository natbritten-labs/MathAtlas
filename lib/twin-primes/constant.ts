/**
 * Where C₂ comes from. Pick n at random. For each prime p, the chance that p divides neither n
 * nor n + 2 is (1 − 2/p) for odd p, and 1/2 for p = 2 (n and n + 2 are even together). If “n is
 * prime” and “n + 2 is prime” were independent, the chance would be (1 − 1/p)² for each. The
 * ratio, prime by prime, is the local factor: 2 at p = 2, and 1 − 1/(p − 1)² at odd p. Their
 * product is 2C₂ ≈ 1.3203, the factor by which twins beat a naive “independent coin” guess.
 */
import { isProbablePrime } from '@/lib/abc/factor';

export interface LocalFactorRow {
  p: number;
  /** Residues n mod p with p ∤ n(n + 2). */
  survivors: number;
  /** survivors / p, the chance that p divides neither n nor n + 2. */
  pairChance: number;
  /** (1 − 1/p)², the chance if the two were independent. */
  independentChance: number;
  /** pairChance / independentChance. */
  factor: number;
}

/** Which residues n mod p survive: p divides neither n nor n + 2. */
export function survivingResidues(p: number): boolean[] {
  const P = Math.max(2, Math.floor(p));
  return Array.from({ length: P }, (_, r) => r % P !== 0 && (r + 2) % P !== 0);
}

export function localFactorRow(p: number): LocalFactorRow {
  // Residues 0 and −2 are struck, and they coincide only when p = 2.
  const survivors = p === 2 ? 1 : p - 2;
  const pairChance = survivors / p;
  const independentChance = (1 - 1 / p) ** 2;
  return { p, survivors, pairChance, independentChance, factor: pairChance / independentChance };
}

/** Product of the local factors over the given primes (2 included gives 2C₂ in the limit). */
export function productOfFactors(primes: readonly number[]): number {
  return primes.reduce((acc, p) => acc * localFactorRow(p).factor, 1);
}

/** A small seeded generator (mulberry32), so a Monte Carlo run can be repeated. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MonteCarlo {
  /** Samples are drawn uniformly from [X, 2X]. */
  X: number;
  rng: () => number;
  samples: number;
  /** n prime. */
  primeHits: number;
  /** n and n + 2 both prime. */
  twinHits: number;
  /** Σ 1/(log n)² over the samples, for the naive “independent” expectation. */
  naiveSum: number;
}

export const MC_MIN_EXPONENT = 3;
export const MC_MAX_EXPONENT = 15;

export function createMonteCarlo(exponent: number, seed = 1): MonteCarlo {
  const e = Math.max(MC_MIN_EXPONENT, Math.min(MC_MAX_EXPONENT, Number.isFinite(exponent) ? exponent : MC_MIN_EXPONENT));
  return { X: Math.round(10 ** e), rng: mulberry32(seed), samples: 0, primeHits: 0, twinHits: 0, naiveSum: 0 };
}

function isPrimeNumber(n: number): boolean {
  if (n < 2) return false;
  if (n < 1e7) {
    if (n % 2 === 0) return n === 2;
    for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
    return true;
  }
  for (const p of [2, 3, 5, 7, 11, 13]) if (n % p === 0) return false;
  return isProbablePrime(BigInt(n));
}

/** Draw `count` more samples. */
export function stepMonteCarlo(mc: MonteCarlo, count: number): void {
  for (let i = 0; i < count; i++) {
    const n = mc.X + Math.floor(mc.rng() * mc.X);
    mc.samples++;
    const L = Math.log(n);
    mc.naiveSum += 1 / (L * L);
    if (isPrimeNumber(n)) {
      mc.primeHits++;
      if (isPrimeNumber(n + 2)) mc.twinHits++;
    }
  }
}

/** Observed twin hits divided by the naive expectation: tends to 2C₂ ≈ 1.32. */
export function monteCarloRatio(mc: MonteCarlo): number {
  return mc.naiveSum > 0 ? mc.twinHits / mc.naiveSum : 0;
}
