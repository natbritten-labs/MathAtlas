/**
 * xⁿ + yⁿ ≡ zⁿ modulo a prime p. Schur (1916): for each n, every sufficiently large prime has solutions
 * with none of x, y, z divisible by p, so no finite set of congruences can prove Fermat's Last Theorem.
 */
import { gcd, powmod, primesUpTo } from '@/lib/langlands/arith';

/** xⁿ mod p for x = 0 … p − 1. */
export function powerTable(n: number, p: number): Int32Array {
  return Int32Array.from({ length: p }, (_, x) => powmod(x, n, p));
}

export interface CongruenceCount {
  n: number;
  p: number;
  /** Points (x : y : z) of xⁿ + yⁿ = zⁿ over 𝔽ₚ, up to scaling. */
  points: number;
  /** Those with xyz ≠ 0. */
  nontrivial: number;
  /** (n − 1)(n − 2)/2. */
  genus: number;
  /** Weil's bound: |points − (p + 1)| ≤ 2·genus·√p, valid when p does not divide n. */
  slack: number;
  smooth: boolean;
}

export const genus = (n: number): number => ((n - 1) * (n - 2)) / 2;

/** Exact count, by tallying how many x give each n-th power. */
export function countSolutions(n: number, p: number): CongruenceCount {
  const tally = new Map<number, number>();
  for (const r of powerTable(n, p)) tally.set(r, (tally.get(r) ?? 0) + 1);
  const entries = [...tally.entries()];
  let all = 0;
  let inner = 0;
  for (const [a, ca] of entries)
    for (const [b, cb] of entries) {
      const cz = tally.get((a + b) % p);
      if (!cz) continue;
      all += ca * cb * cz;
      if (a && b && (a + b) % p) inner += ca * cb * cz;
    }
  const g = genus(n);
  return { n, p, points: (all - 1) / (p - 1), nontrivial: inner / (p - 1), genus: g, slack: 2 * g * Math.sqrt(p), smooth: n % p !== 0 };
}

/** The primes up to `limit` with no solution having xyz ≢ 0. */
export function barrenPrimes(n: number, limit: number): number[] {
  return primesUpTo(limit).filter((p) => countSolutions(n, p).nontrivial === 0);
}

/** The smallest p₀ beyond which Weil's bound forces a non-trivial solution: p + 1 − 2g√p > 3n (at most 3n points have xyz = 0). */
export function weilThreshold(n: number): number {
  const g = genus(n);
  const root = g + Math.sqrt(Math.max(0, g * g + 3 * n - 1));
  return Math.floor(root * root) + 1;
}

export interface Colouring {
  colours: number;
  /** colour[r] for r = 1 … p − 1: which coset of the n-th powers r lies in; 0 is the n-th powers. */
  colour: Int32Array;
  /** The first a ≤ b with a, b, a + b < p all of one colour. */
  sum: { a: number; b: number; c: number } | null;
  /** x, y, z with xⁿ + yⁿ ≡ zⁿ, from dividing that sum by one of its terms. */
  solution: { x: number; y: number; z: number } | null;
}

export function primitiveRoot(p: number): number {
  if (p === 2) return 1;
  for (let g = 2; g < p; g++) {
    let v = 1;
    let order = 0;
    do {
      v = (v * g) % p;
      order++;
    } while (v !== 1);
    if (order === p - 1) return g;
  }
  throw new RangeError('p must be prime');
}

/** Schur's proof, run: colour 1 … p − 1 by coset of the n-th powers and look for a + b = c in one colour. */
export function schurColouring(n: number, p: number): Colouring {
  const colours = gcd(n, p - 1);
  const g = primitiveRoot(p);
  const colour = new Int32Array(p);
  for (let i = 0, v = 1; i < p - 1; i++, v = (v * g) % p) colour[v] = i % colours;
  let sum: Colouring['sum'] = null;
  for (let c = 2; c < p && !sum; c++)
    for (let a = 1; 2 * a <= c; a++)
      if (colour[a] === colour[c] && colour[c - a] === colour[c]) {
        sum = { a, b: c - a, c };
        break;
      }
  let solution: Colouring['solution'] = null;
  if (sum) {
    // Divide by a: 1 + b/a ≡ c/a, and all three are now n-th powers.
    const inv = powmod(sum.a, p - 2, p);
    const table = powerTable(n, p);
    const root = (r: number) => table.indexOf(r);
    solution = { x: 1, y: root((sum.b * inv) % p), z: root((sum.c * inv) % p) };
  }
  return { colours, colour, sum, solution };
}

/** The Schur numbers S(1) … S(5): 1 … S(k) can be split into k classes with no a + b = c inside a class, and S(k) + 1 cannot. S(5) = 160 is Heule's computer proof (2017). */
export const SCHUR_NUMBERS = [1, 4, 13, 44, 160] as const;

/** Pairs a ≤ b with a, b, a + b ≤ length all given the same colour (−1 means uncoloured). */
export function monochromeSums(colours: readonly number[]): { a: number; b: number; c: number }[] {
  const out: { a: number; b: number; c: number }[] = [];
  for (let c = 2; c <= colours.length; c++)
    for (let a = 1; 2 * a <= c; a++) {
      const k = colours[c - 1];
      if (k >= 0 && colours[a - 1] === k && colours[c - a - 1] === k) out.push({ a, b: c - a, c });
    }
  return out;
}
