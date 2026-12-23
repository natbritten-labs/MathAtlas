/**
 * Neighbours of Fermat's equation: Euler's sum-of-powers conjecture and its counterexamples, the
 * generalised equation x^p + y^q = z^r sorted by 1/p + 1/q + 1/r, and Beal's conjecture with its
 * common-factor condition.
 */
import { ONE, ZERO, gcd, gcdNumber } from '@/lib/abc/bigint';

export interface PowerSumClaim {
  k: number;
  terms: number[];
  total: number;
  who: string;
}

/** Counterexamples to Euler's conjecture that a k-th power needs at least k k-th powers to add up to it. */
export const EULER_COUNTEREXAMPLES: readonly PowerSumClaim[] = [
  { k: 5, terms: [27, 84, 110, 133], total: 144, who: 'Lander and Parkin, 1966' },
  { k: 4, terms: [2682440, 15365639, 18796760], total: 20615673, who: 'Elkies, 1988' },
  { k: 4, terms: [95800, 217519, 414560], total: 422481, who: 'Frye, 1988' },
];

export function powerSumDifference(terms: readonly number[], total: number, k: number): bigint {
  const e = BigInt(k);
  return terms.reduce((s, t) => s + BigInt(t) ** e, ZERO) - BigInt(total) ** e;
}

/** A resumable search for a⁵ + b⁵ + c⁵ + d⁵ = e⁵, one e at a time: store every a⁵ + b⁵, then look for e⁵ − c⁵ − d⁵. */
export interface FifthSearch {
  limit: number;
  next: number;
  lookups: number;
  sums: Map<number, number>;
  fifth: number[];
  found: number[][];
}

export function startFifthSearch(limit: number): FifthSearch {
  const fifth = Array.from({ length: limit + 1 }, (_, i) => i ** 5);
  const sums = new Map<number, number>();
  for (let b = 1; b <= limit; b++) for (let a = 1; a <= b; a++) sums.set(fifth[a] + fifth[b], a * 1000 + b);
  return { limit, next: 2, lookups: 0, sums, fifth, found: [] };
}

export function advanceFifthSearch(s: FifthSearch): void {
  const e = s.next;
  if (e > s.limit) return;
  const target = s.fifth[e];
  for (let d = 1; d < e; d++)
    for (let c = 1; c <= d; c++) {
      const rest = target - s.fifth[c] - s.fifth[d];
      if (rest <= 0) break;
      s.lookups++;
      const pair = s.sums.get(rest);
      if (pair === undefined) continue;
      const terms = [Math.floor(pair / 1000), pair % 1000, c, d].sort((x, y) => x - y);
      if (!s.found.some((f) => f.join() === [...terms, e].join())) s.found.push([...terms, e]);
    }
  s.next++;
}

export type Shape = 'spherical' | 'flat' | 'hyperbolic';

/** Where 1/p + 1/q + 1/r falls against 1, decided in whole numbers. */
export function shapeOf(p: number, q: number, r: number): { shape: Shape; num: number; den: number } {
  const num = q * r + p * r + p * q;
  const den = p * q * r;
  const g = gcdNumber(num, den);
  return { shape: num > den ? 'spherical' : num === den ? 'flat' : 'hyperbolic', num: num / g, den: den / g };
}

export interface GeneralSolution {
  x: number;
  y: number;
  z: number;
  value: number;
}

/** Coprime positive solutions of x^p + y^q = z^r with z^r ≤ limit (at most 10¹²), in order of size. */
export function solveGeneral(p: number, q: number, r: number, limit: number, cap = 400): GeneralSolution[] {
  const out: GeneralSolution[] = [];
  for (let z = 2; z ** r <= limit && out.length < cap; z++) {
    const value = z ** r;
    // Walk the variable with the larger exponent, which has fewer values.
    const swap = q > p;
    const [e, f] = swap ? [q, p] : [p, q];
    for (let u = 1; u ** e < value; u++) {
      const rest = value - u ** e;
      const v = Math.round(rest ** (1 / f));
      if (v < 1 || v ** f !== rest || gcdNumber(gcdNumber(u, v), z) !== 1) continue;
      const [x, y] = swap ? [v, u] : [u, v];
      if (p === q && x > y) continue;
      out.push({ x, y, z, value });
    }
  }
  return out;
}

export interface BealCheck {
  holds: boolean;
  difference: bigint;
  common: bigint;
  verdict: 'not equal' | 'exponent too small' | 'shares a factor' | 'counterexample';
}

export function checkBeal(A: bigint, x: number, B: bigint, y: number, C: bigint, z: number): BealCheck {
  const difference = A ** BigInt(x) + B ** BigInt(y) - C ** BigInt(z);
  const common = gcd(gcd(A, B), C);
  const holds = difference === ZERO;
  const verdict = !holds ? 'not equal' : Math.min(x, y, z) < 3 ? 'exponent too small' : common > ONE ? 'shares a factor' : 'counterexample';
  return { holds, difference, common, verdict };
}

/**
 * A recipe for solutions with a common factor: start from any aˣ + bʸ = s and multiply through by a
 * power of s that is an x-th and a y-th power and leaves s to an exponent divisible by z. Works when z has
 * no factor in common with x or y.
 */
export function buildBeal(a: number, x: number, b: number, y: number, z: number): { A: bigint; B: bigint; C: bigint; k: number } | null {
  const lcm = (x * y) / gcdNumber(x, y);
  if (gcdNumber(lcm, z) !== 1) return null;
  let k = lcm;
  while ((k + 1) % z !== 0) k += lcm;
  const s = BigInt(a) ** BigInt(x) + BigInt(b) ** BigInt(y);
  return { A: BigInt(a) * s ** BigInt(k / x), B: BigInt(b) * s ** BigInt(k / y), C: s ** BigInt((k + 1) / z), k };
}

