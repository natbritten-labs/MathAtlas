/**
 * The Hardy–Littlewood prediction for the number of ways to write an even n as p + q
 * (“Some problems of ‘Partitio Numerorum’ III”, Acta Mathematica 44, 1923, Conjecture A):
 *
 *     ordered(n) ~ 𝔖(n) ∫₂^{n−2} dt / (log t · log(n − t)),
 *     𝔖(n) = 2 C₂ ∏_{p | n, p > 2} (p − 1)/(p − 2).
 *
 * The factor at an odd prime p compares pairs (a, b) of nonzero residues with a + b ≡ n against
 * what independence would give: (p − 1)-many such pairs if p divides n, (p − 2) if it does not.
 */
import { factorNumber, primesUpTo } from '@/lib/abc/factor';
import { TWIN_PRIME_CONSTANT } from '@/lib/twin-primes/hardy-littlewood';

export { TWIN_PRIME_CONSTANT } from '@/lib/twin-primes/hardy-littlewood';

/** Pairs of nonzero residues mod p adding up to n, by listing them. */
export function residuePairs(n: number, p: number): number {
  let count = 0;
  for (let a = 1; a < p; a++) if ((((n - a) % p) + p) % p !== 0) count++;
  return count;
}

/** The local factor at p: the density of pairs coprime to p adding to n, over the density if independent. */
export function goldbachFactor(n: number, p: number): number {
  return ((residuePairs(n, p) / p) * p * p) / (p - 1) ** 2;
}

/** 𝔖(n) from the factorisation of n; 0 for odd n. */
export function singularSeries(n: number): number {
  if (n % 2 !== 0) return 0;
  return factorNumber(n).reduce((s, [p]) => (p === 2 ? s : (s * (p - 1)) / (p - 2)), 2 * TWIN_PRIME_CONSTANT);
}

/** The product of the local factors at the primes up to P. */
export function partialSeries(n: number, P: number): number {
  return primesUpTo(P).reduce((s, p) => s * (p === 2 ? (n % 2 ? 0 : 2) : n % p === 0 ? p / (p - 1) : (p * (p - 2)) / (p - 1) ** 2), 1);
}

/** The factor that depends on n: ∏ (p − 1)/(p − 2) over the odd primes dividing n, for every n ≤ N. */
export function boostTable(N: number): Float64Array {
  const out = new Float64Array(N + 1).fill(1);
  const seen = new Uint8Array(N + 1);
  for (let p = 3; p <= N; p += 2) {
    if (seen[p]) continue;
    const f = (p - 1) / (p - 2);
    for (let m = p; m <= N; m += p) {
      out[m] *= f;
      if (m > p) seen[m] = 1;
    }
  }
  return out;
}

/** ∫₂^{n−2} dt/(log t · log(n − t)), by Simpson's rule in log t on half the range. */
export function pairIntegral(n: number): number {
  if (!(n > 4)) return 0;
  const a = Math.log(2);
  const b = Math.log(n / 2);
  if (b <= a) return 0;
  const steps = 400;
  const h = (b - a) / steps;
  let s = 0;
  for (let i = 0; i <= steps; i++) {
    const u = a + i * h;
    const t = Math.exp(u);
    s += (i === 0 || i === steps ? 1 : i % 2 ? 4 : 2) * (t / (u * Math.log(n - t)));
  }
  return (2 * s * h) / 3;
}

/** Predicted unordered ways. */
export function predictedWays(n: number): number {
  return (singularSeries(n) * pairIntegral(n)) / 2;
}

/** The cruder form n/(log n)², which runs well below the truth at any size a computer reaches. */
export function crudeWays(n: number): number {
  return n > 4 ? (singularSeries(n) * n) / Math.log(n) ** 2 / 2 : 0;
}

/** The integral on a grid, read off by interpolation: fast enough for a hundred thousand points. */
export function pairIntegralTable(N: number): (n: number) => number {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let e = Math.log(8); e < Math.log(N) + 0.05; e += 0.05) {
    xs.push(e);
    ys.push(Math.log(pairIntegral(Math.exp(e))));
  }
  return (n) => {
    if (n < 8) return pairIntegral(n);
    const k = (Math.log(n) - xs[0]) / 0.05;
    const i = Math.max(0, Math.min(xs.length - 2, Math.floor(k)));
    return Math.exp(ys[i] + (k - i) * (ys[i + 1] - ys[i]));
  };
}
