/** Counting points modulo a prime, and over the larger fields that contain it. */
import type { Poly } from './poly';
import { bgcd, B1 } from './rational';
import { polyRoots } from '@/lib/complex/polynomial';
import { cx, type Complex } from '@/lib/complex/arithmetic';

export const primesTo = (n: number): number[] => {
  const s = new Uint8Array(n + 1);
  const out: number[] = [];
  for (let i = 2; i <= n; i++) {
    if (s[i]) continue;
    out.push(i);
    for (let j = i * i; j <= n; j += i) s[j] = 1;
  }
  return out;
};
const mod = (v: number, p: number) => ((v % p) + p) % p;

/** Coefficients modulo p, or null when p divides a denominator. */
export function reduceMod(f: Poly, p: number): { i: number; j: number; c: number }[] | null {
  const P = BigInt(p);
  const out: { i: number; j: number; c: number }[] = [];
  for (const t of f.t.values()) {
    if (bgcd(t.c.d, P) !== B1) return null;
    const d = Number(((t.c.d % P) + P) % P);
    let inv = 1;
    for (let k = p - 2, b = d; k > 0; k >>= 1, b = (b * b) % p) if (k & 1) inv = (inv * b) % p;
    out.push({ i: t.e[0], j: t.e[1], c: (Number(((t.c.n % P) + P) % P) * inv) % p });
  }
  return out.filter((t) => t.c);
}
/** Every solution (x, y) modulo p. */
export function solutions(f: Poly, p: number): [number, number][] | null {
  const t = reduceMod(f, p);
  if (!t) return null;
  const deg = Math.max(0, ...t.map((v) => v.j));
  const out: [number, number][] = [];
  for (let x = 0; x < p; x++) {
    const by = new Array<number>(deg + 1).fill(0);
    for (const v of t) {
      let c = v.c;
      for (let k = 0; k < v.i; k++) c = (c * x) % p;
      by[v.j] = (by[v.j] + c) % p;
    }
    for (let y = 0; y < p; y++) {
      let v = 0;
      for (let k = deg; k >= 0; k--) v = (v * y + by[k]) % p;
      if (v === 0) out.push([x, y]);
    }
  }
  return out;
}

/** The trace a_p = p + 1 − N_p of y² = x³ + ax + b, with the point at infinity counted. Null at a bad prime. */
export function trace(a: number, b: number, p: number): number | null {
  if (p < 5 || mod(4 * mod(a, p) ** 3 + 27 * mod(b, p) ** 2, p) === 0) return null;
  const square = new Int8Array(p).fill(-1);
  square[0] = 0;
  for (let y = 1; y <= (p - 1) / 2; y++) square[(y * y) % p] = 1;
  let s = 0;
  for (let x = 0; x < p; x++) s += square[mod(((x * x) % p) * x + mod(a, p) * x + b, p)];
  return 0 - s;
}

/** The field with p^k elements, written as whole numbers below p^k, with tables of logarithms. */
export interface Field {
  p: number;
  k: number;
  size: number;
  add: (a: number, b: number) => number;
  mul: (a: number, b: number) => number;
  /** 0 for zero, 1 for a non-zero square, −1 otherwise. */
  square: (a: number) => number;
}
export function field(p: number, k: number): Field {
  const size = p ** k;
  const digits = (n: number) => Array.from({ length: k }, (_, i) => Math.floor(n / p ** i) % p);
  const number = (d: number[]) => d.reduceRight((n, v) => n * p + v, 0);
  // try monic polynomials until x has the full order: then its powers run through every non-zero element
  for (let tail = 1; tail < size || k === 1; tail++) {
    const low = digits(tail);
    if (k === 1) break;
    const powers = new Int32Array(size - 1);
    const logs = new Int32Array(size).fill(-1);
    let cur = digits(1);
    let n = 0;
    for (; n < size - 1; n++) {
      const v = number(cur);
      if (logs[v] >= 0 || v === 0) break;
      logs[v] = n;
      powers[n] = v;
      const top = cur[k - 1];
      cur = [0, ...cur.slice(0, k - 1)].map((c, i) => mod(c - top * low[i], p));
    }
    if (n < size - 1) continue;
    return {
      p, k, size,
      add: (a, b) => {
        let [r, u] = [0, 1];
        while (a || b) {
          r += (((a % p) + (b % p)) % p) * u;
          a = Math.floor(a / p);
          b = Math.floor(b / p);
          u *= p;
        }
        return r;
      },
      mul: (a, b) => (a && b ? powers[(logs[a] + logs[b]) % (size - 1)] : 0),
      square: (a) => (a ? (logs[a] % 2 ? -1 : 1) : 0),
    };
  }
  const sq = new Int8Array(p).fill(-1);
  sq[0] = 0;
  for (let y = 1; y < p; y++) sq[(y * y) % p] = 1;
  return { p, k: 1, size, add: (a, b) => (a + b) % p, mul: (a, b) => (a * b) % p, square: (a) => sq[a] };
}
/** Points of y² = h(x) over the field, with those at infinity: one for odd degree, two or none for even. h is listed from the constant term up. */
export function countOver(h: readonly number[], F: Field): number {
  const c = h.map((v) => mod(v, F.p));
  let n = F.size;
  for (let x = 0; x < F.size; x++) {
    let v = 0;
    for (let i = c.length - 1; i >= 0; i--) v = F.add(F.mul(v, x), c[i]);
    n += F.square(v);
  }
  return n + ((c.length - 1) % 2 ? 1 : 1 + F.square(c[c.length - 1]));
}
/** Is h free of repeated factors modulo p, with its degree unchanged? */
export function goodPrime(h: readonly number[], p: number): boolean {
  const trim = (v: number[]) => {
    while (v.length && v[v.length - 1] === 0) v.pop();
    return v;
  };
  const inv = (a: number) => {
    let r = 1;
    for (let k = p - 2, b = a; k > 0; k >>= 1, b = (b * b) % p) if (k & 1) r = (r * b) % p;
    return r;
  };
  let a = trim(h.map((v) => mod(v, p)));
  if (p === 2 || a.length !== h.length) return false;
  let b = trim(a.slice(1).map((v, i) => (v * (i + 1)) % p));
  while (b.length) {
    const r = a.slice();
    const k = inv(b[b.length - 1]);
    for (let i = r.length - b.length; i >= 0; i--) {
      const q = (r[i + b.length - 1] * k) % p;
      b.forEach((v, j) => (r[i + j] = mod(r[i + j] - q * v, p)));
    }
    [a, b] = [b, trim(r)];
  }
  return a.length === 1;
}
export interface Weil {
  genus: number;
  /** Counts over F_p, …, F_{p^g}: all that is needed. */
  counts: number[];
  /** The polynomial whose roots α control every count, from the constant term up, monic. */
  chi: number[];
  roots: Complex[];
  /** The number of points over F_{p^k}, for any k. */
  predict: (k: number) => number;
}
/** From the counts over the first g fields, Weil's theorem gives all the others. */
export function weil(counts: readonly number[], p: number): Weil {
  const g = counts.length;
  const s = counts.map((n, i) => p ** (i + 1) + 1 - n); // power sums of the α
  const e = [1];
  for (let k = 1; k <= g; k++) {
    let v = 0;
    for (let i = 1; i <= k; i++) v += (i % 2 ? 1 : -1) * e[k - i] * s[i - 1];
    e.push(v / k);
  }
  for (let k = g + 1; k <= 2 * g; k++) e.push(e[2 * g - k] * p ** (k - g));
  const chi = Array.from({ length: 2 * g + 1 }, (_, i) => ((2 * g - i) % 2 ? -1 : 1) * e[2 * g - i]);
  const sums = [...s];
  const power = (k: number) => {
    for (let n = sums.length + 1; n <= k; n++) {
      let v = n <= 2 * g ? (n % 2 ? 1 : -1) * n * e[n] : 0;
      for (let i = 1; i <= Math.min(n - 1, 2 * g); i++) v += (i % 2 ? 1 : -1) * e[i] * sums[n - 1 - i];
      sums.push(v);
    }
    return sums[k - 1];
  };
  return { genus: g, counts: [...counts], chi, roots: polyRoots(chi.map((v) => cx(v))), predict: (k) => p ** k + 1 - power(k) };
}
