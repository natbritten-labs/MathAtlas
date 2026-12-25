/** Gaussian integers a + bi: division, factors, and walks from prime to prime. */
import { isGaussianPrimeAt, oddSieve } from './landscape';
import { primeFactorization } from './primes';

export type G = readonly [number, number];
export const normG = ([a, b]: G): number => a * a + b * b;
export const mulG = ([a, b]: G, [c, d]: G): G => [a * c - b * d, a * d + b * c];
export const subG = ([a, b]: G, [c, d]: G): G => [a - c, b - d];
const round = (v: number) => Math.round(v) || 0;

/** Quotient and remainder with N(remainder) ≤ N(b) ⁄ 2, by rounding a ⁄ b to the nearest Gaussian integer. */
export function divG(a: G, b: G): { q: G; r: G } {
  const n = normG(b);
  const [x, y] = mulG(a, [b[0], -b[1]]);
  const q: G = [round(x / n), round(y / n)];
  return { q, r: subG(a, mulG(q, b)) };
}

export function gcdG(a: G, b: G): G {
  while (normG(b)) [a, b] = [b, divG(a, b).r];
  return a;
}

/** The associate with a > 0 and b ≥ 0. */
export function tidy(z: G): G {
  for (let i = 0; i < 4 && !(z[0] > 0 && z[1] >= 0); i++) z = [-z[1] || 0, z[0]];
  return z;
}

/** The two squares that add up to a prime p ≡ 1 mod 4, larger first. */
export function twoSquaresOfPrime(p: number): G {
  for (let b = 1; ; b++) {
    const a = Math.round(Math.sqrt(p - b * b));
    if (a * a + b * b === p) return a > b ? [a, b] : [b, a];
    if (2 * b * b > p) throw new RangeError(`${p} is not a sum of two squares`);
  }
}

/** Prime factors, tidied and repeated as often as they divide, and the unit left over. z must not be 0. */
export function factorG(z: G): { unit: G; primes: G[] } {
  const whole = z;
  const primes: G[] = [];
  const take = (p: G) => {
    for (;;) {
      const { q, r } = divG(z, p);
      if (normG(r)) return;
      primes.push(tidy(p));
      z = q;
    }
  };
  for (const { prime } of primeFactorization(normG(z)).factors) {
    if (prime === 2) take([1, 1]);
    else if (prime % 4 === 3) take([prime, 0]);
    else {
      const [a, b] = twoSquaresOfPrime(prime);
      take([a, b]);
      take([b, a]);
    }
  }
  // Tidying turned some factors by quarter turns, so find the unit from the finished product.
  const product = primes.reduce<G>((v, p) => mulG(v, p), [1, 0]);
  return { unit: divG(whole, product).q, primes };
}

export const showG = ([a, b]: G): string => {
  const im = Math.abs(b) === 1 ? 'i' : `${Math.abs(b)}i`;
  if (!b) return String(a).replace('-', '−');
  if (!a) return `${b < 0 ? '−' : ''}${im}`;
  return `${String(a).replace('-', '−')} ${b < 0 ? '−' : '+'} ${im}`;
};

export interface MoatWalk {
  /** Reached primes as x, y pairs in the wedge 0 ≤ b ≤ a, in order of discovery. */
  reached: number[];
  /** Index of the prime each was reached from, −1 for the start. */
  from: number[];
  farthest: number;
  /** False when the walk met the edge of the search region, so that it may go on. */
  closed: boolean;
  /** Gaussian primes in the wedge as far as the walk looked. */
  radius: number;
}

/**
 * Every Gaussian prime reachable from 1 + i with steps of squared length at most `step2`. The primes
 * have eightfold symmetry, so one wedge is enough, with steps reflected in its two edges.
 */
export function moatWalk(step2: number, radius: number, bits = oddSieve(radius * radius)): MoatWalk {
  const reach = Math.floor(Math.sqrt(step2));
  const jumps: G[] = [];
  for (let x = -reach; x <= reach; x++) for (let y = -reach; y <= reach; y++) if ((x || y) && x * x + y * y <= step2) jumps.push([x, y]);
  const w = radius + 1;
  const seen = new Uint8Array(w * w);
  const reached = [1, 1];
  const from = [-1];
  seen[w + 1] = 1;
  let farthest = 2;
  let closed = true;
  for (let i = 0; i < from.length; i++) {
    const [a, b] = [reached[2 * i], reached[2 * i + 1]];
    for (const [dx, dy] of jumps) {
      let [x, y] = [Math.abs(a + dx), Math.abs(b + dy)];
      if (y > x) [x, y] = [y, x];
      const n = x * x + y * y;
      if (n > radius * radius) {
        closed = false;
        continue;
      }
      if (seen[y * w + x] || !isGaussianPrimeAt(bits, x, y)) continue;
      seen[y * w + x] = 1;
      reached.push(x, y);
      from.push(i);
      if (n > farthest) farthest = n;
    }
  }
  return { reached, from, farthest: Math.sqrt(farthest), closed, radius };
}

/** How an ordinary prime behaves among the Gaussian integers. */
export const fateOf = (p: number): 'ramifies' | 'splits' | 'stays' => (p === 2 ? 'ramifies' : p % 4 === 1 ? 'splits' : 'stays');
