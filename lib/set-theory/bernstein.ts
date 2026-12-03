/**
 * Schröder–Bernstein: two injections f : A → B and g : B → A give a bijection h : A → B.
 *
 * The proof follows chains. Treat A and B as disjoint and join every a to f(a) and every b to g(b).
 * Going backwards from any element (a came from g⁻¹(a) if that exists, b from f⁻¹(b)) either
 *  - stops at an element of A that g misses: the chain "starts in A";
 *  - stops at an element of B that f misses: the chain "starts in B";
 *  - comes back to where it began: the chain is a cycle;
 *  - never stops: the chain runs back forever (a two-way infinite line).
 * Then h(a) = g⁻¹(a) on the chains that start in B, and h(a) = f(a) everywhere else.
 *
 * Because the backward step is an injective partial map, a backward walk can only revisit the
 * element it started from, so "came back to the start" is the only cycle test needed. A walk that
 * has found no start after `maxSteps` steps is reported as running back forever; for the examples
 * here that is the truth (and is checked in the tests), but in general it is only "no start found
 * yet".
 *
 * Also here: the finite version (where the maps may be partial while the reader is drawing them),
 * the integer examples, [0, 1] ⇄ (0, 1) on exact fractions, decimal digit interleaving for the
 * square and the line, and the small maps behind the cardinal arithmetic table.
 */
import { F_ONE, F_ZERO, fAdd, fCompare, fMul, fSub, frac, type Fraction } from '@/lib/linear-algebra/fraction';
import type { PartialFunction } from './functions';
import { intToNat, natToInt, pair } from './countable';

type Side = 'A' | 'B';
export interface ChainNode<T> {
  side: Side;
  value: T;
}
export type ChainKind = 'startsInA' | 'startsInB' | 'cycle' | 'twoWay';

/** Two injections f : A → B and g : B → A with their partial inverses. */
export interface InjectionPair<T> {
  f(a: T): T;
  g(b: T): T;
  /** The a with f(a) = b, or null if f misses b. */
  fInv(b: T): T | null;
  /** The b with g(b) = a, or null if g misses a. */
  gInv(a: T): T | null;
  key(x: T): string;
}

export interface Trace<T> {
  kind: ChainKind;
  /** The element itself, then its predecessors, back to the start (or as far as was walked). */
  path: ChainNode<T>[];
}

export const MAX_TRACE = 200;

function previous<T>(p: InjectionPair<T>, node: ChainNode<T>): ChainNode<T> | null {
  const v = node.side === 'A' ? p.gInv(node.value) : p.fInv(node.value);
  return v === null ? null : { side: node.side === 'A' ? 'B' : 'A', value: v };
}

/** The next element along a chain: f(a) for a in A, g(b) for b in B. */
export function nextNode<T>(p: InjectionPair<T>, node: ChainNode<T>): ChainNode<T> {
  return node.side === 'A' ? { side: 'B', value: p.f(node.value) } : { side: 'A', value: p.g(node.value) };
}

const same = <T>(p: InjectionPair<T>, x: ChainNode<T>, y: ChainNode<T>) => x.side === y.side && p.key(x.value) === p.key(y.value);

/** Walk back from an element to the start of its chain. */
export function traceBack<T>(p: InjectionPair<T>, start: ChainNode<T>, maxSteps = MAX_TRACE): Trace<T> {
  const path: ChainNode<T>[] = [start];
  let node = start;
  for (let i = 0; i < maxSteps; i++) {
    const prev = previous(p, node);
    if (prev === null) return { kind: node.side === 'A' ? 'startsInA' : 'startsInB', path };
    if (same(p, prev, start)) return { kind: 'cycle', path };
    path.push(prev);
    node = prev;
  }
  return { kind: 'twoWay', path };
}

/** The Schröder–Bernstein bijection at a: g⁻¹(a) if a's chain starts in B, otherwise f(a). */
export function bernsteinH<T>(p: InjectionPair<T>, a: T, maxSteps = MAX_TRACE): { value: T; trace: Trace<T> } {
  const trace = traceBack(p, { side: 'A', value: a }, maxSteps);
  const back = trace.kind === 'startsInB' ? p.gInv(a) : null;
  return { value: back ?? p.f(a), trace };
}

/** The element of A that h sends to b: g(b) if b's chain starts in B, otherwise f⁻¹(b). */
export function bernsteinHInverse<T>(p: InjectionPair<T>, b: T, maxSteps = MAX_TRACE): { value: T | null; trace: Trace<T> } {
  const trace = traceBack(p, { side: 'B', value: b }, maxSteps);
  return { value: trace.kind === 'startsInB' ? p.g(b) : p.fInv(b), trace };
}

// ---------------------------------------------------------------- finite sets

export interface FiniteChain {
  kind: Exclude<ChainKind, 'twoWay'>;
  /** In order along the arrows, from the start (or, for a cycle, from its first element of A). */
  nodes: ChainNode<number>[];
}

export interface FiniteChains {
  chains: FiniteChain[];
  /** chainOfA[i]: the index of the chain holding element i of A; likewise for B. */
  chainOfA: number[];
  chainOfB: number[];
  /** h[i]: the partner of element i of A, or null when its chain leaves it unpaired. */
  h: (number | null)[];
  unmatchedA: number[];
  unmatchedB: number[];
}

function injectiveInverse(f: PartialFunction, size: number): (number | null)[] | null {
  const inv: (number | null)[] = Array(size).fill(null);
  for (let i = 0; i < f.length; i++) {
    const t = f[i];
    if (t === null || t === undefined) continue;
    if (t < 0 || t >= size || inv[t] !== null) return null;
    inv[t] = i;
  }
  return inv;
}

/**
 * The chains of two partial injections f : {0, …, n − 1} → {0, …, m − 1} and g back again (null
 * entries are arrows not drawn yet), and the pairing h they give: f on cycles and on chains that
 * start in A, g⁻¹ on chains that start in B. A chain with an odd number of elements leaves its last
 * element unpaired. When f and g are total injections (which forces n = m), every chain is a cycle
 * and h = f is a bijection. Returns null when f or g sends two elements to the same place.
 */
export function finiteChains(f: PartialFunction, g: PartialFunction, n: number, m: number): FiniteChains | null {
  const fInv = injectiveInverse(f, m);
  const gInv = injectiveInverse(g, n);
  if (!fInv || !gInv) return null;
  const chainOfA: number[] = Array(n).fill(-1);
  const chainOfB: number[] = Array(m).fill(-1);
  const chains: FiniteChain[] = [];
  const back = (x: ChainNode<number>): ChainNode<number> | null => {
    const v = x.side === 'A' ? gInv[x.value] : fInv[x.value];
    return v === null ? null : { side: x.side === 'A' ? 'B' : 'A', value: v };
  };
  const forward = (x: ChainNode<number>): ChainNode<number> | null => {
    const v = x.side === 'A' ? f[x.value] : g[x.value];
    return v === null || v === undefined ? null : { side: x.side === 'A' ? 'B' : 'A', value: v };
  };
  const owner = (x: ChainNode<number>) => (x.side === 'A' ? chainOfA : chainOfB);
  const seeds: ChainNode<number>[] = [
    ...Array.from({ length: n }, (_, i) => ({ side: 'A' as Side, value: i })),
    ...Array.from({ length: m }, (_, i) => ({ side: 'B' as Side, value: i })),
  ];
  for (const seed of seeds) {
    if (owner(seed)[seed.value] !== -1) continue;
    let start = seed;
    let cycle = false;
    for (let guard = 0; guard <= n + m; guard++) {
      const prev = back(start);
      if (prev === null) break;
      if (prev.side === seed.side && prev.value === seed.value) {
        cycle = true;
        break;
      }
      start = prev;
    }
    // A cycle is listed from the seed, which is its first element of A in index order.
    if (cycle) start = seed;
    const nodes: ChainNode<number>[] = [];
    let node: ChainNode<number> | null = start;
    while (node && owner(node)[node.value] === -1) {
      owner(node)[node.value] = chains.length;
      nodes.push(node);
      node = forward(node);
    }
    chains.push({ kind: cycle ? 'cycle' : start.side === 'A' ? 'startsInA' : 'startsInB', nodes });
  }
  const h: (number | null)[] = Array(n).fill(null);
  const unmatchedA: number[] = [];
  const unmatchedB: number[] = [];
  for (const chain of chains) {
    const { nodes } = chain;
    if (chain.kind === 'cycle') {
      for (const x of nodes) if (x.side === 'A') h[x.value] = f[x.value] ?? null;
      continue;
    }
    for (let k = 0; k < nodes.length; k += 2) {
      const first = nodes[k];
      const second = nodes[k + 1];
      if (!second) {
        (first.side === 'A' ? unmatchedA : unmatchedB).push(first.value);
        continue;
      }
      // Chains from A pair a with f(a); chains from B pair b with g(b), so h(g(b)) = b.
      if (first.side === 'A') h[first.value] = second.value;
      else h[second.value] = first.value;
    }
  }
  return { chains, chainOfA, chainOfB, h, unmatchedA, unmatchedB };
}

// ---------------------------------------------------------------- integer examples

export interface IntegerExample {
  id: 'nat-nat' | 'nat-evens' | 'nat-int' | 'int-int';
  inA(x: number): boolean;
  inB(y: number): boolean;
  /** The first `count` elements of A and of B in the order they are drawn. */
  listA(count: number): number[];
  listB(count: number): number[];
  maps: InjectionPair<number>;
}

const isNat = (x: number) => Number.isInteger(x) && x >= 0;
const naturals = (count: number) => Array.from({ length: count }, (_, i) => i);
/** count integers centred on 0, in increasing order: −⌊(count − 1)/2⌋ … */
const centred = (count: number) => Array.from({ length: count }, (_, i) => i - Math.floor((count - 1) / 2));
const num = (x: number) => String(x);
const halfIf = (x: number, test: boolean) => (test ? x / 2 : null);

export const INTEGER_EXAMPLES: readonly IntegerExample[] = [
  {
    // f(n) = 2n, g(n) = 2n + 1 on ℕ ⇄ ℕ.
    id: 'nat-nat',
    inA: isNat,
    inB: isNat,
    listA: naturals,
    listB: naturals,
    maps: {
      f: (a) => 2 * a,
      g: (b) => 2 * b + 1,
      fInv: (b) => halfIf(b, isNat(b) && b % 2 === 0),
      gInv: (a) => (isNat(a) && a % 2 === 1 ? (a - 1) / 2 : null),
      key: num,
    },
  },
  {
    // ℕ ⇄ the even numbers: f(n) = 4n, g(e) = e.
    id: 'nat-evens',
    inA: isNat,
    inB: (y) => isNat(y) && y % 2 === 0,
    listA: naturals,
    listB: (count) => naturals(count).map((i) => 2 * i),
    maps: {
      f: (a) => 4 * a,
      g: (b) => b,
      fInv: (b) => (isNat(b) && b % 4 === 0 ? b / 4 : null),
      gInv: (a) => (isNat(a) && a % 2 === 0 ? a : null),
      key: num,
    },
  },
  {
    // ℕ ⇄ ℤ: f(n) = n, g the zigzag z ↦ 2z − 1 (z > 0), −2z (z ≤ 0).
    id: 'nat-int',
    inA: isNat,
    inB: Number.isInteger,
    listA: naturals,
    listB: centred,
    maps: {
      f: (a) => a,
      g: intToNat,
      fInv: (b) => (isNat(b) ? b : null),
      gInv: (a) => (isNat(a) ? natToInt(a) : null),
      key: num,
    },
  },
  {
    // ℤ ⇄ ℤ: f(z) = z + 1, g(z) = z. Every element has a predecessor: one chain, back forever.
    id: 'int-int',
    inA: Number.isInteger,
    inB: Number.isInteger,
    listA: centred,
    listB: centred,
    maps: {
      f: (a) => a + 1,
      g: (b) => b,
      fInv: (b) => b - 1,
      gInv: (a) => a,
      key: num,
    },
  },
];

// ---------------------------------------------------------------- [0, 1] and (0, 1)

const QUARTER = frac(1, 4);
const HALF = frac(1, 2);
const THREE_QUARTERS = frac(3, 4);

export const inClosedUnit = (x: Fraction) => fCompare(x, F_ZERO) >= 0 && fCompare(x, F_ONE) <= 0;
export const inOpenUnit = (x: Fraction) => fCompare(x, F_ZERO) > 0 && fCompare(x, F_ONE) < 0;

/** A = [0, 1], B = (0, 1); f(x) = x/2 + 1/4 squeezes A into [1/4, 3/4], g is the inclusion. */
export const UNIT_INTERVALS: InjectionPair<Fraction> = {
  f: (x) => fAdd(fMul(x, HALF), QUARTER),
  g: (y) => y,
  fInv: (y) => (fCompare(y, QUARTER) >= 0 && fCompare(y, THREE_QUARTERS) <= 0 ? fSub(fAdd(y, y), HALF) : null),
  gInv: (x) => (inOpenUnit(x) ? x : null),
  key: (x) => `${x.n}/${x.d}`,
};

/** The chain from an endpoint: x₀ = 0 or 1, x_{k+1} = x_k/2 + 1/4 (so 0, 1/4, 3/8, … or 1, 3/4, 5/8, …). */
export function endpointOrbit(start: 0 | 1, count: number): Fraction[] {
  const out: Fraction[] = [];
  let x = start === 0 ? F_ZERO : F_ONE;
  for (let k = 0; k < count; k++) {
    out.push(x);
    x = UNIT_INTERVALS.f(x);
  }
  return out;
}

/**
 * A fraction typed by the reader: "3/8", "0.375", "1" or " 2 / 6 ". Null for anything else
 * (including a zero denominator or more than 12 digits on either side).
 */
export function parseFraction(text: string): Fraction | null {
  const s = text.replace(/\s+/g, '').replace(/−/g, '-');
  let m = /^(-?\d{1,12})\/(\d{1,12})$/.exec(s);
  if (m) return Number(m[2]) === 0 ? null : frac(Number(m[1]), Number(m[2]));
  m = /^(-?)(\d{0,12})\.(\d{1,12})$/.exec(s);
  if (m) {
    const whole = m[2] === '' ? 0 : Number(m[2]);
    const value = frac(whole * 10 ** m[3].length + Number(m[3]), 10 ** m[3].length);
    return m[1] === '-' ? frac(-value.n, value.d) : value;
  }
  m = /^-?\d{1,12}$/.exec(s);
  return m ? frac(Number(s)) : null;
}

// ---------------------------------------------------------------- the square and the line

/** The first `count` decimal digits of x in [0, 1), by exact long division (never ending in 9s). */
export function decimalDigits(x: Fraction, count: number): string {
  if (fCompare(x, F_ZERO) < 0 || fCompare(x, F_ONE) >= 0) throw new RangeError('decimalDigits needs 0 ≤ x < 1');
  let r = x.n;
  const ten = BigInt(10);
  let out = '';
  for (let i = 0; i < count; i++) {
    r *= ten;
    out += (r / x.d).toString();
    r %= x.d;
  }
  return out;
}

/** x₁y₁x₂y₂…: the digits of x and y taken in turn (the shorter string is padded with zeros). */
export function interleave(xDigits: string, yDigits: string): string {
  const len = Math.max(xDigits.length, yDigits.length);
  const x = xDigits.padEnd(len, '0');
  const y = yDigits.padEnd(len, '0');
  let out = '';
  for (let i = 0; i < len; i++) out += x[i] + y[i];
  return out;
}

/** The inverse of `interleave`: odd-placed digits to x, even-placed to y. */
export function deinterleave(zDigits: string): [string, string] {
  let x = '';
  let y = '';
  for (let i = 0; i < zDigits.length; i++) {
    if (i % 2 === 0) x += zDigits[i];
    else y += zDigits[i];
  }
  return [x, y];
}

/**
 * A point of the line that interleaving misses: z = 111/1100 = 0.1009090…, whose odd digits give
 * x = 0.1000… and even digits give y = 0.0999…, which is not an allowed expansion (it is 0.1000…).
 */
export const MISSED_Z = frac(111, 1100);

// ---------------------------------------------------------------- cardinal arithmetic pictures

/** ℕ ∪ {★} → ℕ: ★ ↦ 0 and n ↦ n + 1 (Hilbert's hotel takes one more guest). */
export function plusOne(x: number | 'star'): number {
  return x === 'star' ? 0 : x + 1;
}

/** Two copies of ℕ → ℕ: copy 0 to the even numbers, copy 1 to the odd numbers. */
export function mergeCopies(copy: 0 | 1, n: number): number {
  return 2 * n + copy;
}

/**
 * A sequence of binary strings s₀, s₁, … woven into one string w with w[π(i, j)] = sᵢ[j], where π is
 * Cantor's pairing. Every position of w up to `length` is filled because π is onto ℕ; a position
 * whose row or column lies outside the given rows is '?'.
 */
export function weave(rows: readonly string[], length: number): string {
  const out: string[] = Array(length).fill('?');
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      const k = pair(i, j);
      if (k < length) out[k] = row[j];
    }
  });
  return out.join('');
}
