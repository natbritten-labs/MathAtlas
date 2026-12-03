/**
 * Polynomials with integer coefficients: parsing, content, exact division and
 * factorisation over Z for small degree (rational roots, then Kronecker's
 * method for a quadratic factor), which covers every degree up to 4.
 */

import { normalizeP, type PolyP } from './poly-mod-p';

/** Integer coefficients, constant term first, no trailing zeros. */
export type IntPoly = number[];

const MAX_INPUT_DEGREE = 4;
const MAX_INPUT_COEFFICIENT = 999;

function trimZ(a: readonly number[]): IntPoly {
  const out = [...a];
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
}

export function degZ(a: IntPoly): number {
  return a.length - 1;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/** gcd of the coefficients (0 for the zero polynomial). */
function content(a: IntPoly): number {
  return a.reduce((g, c) => gcd(g, c), 0);
}

/** Divide out the content and make the leading coefficient positive. */
export function primitivePart(a: IntPoly): IntPoly {
  const c = content(a);
  if (c === 0) return [];
  const s = a[a.length - 1] < 0 ? -1 : 1;
  return a.map((x) => (s * x) / c);
}

export function reduceModP(a: IntPoly, p: number): PolyP {
  return normalizeP(a, p);
}

/**
 * Exact division in Q[x]: returns the quotient if b divides a with an integer
 * quotient, otherwise null. For primitive b, Gauss's lemma makes divisibility
 * in Z[x] and in Q[x] the same thing.
 */
function divideExactZ(a: IntPoly, b: IntPoly): IntPoly | null {
  if (!b.length) return null;
  if (!a.length) return [];
  const r = [...a];
  const db = degZ(b);
  if (degZ(a) < db) return null;
  const q = new Array(degZ(a) - db + 1).fill(0);
  for (let i = degZ(a); i >= db; i--) {
    if (r[i] === 0) continue;
    if (r[i] % b[db] !== 0) return null;
    const c = r[i] / b[db];
    q[i - db] = c;
    for (let j = 0; j <= db; j++) r[i - db + j] -= c * b[j];
  }
  return r.every((c) => c === 0) ? trimZ(q) : null;
}

/** Whether b divides a in Q[x] (rational quotient allowed). */
export function dividesQ(b: IntPoly, a: IntPoly): boolean {
  if (!b.length) return a.length === 0;
  if (!a.length) return true;
  const pb = primitivePart(b);
  const pa = primitivePart(a);
  return divideExactZ(pa, pb) !== null;
}

function divisors(n: number): number[] {
  const m = Math.abs(n);
  const out: number[] = [];
  for (let d = 1; d * d <= m; d++) {
    if (m % d === 0) {
      out.push(d);
      if (d * d !== m) out.push(m / d);
    }
  }
  return out.sort((x, y) => x - y);
}

function evalZ(a: IntPoly, x: number): number {
  let v = 0;
  for (let i = a.length - 1; i >= 0; i--) v = v * x + a[i];
  return v;
}

/** A primitive linear factor (s·x − r) of a primitive polynomial, if it has a rational root r/s. */
function findLinearFactor(f: IntPoly): IntPoly | null {
  if (f[0] === 0) return [0, 1];
  const lead = f[f.length - 1];
  for (const s of divisors(lead)) {
    for (const r of divisors(f[0])) {
      for (const sign of [1, -1]) {
        if (gcd(r, s) !== 1) continue;
        const cand = [-sign * r, s];
        if (divideExactZ(f, cand)) return cand;
      }
    }
  }
  return null;
}

/** Kronecker: a quadratic factor of f, found by interpolating divisors of f(0), f(1), f(−1). */
function findQuadraticFactor(f: IntPoly): IntPoly | null {
  const v0 = evalZ(f, 0);
  const v1 = evalZ(f, 1);
  const vm = evalZ(f, -1);
  if (v0 === 0 || v1 === 0 || vm === 0) return null; // has a rational root; handled elsewhere
  const signed = (n: number) => divisors(n).flatMap((d) => [d, -d]);
  for (const c of divisors(v0)) {
    for (const d1 of signed(v1)) {
      for (const dm of signed(vm)) {
        // g(0) = c, g(1) = a + b + c = d1, g(−1) = a − b + c = dm
        if ((d1 + dm) % 2 !== 0) continue;
        const a = (d1 + dm) / 2 - c;
        const b = (d1 - dm) / 2;
        if (a === 0) continue;
        const g = a > 0 ? [c, b, a] : [-c, -b, -a];
        if (divideExactZ(f, g)) return g;
      }
    }
  }
  return null;
}

export interface FactorZ {
  /** Primitive irreducible factor with positive leading coefficient. */
  f: IntPoly;
  multiplicity: number;
}

/**
 * Factor a non-constant integer polynomial of degree ≤ 4 as
 * content × product of primitive irreducibles. Throws above degree 4.
 */
export function factorZ(input: IntPoly): { content: number; sign: number; factors: FactorZ[] } {
  const a = trimZ(input);
  if (degZ(a) < 1) throw new Error('need a non-constant polynomial');
  if (degZ(a) > MAX_INPUT_DEGREE) throw new Error(`degree above ${MAX_INPUT_DEGREE}`);
  const c = content(a);
  const sign = a[a.length - 1] < 0 ? -1 : 1;
  let rest = primitivePart(a);
  const found: IntPoly[] = [];
  for (;;) {
    if (degZ(rest) <= 0) break;
    const lin = findLinearFactor(rest);
    if (lin) {
      found.push(lin);
      rest = divideExactZ(rest, lin)!;
      continue;
    }
    if (degZ(rest) === 4) {
      const quad = findQuadraticFactor(rest);
      if (quad) {
        found.push(quad);
        rest = divideExactZ(rest, quad)!;
        continue;
      }
    }
    found.push(rest);
    break;
  }
  const factors: FactorZ[] = [];
  for (const g of found) {
    const existing = factors.find((x) => x.f.length === g.length && x.f.every((v, i) => v === g[i]));
    if (existing) existing.multiplicity++;
    else factors.push({ f: g, multiplicity: 1 });
  }
  factors.sort((x, y) => degZ(x.f) - degZ(y.f));
  return { content: c, sign, factors };
}

export function isIrreducibleZ(a: IntPoly): boolean {
  if (degZ(a) < 1 || content(a) !== 1) return false;
  const { factors } = factorZ(a);
  return factors.length === 1 && factors[0].multiplicity === 1;
}

/** Discriminant for degree 1–2 (used for the quadratic presets). */
export function discriminant(a: IntPoly): number {
  if (degZ(a) === 1) return 1;
  if (degZ(a) === 2) return a[1] * a[1] - 4 * a[2] * a[0];
  if (degZ(a) === 3) {
    const [d, c, b, aa] = a;
    return b * b * c * c - 4 * aa * c ** 3 - 4 * b ** 3 * d - 27 * aa * aa * d * d + 18 * aa * b * c * d;
  }
  throw new Error('discriminant implemented up to degree 3');
}

export type ParseResult = { ok: true; poly: IntPoly } | { ok: false; error: string };

/**
 * Parse an integer polynomial in x, e.g. "x^3 - x - 1" or "2x² + 3": terms
 * are [±][integer][x[^n]] joined by + and − (no brackets).
 * Unicode minus and superscript digits are accepted.
 */
export function parseIntPoly(source: string, { allowConstant = false } = {}): ParseResult {
  const sup: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  let s = source.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/\*/g, '').toLowerCase();
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m) => '^' + m.split('').map((c) => sup[c]).join(''));
  if (!s) return { ok: false, error: 'Type a polynomial in x, like x^2 + 1.' };
  if (!/^[0-9x^+-]+$/.test(s)) return { ok: false, error: 'Use integers, x, ^, + and − only.' };
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join('') !== s) return { ok: false, error: 'Could not read that polynomial.' };
  const coeffs: number[] = [];
  for (const t of terms) {
    const m = t.match(/^([+-]?)(\d*)(x(?:\^(\d+))?)?$/);
    if (!m || (m[2] === '' && !m[3])) return { ok: false, error: `Could not read the term "${t}".` };
    const sign = m[1] === '-' ? -1 : 1;
    const c = m[2] === '' ? 1 : Number(m[2]);
    const e = m[3] ? (m[4] ? Number(m[4]) : 1) : 0;
    if (e > MAX_INPUT_DEGREE) return { ok: false, error: `Keep the degree at most ${MAX_INPUT_DEGREE}.` };
    coeffs[e] = (coeffs[e] ?? 0) + sign * c;
  }
  const poly = trimZ(Array.from({ length: coeffs.length }, (_, i) => coeffs[i] ?? 0));
  if (poly.some((c) => Math.abs(c) > MAX_INPUT_COEFFICIENT)) return { ok: false, error: `Keep coefficients below ${MAX_INPUT_COEFFICIENT + 1}.` };
  if (poly.length === 0) return { ok: false, error: 'That is the zero polynomial.' };
  if (degZ(poly) < 1 && !allowConstant) return { ok: false, error: 'Use a polynomial that involves x.' };
  return { ok: true, poly };
}
