/**
 * Chen’s theorem (Chen Jingrun; announced 1966, proved in Sci. Sinica 16, 1973): there are
 * infinitely many primes p for which p + 2 is either prime or a product of two primes.
 * Such p are called Chen primes (OEIS A109611). Every twin prime p is a Chen prime; most Chen
 * primes are not twins.
 *
 * With Ω(n), the number of prime factors counted with multiplicity: p is prime when Ω(p) = 1,
 * a twin when also Ω(p + 2) = 1, and a Chen prime when Ω(p + 2) ≤ 2.
 */

export type ChenKind = 'twin' | 'chen' | 'other';

/** How a prime p is classified by Ω(p + 2). */
export function chenKind(omegaOfPPlus2: number): ChenKind {
  if (omegaOfPPlus2 === 1) return 'twin';
  if (omegaOfPPlus2 === 2) return 'chen';
  return 'other';
}

export interface ChenSnapshot {
  x: number;
  primes: number;
  twins: number;
  /** Chen primes ≤ x (twins included). */
  chen: number;
}

/** Counts of primes, twin primes (smaller members) and Chen primes up to each checkpoint. `omega` must cover max(xs) + 2. */
export function chenCounts(omega: Uint8Array, xs: readonly number[]): ChenSnapshot[] {
  const sorted = [...xs].filter((x) => x >= 2 && x + 2 < omega.length).sort((a, b) => a - b);
  const out: ChenSnapshot[] = [];
  let primes = 0;
  let twins = 0;
  let chen = 0;
  let i = 0;
  const top = sorted.length ? sorted[sorted.length - 1] : 0;
  for (let n = 2; n <= top; n++) {
    if (omega[n] === 1) {
      primes++;
      const w = omega[n + 2];
      if (w === 1) twins++;
      if (w <= 2) chen++;
    }
    while (i < sorted.length && sorted[i] === n) {
      out.push({ x: n, primes, twins, chen });
      i++;
    }
  }
  return out;
}

/** Ω(p + 2) over the primes p ≤ x, as counts[k] = number of p with Ω(p + 2) = k (k capped at 8). */
export function omegaOfShiftedPrimes(omega: Uint8Array, x: number): number[] {
  const X = Math.min(Math.floor(x), omega.length - 3);
  const counts = new Array<number>(9).fill(0);
  for (let n = 2; n <= X; n++) if (omega[n] === 1) counts[Math.min(8, omega[n + 2])]++;
  return counts;
}

/** Ω(n) over all 2 ≤ n ≤ x, for comparison. */
export function omegaDistribution(omega: Uint8Array, x: number): number[] {
  const X = Math.min(Math.floor(x), omega.length - 1);
  const counts = new Array<number>(9).fill(0);
  for (let n = 2; n <= X; n++) counts[Math.min(8, omega[n])]++;
  return counts;
}
