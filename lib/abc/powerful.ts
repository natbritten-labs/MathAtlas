/**
 * Powerful numbers (every prime factor appears at least squared): how many there are, and the
 * consecutive pairs that come from Pell equations.
 *
 * Erdős and Szekeres (1935) counted them as (ζ(3/2)/ζ(3))·√x + O(x^(1/3)); Bateman and
 * Grosswald (1958) found the next term, (ζ(2/3)/ζ(2))·x^(1/3), which is negative.
 */
import { POWERFUL_CONSTANT, radicalSieve, powerfulNumbers } from './radical';

/** ζ(2/3)/ζ(2) ≈ −1.48795, the Bateman–Grosswald second coefficient (ζ(2/3) ≈ −2.4475807). */
export const POWERFUL_SECOND = -1.4879506635322568;

export const MAX_POWERFUL_N = 1_000_000;

/** The two-term asymptotic count of powerful numbers up to x. */
export function predictedPowerful(x: number, terms: 1 | 2 = 2): number {
  if (!(x > 0)) return 0;
  return POWERFUL_CONSTANT * Math.sqrt(x) + (terms === 2 ? POWERFUL_SECOND * Math.cbrt(x) : 0);
}

export interface PowerfulData {
  N: number;
  list: number[];
  /** Consecutive pairs (n, n + 1) with both powerful, n + 1 ≤ N. */
  pairs: [number, number][];
}

export function powerfulData(N: number): PowerfulData {
  const n = Math.max(1, Math.min(MAX_POWERFUL_N, Math.floor(Number.isFinite(N) ? N : 1)));
  const rad = radicalSieve(n);
  const list = powerfulNumbers(n, rad);
  const set = new Set(list);
  const pairs: [number, number][] = [];
  for (const m of list) if (set.has(m + 1)) pairs.push([m, m + 1]);
  return { N: n, list, pairs };
}

/**
 * Write a consecutive powerful pair as a Pell solution x² − d·y² = ±1, with d squarefree:
 * the square side is x², and the other side d·y² (with d | y so that it is powerful).
 * Returns null if neither number is a perfect square.
 */
export function pellForm([m, n]: [number, number]): { x: number; d: number; y: number; sign: 1 | -1 } | null {
  for (const [square, other, sign] of [
    [n, m, 1],
    [m, n, -1],
  ] as const) {
    const x = Math.round(Math.sqrt(square));
    if (x * x !== square) continue;
    // other = d·y² with d squarefree
    let d = other;
    let y = 1;
    for (let p = 2; p * p <= d; p++) {
      while (d % (p * p) === 0) {
        d /= p * p;
        y *= p;
      }
    }
    return { x, d, y, sign };
  }
  return null;
}
