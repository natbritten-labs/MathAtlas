/**
 * The doubling machine of Cayley and Dickson: real numbers, complex numbers, quaternions, octonions,
 * sedenions and so on, as lists of 1, 2, 4, 8, 16 … real numbers.
 *
 * One convention throughout the module: (a, b)(c, d) = (ac − d*b, da + bc*), with (a, b)* = (a*, −b).
 * It gives ij = k for the quaternions, and for the octonions the seven lines in `LINES`.
 */
export type Vec = readonly number[];

export const conjugate = (a: Vec): number[] => a.map((v, i) => (i ? 0 - v : v));
export const plus = (a: Vec, b: Vec): number[] => a.map((v, i) => v + b[i]);
export const minus = (a: Vec, b: Vec): number[] => a.map((v, i) => v - b[i]);
export const times = (k: number, a: Vec): number[] => a.map((v) => k * v);
export const normSquared = (a: Vec): number => a.reduce((s, v) => s + v * v, 0);
export const size = (a: Vec): number => Math.sqrt(normSquared(a));
export const isZero = (a: Vec): boolean => a.every((v) => v === 0);
export const same = (a: Vec, b: Vec): boolean => a.every((v, i) => v === b[i]);

/** The product from the doubling rule itself. */
export function doubled(x: Vec, y: Vec): number[] {
  const n = x.length;
  if (n === 1) return [x[0] * y[0]];
  const h = n / 2;
  const [a, b, c, d] = [x.slice(0, h), x.slice(h), y.slice(0, h), y.slice(h)];
  return [...minus(doubled(a, c), doubled(conjugate(d), b)), ...plus(doubled(d, a), doubled(b, conjugate(c)))];
}
export const unit = (n: number, i: number, k = 1): number[] => Array.from({ length: n }, (_, j) => (j === i ? k : 0));

interface Table { to: Uint8Array; sign: Int8Array }
const tables = new Map<number, Table>();
/** e_i e_j = sign · e_to, for every pair of units. */
export function unitTable(n: number): Table {
  const known = tables.get(n);
  if (known) return known;
  const t: Table = { to: new Uint8Array(n * n), sign: new Int8Array(n * n) };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const p = doubled(unit(n, i), unit(n, j));
      const k = p.findIndex((v) => v !== 0);
      t.to[i * n + j] = k;
      t.sign[i * n + j] = p[k];
    }
  tables.set(n, t);
  return t;
}
/** The same product, read off the table of units. */
export function multiply(x: Vec, y: Vec): number[] {
  const n = x.length;
  const t = unitTable(n);
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    if (x[i] === 0) continue;
    for (let j = 0; j < n; j++) out[t.to[i * n + j]] += t.sign[i * n + j] * x[i] * y[j];
  }
  return out;
}
export const inverse = (a: Vec): number[] => times(1 / normSquared(a), conjugate(a));
export const commutator = (x: Vec, y: Vec): number[] => minus(multiply(x, y), multiply(y, x));
export const associator = (x: Vec, y: Vec, z: Vec): number[] => minus(multiply(multiply(x, y), z), multiply(x, multiply(y, z)));

/** The seven lines of the Fano plane for this convention, each in the order in which e_a e_b = e_c. */
export const LINES: readonly (readonly [number, number, number])[] = [
  [1, 2, 3], [1, 4, 5], [2, 4, 6], [3, 4, 7], [1, 7, 6], [2, 5, 7], [3, 6, 5],
];
export interface Signed { index: number; sign: 1 | -1 }
export function unitProduct(n: number, a: Signed, b: Signed): Signed {
  const t = unitTable(n);
  return { index: t.to[a.index * n + b.index], sign: (a.sign * b.sign * t.sign[a.index * n + b.index]) as 1 | -1 };
}
const pos = (index: number): Signed => ({ index, sign: 1 });
/** Whether (e_a e_b) e_c and e_a (e_b e_c) agree. */
export function brackets(n: number, a: number, b: number, c: number): { first: Signed; second: Signed; agree: boolean } {
  const first = unitProduct(n, unitProduct(n, pos(a), pos(b)), pos(c));
  const second = unitProduct(n, pos(a), unitProduct(n, pos(b), pos(c)));
  return { first, second, agree: first.index === second.index && first.sign === second.sign };
}
/** All ordered triples of imaginary units for which the brackets matter. */
export function bracketFailures(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 1; a < n; a++) for (let b = 1; b < n; b++) for (let c = 1; c < n; c++) if (!brackets(n, a, b, c).agree) out.push([a, b, c]);
  return out;
}

export interface Pair { a: number; b: number; sign: 1 | -1 }
export const pairVec = (n: number, p: Pair): number[] => plus(unit(n, p.a), unit(n, p.b, p.sign));
/** Products (e_a ± e_b)(e_c ± e_d) = 0 with a < b and c < d. */
export function zeroPairs(n: number): [Pair, Pair][] {
  const all: Pair[] = [];
  for (let a = 1; a < n; a++) for (let b = a + 1; b < n; b++) for (const sign of [1, -1] as const) all.push({ a, b, sign });
  const vecs = all.map((p) => pairVec(n, p));
  const out: [Pair, Pair][] = [];
  for (let i = 0; i < all.length; i++) for (let j = 0; j < all.length; j++) if (isZero(multiply(vecs[i], vecs[j]))) out.push([all[i], all[j]]);
  return out;
}

export type Random = () => number;
export function randomSource(seed: number): Random {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A small whole-number vector, so that every check below is exact. */
export const randomVec = (n: number, random: Random, most = 3): number[] => {
  const v = Array.from({ length: n }, () => Math.floor(random() * (2 * most + 1)) - most);
  if (isZero(v)) v[0] = 1;
  return v;
};

export type Law = 'conjugate' | 'commute' | 'associate' | 'alternate' | 'size' | 'divide' | 'flexible' | 'square';
export interface LawResult { law: Law; holds: boolean; witness: Vec[]; tries: number }
/** Looks for a failure of a law among random whole-number elements, then among sums of two units. */
export function testLaw(n: number, law: Law, seed: number, tries = 60): LawResult {
  const random = randomSource(seed);
  const fails = (x: Vec, y: Vec, z: Vec): boolean => {
    switch (law) {
      case 'conjugate': return !same(conjugate(x), x);
      case 'commute': return !same(multiply(x, y), multiply(y, x));
      case 'associate': return !isZero(associator(x, y, z));
      case 'alternate': return !isZero(associator(x, x, y)) || !isZero(associator(y, x, x));
      case 'flexible': return !isZero(associator(x, y, x));
      case 'square': return !isZero(associator(x, x, x));
      case 'size': return normSquared(multiply(x, y)) !== normSquared(x) * normSquared(y);
      case 'divide': return isZero(multiply(x, y));
    }
  };
  for (let k = 0; k < tries; k++) {
    const [x, y, z] = [randomVec(n, random), randomVec(n, random), randomVec(n, random)];
    if (fails(x, y, z)) return { law, holds: false, witness: [x, y, z], tries: k + 1 };
  }
  if (law === 'divide' && n >= 16) {
    // Random vectors almost never hit zero, so the hunt goes through e_a + e_b.
    const found = zeroPairs(16);
    const [p, q] = found[seed % found.length];
    const pad = (v: number[]) => [...v, ...new Array<number>(n - 16).fill(0)];
    return { law, holds: false, witness: [pad(pairVec(16, p)), pad(pairVec(16, q)), unit(n, 0)], tries };
  }
  return { law, holds: true, witness: [], tries };
}

const NAMES: Record<number, readonly string[]> = { 2: ['', 'i'], 4: ['', 'i', 'j', 'k'] };
/** "2 − 3i + k", or with e₁, e₂ … from the octonions on, written e_1 for the page to typeset. */
export function vecText(v: Vec, digits = 0): string {
  const name = (i: number) => NAMES[v.length]?.[i] ?? (i ? `e_${i}` : '');
  const parts: string[] = [];
  v.forEach((raw, i) => {
    const c = digits ? Number(raw.toFixed(digits)) : raw;
    if (!c) return;
    const m = Math.abs(c);
    const body = i && m === 1 ? name(i) : `${m}${name(i)}`;
    parts.push(parts.length ? `${c < 0 ? '−' : '+'} ${body}` : `${c < 0 ? '−' : ''}${body}`);
  });
  return parts.join(' ') || '0';
}

/** Writes a·b as a sum of n squares (n = 1, 2, 4, 8) from ways of writing a and b. */
export const squaresTogether = (x: Vec, y: Vec): number[] => multiply(x, y);
/** All ways up to order of writing m as a sum of n squares, largest first; stops after `limit`. */
export function asSquares(m: number, n: number, limit = 1): number[][] {
  const out: number[][] = [];
  const go = (left: number, most: number, k: number, sofar: number[]) => {
    if (out.length >= limit) return;
    if (k === 0) { if (left === 0) out.push(sofar); return; }
    for (let r = Math.min(most, Math.floor(Math.sqrt(left))); r >= 0 && r * r * k >= left; r--) go(left - r * r, r, k - 1, [...sofar, r]);
  };
  go(m, m, n, []);
  return out;
}
