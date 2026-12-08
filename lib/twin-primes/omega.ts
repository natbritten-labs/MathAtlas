/**
 * Ω(n), the number of prime factors of n counted with multiplicity, for every n up to N, and
 * Liouville’s function λ(n) = (−1)^Ω(n). Ω(12) = 3 (2·2·3), so λ(12) = −1; λ(p) = −1 for a prime.
 *
 * The table is built by a sieve: for each prime p and each power q = pᵉ ≤ N, every multiple of q
 * gets one more factor. Up to 10^7 that is about 3 × 10^7 additions, so `stepOmegaTable` does the
 * work in slices under a time budget and the page never freezes.
 */
import { createPrimeStream, stepPrimeStream, type PrimeStream } from './sieve';

/** The largest N the browser builds a table for (a 10 MB byte array). */
export const MAX_OMEGA_N = 10_000_100;

export interface OmegaTable {
  N: number;
  /** omega[n] = Ω(n) for 0 ≤ n ≤ N (omega[0] = omega[1] = 0). */
  omega: Uint8Array;
  /** The primes up to N, filled as the stream runs. */
  primes: number[];
  stream: PrimeStream;
  /** Index into `primes` of the next prime whose multiples are still to be marked. */
  next: number;
  done: boolean;
}

export function createOmegaTable(N: number): OmegaTable {
  const n = Math.max(2, Math.min(MAX_OMEGA_N, Math.floor(N)));
  return { N: n, omega: new Uint8Array(n + 1), primes: [], stream: createPrimeStream(n), next: 0, done: false };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Work for about `budgetMs`. Returns true while there is more to do. */
export function stepOmegaTable(t: OmegaTable, budgetMs: number): boolean {
  if (t.done) return false;
  const t0 = now();
  const { omega, N } = t;
  for (;;) {
    // Keep the prime list ahead of the marking.
    if (t.next >= t.primes.length && !t.stream.done) {
      stepPrimeStream(t.stream, (p) => t.primes.push(p));
      continue;
    }
    if (t.next >= t.primes.length) {
      t.done = true;
      return false;
    }
    const p = t.primes[t.next++];
    for (let q = p; q <= N; q *= p) {
      for (let m = q; m <= N; m += q) omega[m]++;
      if (q > N / p) break;
    }
    if (now() - t0 > budgetMs) return true;
  }
}

/** Build a whole table at once (tests and small N). */
export function omegaTable(N: number): Uint8Array {
  const t = createOmegaTable(N);
  while (stepOmegaTable(t, 1e9));
  return t.omega;
}

/** Fraction of the work done, measured by the primes processed (weighted by Σ 1/p, which front-loads). */
export function omegaProgress(t: OmegaTable): number {
  if (t.done) return 1;
  const last = t.next > 0 ? t.primes[t.next - 1] : 1;
  // Work up to prime p is about N·log log p; normalise by log log N.
  const ll = (x: number) => Math.log(Math.log(Math.max(3, x)));
  return Math.max(0, Math.min(0.99, ll(last) / ll(t.N)));
}

/** λ(n) = (−1)^Ω(n). */
export function liouville(omega: Uint8Array, n: number): 1 | -1 {
  return omega[n] % 2 === 0 ? 1 : -1;
}
