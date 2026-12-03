/**
 * Polynomials over the finite field F_p, and how an integer polynomial
 * factors when it is reduced modulo a prime.
 *
 * A polynomial is an array of coefficients, constant term first:
 * [−1, −1, 0, 1] is x³ − x − 1. Over F_p, coefficients are kept in 0 … p − 1
 * and the array has no trailing zeros (the zero polynomial is []).
 *
 * The degrees of the irreducible factors of f modulo p are the cycle lengths
 * of the Frobenius element at p acting on the roots of f. That single fact is
 * the bridge between "count solutions mod p" and Galois theory.
 */

import { invmod, mod } from './arith';

export type Poly = number[];

/** Reduce integer coefficients modulo p and drop trailing zeros. */
export function reducePoly(f: readonly number[], p: number): Poly {
  const out = f.map((c) => mod(c, p));
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
}

export function degree(f: readonly number[]): number {
  return f.length - 1;
}

export function polyAdd(a: Poly, b: Poly, p: number): Poly {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = ((a[i] ?? 0) + (b[i] ?? 0)) % p;
  return reducePoly(out, p);
}

export function polySub(a: Poly, b: Poly, p: number): Poly {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = ((a[i] ?? 0) - (b[i] ?? 0) + p) % p;
  return reducePoly(out, p);
}

export function polyMul(a: Poly, b: Poly, p: number): Poly {
  if (a.length === 0 || b.length === 0) return [];
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === 0) continue;
    for (let j = 0; j < b.length; j++) out[i + j] = (out[i + j] + a[i] * b[j]) % p;
  }
  return reducePoly(out, p);
}

/** Quotient and remainder of a by b over F_p (b ≠ 0). */
export function polyDivMod(a: Poly, b: Poly, p: number): { quotient: Poly; remainder: Poly } {
  if (b.length === 0) throw new Error('Division by the zero polynomial');
  const r = a.slice();
  const db = b.length - 1;
  const lead = invmod(b[db], p);
  if (lead === null) throw new Error('Leading coefficient is not invertible');
  const q = new Array<number>(Math.max(0, a.length - db)).fill(0);
  for (let i = r.length - 1; i >= db; i--) {
    const c = (r[i] * lead) % p;
    if (c === 0) continue;
    q[i - db] = c;
    for (let j = 0; j <= db; j++) r[i - db + j] = mod(r[i - db + j] - c * b[j], p);
  }
  return { quotient: reducePoly(q, p), remainder: reducePoly(r.slice(0, db), p) };
}

export function polyMod(a: Poly, b: Poly, p: number): Poly {
  return polyDivMod(a, b, p).remainder;
}

/** Scale so that the leading coefficient is 1. */
export function monic(f: Poly, p: number): Poly {
  if (f.length === 0) return [];
  const inv = invmod(f[f.length - 1], p);
  if (inv === null) throw new Error('Leading coefficient is not invertible');
  return f.map((c) => (c * inv) % p);
}

/** Monic greatest common divisor over F_p. */
export function polyGcd(a: Poly, b: Poly, p: number): Poly {
  let x = a;
  let y = b;
  while (y.length > 0) [x, y] = [y, polyMod(x, y, p)];
  return monic(x, p);
}

function polyDerivative(f: Poly, p: number): Poly {
  const out: number[] = [];
  for (let i = 1; i < f.length; i++) out.push((f[i] * (i % p)) % p);
  return reducePoly(out, p);
}

/** base^exp modulo f, over F_p. */
export function polyPowMod(base: Poly, exp: number, f: Poly, p: number): Poly {
  let result: Poly = polyMod([1], f, p);
  let b = polyMod(base, f, p);
  let e = exp;
  while (e > 0) {
    if (e & 1) result = polyMod(polyMul(result, b, p), f, p);
    b = polyMod(polyMul(b, b, p), f, p);
    e = Math.floor(e / 2);
  }
  return result;
}

export function polyEval(f: readonly number[], x: number, p: number): number {
  let acc = 0;
  for (let i = f.length - 1; i >= 0; i--) acc = mod(acc * x + f[i], p);
  return acc;
}

/** The roots of f in F_p, in increasing order, found by trying every residue. */
export function rootsMod(f: readonly number[], p: number): number[] {
  const g = reducePoly(f, p);
  const out: number[] = [];
  if (g.length === 0) return out;
  for (let x = 0; x < p; x++) if (polyEval(g, x, p) === 0) out.push(x);
  return out;
}

/** Number of distinct roots of f in F_p, as deg gcd(x^p − x, f). Fast for large p. */
export function countRootsMod(f: readonly number[], p: number): number {
  const g = reducePoly(f, p);
  if (g.length <= 1) return 0;
  if (g.length === 2) return 1;
  const xp = polyPowMod([0, 1], p, g, p);
  return degree(polyGcd(polySub(xp, [0, 1], p), g, p));
}

/** Degrees of the irreducible factors of a squarefree polynomial (distinct-degree factorisation). */
function distinctDegreeFactorDegrees(f: Poly, p: number): number[] {
  const degrees: number[] = [];
  let rest = monic(f, p);
  let h: Poly = [0, 1];
  let d = 0;
  while (degree(rest) >= 2 * (d + 1)) {
    d++;
    h = polyPowMod(h, p, rest, p);
    const g = polyGcd(polySub(h, [0, 1], p), rest, p);
    const count = degree(g) / d;
    for (let i = 0; i < count; i++) degrees.push(d);
    if (count > 0) {
      rest = polyDivMod(rest, g, p).quotient;
      h = polyMod(h, rest, p);
    }
  }
  if (degree(rest) > 0) degrees.push(degree(rest));
  return degrees;
}

function factorDegreesUnsorted(f: Poly, p: number): number[] {
  if (degree(f) <= 0) return [];
  const df = polyDerivative(f, p);
  if (df.length === 0) {
    // f(x) = h(x^p) = h(x)^p in characteristic p.
    const h: number[] = [];
    for (let i = 0; i < f.length; i += p) h.push(f[i]);
    const inner = factorDegreesUnsorted(reducePoly(h, p), p);
    const out: number[] = [];
    for (let i = 0; i < p; i++) out.push(...inner);
    return out;
  }
  const g = polyGcd(f, df, p);
  if (degree(g) === 0) return distinctDegreeFactorDegrees(f, p);
  return [...factorDegreesUnsorted(g, p), ...factorDegreesUnsorted(polyDivMod(f, g, p).quotient, p)];
}

export interface FactorPattern {
  /** Degrees of the irreducible factors, with multiplicity, largest first. */
  degrees: number[];
  /** False when f has a repeated factor modulo p: the prime is ramified. */
  squarefree: boolean;
  /** True when the leading coefficient vanishes modulo p, so the degree drops. */
  degreeDrops: boolean;
}

/**
 * How f factors modulo p. For a squarefree reduction, `degrees` is the cycle
 * type of Frobenius at p acting on the roots of f.
 */
export function factorPattern(f: readonly number[], p: number): FactorPattern {
  const g = reducePoly(f, p);
  const degreeDrops = degree(g) < degree(trimZeros(f));
  if (degree(g) <= 0) return { degrees: [], squarefree: degree(g) === 0, degreeDrops };
  const squarefree = degree(polyGcd(g, polyDerivative(g, p), p)) === 0 && polyDerivative(g, p).length > 0;
  const degrees = factorDegreesUnsorted(g, p).sort((a, b) => b - a);
  return { degrees, squarefree, degreeDrops };
}

function trimZeros(f: readonly number[]): number[] {
  const out = f.slice();
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
}

/** A label such as "2+1" or "1+1+1" for a factorisation pattern. */
export function patternLabel(degrees: readonly number[]): string {
  return degrees.join('+');
}

/**
 * The discriminant of an integer polynomial, exactly, as a BigInt.
 * disc(f) = (−1)^(n(n−1)/2) · Res(f, f′) / lead(f), with the resultant taken
 * as the determinant of the Sylvester matrix by fraction-free elimination.
 */
export function discriminant(f: readonly number[]): bigint {
  const a = trimZeros(f);
  const n = a.length - 1;
  if (n < 1) throw new Error('The discriminant needs degree at least 1');
  if (n === 1) return BigInt(1);
  const d: number[] = [];
  for (let i = 1; i <= n; i++) d.push(a[i] * i);
  const size = 2 * n - 1;
  const zero = BigInt(0);
  const m: bigint[][] = Array.from({ length: size }, () => new Array<bigint>(size).fill(zero));
  // n − 1 shifted copies of f, then n shifted copies of f′, highest power first.
  for (let row = 0; row < n - 1; row++) {
    for (let k = 0; k <= n; k++) m[row][row + k] = BigInt(a[n - k]);
  }
  for (let row = 0; row < n; row++) {
    for (let k = 0; k <= n - 1; k++) m[n - 1 + row][row + k] = BigInt(d[n - 1 - k]);
  }
  const resultant = bareissDeterminant(m);
  const sign = (n * (n - 1)) / 2 % 2 === 0 ? BigInt(1) : BigInt(-1);
  return (sign * resultant) / BigInt(a[n]);
}

/** Exact determinant of an integer matrix by Bareiss elimination. */
function bareissDeterminant(input: bigint[][]): bigint {
  const m = input.map((row) => row.slice());
  const n = m.length;
  const zero = BigInt(0);
  let sign = BigInt(1);
  let prev = BigInt(1);
  for (let k = 0; k < n - 1; k++) {
    if (m[k][k] === zero) {
      const swap = m.findIndex((row, i) => i > k && row[k] !== zero);
      if (swap === -1) return zero;
      [m[k], m[swap]] = [m[swap], m[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) {
        m[i][j] = (m[i][j] * m[k][k] - m[i][k] * m[k][j]) / prev;
      }
    }
    prev = m[k][k];
  }
  return sign * m[n - 1][n - 1];
}

/** Human-readable form such as "x³ − x − 1", using Unicode superscripts. */
export function polyToString(f: readonly number[], variable = 'x'): string {
  const sup = (n: number) =>
    String(n)
      .split('')
      .map((ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(ch)])
      .join('');
  const terms: string[] = [];
  for (let i = f.length - 1; i >= 0; i--) {
    const c = f[i];
    if (c === 0) continue;
    const abs = Math.abs(c);
    const power = i === 0 ? '' : i === 1 ? variable : `${variable}${sup(i)}`;
    const body = i === 0 ? String(abs) : abs === 1 ? power : `${abs}${power}`;
    if (terms.length === 0) terms.push(c < 0 ? `−${body}` : body);
    else terms.push(c < 0 ? `− ${body}` : `+ ${body}`);
  }
  return terms.length === 0 ? '0' : terms.join(' ');
}
