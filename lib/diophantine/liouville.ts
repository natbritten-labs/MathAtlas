/**
 * Liouville’s theorem (1844) and Liouville numbers.
 *
 * If α is algebraic of degree d ≥ 2 with minimal polynomial f, then q^d·f(p/q) is a non-zero
 * integer for every p/q, so |f(p/q)| ≥ 1/q^d, and by the mean value theorem |α − p/q| ≥ c/q^d for
 * a constant c > 0 depending on α. A number approximated better than every power of q, like
 * Σ 10^(−n!), cannot be algebraic: the first explicit transcendental numbers.
 */
import { abs } from '@/lib/abc/bigint';
import { ZERO, type Interval } from './real';
import type { Fraction } from './cf';
import { log10Big } from './approx';

export type Growth = 'factorial' | 'cubic-exp' | 'double' | 'square';

/** The exponents g(1), g(2), … of the sums Σ base^(−g(k)). */
export const GROWTHS: Record<Growth, { label: string; g: (k: number) => number }> = {
  factorial: { label: 'k!', g: (k) => factorial(k) },
  'cubic-exp': { label: '3^k', g: (k) => 3 ** k },
  double: { label: '2^k', g: (k) => 2 ** k },
  square: { label: 'k²', g: (k) => k * k },
};

function factorial(k: number): number {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return f;
}

export interface Truncation {
  k: number;
  /** log₁₀ of the denominator base^g(k). */
  log10q: number;
  /** log₁₀ of the error, ≈ −g(k+1)·log₁₀ base. */
  log10err: number;
  /** The exponent achieved: −log|α − p/q| / log q. */
  exponent: number;
}

/**
 * The truncations of α = Σ_{k ≥ 1} base^(−g(k)): p_k/q_k = Σ_{j ≤ k} base^(−g(j)) with
 * q_k = base^(g(k)). The error is base^(−g(k+1))·(1 + tiny), so the exponent is g(k+1)/g(k),
 * corrected by the next terms (computed with logs, since q_k can have thousands of digits).
 */
export function truncations(growth: Growth, base: number, count: number): Truncation[] {
  const b = Math.max(2, Math.min(36, Math.floor(Number.isFinite(base) ? base : 10)));
  const n = Math.max(1, Math.min(12, Math.floor(Number.isFinite(count) ? count : 5)));
  const g = GROWTHS[growth].g;
  const lb = Math.log10(b);
  const out: Truncation[] = [];
  for (let k = 1; k <= n; k++) {
    const gk = g(k);
    const g1 = g(k + 1);
    const g2 = g(k + 2);
    if (!Number.isFinite(g1) || g1 > 1e300) break;
    // error = b^(−g1) (1 + b^(g1 − g2) + …)
    const log10err = -g1 * lb + Math.log10(1 + 10 ** ((g1 - g2) * lb));
    const log10q = gk * lb;
    out.push({ k, log10q, log10err, exponent: -log10err / log10q });
  }
  return out;
}

/** The first `n` digits after the point of Σ base^(−g(k)) written in that base (digits 0/1). */
export function digitsOf(growth: Growth, n: number): string {
  const g = GROWTHS[growth].g;
  const ones = new Set<number>();
  for (let k = 1; g(k) <= n; k++) ones.add(g(k));
  let s = '';
  for (let i = 1; i <= n; i++) s += ones.has(i) ? '1' : '0';
  return s;
}

/** q^d·f(p/q) = Σ cᵢ pⁱ q^(d−i): a non-zero integer for every p/q when f is irreducible of degree d ≥ 2. */
export function liouvilleInteger(poly: readonly number[], p: bigint, q: bigint): bigint {
  const d = poly.length - 1;
  let total = ZERO;
  let pp = BigInt(1);
  for (let i = 0; i <= d; i++) {
    total += BigInt(poly[i]) * pp * q ** BigInt(d - i);
    pp *= p;
  }
  return total;
}

export interface LiouvilleRow extends Fraction {
  /** q^d·f(p/q), an integer. */
  integer: bigint;
  /** log₁₀(q^d·|α − p/q|). */
  log10scaled: number;
}

/** For each fraction, the Liouville integer and q^d·|α − p/q| (on a log scale). */
export function liouvilleRows(alpha: Interval, poly: readonly number[], fractions: readonly Fraction[]): LiouvilleRow[] {
  const d = poly.length - 1;
  return fractions.map((f) => {
    const integer = liouvilleInteger(poly, f.p, f.q);
    const mid = alpha.lo + alpha.hi;
    const diff = abs(f.q * mid - BigInt(2) * f.p * alpha.scale);
    const log10err = diff === ZERO ? -Infinity : log10Big(diff) - log10Big(BigInt(2) * alpha.scale * f.q);
    return { ...f, integer, log10scaled: log10err + d * log10Big(f.q) };
  });
}

/**
 * An explicit constant c in Liouville’s inequality |α − p/q| ≥ c/q^d, valid for every p/q.
 * If |α − p/q| < 1 the mean value theorem gives |f(p/q)| ≤ M·|α − p/q| with M = max |f′| on
 * [α − 1, α + 1], and |f(p/q)| ≥ 1/q^d, so |α − p/q| ≥ 1/(M·q^d). M is bounded above by
 * Σ i·|cᵢ|·(|α| + 1)^(i−1), and c = min(1, 1/M) also covers |α − p/q| ≥ 1.
 */
export function liouvilleConstant(poly: readonly number[], alpha: number): number {
  const r = Math.abs(Number.isFinite(alpha) ? alpha : 0) + 1;
  let M = 0;
  for (let i = 1; i < poly.length; i++) M += i * Math.abs(poly[i]) * r ** (i - 1);
  return M > 0 ? Math.min(1, 1 / M) : 1;
}

/**
 * Σ_{k ≥ 1} 10^(−g(k)) to `digits` decimals, exactly: the digit string has a 1 in each place g(k).
 * The terms beyond the last digit add less than a fifth of a unit, so [lo, lo + 1] is certain.
 */
export function liouvilleInterval(growth: Growth, digits: number): Interval {
  const n = Math.max(10, Math.min(5000, Math.floor(Number.isFinite(digits) ? digits : 100)));
  const s = digitsOf(growth, n);
  return { lo: BigInt(s), hi: BigInt(s) + BigInt(1), scale: BigInt(10) ** BigInt(n) };
}

/** The k-th truncation Σ_{j ≤ k} 10^(−g(j)) as an exact fraction p/q with q = 10^g(k). */
export function truncationFraction(growth: Growth, k: number): Fraction {
  const g = GROWTHS[growth].g;
  const kk = Math.max(1, Math.min(8, Math.floor(Number.isFinite(k) ? k : 1)));
  const top = g(kk);
  let p = ZERO;
  for (let j = 1; j <= kk; j++) p += BigInt(10) ** BigInt(top - g(j));
  return { p, q: BigInt(10) ** BigInt(top) };
}
