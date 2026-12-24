/**
 * Goldbach's question asked elsewhere: Lemoine's n = p + 2q, Gaussian integers, and polynomials.
 */
import { factorNumber, isProbablePrime, primesUpTo } from '@/lib/abc/factor';
import { createPolySieve, digits, runPolySieveFor } from '@/lib/twin-primes/function-field';
import { TWIN_PRIME_CONSTANT } from './series';

/* ---------------------------------------------------------------- Lemoine */

/** Number of ways n = p + 2q for every n ≤ N (OEIS A046927 at odd n). */
export function lemoineWays(N: number): Uint32Array {
  const out = new Uint32Array(N + 1);
  const primes = primesUpTo(N);
  for (const q of primes) {
    if (2 * q >= N) break;
    for (const p of primes) {
      if (p + 2 * q > N) break;
      out[p + 2 * q]++;
    }
  }
  return out;
}

/** Hardy–Littlewood style prediction for odd n: C₂ ∏_{p|n, p>2}(p−1)/(p−2) · n/log² n, with the integral done numerically. */
export function lemoinePrediction(n: number): number {
  const boost = factorNumber(n).reduce((s, [p]) => (p === 2 ? s : (s * (p - 1)) / (p - 2)), 1);
  // n = p + 2q: integrate over q from 2 to (n − 2)/2.
  const top = (n - 2) / 2;
  if (top <= 2) return 0;
  const steps = 400;
  const h = (top - 2) / steps;
  let s = 0;
  for (let i = 0; i < steps; i++) {
    const q = 2 + (i + 0.5) * h;
    s += h / (Math.log(q) * Math.log(n - 2 * q));
  }
  return 2 * TWIN_PRIME_CONSTANT * boost * s;
}

/* --------------------------------------------------------------- Gaussian */

/** Is a + bi a Gaussian prime? On an axis: a prime ≡ 3 mod 4. Off it: a² + b² prime. */
export function isGaussianPrime(a: number, b: number): boolean {
  const x = Math.abs(a);
  const y = Math.abs(b);
  const prime = (n: number) => n > 1 && factorNumber(n)[0][0] === n;
  if (x === 0 || y === 0) return prime(x + y) && (x + y) % 4 === 3;
  return prime(x * x + y * y);
}

/** Splits of a + bi into two Gaussian primes with both parts of each positive, each split once. */
export function gaussianSplits(a: number, b: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let x = 1; x < a; x++) {
    for (let y = 1; y < b; y++) {
      const u = a - x;
      const v = b - y;
      if (x > u || (x === u && y > v)) continue;
      if (isGaussianPrime(x, y) && isGaussianPrime(u, v)) out.push([x, y, u, v]);
    }
  }
  return out;
}

/* ------------------------------------------------------------ polynomials */

export interface PolyGoldbach {
  q: number;
  d: number;
  /** Irreducible flags for monic polynomials of degree d, by index of the lower coefficients. */
  top: Uint8Array;
  /** Irreducible flags for degree d − 1, monic. */
  lower: Uint8Array;
}

function flags(q: number, d: number): Uint8Array {
  const s = createPolySieve(q, d);
  while (runPolySieveFor(s, 1e9));
  return s.irreducible;
}

export const polyGoldbach = (q: number, d: number): PolyGoldbach => ({ q, d, top: flags(q, d), lower: flags(q, d - 1) });

/**
 * Write the monic A of degree d (index of its lower coefficients) as P + Q, with P monic irreducible
 * of degree d and Q any irreducible of degree d − 1, scaled by a nonzero constant. Returns every
 * (index of P, leading coefficient of Q, index of monic Q). q must be prime.
 */
export function polySplits({ q, d, top, lower }: PolyGoldbach, A: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const target = digits(A, q, d);
  const size = q ** (d - 1);
  for (let c = 1; c < q; c++) {
    for (let i = 0; i < size; i++) {
      if (!lower[i]) continue;
      const Q = digits(i, q, d - 1);
      let index = 0;
      for (let k = d - 1; k >= 0; k--) {
        const coefficient = k === d - 1 ? c : c * Q[k];
        index = index * q + ((((target[k] - coefficient) % q) + q) % q);
      }
      if (top[index]) out.push([index, c, i]);
    }
  }
  return out;
}

/* ------------------------------------------------------------------ Hayes */

export interface HayesSplit {
  /** Coefficients, constant term first. */
  first: number[];
  second: number[];
  p: number;
  q: number;
}

/** gcd-free solution of p·x + q·y = m with small x. */
function bezout(p: number, q: number, m: number): [number, number] {
  let x = 0;
  while ((((m - p * x) % q) + q) % q !== 0) x++;
  return [x, (m - p * x) / q];
}

/** Eisenstein's criterion for the prime p: p divides every coefficient but the leading one, and p² does not divide the constant term. */
export function eisenstein(coefficients: readonly number[], p: number): boolean {
  const lead = coefficients[coefficients.length - 1];
  return lead % p !== 0 && coefficients.slice(0, -1).every((c) => c % p === 0) && coefficients[0] % (p * p) !== 0;
}

/**
 * Hayes, “A Goldbach theorem for polynomials with integral coefficients”, Amer. Math. Monthly 72
 * (1965), 45–46: every polynomial of degree d ≥ 1 with integer coefficients is a sum of two
 * irreducible polynomials of degree d. Take two odd primes p, q dividing nothing in sight. Choose each lower
 * coefficient of the first to be a multiple of p and of the second a multiple of q, which Bézout
 * allows, and steer the constant terms away from p² and q². Both parts are then irreducible by
 * Eisenstein's criterion.
 */
export function hayesSplit(f: readonly number[]): HayesSplit {
  const lead = f[f.length - 1];
  // The leading coefficients are 1 and lead − 1 (or 2 and −1 when lead = 1).
  const [a, b] = lead === 1 ? [2, -1] : [1, lead - 1];
  const free = primesUpTo(1000).filter((r) => r > 2 && a % r !== 0 && b % r !== 0);
  const [p, q] = free;
  const first: number[] = [];
  const second: number[] = [];
  for (let i = 0; i < f.length - 1; i++) {
    let [x, y] = bezout(p, q, f[i]);
    if (i === 0) {
      // Adding q to x takes p from y; one of a few shifts avoids both squares.
      while (x % p === 0 || y % q === 0) [x, y] = [x + q, y - p];
    }
    first.push(p * x);
    second.push(q * y);
  }
  return { first: [...first, a], second: [...second, b], p, q };
}

/** “3x² − x + 6”, highest power first, as text with superscript digits. */
export function polynomialText(coefficients: readonly number[], x = 'x'): string {
  const parts: string[] = [];
  for (let e = coefficients.length - 1; e >= 0; e--) {
    const c = coefficients[e];
    if (!c) continue;
    const size = Math.abs(c) === 1 && e > 0 ? '' : String(Math.abs(c));
    const power = e === 0 ? '' : e === 1 ? x : `${x}^${e}`;
    parts.push(`${c < 0 ? (parts.length ? ' − ' : '−') : parts.length ? ' + ' : ''}${size}${power}`);
  }
  return parts.join('') || '0';
}

export { isProbablePrime };
