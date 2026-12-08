/**
 * Brun’s constant B₂ = (1/3 + 1/5) + (1/5 + 1/7) + (1/11 + 1/13) + … ≈ 1.90216.
 *
 * Viggo Brun proved in 1919 that the sum converges (Bulletin des Sciences Mathématiques 43). The
 * partial sums B(x) creep up extremely slowly, so estimates of B₂ add a heuristic tail: if
 * π₂(t) ≈ 2C₂ ∫ dt/(log t)², the pairs beyond x contribute about ∫ₓ^∞ 2 · 2C₂/(t (log t)²) dt
 * = 4C₂/log x. The extrapolation B*(x) = B(x) + 4C₂/log x is the one used by Brent (1976),
 * Nicely and Sebah. It assumes the Hardy–Littlewood conjecture, so it is not a proof.
 */
import { createPrimeStream, runPrimeStreamFor, streamProgress, type PrimeStream } from './sieve';
import { TWIN_PRIME_CONSTANT } from './hardy-littlewood';

export function brunTail(x: number): number {
  return x > 1 ? (4 * TWIN_PRIME_CONSTANT) / Math.log(x) : Number.NaN;
}

export function extrapolatedBrun(partial: number, x: number): number {
  return partial + brunTail(x);
}

export interface BrunEstimate {
  who: string;
  year: number;
  /** Twin primes up to this limit were summed. */
  limit: string;
  estimate: number;
  digits: string;
  /** The partial sum B(limit), where published. */
  partial?: string;
}

/**
 * Published estimates, from Wikipedia’s “Brun’s theorem” (retrieved 8 December 2026, CC BY-SA
 * 4.0), which cites Brent (Math. Comp. 30, 1976), Nicely (Virginia Journal of Science 46, 1995)
 * and Sebah and Demichel (2002, reported in Gourdon and Sebah, “Introduction to twin primes and
 * Brun’s constant computation”).
 */
export const BRUN_ESTIMATES: readonly BrunEstimate[] = [
  { who: 'Richard Brent', year: 1976, limit: '10¹¹', estimate: 1.90216054, digits: '1.902160540' },
  { who: 'Thomas Nicely', year: 1995, limit: '10¹⁴', estimate: 1.902160578, digits: '1.902160578' },
  {
    who: 'Pascal Sebah and Patrick Demichel',
    year: 2002,
    limit: '10¹⁶',
    estimate: 1.902160583104,
    digits: '1.902160583104',
    partial: '1.830484424658',
  },
];

/** The 2002 estimate, used as the reference line. */
export const BRUN_REFERENCE = 1.902160583104;

export interface ReciprocalPoint {
  x: number;
  /** Σ 1/p over primes p ≤ x. */
  primeSum: number;
  /** B(x): Σ (1/p + 1/(p + 2)) over twin pairs with p ≤ x. */
  twinSum: number;
}

export interface ReciprocalScan {
  stream: PrimeStream;
  checkpoints: number[];
  next: number;
  points: ReciprocalPoint[];
  primeSum: number;
  twinSum: number;
  prev: number;
  limit: number;
}

/** One pass that sums 1/p over all primes and over twin pairs, snapshotting at checkpoints. */
export function createReciprocalScan(checkpoints: readonly number[]): ReciprocalScan {
  const cps = [...new Set(checkpoints.map(Math.floor))].filter((x) => x >= 2 && x <= 1e8).sort((a, b) => a - b);
  const limit = cps.length ? cps[cps.length - 1] : 2;
  return { stream: createPrimeStream(limit + 2), checkpoints: cps, next: 0, points: [], primeSum: 0, twinSum: 0, prev: 0, limit };
}

function flush(s: ReciprocalScan, q: number) {
  while (s.next < s.checkpoints.length && s.checkpoints[s.next] < q) {
    s.points.push({ x: s.checkpoints[s.next], primeSum: s.primeSum, twinSum: s.twinSum });
    s.next++;
  }
}

export function runReciprocalScanFor(s: ReciprocalScan, budgetMs: number): boolean {
  const more = runPrimeStreamFor(s.stream, budgetMs, (q) => {
    if (s.prev > 0 && q - s.prev === 2 && s.prev <= s.limit) s.twinSum += 1 / s.prev + 1 / q;
    flush(s, q);
    if (q <= s.limit) s.primeSum += 1 / q;
    s.prev = q;
  });
  if (!more) flush(s, Number.POSITIVE_INFINITY);
  return more;
}

export function reciprocalProgress(s: ReciprocalScan): number {
  return streamProgress(s.stream);
}

/** Mertens: Σ_{p ≤ x} 1/p ≈ log log x + M, with M = 0.2614972128 (the Meissel–Mertens constant). */
export const MEISSEL_MERTENS = 0.2614972128476428;

/**
 * The Pentium FDIV bug (Wikipedia, “Pentium FDIV bug”, retrieved 8 December 2026). Nicely noticed
 * inconsistencies on 13 June 1994, ruled out other causes by 19 October, reported to Intel on
 * 24 October and emailed colleagues on 30 October 1994. The pair that exposed it was
 * 824633702441 and 824633702443 (Nicely’s own account; Prime Curios). The textbook example:
 */
export const PENTIUM = {
  numerator: 4195835,
  denominator: 3145727,
  correct: '1.333820449136241002',
  flawed: '1.333739068902037589',
  pairLow: '824633702441',
  pairHigh: '824633702443',
} as const;

/** The decimal expansion of 1/n to `digits` significant digits, exactly, as “d.ddd… × 10^−k”. */
export function reciprocalDigits(n: bigint, digits = 25): { mantissa: string; exponent: number } {
  const ONE = BigInt(1);
  const TEN = BigInt(10);
  if (n <= ONE) return { mantissa: '1', exponent: 0 };
  let r = ONE;
  let exponent = 0;
  while (r < n) {
    r *= TEN;
    exponent--;
  }
  let out = '';
  for (let i = 0; i < digits; i++) {
    out += (r / n).toString();
    r = (r % n) * TEN;
  }
  return { mantissa: `${out[0]}.${out.slice(1)}`, exponent };
}

/** The first position (0-based, in the string) where two decimal strings differ, or −1. */
export function firstDifference(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}
