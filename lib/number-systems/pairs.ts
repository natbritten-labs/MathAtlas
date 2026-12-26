/** Integers as differences and fractions as quotients of pairs of whole numbers, and rules that respect the classes or don't. */
import { evaluate, parse, type Expr } from '@/lib/calculus/expr';

export type PairKind = 'difference' | 'quotient';
export type Two = readonly [number, number];

/** Do two pairs name the same number? */
export const alike = (kind: PairKind, [a, b]: Two, [c, d]: Two): boolean => (kind === 'difference' ? a + d === c + b : a * d === c * b);
export const allowed = (kind: PairKind, [, b]: Two): boolean => kind === 'difference' || b !== 0;
/** The simplest pair in a class: with a 0 in it, or in lowest terms with a positive second entry. */
export function simplestPair(kind: PairKind, [a, b]: Two): Two {
  if (kind === 'difference') { const m = Math.min(a, b); return [a - m, b - m]; }
  let [x, y] = [Math.abs(a), Math.abs(b)];
  while (y) [x, y] = [y, x % y];
  const s = b < 0 ? -1 : 1;
  return [(s * a) / (x || 1) + 0, (s * b) / (x || 1)];
}
export function nameOf(kind: PairKind, p: Two): string {
  const minus = (n: number) => String(n).replace('-', '−');
  if (kind === 'difference') return minus(p[0] - p[1]);
  const [a, b] = simplestPair(kind, p);
  return b === 1 ? minus(a) : `${minus(a)}/${b}`;
}
export interface PairRule { text: [string, string]; f: (p: Two, r: Two) => Two }
const RULES: Record<PairKind, Record<'add' | 'mul', PairRule>> = {
  difference: {
    add: { text: ['a + c', 'b + d'], f: ([a, b], [c, d]) => [a + c, b + d] },
    mul: { text: ['a c + b d', 'a d + b c'], f: ([a, b], [c, d]) => [a * c + b * d, a * d + b * c] },
  },
  quotient: {
    add: { text: ['a d + b c', 'b d'], f: ([a, b], [c, d]) => [a * d + b * c, b * d] },
    mul: { text: ['a c', 'b d'], f: ([a, b], [c, d]) => [a * c, b * d] },
  },
};
export const ruleFor = (kind: PairKind, op: 'add' | 'mul'): PairRule => RULES[kind][op];

const VARS = ['a', 'b', 'c', 'd'] as const;
/** Only sums, differences, products and whole powers, so that whole numbers stay whole. */
const plain = (e: Expr): boolean => {
  if (e.k === 'num') return Number.isInteger(e.v);
  if (e.k === 'var') return true;
  if (e.k === 'neg') return plain(e.a);
  if (e.k === 'add' || e.k === 'sub' || e.k === 'mul') return plain(e.a) && plain(e.b);
  return e.k === 'pow' && plain(e.a) && e.b.k === 'num' && Number.isInteger(e.b.v) && e.b.v >= 0 && e.b.v <= 4;
};
export function readRule(first: string, second: string): PairRule | { problem: string } {
  try {
    const [p, r] = [first, second].map((s) => { if (s.length > 60) throw new Error('This is too long'); return parse(s, VARS); });
    if (!plain(p) || !plain(r)) return { problem: 'Use a, b, c, d, whole numbers and + − × only' };
    return { text: [first, second], f: ([a, b], [c, d]) => [evaluate(p, { a, b, c, d }), evaluate(r, { a, b, c, d })] };
  } catch (err) {
    return { problem: err instanceof Error ? err.message : 'This rule is not understood' };
  }
}

export interface Caught {
  /** Two names of the first number, and two of the second. */
  first: [Two, Two];
  second: [Two, Two];
  results: [Two, Two];
  /** The rule gave a pair that names nothing at all. */
  nothing: boolean;
}
/** Smallest pairs first: the same two numbers under other names, with answers that differ. */
export function catchRule(kind: PairKind, rule: PairRule, most = 5): { caught: Caught | null; tried: number } {
  const pairs: Two[] = [];
  for (let s = 1; s <= 2 * most; s++) for (let a = 0; a <= s; a++) if (a <= most && s - a <= most && allowed(kind, [a, s - a])) pairs.push([a, s - a]);
  const groups = pairs.map((p) => pairs.filter((r) => alike(kind, p, r)));
  let tried = 0;
  for (let i = 0; i < pairs.length; i++)
    for (let j = 0; j < pairs.length; j++) {
      const base = rule.f(pairs[i], pairs[j]);
      if (!allowed(kind, base)) return { caught: { first: [pairs[i], pairs[i]], second: [pairs[j], pairs[j]], results: [base, base], nothing: true }, tried };
      for (const p of groups[i]) for (const r of [pairs[j], ...groups[j]]) {
        tried++;
        const other = rule.f(p, r);
        if (allowed(kind, other) && !alike(kind, base, other)) return { caught: { first: [pairs[i], p], second: [pairs[j], r], results: [base, other], nothing: false }, tried };
      }
    }
  return { caught: null, tried };
}

/** The distributive law when (−1)(−1) is declared to be s: a(b + c) against ab + ac over a grid of whole numbers. */
export function signedProduct(a: number, b: number, s: number): number {
  return a < 0 && b < 0 ? s * a * b : a * b;
}
export function distributiveFailures(s: number, most = 4): { fails: number; total: number; first: [number, number, number] | null } {
  let [fails, total] = [0, 0];
  let first: [number, number, number] | null = null;
  const order = Array.from({ length: 2 * most + 1 }, (_, i) => (i % 2 ? -(i + 1) / 2 : i / 2));
  for (const a of order) for (const b of order) for (const c of order) {
    total++;
    if (signedProduct(a, b + c, s) !== signedProduct(a, b, s) + signedProduct(a, c, s)) { fails++; first ??= [a, b, c]; }
  }
  return { fails, total, first };
}

/* -------------------------------------------------------------------- sharing with unit fractions */

export interface UnitSum { parts: bigint[]; done: boolean }
/** Take away the largest unit fraction that fits, again and again. Always ends, since the numerator falls. */
export function greedyUnits(n: bigint, d: bigint, limit = 12): UnitSum {
  const parts: bigint[] = [];
  let [a, b] = [n, d];
  while (a > BigInt(0) && parts.length < limit) {
    const u = (b + a - BigInt(1)) / a;
    parts.push(u);
    [a, b] = [a * u - b, b * u];
    let [x, y] = [a, b];
    while (y) [x, y] = [y, x % y];
    if (x) { a /= x; b /= x; }
  }
  return { parts, done: a === BigInt(0) };
}
/**
 * The sum with fewest unit fractions, all different, and among those the one whose largest denominator is smallest.
 * Denominators go up to `cap`; the greedy sum is given when it needs fewer parts than any found that way.
 */
export function shortestUnits(n: number, d: number, cap = 2000, most = 4): number[] | null {
  const greedy = greedyUnits(BigInt(n), BigInt(d)).parts.map(Number);
  for (let k = 1; k <= most; k++) {
    if (k > greedy.length) break;
    let best: number[] | null = null;
    const go = (a: number, b: number, from: number, left: number, sofar: number[]) => {
      const lim = best ? best[best.length - 1] - 1 : cap;
      if (left === 1) {
        if (a > 0 && b % a === 0 && b / a >= from && b / a <= lim) best = [...sofar, b / a];
        return;
      }
      for (let u = Math.max(from, Math.ceil(b / a)); u <= lim && u * a <= left * b; u++) {
        if (u * a === b) continue;
        let [x, y] = [a * u - b, b * u];
        if (y > 2 ** 50) return;
        while (y) [x, y] = [y, x % y];
        go((a * u - b) / x, (b * u) / x, u + 1, left - 1, [...sofar, u]);
      }
    };
    go(n, d, 1, k, []);
    if (best) return best;
    if (k === greedy.length && greedy.every(Number.isSafeInteger)) return greedy;
  }
  return null;
}
