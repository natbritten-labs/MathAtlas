/**
 * Exact polynomial arithmetic over the integers (and, through primitive parts, over ℚ).
 * Polynomials are arrays of BigInt coefficients from the constant term up, with no trailing zeros
 * except for the zero polynomial, which is [].
 */
import { ONE, ZERO, abs, gcd } from './bigint';
import type { Matrix } from './recurrence';

export type Poly = bigint[];

export function trim(p: readonly bigint[]): Poly {
  let n = p.length;
  while (n > 0 && p[n - 1] === ZERO) n--;
  return p.slice(0, n);
}

export const degree = (p: readonly bigint[]): number => trim(p).length - 1;

export const lead = (p: readonly bigint[]): bigint => {
  const t = trim(p);
  return t.length ? t[t.length - 1] : ZERO;
};

export function fromNumbers(c: readonly number[]): Poly {
  return trim(c.map((x) => BigInt(x)));
}

export function add(a: readonly bigint[], b: readonly bigint[]): Poly {
  const n = Math.max(a.length, b.length);
  const out: bigint[] = [];
  for (let i = 0; i < n; i++) out.push((a[i] ?? ZERO) + (b[i] ?? ZERO));
  return trim(out);
}

export function scale(a: readonly bigint[], c: bigint): Poly {
  return trim(a.map((x) => x * c));
}

export function mul(a: readonly bigint[], b: readonly bigint[]): Poly {
  if (!a.length || !b.length) return [];
  const out: bigint[] = new Array(a.length + b.length - 1).fill(ZERO);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === ZERO) continue;
    for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  }
  return trim(out);
}

export function derivative(p: readonly bigint[]): Poly {
  return trim(p.slice(1).map((c, i) => c * BigInt(i + 1)));
}

/** gcd of the coefficients, signed so the primitive part has a positive leading coefficient. */
export function content(p: readonly bigint[]): bigint {
  const t = trim(p);
  if (!t.length) return ONE;
  let g = ZERO;
  for (const c of t) g = gcd(g, c);
  return t[t.length - 1] < ZERO ? -g : g;
}

export function primitive(p: readonly bigint[]): Poly {
  const t = trim(p);
  if (!t.length) return [];
  const c = content(t);
  return t.map((x) => x / c);
}

/** Pseudo-division: lc(b)^(deg a − deg b + 1)·a = q·b + r, everything in ℤ[x]. */
export function pseudoDivide(a: readonly bigint[], b: readonly bigint[]): { q: Poly; r: Poly } {
  const B = trim(b);
  if (!B.length) throw new Error('Division by the zero polynomial');
  let r = trim(a);
  const db = B.length - 1;
  const lb = B[db];
  if (r.length - 1 < db) return { q: [], r };
  let e = r.length - 1 - db + 1;
  let q: bigint[] = [];
  while (r.length - 1 >= db && r.length) {
    const shift = r.length - 1 - db;
    const lr = r[r.length - 1];
    q = q.map((x) => x * lb);
    while (q.length <= shift) q.push(ZERO);
    q[shift] += lr;
    const next = r.map((x) => x * lb);
    for (let i = 0; i <= db; i++) next[shift + i] -= lr * B[i];
    r = trim(next);
    e--;
  }
  let f = ONE;
  for (let i = 0; i < e; i++) f *= lb;
  return { q: trim(q.map((x) => x * f)), r: trim(r.map((x) => x * f)) };
}

/** The exact quotient a/b over ℚ, returned as a primitive integer polynomial. Assumes b divides a. */
export function divideExact(a: readonly bigint[], b: readonly bigint[]): Poly {
  const { q, r } = pseudoDivide(a, b);
  if (r.length) throw new Error('divideExact: not a divisor');
  return primitive(q);
}

/** True when b divides a in ℚ[x]. */
export function divides(b: readonly bigint[], a: readonly bigint[]): boolean {
  return pseudoDivide(a, b).r.length === 0;
}

/** The monic-up-to-sign gcd over ℚ, as a primitive integer polynomial (primitive remainder sequence). */
export function polyGcd(a: readonly bigint[], b: readonly bigint[]): Poly {
  let x = primitive(a);
  let y = primitive(b);
  if (!y.length) return x;
  if (!x.length) return y;
  while (y.length) {
    const r = primitive(pseudoDivide(x, y).r);
    x = y;
    y = r;
  }
  return primitive(x);
}

export function isSquarefree(p: readonly bigint[]): boolean {
  return degree(polyGcd(p, derivative(p))) === 0;
}

/** The product of the distinct irreducible factors: p / gcd(p, p′), primitive. */
export function squarefreePart(p: readonly bigint[]): Poly {
  const g = polyGcd(p, derivative(p));
  return degree(g) <= 0 ? primitive(p) : divideExact(p, g);
}

/**
 * Square-free factorisation (Musser's algorithm): p = c·∏ fᵢ^i with each fᵢ square-free and the fᵢ
 * pairwise coprime. Only gcds and exact divisions are used, so the scalar factors that primitive
 * parts drop do no harm. Returns the non-constant factors with their multiplicities.
 */
export function squarefreeFactors(p: readonly bigint[]): { factor: Poly; multiplicity: number }[] {
  const f = primitive(p);
  if (degree(f) <= 0) return [];
  const out: { factor: Poly; multiplicity: number }[] = [];
  let c = polyGcd(f, derivative(f));
  let w = degree(c) <= 0 ? f : divideExact(f, c);
  let i = 1;
  while (degree(w) > 0 && i <= 256) {
    const y = polyGcd(w, c);
    const z = degree(y) <= 0 ? w : divideExact(w, y);
    if (degree(z) > 0) out.push({ factor: primitive(z), multiplicity: i });
    i++;
    w = y;
    c = degree(y) <= 0 ? c : divideExact(c, y);
  }
  return out;
}

/** p(x) evaluated at an integer. */
export function evalAt(p: readonly bigint[], x: bigint): bigint {
  let s = ZERO;
  for (let i = p.length - 1; i >= 0; i--) s = s * x + p[i];
  return s;
}

/** The largest |coefficient|, for bounds. */
export function height(p: readonly bigint[]): bigint {
  return p.reduce((m, c) => (abs(c) > m ? abs(c) : m), ZERO);
}

/**
 * The characteristic polynomial det(xI − A) of an integer matrix by Berkowitz's algorithm, which
 * uses no division, so it stays exact in ℤ. Constant term first.
 */
export function charPolyOfMatrix(A: Matrix): Poly {
  const n = A.length;
  if (n === 0) return [ONE];
  // Berkowitz: build the coefficient vector (highest degree first) by Toeplitz products.
  let vect: bigint[] = [ONE, -A[0][0]];
  for (let r = 1; r < n; r++) {
    // Partition: A_r = [[S, R], [C, a]] with S the leading r×r block.
    const a = A[r][r];
    const R = A[r].slice(0, r); // row
    const C = A.slice(0, r).map((row) => row[r]); // column
    const S = A.slice(0, r).map((row) => row.slice(0, r));
    // Toeplitz column: 1, −a, −R·C, −R·S·C, −R·S²·C, …
    const col: bigint[] = [ONE, -a];
    let v = C.slice();
    for (let i = 0; i < r; i++) {
      col.push(-R.reduce((s, x, j) => s + x * v[j], ZERO));
      v = S.map((row) => row.reduce((s, x, j) => s + x * v[j], ZERO));
    }
    // Multiply the (r + 2) × (r + 1) lower-triangular Toeplitz matrix by vect.
    const next: bigint[] = new Array(r + 2).fill(ZERO);
    for (let i = 0; i < r + 2; i++) {
      for (let j = 0; j <= Math.min(i, r); j++) next[i] += col[i - j] * vect[j];
    }
    vect = next;
  }
  // vect holds coefficients of xⁿ, xⁿ⁻¹, …, 1.
  return trim(vect.slice().reverse());
}

/* ------------------------------------------------------------------ */
/* Cyclotomic polynomials                                              */
/* ------------------------------------------------------------------ */

export function totient(m: number): number {
  let result = m;
  let n = m;
  for (let p = 2; p * p <= n; p++) {
    if (n % p === 0) {
      while (n % p === 0) n /= p;
      result -= result / p;
    }
  }
  if (n > 1) result -= result / n;
  return result;
}

const cycloCache = new Map<number, Poly>();

/** The m-th cyclotomic polynomial Φ_m, computed as (xᵐ − 1) / ∏_{d | m, d < m} Φ_d. */
export function cyclotomic(m: number): Poly {
  const hit = cycloCache.get(m);
  if (hit) return hit;
  let p: Poly = new Array(m + 1).fill(ZERO);
  p[0] = -ONE;
  p[m] = ONE;
  for (let d = 1; d < m; d++) if (m % d === 0) p = divideExact(p, cyclotomic(d));
  cycloCache.set(m, p);
  return p;
}

/** Every m with φ(m) ≤ bound, in increasing order. φ(m) ≥ √(m/2), so m ≤ 2·bound² suffices. */
export function ordersWithTotientAtMost(bound: number): number[] {
  const out: number[] = [];
  const limit = Math.max(2, 2 * bound * bound);
  for (let m = 1; m <= limit; m++) if (totient(m) <= bound) out.push(m);
  return out;
}

/** Pretty-print, e.g. "x³ − 2x² + 4x − 4". */
export function formatPoly(p: readonly bigint[], variable = 'x', ascending = false): string {
  const t = trim(p);
  if (!t.length) return '0';
  const sup = (e: number) => String(e).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('');
  const parts: string[] = [];
  const order = t.map((_, i) => i);
  if (!ascending) order.reverse();
  for (const i of order) {
    const c = t[i];
    if (c === ZERO) continue;
    const mag = abs(c);
    const coef = i === 0 || mag !== ONE ? mag.toString() : '';
    const mon = i === 0 ? '' : i === 1 ? variable : `${variable}${sup(i)}`;
    const term = `${coef}${mon}`;
    if (!parts.length) parts.push(c < ZERO ? `−${term}` : term);
    else parts.push(c < ZERO ? `− ${term}` : `+ ${term}`);
  }
  return parts.join(' ');
}
