/** Multiplicative functions: known everywhere once they are known at prime powers. */
import { divisors } from './divisibility';

export type AtPrimePower = (p: number, k: number) => number;

/** The usual ones, by their values at p^k. */
export const KNOWN = {
  d: (_p, k) => k + 1,
  sigma: (p, k) => (p ** (k + 1) - 1) / (p - 1),
  phi: (p, k) => p ** k - p ** (k - 1),
  mu: (_p, k) => (k === 1 ? -1 : 0),
  lambda: (_p, k) => (k % 2 ? -1 : 1),
  /** Ways to write n as a sum of two squares, divided by 4. */
  circle: (p, k) => (p === 2 ? 1 : p % 4 === 1 ? k + 1 : k % 2 ? 0 : 1),
} satisfies Record<string, AtPrimePower>;
export type Known = keyof typeof KNOWN;

/** The least prime factor of each number up to `limit`. */
export function leastFactors(limit: number): Uint32Array {
  const out = new Uint32Array(limit + 1);
  for (let p = 2; p <= limit; p++) if (!out[p]) for (let m = p; m <= limit; m += p) if (!out[m]) out[m] = p;
  return out;
}

/** f(1), f(2), … f(limit) by multiplying f over the prime powers in each number. Entry 0 is unused. */
export function tableOf(f: AtPrimePower, limit: number, least = leastFactors(limit)): Float64Array {
  const out = new Float64Array(limit + 1);
  out[1] = 1;
  for (let n = 2; n <= limit; n++) {
    const p = least[n];
    let [rest, k] = [n / p, 1];
    while (rest % p === 0) {
      rest /= p;
      k++;
    }
    // Adding 0 turns −0 into 0.
    out[n] = f(p, k) * out[rest] + 0;
  }
  return out;
}

/** The weights c with Σ c(d) over d | n equal to target(n): undoing a sum over divisors, lamp by lamp. weights[0] is unused. */
export function undoSum(target: ArrayLike<number>): number[] {
  const left = Array.from(target);
  const c = new Array<number>(left.length).fill(0);
  for (let k = 1; k < left.length; k++) {
    c[k] = left[k];
    if (c[k]) for (let m = k; m < left.length; m += k) left[m] -= c[k];
  }
  return c;
}

/** The fractions 0/n … (n−1)/n sorted by their bottoms in lowest terms: φ(d) of them for each divisor d. */
export const bottoms = (n: number, totients: ArrayLike<number>): { d: number; many: number }[] => divisors(n).map((d) => ({ d, many: totients[d] }));
