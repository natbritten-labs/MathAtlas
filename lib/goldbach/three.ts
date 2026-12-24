/** Sums of three primes, and how a finite check for even numbers settles odd ones. */
import { isProbablePrime, primesUpTo } from '@/lib/abc/factor';
import { fftInPlace } from '@/lib/fourier/fft';
import { nextPowerOfTwo, primeTable } from './partitions';

/** Ordered triples of odd primes adding to n, for every n ≤ N. */
export function orderedTriples(N: number): Float64Array {
  const table = primeTable(N);
  const size = nextPowerOfTwo(3 * N + 3);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let i = 3; i <= N; i++) re[i] = table[i];
  fftInPlace(re, im);
  for (let i = 0; i < size; i++) {
    const a = re[i];
    const b = im[i];
    re[i] = a * a * a - 3 * a * b * b;
    im[i] = 3 * a * a * b - b * b * b;
  }
  fftInPlace(re, im, true);
  return Float64Array.from(re.subarray(0, N + 1), Math.round);
}

export interface LadderRung {
  prime: number;
  /** Odd numbers up to here are covered: prime + (an even number ≤ checked). */
  reach: number;
}

/**
 * Even numbers up to `checked` are known to be sums of two primes. If a ladder of primes never
 * steps by more than checked − 2, each odd number n is a rung plus a checked even number. Climb
 * from 3 taking the highest prime in reach each time, up to `limit`. `stuck` is the rung with no
 * prime close enough above it, or 0.
 */
export function primeLadder(checked: number, limit: number, primes = primesUpTo(limit)): { rungs: LadderRung[]; stuck: number } {
  const rungs: LadderRung[] = [{ prime: 3, reach: 3 + checked }];
  let i = 1;
  while (rungs[rungs.length - 1].reach < limit) {
    const here = rungs[rungs.length - 1].prime;
    // The next rung p must leave no hole: here + checked + 2 = p + (even ≥ 4), so p ≤ here + checked − 2.
    let best = 0;
    while (i < primes.length && primes[i] <= here + checked - 2) best = primes[i++];
    if (best <= here) return { rungs, stuck: here };
    rungs.push({ prime: best, reach: best + checked });
  }
  return { rungs, stuck: 0 };
}

/** n = p + q + r for a large odd n: subtract a small prime, then split what is left. */
export function largestPrimeBelow(n: bigint): bigint {
  for (let m = n; m > BigInt(1); m -= BigInt(1)) if (isProbablePrime(m)) return m;
  return BigInt(0);
}

export interface Threshold {
  year: number;
  who: string;
  /** log₁₀ of the size above which every odd number is a sum of three primes. */
  log10: number;
  text: string;
  source: string;
}

/** How large is “sufficiently large”? Published thresholds for three primes. */
export const THRESHOLDS: readonly Threshold[] = [
  { year: 1956, who: 'Borozdkin', log10: Math.exp(16.038) / Math.LN10, text: 'e^(e^16.038)', source: 'K. G. Borozdkin, Proc. Third All-Union Math. Congress, Moscow, 1956, as cited by Liu and Wang' },
  { year: 2002, who: 'Liu and Wang', log10: 3100 / Math.LN10, text: 'e^3100', source: 'M.-C. Liu and T. Wang, Acta Arithmetica 105 (2002), 133–175' },
  { year: 2013, who: 'Helfgott', log10: 27, text: '10^27', source: 'H. A. Helfgott, arXiv 1305.2897 and 1312.7748' },
];

/** Odd numbers checked by computer: 8.37 × 10²⁶ (Oliveira e Silva, Herzog and Pardi, 2014), and 8.875 × 10³⁰ (Helfgott and Platt, 2013). */
export const CHECKED_ODD_LOG10 = Math.log10(8.875e30);
