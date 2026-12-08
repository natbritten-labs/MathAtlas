/**
 * Squarefree values of polynomials.
 *
 * How often is f(n) squarefree? Square divisors p² | f(n) are independent for different p in the
 * long run, which predicts the share ∏_p (1 − ρ_f(p²)/p²), where ρ_f(p²) is the number of roots of f
 * modulo p². Granville (1998) proved this for every polynomial without a fixed square factor,
 * assuming abc. Unconditionally it is known in general only for degree at most 3 (Erdős, 1953,
 * showed infinitely many squarefree values of cubics; Hooley, 1967, the asymptotic share).
 *
 * Testing f(n) for squarefreeness is exact here: trial division by primes in increasing order
 * until p³ exceeds what is left; the rest then has at most two prime factors, and is squarefree
 * unless it is a perfect square.
 */
import { primesUpTo } from './factor';

export interface SquarefreePolynomial {
  id: string;
  label: string;
  /** Integer coefficients, constant term first. */
  coeffs: readonly number[];
  /** Largest n for which |f(n)| stays below 2^53. */
  maxN: number;
}

const SAFE = Number.MAX_SAFE_INTEGER;

function maxNFor(coeffs: readonly number[]): number {
  let n = 1;
  while (n < 1_000_000 && Math.abs(evalPoly(coeffs, n * 2)) < SAFE / 4) n *= 2;
  let lo = n;
  let hi = n * 2;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (Math.abs(evalPoly(coeffs, mid)) < SAFE / 4) lo = mid;
    else hi = mid;
  }
  return Math.min(lo, 1_000_000);
}

function make(id: string, label: string, coeffs: number[]): SquarefreePolynomial {
  return { id, label, coeffs, maxN: maxNFor(coeffs) };
}

export const SQUAREFREE_POLYNOMIALS: readonly SquarefreePolynomial[] = [
  make('n2+1', 'n² + 1', [1, 0, 1]),
  make('n2+n+1', 'n² + n + 1', [1, 1, 1]),
  make('n3+2', 'n³ + 2', [2, 0, 0, 1]),
  make('n4+2', 'n⁴ + 2', [2, 0, 0, 0, 1]),
  make('phi5', '(n⁵ − 1)/(n − 1)', [1, 1, 1, 1, 1]),
  make('n5+3', 'n⁵ + 3', [3, 0, 0, 0, 0, 1]),
];

export function evalPoly(coeffs: readonly number[], n: number): number {
  let v = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) v = v * n + coeffs[i];
  return v;
}

function evalPolyMod(coeffs: readonly number[], n: number, m: number): number {
  let v = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) v = (((v * n) % m) + (coeffs[i] % m) + m) % m;
  return v;
}

const PRIMES = primesUpTo(210_000);

/** Is the safe integer m (≠ 0) squarefree? Exact. */
export function isSquarefreeNumber(m: number): boolean {
  m = Math.abs(m);
  if (m < 1) return false;
  for (const p of PRIMES) {
    if (p * p * p > m) break;
    if (m % p === 0) {
      m /= p;
      if (m % p === 0) return false;
    }
  }
  if (m === 1) return true;
  const r = Math.round(Math.sqrt(m));
  return r * r !== m;
}

export interface SquarefreeCount {
  /** n tested so far (1..tested). */
  tested: number;
  squarefree: number;
}

/** Count n in (from, to] with f(n) squarefree. */
export function countSquarefreeValues(poly: SquarefreePolynomial, from: number, to: number): number {
  let count = 0;
  const hi = Math.min(to, poly.maxN);
  for (let n = Math.max(1, from + 1); n <= hi; n++) if (isSquarefreeNumber(evalPoly(poly.coeffs, n))) count++;
  return count;
}

/** Number of roots of f modulo m, by trying every residue. */
export function rootsModulo(coeffs: readonly number[], m: number): number {
  let r = 0;
  for (let x = 0; x < m; x++) if (evalPolyMod(coeffs, x, m) === 0) r++;
  return r;
}

/**
 * The predicted share ∏_p (1 − ρ(p²)/p²). For p ≤ 300 the roots mod p² are counted directly; for
 * larger p (which cannot divide the discriminants of the listed polynomials) ρ(p²) = ρ(p) by Hensel's
 * lemma, counted up to `limit`. The tail beyond `limit` changes the product by less than deg/limit.
 */
export function predictedSquarefreeShare(coeffs: readonly number[], limit = 5000): number {
  let prod = 1;
  for (const p of PRIMES) {
    if (p > limit) break;
    const rho = p <= 300 ? rootsModulo(coeffs, p * p) : rootsModulo(coeffs, p);
    prod *= 1 - rho / (p * p);
  }
  return prod;
}
