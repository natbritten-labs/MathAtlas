/** Pythagorean triples: from slopes, from a tree, and all at once. */
import { gcd } from './divisibility';

export type Triple = readonly [number, number, number];

/** The primitive triple of a fraction m ⁄ n with m > n > 0 and no common factor, odd leg first. */
export function tripleFrom(m: number, n: number): Triple {
  const [a, b, c] = [m * m - n * n, 2 * m * n, m * m + n * n];
  const [x, y, z] = (m * n) % 2 ? [a / 2, b / 2, c / 2] : [a, b, c];
  return x % 2 ? [x, y, z] : [y, x, z];
}

/** Berggren's three children (1934). Every primitive triple appears once below (3, 4, 5). */
export function children([a, b, c]: Triple): [Triple, Triple, Triple] {
  return [
    [a - 2 * b + 2 * c, 2 * a - b + 2 * c, 2 * a - 2 * b + 3 * c],
    [a + 2 * b + 2 * c, 2 * a + b + 2 * c, 2 * a + 2 * b + 3 * c],
    [-a + 2 * b + 2 * c, -2 * a + b + 2 * c, -2 * a + 2 * b + 3 * c],
  ];
}

/** The way down from (3, 4, 5) to a primitive triple with its odd leg first, or null if it is not one. */
export function pathTo(t: Triple): number[] | null {
  let [a, b, c] = t;
  if (a % 2 === 0) [a, b] = [b, a];
  if (!(a > 0 && b > 0) || a * a + b * b !== c * c || gcd(a, b) !== 1) return null;
  const path: number[] = [];
  while (c > 5) {
    // The parent, up to the signs of its legs; the signs say which child this is.
    const [x, y, z] = [a + 2 * b - 2 * c, 2 * a + b - 2 * c, -2 * a - 2 * b + 3 * c];
    path.unshift(x > 0 ? (y > 0 ? 1 : 0) : 2);
    [a, b, c] = [Math.abs(x), Math.abs(y), z];
  }
  return path;
}

/** Every primitive triple with hypotenuse at most `limit`, flat as a, b, c, odd leg first. */
export function primitiveTriples(limit: number): number[] {
  const out: number[] = [];
  for (let m = 2; m * m < limit; m++) {
    for (let n = 1 + (m % 2); n < m; n += 2) {
      const c = m * m + n * n;
      if (c > limit) break;
      if (gcd(m, n) === 1) out.push(m * m - n * n, 2 * m * n, c);
    }
  }
  return out;
}

/** A curve x² + k·y² = r with, where there is one, a whole point to start from. */
export interface Conic { k: number; r: number; start: [number, number] | null }

/** The second point where a line of slope p ⁄ q through the start meets the curve, as numerators over a common denominator. */
export function secondPoint({ k, start }: Conic, p: number, q: number): [number, number, number] {
  const [x0, y0] = start!;
  // (x0 + qt)² + k(y0 + pt)² = r gives t = −2(q·x0 + k·p·y0) ⁄ (q² + k·p²).
  const w = q * q + k * p * p;
  const t = -2 * (q * x0 + k * p * y0);
  const [x, y] = [x0 * w + q * t, y0 * w + p * t];
  const g = gcd(gcd(Math.abs(x), Math.abs(y)), w) || 1;
  return [x / g || 0, y / g || 0, w / g];
}
