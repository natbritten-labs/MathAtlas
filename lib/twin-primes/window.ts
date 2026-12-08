/**
 * Twin primes in a window [lo, hi] far from the origin, for comparing the local density of twins
 * with the Hardy–Littlewood prediction 2C₂/(log t)².
 *
 * The window is sieved directly with the base primes up to √(hi + 2), so a window of a million
 * numbers near 10^13 costs about as much as the first million. Windows are capped so that no
 * single call takes more than a fraction of a second.
 */
import { primesUpTo } from '@/lib/abc/factor';
import { TWIN_PRIME_CONSTANT } from './hardy-littlewood';

/** The largest top end allowed (base primes up to about 3.2 million). */
export const MAX_WINDOW_TOP = 1e13;
/** The longest window allowed. */
export const MAX_WINDOW_LENGTH = 2_000_000;

export interface WindowCount {
  lo: number;
  hi: number;
  /** Primes p with lo ≤ p ≤ hi. */
  primes: number;
  /** Twin pairs (p, p + 2) with lo ≤ p ≤ hi. */
  twins: number;
  /** ∫ 2C₂/(log t)² dt over the window. */
  predictedTwins: number;
  /** ∫ 1/log t dt over the window. */
  predictedPrimes: number;
}

let basePrimes: number[] = [];
let baseLimit = 0;
function baseUpTo(n: number): number[] {
  if (n > baseLimit) {
    baseLimit = Math.max(n, 2 * baseLimit, 1000);
    basePrimes = primesUpTo(baseLimit);
  }
  return basePrimes;
}

/** Simpson’s rule for ∫ f over [a, b] with n (even) steps. */
function simpson(f: (t: number) => number, a: number, b: number, n = 64): number {
  if (!(b > a)) return 0;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

/** Clamp a requested window to the allowed range. */
export function clampWindow(lo: number, length: number): [number, number] {
  const len = Math.max(10, Math.min(MAX_WINDOW_LENGTH, Math.floor(Number.isFinite(length) ? length : 10)));
  const a = Math.max(2, Math.min(MAX_WINDOW_TOP - len, Math.floor(Number.isFinite(lo) ? lo : 2)));
  return [a, a + len];
}

/** Count primes and twin pairs in [lo, hi] (clamped). */
export function twinsInWindow(loIn: number, hiIn: number): WindowCount {
  const [lo, hi] = clampWindow(loIn, hiIn - loIn);
  const top = hi + 2;
  const size = top - lo + 1;
  const isPrime = new Uint8Array(size).fill(1);
  const root = Math.floor(Math.sqrt(top)) + 1;
  for (const p of baseUpTo(root)) {
    if (p * p > top) break;
    const start = Math.max(p * p, Math.ceil(lo / p) * p);
    for (let m = start; m <= top; m += p) isPrime[m - lo] = 0;
  }
  let primes = 0;
  let twins = 0;
  for (let n = lo; n <= hi; n++) {
    if (!isPrime[n - lo]) continue;
    primes++;
    if (isPrime[n + 2 - lo]) twins++;
  }
  const predictedTwins = simpson((t) => (2 * TWIN_PRIME_CONSTANT) / Math.log(t) ** 2, lo, hi);
  const predictedPrimes = simpson((t) => 1 / Math.log(t), lo, hi);
  return { lo, hi, primes, twins, predictedTwins, predictedPrimes };
}
