/**
 * Behaviour at infinity for rational functions, read straight off the
 * expression tree. Any formula built from x and numbers with +, −, ×, ÷ and
 * whole-number powers is a ratio of polynomials p/q; at infinity only the
 * leading terms matter, so the degrees and leading coefficients decide
 * between a horizontal asymptote, a slant one, or unbounded growth.
 */

import { dependsOn, evaluate, type Expr } from './expr';

/** Coefficients from the constant term up: [1, 0, 2] is 2x² + 1. */
export type Poly = number[];

export interface Rational {
  num: Poly;
  den: Poly;
}

/** Drop leading coefficients that are zero up to rounding. */
function trim(p: Poly): Poly {
  const scale = Math.max(1e-300, ...p.map(Math.abs));
  let n = p.length;
  while (n > 1 && Math.abs(p[n - 1]) < 1e-12 * scale) n--;
  return p.slice(0, n);
}

export function degree(p: Poly): number {
  const t = trim(p);
  return t.length === 1 && t[0] === 0 ? -Infinity : t.length - 1;
}

export function leading(p: Poly): number {
  const t = trim(p);
  return t[t.length - 1];
}

function polyAdd(p: Poly, q: Poly, sign = 1): Poly {
  const out = new Array(Math.max(p.length, q.length)).fill(0);
  p.forEach((c, i) => (out[i] += c));
  q.forEach((c, i) => (out[i] += sign * c));
  return trim(out);
}

export function polyMul(p: Poly, q: Poly): Poly {
  const out = new Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] += a * b)));
  return trim(out);
}

/** Long division: p = quotient·q + remainder with deg remainder < deg q. */
export function polyDivide(p: Poly, q: Poly): { quotient: Poly; remainder: Poly } {
  const d = trim(q);
  const dq = d.length - 1;
  if (dq === 0 && d[0] === 0) throw new Error('division by the zero polynomial');
  const r = trim(p).slice();
  if (r.length - 1 < dq) return { quotient: [0], remainder: r };
  const quotient: Poly = new Array(r.length - dq).fill(0);
  for (let shift = r.length - 1 - dq; shift >= 0; shift--) {
    const c = r[shift + dq] / d[dq];
    quotient[shift] = c;
    for (let j = 0; j <= dq; j++) r[j + shift] -= c * d[j];
  }
  return { quotient: trim(quotient), remainder: dq === 0 ? [0] : trim(r.slice(0, dq)) };
}

function polyPow(p: Poly, n: number): Poly {
  let out: Poly = [1];
  for (let i = 0; i < n; i++) out = polyMul(out, p);
  return out;
}

/**
 * The expression as p(x)/q(x), or null when it is not a rational function of
 * `v` (it contains sin x, eˣ, √x, a non-integer power of x, …). Sub-expressions
 * free of `v` are evaluated to numbers.
 */
export function rationalFromExpr(e: Expr, v = 'x'): Rational | null {
  if (!dependsOn(e, v)) {
    const c = evaluate(e, {});
    return Number.isFinite(c) ? { num: [c], den: [1] } : null;
  }
  switch (e.k) {
    case 'var':
      return { num: [0, 1], den: [1] };
    case 'neg': {
      const a = rationalFromExpr(e.a, v);
      return a && { num: a.num.map((c) => -c), den: a.den };
    }
    case 'add':
    case 'sub': {
      const a = rationalFromExpr(e.a, v);
      const b = rationalFromExpr(e.b, v);
      if (!a || !b) return null;
      return {
        num: polyAdd(polyMul(a.num, b.den), polyMul(b.num, a.den), e.k === 'add' ? 1 : -1),
        den: polyMul(a.den, b.den),
      };
    }
    case 'mul': {
      const a = rationalFromExpr(e.a, v);
      const b = rationalFromExpr(e.b, v);
      return a && b && { num: polyMul(a.num, b.num), den: polyMul(a.den, b.den) };
    }
    case 'div': {
      const a = rationalFromExpr(e.a, v);
      const b = rationalFromExpr(e.b, v);
      if (!a || !b || degree(b.num) === -Infinity) return null;
      return { num: polyMul(a.num, b.den), den: polyMul(a.den, b.num) };
    }
    case 'pow': {
      if (dependsOn(e.b, v)) return null;
      const n = evaluate(e.b, {});
      if (!Number.isInteger(n) || Math.abs(n) > 40) return null;
      const a = rationalFromExpr(e.a, v);
      if (!a) return null;
      return n >= 0 ? { num: polyPow(a.num, n), den: polyPow(a.den, n) } : { num: polyPow(a.den, -n), den: polyPow(a.num, -n) };
    }
    default:
      return null;
  }
}

export type Asymptote =
  | { kind: 'horizontal'; y: number }
  | { kind: 'slant'; m: number; b: number }
  | { kind: 'unbounded'; power: number; coefficient: number };

/** What p/q does as x → ±∞, from the degrees and leading coefficients. */
export function asymptoteOf({ num, den }: Rational): Asymptote {
  const dn = degree(num);
  const dd = degree(den);
  if (dn === -Infinity || dn < dd) return { kind: 'horizontal', y: 0 };
  if (dn === dd) return { kind: 'horizontal', y: leading(num) / leading(den) };
  if (dn === dd + 1) {
    const { quotient } = polyDivide(num, den);
    return { kind: 'slant', m: quotient[1] ?? 0, b: quotient[0] ?? 0 };
  }
  return { kind: 'unbounded', power: dn - dd, coefficient: leading(num) / leading(den) };
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

function fmt(c: number): string {
  return Number(c.toPrecision(4)).toString().replace('-', '−');
}

/** A single term c·xⁿ as text: "2x²", "−x", "5". */
function termText(c: number, n: number): string {
  if (n === 0) return fmt(c);
  const power = n === 1 ? 'x' : `x${String(n).split('').map((d) => SUP[d]).join('')}`;
  if (c === 1) return power;
  if (c === -1) return `−${power}`;
  return `${fmt(c)}${power}`;
}

/** The whole polynomial as text, highest power first. */
export function polyText(p: Poly): string {
  const t = trim(p);
  const parts: string[] = [];
  for (let n = t.length - 1; n >= 0; n--) {
    const c = t[n];
    if (c === 0) continue;
    const s = termText(Math.abs(c), n);
    if (!parts.length) parts.push(c < 0 ? `−${s}` : s);
    else parts.push(c < 0 ? `− ${s}` : `+ ${s}`);
  }
  return parts.length ? parts.join(' ') : '0';
}

/** The dominant-term ratio, e.g. { num: "2x²", den: "x²", ratio: "2" }. */
export function dominantTerms(r: Rational): { num: string; den: string; ratio: string } {
  const dn = degree(r.num);
  const dd = degree(r.den);
  const ln = leading(r.num);
  const ld = leading(r.den);
  if (dn === -Infinity) return { num: '0', den: termText(ld, dd), ratio: '0' };
  const k = dn - dd;
  const c = ln / ld;
  const ratio = k === 0 ? fmt(c) : k > 0 ? termText(c, k) : `${fmt(c)}/${termText(1, -k)}`;
  return { num: termText(ln, dn), den: termText(ld, dd), ratio };
}
