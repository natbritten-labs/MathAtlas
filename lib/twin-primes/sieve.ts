/**
 * Primes, exactly, in the browser: a segmented sieve of Eratosthenes over the odd numbers.
 *
 * The demos count twin primes up to 10^8. A plain sieve that far needs 100 MB, so the range is
 * cut into segments of 2^16 odd numbers (128 thousand integers): each segment is sieved with the
 * base primes up to √limit and its primes are handed to a visitor, then the buffer is reused.
 * `runPrimeStreamFor` does as many segments as fit in a time budget and returns, so a demo can
 * spread the work over animation frames and the page never freezes.
 */
import { primesUpTo } from '@/lib/abc/factor';

/** The largest limit any demo sieves to. Beyond this the work would take more than a few seconds. */
export const MAX_SIEVE_LIMIT = 100_000_000;

/** Odd numbers per segment. */
const SEGMENT_ODDS = 1 << 16;

/** A table of primality for 0..n: 1 for a prime, 0 otherwise. For n up to a few million. */
export function primeTable(n: number): Uint8Array {
  const size = Math.max(0, Math.floor(n)) + 1;
  const isPrime = new Uint8Array(size);
  if (size > 2) isPrime[2] = 1;
  for (let i = 3; i < size; i += 2) isPrime[i] = 1;
  for (let i = 3; i * i < size; i += 2) {
    if (!isPrime[i]) continue;
    for (let j = i * i; j < size; j += 2 * i) isPrime[j] = 0;
  }
  return isPrime;
}

export interface PrimeStream {
  /** The stream visits every prime ≤ limit, in order. */
  limit: number;
  /** Odd base primes up to √limit. */
  base: number[];
  /** First odd number of the next segment. */
  next: number;
  buffer: Uint8Array;
  /** Whether 2 has been visited. */
  startedTwo: boolean;
  done: boolean;
}

export function createPrimeStream(limit: number): PrimeStream {
  const L = Math.max(1, Math.min(MAX_SIEVE_LIMIT + 16, Math.floor(limit)));
  const base = primesUpTo(Math.floor(Math.sqrt(L)) + 1).filter((p) => p > 2);
  return { limit: L, base, next: 3, buffer: new Uint8Array(SEGMENT_ODDS), startedTwo: false, done: L < 2 };
}

/** Sieve one segment and visit its primes. Returns false when the stream is finished. */
export function stepPrimeStream(s: PrimeStream, visit: (p: number) => void): boolean {
  if (s.done) return false;
  if (!s.startedTwo) {
    s.startedTwo = true;
    if (s.limit >= 2) visit(2);
  }
  const lo = s.next; // odd
  if (lo > s.limit) {
    s.done = true;
    return false;
  }
  const count = Math.min(SEGMENT_ODDS, Math.floor((s.limit - lo) / 2) + 1);
  const hi = lo + 2 * (count - 1);
  const buf = s.buffer;
  buf.fill(1, 0, count);
  for (const p of s.base) {
    const pp = p * p;
    if (pp > hi) break;
    // First odd multiple of p that is ≥ max(p², lo).
    let start = pp >= lo ? pp : Math.ceil(lo / p) * p;
    if (start % 2 === 0) start += p;
    for (let j = (start - lo) / 2; j < count; j += p) buf[j] = 0;
  }
  for (let i = 0; i < count; i++) {
    if (buf[i]) {
      const n = lo + 2 * i;
      if (n > 1) visit(n);
    }
  }
  s.next = hi + 2;
  if (s.next > s.limit) s.done = true;
  return !s.done;
}

/** Run segments until the stream ends or `budgetMs` has passed. Returns true if there is more. */
export function runPrimeStreamFor(s: PrimeStream, budgetMs: number, visit: (p: number) => void): boolean {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let more = !s.done;
  while (more) {
    more = stepPrimeStream(s, visit);
    if (now() - t0 > budgetMs) break;
  }
  return more;
}

/** Fraction of the stream done, for a progress bar. */
export function streamProgress(s: PrimeStream): number {
  if (s.done) return 1;
  return Math.min(1, Math.max(0, s.next / s.limit));
}
