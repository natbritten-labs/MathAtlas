/**
 * Polynomials over the prime field F_p.
 *
 * A polynomial is an array of coefficients, constant term first, every entry
 * in [0, p) and no trailing zeros, so the zero polynomial is []. Everything
 * here is exact integer arithmetic; p stays small (below 100 in the demos), so
 * products never leave the safe-integer range.
 */

import { mod, modInverse } from '@/lib/number-theory/modular';
import { isPrime } from '@/lib/number-theory/primes';

export type PolyP = number[];

/** Reduce coefficients mod p and strip trailing zeros. */
export function normalizeP(a: readonly number[], p: number): PolyP {
  const out = a.map((c) => mod(c, p));
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
}

/** Degree, with deg 0 = −1 for the zero polynomial. */
export function degP(a: PolyP): number {
  return a.length - 1;
}

function subP(a: PolyP, b: PolyP, p: number): PolyP {
  const out: number[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) out.push((a[i] ?? 0) - (b[i] ?? 0));
  return normalizeP(out, p);
}

export function mulP(a: PolyP, b: PolyP, p: number): PolyP {
  if (a.length === 0 || b.length === 0) return [];
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === 0) continue;
    for (let j = 0; j < b.length; j++) out[i + j] = (out[i + j] + a[i] * b[j]) % p;
  }
  return normalizeP(out, p);
}

function inv(a: number, p: number): number {
  const i = modInverse(a, p);
  if (i === null) throw new Error(`${a} is not invertible mod ${p}`);
  return i;
}

/** Long division a = q·b + r with deg r < deg b. */
export function divmodP(a: PolyP, b: PolyP, p: number): { q: PolyP; r: PolyP } {
  if (b.length === 0) throw new Error('division by the zero polynomial');
  const r = [...a];
  const db = degP(b);
  const lead = inv(b[db], p);
  const q = new Array(Math.max(0, r.length - db)).fill(0);
  for (let i = r.length - 1; i >= db; i--) {
    const c = (r[i] * lead) % p;
    if (c === 0) continue;
    q[i - db] = c;
    for (let j = 0; j <= db; j++) r[i - db + j] = mod(r[i - db + j] - c * b[j], p);
  }
  return { q: normalizeP(q, p), r: normalizeP(r, p) };
}

/** Scale to leading coefficient 1 (the zero polynomial stays zero). */
function monicP(a: PolyP, p: number): PolyP {
  if (a.length === 0) return [];
  const l = inv(a[a.length - 1], p);
  return normalizeP(
    a.map((c) => c * l),
    p
  );
}

/** Monic gcd. */
export function gcdP(a: PolyP, b: PolyP, p: number): PolyP {
  let x = a;
  let y = b;
  while (y.length > 0) {
    const { r } = divmodP(x, y, p);
    x = y;
    y = r;
  }
  return monicP(x, p);
}

export function equalP(a: PolyP, b: PolyP): boolean {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}

/** base^e mod m, by repeated squaring. */
function powModP(base: PolyP, e: number, m: PolyP, p: number): PolyP {
  let result: PolyP = [1];
  let b = divmodP(base, m, p).r;
  let k = e;
  while (k > 0) {
    if (k & 1) result = divmodP(mulP(result, b, p), m, p).r;
    b = divmodP(mulP(b, b, p), m, p).r;
    k = Math.floor(k / 2);
  }
  return divmodP(result, m, p).r;
}

function primeDivisors(n: number): number[] {
  const out: number[] = [];
  let m = n;
  for (let q = 2; q * q <= m; q++) {
    if (m % q === 0) {
      out.push(q);
      while (m % q === 0) m /= q;
    }
  }
  if (m > 1) out.push(m);
  return out;
}

/**
 * Rabin's test: a polynomial f of degree n over F_p is irreducible exactly
 * when x^(p^n) ≡ x mod f and gcd(x^(p^(n/q)) − x, f) = 1 for every prime q | n.
 */
export function isIrreducibleP(f: PolyP, p: number): boolean {
  const n = degP(f);
  if (n <= 0) return false;
  if (n === 1) return true;
  const x: PolyP = normalizeP([0, 1], p);
  // frob[k] = x^(p^k) mod f
  const frob: PolyP[] = [divmodP(x, f, p).r];
  for (let k = 1; k <= n; k++) frob.push(powModP(frob[k - 1], p, f, p));
  if (!equalP(frob[n], divmodP(x, f, p).r)) return false;
  for (const q of primeDivisors(n)) {
    const g = gcdP(subP(frob[n / q], x, p), f, p);
    if (degP(g) !== 0) return false;
  }
  return true;
}

const IRREDUCIBLE_CACHE = new Map<string, PolyP[]>();

/** Largest number of candidate polynomials `monicIrreducibles` will enumerate. */
const MAX_ENUMERATION = 250_000;

/**
 * Every monic irreducible polynomial of degree d over F_p, in lexicographic
 * order of their coefficients (constant term varying fastest).
 */
export function monicIrreducibles(p: number, d: number): PolyP[] {
  if (!isPrime(p)) throw new Error(`${p} is not prime`);
  if (d < 1) return [];
  const key = `${p}:${d}`;
  const cached = IRREDUCIBLE_CACHE.get(key);
  if (cached) return cached;
  const total = p ** d;
  if (total > MAX_ENUMERATION) throw new Error(`too many polynomials to enumerate: ${p}^${d}`);
  const out: PolyP[] = [];
  const coeffs = new Array(d).fill(0);
  for (let idx = 0; idx < total; idx++) {
    let k = idx;
    for (let i = 0; i < d; i++) {
      coeffs[i] = k % p;
      k = Math.floor(k / p);
    }
    const f = [...coeffs, 1];
    if (isIrreducibleP(f, p)) out.push(f);
  }
  IRREDUCIBLE_CACHE.set(key, out);
  return out;
}

function mobius(n: number): number {
  let m = n;
  let sign = 1;
  for (let q = 2; q * q <= m; q++) {
    if (m % q === 0) {
      m /= q;
      if (m % q === 0) return 0;
      sign = -sign;
    }
  }
  if (m > 1) sign = -sign;
  return sign;
}

/**
 * Gauss's formula for the number of monic irreducible polynomials of degree d
 * over F_p: (1/d) Σ_{e | d} μ(e) p^(d/e).
 */
export function gaussCount(p: number, d: number): number {
  let total = 0;
  for (let e = 1; e <= d; e++) if (d % e === 0) total += mobius(e) * p ** (d / e);
  return total / d;
}

export interface FactorP {
  /** Monic irreducible factor. */
  g: PolyP;
  multiplicity: number;
}

/**
 * Factor f over F_p into its leading coefficient times monic irreducibles,
 * by trial division with the irreducibles of each degree up to half the
 * remaining degree (what is left at the end is irreducible). Factors come
 * out sorted by degree, then lexicographically.
 */
export function factorP(f: PolyP, p: number): { unit: number; factors: FactorP[] } {
  if (f.length === 0) throw new Error('cannot factor the zero polynomial');
  const unit = f[f.length - 1];
  let rest = monicP(f, p);
  const factors: FactorP[] = [];
  for (let d = 1; 2 * d <= degP(rest); d++) {
    for (const g of monicIrreducibles(p, d)) {
      if (2 * d > degP(rest)) break;
      let m = 0;
      for (;;) {
        const { q, r } = divmodP(rest, g, p);
        if (r.length > 0) break;
        rest = q;
        m++;
      }
      if (m > 0) factors.push({ g, multiplicity: m });
    }
  }
  if (degP(rest) > 0) {
    const existing = factors.find((fac) => equalP(fac.g, rest));
    if (existing) existing.multiplicity++;
    else factors.push({ g: rest, multiplicity: 1 });
  }
  factors.sort((a, b) => degP(a.g) - degP(b.g) || compareLex(a.g, b.g));
  return { unit, factors };
}

function compareLex(a: PolyP, b: PolyP): number {
  for (let i = a.length - 1; i >= 0; i--) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function superscript(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUPERSCRIPTS[Number(c)])
    .join('');
}

/**
 * Format with integer coefficients, highest power first: [1, 0, 1] → "x² + 1".
 * With `signed`, a coefficient c > p/2 is written as c − p, so x + 4 over F_5
 * reads x − 1.
 */
export function formatPoly(a: readonly number[], { variable = 'x', signed = false, p = 0 } = {}): string {
  if (a.length === 0) return '0';
  const terms: string[] = [];
  for (let i = a.length - 1; i >= 0; i--) {
    let c = a[i];
    if (c === 0) continue;
    if (signed && p > 0 && c > p / 2) c -= p;
    const neg = c < 0;
    const abs = Math.abs(c);
    const mono = i === 0 ? '' : i === 1 ? variable : `${variable}${superscript(i)}`;
    const body = i === 0 ? String(abs) : abs === 1 ? mono : `${abs}${mono}`;
    if (terms.length === 0) terms.push(neg ? `−${body}` : body);
    else terms.push(neg ? `− ${body}` : `+ ${body}`);
  }
  return terms.join(' ');
}
