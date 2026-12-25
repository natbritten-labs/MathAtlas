/** Polynomials in one variable with whole-number coefficients, constant term first: exact greatest common divisors, root counts and resultants. */
import { polyRoots } from '@/lib/complex/polynomial';
import type { Complex } from '@/lib/complex/arithmetic';
import { B0, B1, babs, bgcd, q, qnum, type Q } from './rational';

export type UPoly = bigint[];

export function trim(p: UPoly): UPoly {
  let n = p.length;
  while (n && p[n - 1] === B0) n--;
  return n === p.length ? p : p.slice(0, n);
}
export const udeg = (p: UPoly) => p.length - 1;
/** No common factor, and a positive leading coefficient unless `keepSign`. */
export function uprimitive(p: UPoly, keepSign = false): UPoly {
  const a = trim(p);
  if (!a.length) return a;
  let g = B0;
  for (const c of a) g = bgcd(g, c);
  if (!keepSign && a[a.length - 1] < B0) g = -g;
  return g === B1 ? a : a.map((c) => c / g);
}
const uderiv = (p: UPoly): UPoly => p.slice(1).map((c, i) => c * BigInt(i + 1));
export function umul(a: UPoly, b: UPoly): UPoly {
  if (!a.length || !b.length) return [];
  const out = new Array<bigint>(a.length + b.length - 1).fill(B0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return trim(out);
}
export function uadd(a: UPoly, b: UPoly, s = B1): UPoly {
  return trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? B0) + s * (b[i] ?? B0)));
}

/** The remainder of cᵏ·a by b, where c is the size of b's leading number and k the steps taken. As cᵏ is positive, signs are kept. */
function uprem(a: UPoly, b: UPoly): { r: UPoly; steps: bigint } {
  let r = a.slice();
  let steps = B0;
  const [lead, d] = [b[b.length - 1], udeg(b)];
  const size = babs(lead);
  const sign = lead < B0 ? -B1 : B1;
  while (r.length && udeg(r) >= d) {
    const [top, shift] = [r[r.length - 1] * sign, udeg(r) - d];
    r = r.map((c, i) => c * size - (i >= shift ? top * b[i - shift] : B0));
    r = trim(r);
    steps += B1;
  }
  return { r, steps };
}
/** a / b when the division is exact over the rationals, scaled to be primitive. */
export function udivide(a: UPoly, b: UPoly): UPoly {
  let r = a.slice();
  const [lead, d] = [b[b.length - 1], udeg(b)];
  const out = new Array<bigint>(Math.max(0, udeg(a) - d + 1)).fill(B0);
  while (r.length && udeg(r) >= d) {
    const [top, shift] = [r[r.length - 1], udeg(r) - d];
    for (let i = 0; i < out.length; i++) out[i] *= lead;
    out[shift] += top;
    r = trim(r.map((c, i) => c * lead - (i >= shift ? top * b[i - shift] : B0)));
  }
  return uprimitive(out);
}
/**
 * The chain a, b, remainder, remainder, … with each remainder divided by the factor that the theory
 * of subresultants says it must contain. That keeps the numbers small without hunting for common
 * factors. Every multiplier is positive, so `turn` = −1 gives a Sturm chain.
 */
function remainders(a: UPoly, b: UPoly, turn: 1 | -1): UPoly[] {
  const chain = [a, b];
  let [g, h] = [B1, B1];
  for (let [x, y] = [a, b]; udeg(y) > 0; ) {
    const drop = BigInt(udeg(x) - udeg(y));
    const lead = babs(y[y.length - 1]);
    const by = g * h ** drop;
    const { r, steps } = uprem(x, y);
    if (!r.length) break;
    const up = lead ** (drop + B1 - steps);
    const next = r.map((c) => (BigInt(turn) * c * up) / by);
    g = lead;
    h = drop > B0 ? g ** drop / h ** (drop - B1) : h;
    chain.push(next);
    [x, y] = [y, next];
  }
  return chain;
}
export function ugcd(a: UPoly, b: UPoly): UPoly {
  let [x, y] = [uprimitive(a), uprimitive(b)];
  if (udeg(x) < udeg(y)) [x, y] = [y, x];
  if (!y.length) return x;
  const chain = remainders(x, y, 1);
  return uprimitive(chain[chain.length - 1]);
}

/** Yun's splitting: factors without repeated roots, each with the multiplicity its roots had. */
export function squarefreeParts(p: UPoly): { factor: UPoly; multiplicity: number }[] {
  const out: { factor: UPoly; multiplicity: number }[] = [];
  let a = uprimitive(p);
  if (udeg(a) < 1) return out;
  let g = ugcd(a, uderiv(a));
  let w = udivide(a, g);
  for (let k = 1; udeg(w) > 0; k++) {
    const y = ugcd(w, g);
    const f = udivide(w, y);
    if (udeg(f) > 0) out.push({ factor: f, multiplicity: k });
    w = y;
    g = udivide(g, y);
    a = g;
  }
  return out;
}

export function sturmChain(p: UPoly): UPoly[] {
  return remainders(uprimitive(p, true), uprimitive(uderiv(p), true), -1).filter((c) => c.length);
}

const sign = (v: bigint) => (v > B0 ? 1 : v < B0 ? -1 : 0);
/** The sign of p at a fraction. */
function signAt(p: UPoly, x: Q): number {
  let v = B0;
  let w = B1;
  // v = p(n/d) · d^deg, built from the top down
  for (let i = p.length - 1; i >= 0; i--) {
    v = v * x.n + p[i] * w;
    w *= x.d;
  }
  return sign(v);
}
const changes = (s: number[]) => {
  let [n, last] = [0, 0];
  for (const v of s) if (v) {
    if (last && v !== last) n++;
    last = v;
  }
  return n;
};
/** How many different real roots lie in (a, b]; leave an end out for infinity. */
export function countRoots(chain: UPoly[], a?: Q, b?: Q): number {
  const at = (x: Q | undefined, end: number) => changes(chain.map((c) => (x ? signAt(c, x) : sign(c[c.length - 1]) * (end < 0 && udeg(c) % 2 ? -1 : 1))));
  return at(a, -1) - at(b, 1);
}

export interface RealRoot {
  /** The root lies in (lo, hi], or is exactly lo = hi. */
  lo: Q;
  hi: Q;
  value: number;
}
const mid = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, BigInt(2) * a.d * b.d);

/** Every real root of a polynomial without repeated roots, in order, each trapped between fractions by Sturm's theorem. */
export function realRoots(p: UPoly, bits = 52): RealRoot[] {
  const f = uprimitive(p);
  if (udeg(f) < 1) return [];
  const chain = sturmChain(f);
  let size = B0;
  for (const c of f) if (babs(c) > size) size = babs(c);
  // Cauchy's bound, rounded up to a power of two
  let bound = B1;
  const need = size / babs(f[f.length - 1]) + BigInt(2);
  while (bound < need) bound *= BigInt(2);
  const out: RealRoot[] = [];
  const split = (lo: Q, hi: Q, count: number) => {
    if (count === 0) return;
    if (count === 1) {
      out.push(refine(f, lo, hi, bits));
      return;
    }
    const m = mid(lo, hi);
    const left = countRoots(chain, lo, m);
    split(lo, m, left);
    split(m, hi, count - left);
  };
  split(q(-bound), q(bound), countRoots(chain));
  return out;
}
function refine(f: UPoly, lo: Q, hi: Q, bits: number): RealRoot {
  const right = signAt(f, hi);
  if (right === 0) return { lo: hi, hi, value: qnum(hi) };
  let [a, b] = [lo, hi];
  for (let i = 0; i < 400; i++) {
    const width = qnum({ n: b.n * a.d - a.n * b.d, d: a.d * b.d });
    if (width <= 2 ** -bits * Math.max(2 ** -20, Math.abs(qnum(b)))) break;
    const m = mid(a, b);
    const s = signAt(f, m);
    if (s === 0) return { lo: m, hi: m, value: qnum(m) };
    if (s === right) b = m;
    else a = m;
  }
  return { lo: a, hi: b, value: qnum(mid(a, b)) };
}

/** All complex roots in floating point. */
export function complexRoots(p: UPoly): Complex[] {
  const a = trim(p);
  let size = B1;
  for (const c of a) if (babs(c) > size) size = babs(c);
  return polyRoots(a.map((c) => ({ re: qnum(q(c, size)), im: 0 })));
}

/** The determinant of a whole-number matrix, by Bareiss's division-free elimination. */
export function determinant(m: bigint[][]): bigint {
  const a = m.map((r) => r.slice());
  const n = a.length;
  let [prev, s] = [B1, B1];
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === B0) {
      const swap = a.findIndex((r, i) => i > k && r[k] !== B0);
      if (swap < 0) return B0;
      [a[k], a[swap]] = [a[swap], a[k]];
      s = -s;
    }
    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
      a[i][k] = B0;
    }
    prev = a[k][k];
  }
  return n ? s * a[n - 1][n - 1] : B1;
}

/** The Sylvester matrix, for polynomials of the stated lengths (leading zeros count). */
export function sylvester(a: UPoly, b: UPoly): bigint[][] {
  const [m, n] = [a.length - 1, b.length - 1];
  const row = (p: UPoly, shift: number) => {
    const r = new Array<bigint>(m + n).fill(B0);
    p.forEach((c, i) => (r[shift + p.length - 1 - i] = c));
    return r;
  };
  return [...Array.from({ length: n }, (_, i) => row(a, i)), ...Array.from({ length: m }, (_, i) => row(b, i))];
}

/** The polynomial of degree at most N with these values at start, start+1, …, start+N, scaled to be primitive. */
export const interpolate = (values: bigint[], start: number): UPoly => uprimitive(interpolateTimes(values, start).p);
/** The same polynomial times a known whole number, which clears the fractions. */
export function interpolateTimes(values: bigint[], start: number): { p: UPoly; times: bigint } {
  const N = values.length - 1;
  const d = values.slice();
  for (let k = 1; k <= N; k++) for (let i = N; i >= k; i--) d[i] -= d[i - 1];
  // P(x) = Σ d_k C(x − start, k); multiply through by N!
  let factor = B1;
  let out: UPoly = [];
  const weights = new Array<bigint>(N + 1);
  for (let k = N; k >= 0; k--) {
    weights[k] = factor;
    factor *= BigInt(k || 1);
  }
  for (let k = N; k >= 0; k--) {
    out = uadd(umul(out, [BigInt(-(start + k)), B1]), [d[k] * weights[k]]);
  }
  return { p: out, times: weights[0] };
}
