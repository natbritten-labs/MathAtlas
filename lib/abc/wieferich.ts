/**
 * Wieferich primes and Silverman's theorem.
 *
 * A prime p is a Wieferich prime to base a when a^(p−1) ≡ 1 (mod p²), not just mod p as Fermat's
 * little theorem guarantees. Equivalently the Fermat quotient q_p(a) = (a^(p−1) − 1)/p is ≡ 0 mod p.
 * In base 2 only 1093 (Meissner, 1913) and 3511 (Beeger, 1922) are known. Silverman (1988) showed
 * that the abc conjecture implies there are infinitely many primes that are not Wieferich, which
 * nobody has proved unconditionally.
 */
import { ONE, TWO, modPow } from './bigint';
import { factor, primesUpTo, type PrimePower } from './factor';

export const MAX_WIEFERICH_LIMIT = 2_000_000;

/** The Fermat quotient q_p(a) mod p, in [0, p). */
export function fermatQuotient(a: number, p: number): number {
  const P = BigInt(p);
  const r = modPow(BigInt(a), P - ONE, P * P); // = 1 + p·q (mod p²)
  return Number((((r - ONE) / P) % P + P) % P);
}

export function isWieferich(a: number, p: number): boolean {
  return a % p !== 0 && fermatQuotient(a, p) === 0;
}

export interface WieferichSearch {
  base: number;
  limit: number;
  primes: number[];
  /** Index of the next prime to test. */
  next: number;
  found: number[];
  /** Histogram of q_p(base)/p in `bins` bins, for the primes tested so far. */
  histogram: number[];
  done: boolean;
}

export function createWieferichSearch(base: number, limit: number, bins = 20): WieferichSearch {
  const L = Math.max(2, Math.min(MAX_WIEFERICH_LIMIT, Math.floor(Number.isFinite(limit) ? limit : 2)));
  const b = Math.max(2, Math.floor(Number.isFinite(base) ? base : 2));
  return { base: b, limit: L, primes: primesUpTo(L), next: 0, found: [], histogram: new Array(bins).fill(0), done: false };
}

/** Test up to `count` more primes. Mutates s. */
export function advanceWieferich(s: WieferichSearch, count: number): void {
  const bins = s.histogram.length;
  const end = Math.min(s.primes.length, s.next + Math.max(1, Math.floor(count)));
  for (let i = s.next; i < end; i++) {
    const p = s.primes[i];
    if (s.base % p === 0) continue;
    const q = fermatQuotient(s.base, p);
    if (q === 0) s.found.push(p);
    s.histogram[Math.min(bins - 1, Math.floor((q / p) * bins))]++;
  }
  s.next = end;
  if (s.next >= s.primes.length) s.done = true;
}

/** Heuristic number of Wieferich primes in [lo, hi]: Σ 1/p ≈ log log hi − log log lo (each p has chance 1/p). */
export function expectedWieferichCount(lo: number, hi: number): number {
  if (hi <= lo || lo < 2) return 0;
  return Math.log(Math.log(hi)) - Math.log(Math.log(Math.max(lo, 2.5)));
}

/** The cyclotomic value Φ_d(2), from Φ_d(x) = ∏_{k | d} (x^k − 1)^{μ(d/k)}. */
export function cyclotomicAt2(d: number): bigint {
  let num = ONE;
  let den = ONE;
  for (let k = 1; k <= d; k++) {
    if (d % k !== 0) continue;
    const mu = mobius(d / k);
    if (mu === 1) num *= (TWO ** BigInt(k)) - ONE;
    else if (mu === -1) den *= (TWO ** BigInt(k)) - ONE;
  }
  return num / den;
}

function mobius(n: number): number {
  let result = 1;
  for (let p = 2; p * p <= n; p++) {
    if (n % p === 0) {
      n /= p;
      if (n % p === 0) return 0;
      result = -result;
    }
  }
  return n > 1 ? -result : result;
}

export interface MersenneSplit {
  n: number;
  value: bigint;
  factors: PrimePower[];
  complete: boolean;
  /** Product of the primes dividing 2^n − 1 exactly once. */
  squarefreePart: bigint;
  /** The rest: every prime in it appears at least twice. */
  powerfulPart: bigint;
  /** Primes dividing 2^n − 1 exactly once: by Silverman's lemma none of them is a Wieferich prime. */
  exactPrimes: bigint[];
}

/**
 * Factor 2^n − 1 through its cyclotomic pieces Φ_d(2), d | n (much smaller numbers), and split it
 * into its squarefree and powerful parts.
 */
export function splitMersenne(n: number, budget = 400_000): MersenneSplit {
  const N = Math.max(1, Math.min(200, Math.floor(Number.isFinite(n) ? n : 1)));
  const map = new Map<bigint, number>();
  let complete = true;
  let unsplit = ONE;
  for (let d = 2; d <= N; d++) {
    if (N % d !== 0) continue;
    const f = factor(cyclotomicAt2(d), budget);
    if (!f.complete) {
      complete = false;
      unsplit *= f.cofactor;
    }
    for (const { p, e } of f.factors) map.set(p, (map.get(p) ?? 0) + e);
  }
  const factors = [...map.entries()].map(([p, e]) => ({ p, e })).sort((u, v) => (u.p < v.p ? -1 : 1));
  const value = TWO ** BigInt(N) - ONE;
  let squarefreePart = ONE;
  const exactPrimes: bigint[] = [];
  for (const { p, e } of factors) {
    if (e === 1) {
      squarefreePart *= p;
      exactPrimes.push(p);
    }
  }
  // An unsplit cofactor is left out of both parts; `complete` says so.
  const powerfulPart = complete ? value / squarefreePart : value / squarefreePart / unsplit;
  return { n: N, value, factors, complete, squarefreePart, powerfulPart, exactPrimes };
}

/** Silverman's lemma, checked directly: p ∥ 2^n − 1 implies 2^(p−1) ≢ 1 mod p². */
export function confirmsNonWieferich(p: bigint): boolean {
  return modPow(TWO, p - ONE, p * p) !== ONE;
}

