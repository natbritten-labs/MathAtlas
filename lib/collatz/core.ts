/**
 * The Collatz map and its orbits, shared by every lesson of the module.
 *
 * C(n) = n/2 for even n and 3n + 1 for odd n. The shortcut (Terras) map is T(n) = n/2 for even n
 * and (3n + 1)/2 for odd n, which folds the halving that always follows an odd step into it.
 *
 * Terms, following Lagarias (1985) and the OEIS:
 *  - total stopping time σ∞(n): the number of C-steps to reach 1 (OEIS A006577; 111 for n = 27);
 *  - stopping time σ(n): the number of steps until the orbit first falls below n;
 *  - peak (or height in some sources): the largest value in the orbit (9232 for n = 27).
 *
 * Two versions of each computation exist. The BigInt one works for any size of start. The Number
 * one is for scans over millions of starts: it is exact while values stay below 2⁵³ and switches
 * to BigInt for the rest of an orbit if a value goes higher, so it is exact everywhere.
 *
 * The project targets ES2017, so BigInt literals (1n) are not available: use the constants below.
 */

export const ZERO = BigInt(0);
export const ONE = BigInt(1);
export const TWO = BigInt(2);
export const THREE = BigInt(3);

/** Largest value the Number scans handle without switching to BigInt: 3n + 1 must stay exact. */
const SAFE = Math.floor((Number.MAX_SAFE_INTEGER - 1) / 3);

/** One step of the Collatz map, for any integer (negative and zero included). */
export function collatzStep(n: bigint): bigint {
  return (n & ONE) === ZERO ? n / TWO : THREE * n + ONE;
}

/** One step of the shortcut map T: n/2 or (3n + 1)/2. Works for negative integers too. */
export function shortcutStep(n: bigint): bigint {
  // (3n + 1) is even for odd n, so the division is exact; >> 1 floors correctly for negatives as well.
  return (n & ONE) === ZERO ? n >> ONE : (THREE * n + ONE) >> ONE;
}

export interface Orbit {
  /** The values visited, starting with n. Truncated at `maxSteps` + 1 values. */
  values: bigint[];
  /** Steps taken (values.length − 1). */
  steps: number;
  /** True if the orbit reached 1 within the cap. */
  reachedOne: boolean;
  /** Largest value seen. */
  peak: bigint;
  /** Index of the first occurrence of the peak. */
  peakStep: number;
  /** Number of odd values before reaching 1 (each one is a 3n + 1 step). */
  oddSteps: number;
  /** Steps until the orbit first drops below n, or null if it did not within the cap (or n ≤ 1). */
  stoppingTime: number | null;
}

/**
 * The orbit of a positive integer n under C (or under T with `shortcut`), up to 1 or `maxSteps`
 * steps, whichever comes first. Throws for n < 1: use the cycle-aware functions in other files for
 * zero and negative starts.
 */
export function orbit(n: bigint, { maxSteps = 100_000, shortcut = false }: { maxSteps?: number; shortcut?: boolean } = {}): Orbit {
  if (n < ONE) throw new RangeError('orbit needs a positive integer');
  const step = shortcut ? shortcutStep : collatzStep;
  const values: bigint[] = [n];
  let x = n;
  let peak = n;
  let peakStep = 0;
  let oddSteps = 0;
  let stoppingTime: number | null = null;
  let k = 0;
  while (x !== ONE && k < maxSteps) {
    if ((x & ONE) === ONE) oddSteps++;
    x = step(x);
    k++;
    values.push(x);
    if (x > peak) {
      peak = x;
      peakStep = k;
    }
    if (stoppingTime === null && x < n) stoppingTime = k;
  }
  return { values, steps: k, reachedOne: x === ONE, peak, peakStep, oddSteps, stoppingTime };
}

/**
 * Total stopping time of n under C (steps to reach 1), counted without storing the orbit.
 * Returns null if 1 is not reached within `maxSteps`.
 */
export function totalStoppingTime(n: bigint, maxSteps = 1_000_000): number | null {
  if (n < ONE) throw new RangeError('totalStoppingTime needs a positive integer');
  let x = n;
  let k = 0;
  while (x !== ONE) {
    if (k >= maxSteps) return null;
    x = collatzStep(x);
    k++;
  }
  return k;
}

/** Steps (under C) until the orbit of n first falls below n; 0 for n = 1. */
export function stoppingTime(n: bigint, maxSteps = 1_000_000): number | null {
  if (n < ONE) throw new RangeError('stoppingTime needs a positive integer');
  if (n === ONE) return 0;
  let x = n;
  let k = 0;
  while (x >= n) {
    if (k >= maxSteps) return null;
    x = collatzStep(x);
    k++;
  }
  return k;
}

/** Steps and peak of n under C, for fast scans with Numbers. Exact for every n < 2⁵³. */
export function flightOf(n: number): { steps: number; peak: number | bigint } {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('flightOf needs a positive safe integer');
  let x = n;
  let peak: number | bigint = n;
  let k = 0;
  while (x !== 1) {
    if (x > SAFE && x % 2 === 1) {
      // Finish in BigInt so 3x + 1 cannot lose precision.
      let big = BigInt(x);
      let bigPeak = BigInt(peak as number);
      while (big !== ONE) {
        big = collatzStep(big);
        k++;
        if (big > bigPeak) bigPeak = big;
      }
      return { steps: k, peak: bigPeak <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(bigPeak) : bigPeak };
    }
    x = x % 2 === 0 ? x / 2 : 3 * x + 1;
    k++;
    if (x > (peak as number)) peak = x;
  }
  return { steps: k, peak };
}

/** Total stopping times of 1..N as a typed array (index n), filled with memoisation; N ≤ 10⁸. */
export function totalStoppingTimes(N: number): Uint16Array {
  if (!Number.isInteger(N) || N < 1 || N > 1e8) throw new RangeError('totalStoppingTimes needs 1 ≤ N ≤ 10⁸');
  const t = new Uint16Array(N + 1);
  for (let n = 2; n <= N; n++) {
    let x = n;
    let k = 0;
    while (x >= n) {
      x = x % 2 === 0 ? x / 2 : 3 * x + 1;
      k++;
      if (x > SAFE) {
        k += totalStoppingTime(BigInt(x)) ?? 0;
        x = 1;
        break;
      }
    }
    t[n] = k + t[x];
  }
  return t;
}

/** Number of binary digits of a positive BigInt (0 for 0). */
export function bitLength(n: bigint): number {
  return n <= ZERO ? 0 : n.toString(2).length;
}

/** Natural logarithm of a positive BigInt of any size, accurate to double precision. */
export function logBig(n: bigint): number {
  if (n <= ZERO) return -Infinity;
  const bits = bitLength(n);
  if (bits <= 1000) return Math.log(Number(n));
  const shift = bits - 60;
  return Math.log(Number(n >> BigInt(shift))) + shift * Math.LN2;
}

/** Base-10 logarithm of a positive BigInt of any size. */
export function log10Big(n: bigint): number {
  return logBig(n) / Math.LN10;
}
