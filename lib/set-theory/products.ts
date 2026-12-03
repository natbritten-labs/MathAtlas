/**
 * Cartesian products, relations and their pictures, for the Set Theory lesson "Relations".
 *
 * Builds on lib/set-theory/relations.ts (relations as boolean grids r[a][b], meaning a R b). This
 * file adds what the demos need on top: element names and rosters of pairs, the number of
 * relations between two sets, when A × B and B × A are the same set, preset relations on small sets
 * of numbers, Warshall's algorithm one pivot at a time (so the transitive closure can be watched),
 * the rows that stop a relation being a function, and relations between real numbers (a circle, a
 * parabola on its side) with the vertical line test.
 */
import { relationFrom, type Relation } from './relations';

// ---------- names and rosters ----------

export type NameStyle = 'letters' | 'numbers';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/** Element names: a, b, c, … or 1, 2, 3, … */
export function elementNames(style: NameStyle, size: number): string[] {
  return Array.from({ length: size }, (_, i) => (style === 'letters' ? (LETTERS[i] ?? `x${i}`) : String(i + 1)));
}

/** A relation as a roster of ordered pairs, row by row: "{(a, 1), (b, 3)}", or "∅". */
export function formatRoster(r: Relation, rowNames: readonly string[], colNames: readonly string[]): string {
  const out: string[] = [];
  r.forEach((row, a) => row.forEach((x, b) => x && out.push(`(${rowNames[a]}, ${colNames[b]})`)));
  return out.length ? `{${out.join(', ')}}` : '∅';
}

/** The number of pairs in a relation. */
export function pairCount(r: Relation): number {
  let k = 0;
  for (const row of r) for (const x of row) if (x) k++;
  return k;
}

/** 2^(nm): the number of relations from an n-set to an m-set, one for each subset of A × B. */
export function relationCount(n: number, m: number): bigint {
  if (!Number.isInteger(n) || !Number.isInteger(m) || n < 0 || m < 0) throw new RangeError('sizes must be natural numbers');
  return BigInt(1) << BigInt(n * m);
}

/**
 * Whether A × B = B × A as sets. (x, y) ∈ A × B means x ∈ A and y ∈ B, so the two products agree
 * exactly when one of the sets is empty (both products are ∅) or A = B.
 */
export function productsEqual(aNames: readonly string[], bNames: readonly string[]): boolean {
  if (aNames.length === 0 || bNames.length === 0) return true;
  const a = new Set(aNames);
  const b = new Set(bNames);
  return a.size === b.size && [...a].every((x) => b.has(x));
}

/** The converse relation R⁻¹ ⊆ B × A: b R⁻¹ a exactly when a R b (the grid transposed). */
export function converse(r: Relation, m: number): boolean[][] {
  return Array.from({ length: m }, (_, b) => r.map((row) => row[b]));
}

// ---------- preset relations on numbers ----------

export type ProductPresetId = 'less' | 'divides' | 'parity' | 'square';

/** Relations from A = {1, …, n} to B = {1, …, m}, for the product demo. */
export const PRODUCT_PRESETS: Record<ProductPresetId, { label: string; rule: string; test: (a: number, b: number) => boolean }> = {
  less: { label: 'less than', rule: 'a < b', test: (a, b) => a < b },
  divides: { label: 'divides', rule: 'a divides b', test: (a, b) => b % a === 0 },
  parity: { label: 'same parity', rule: 'a and b are both even or both odd', test: (a, b) => (a - b) % 2 === 0 },
  square: { label: 'is the square of', rule: 'a = b²', test: (a, b) => a === b * b },
};

export function productPreset(id: ProductPresetId, n: number, m: number): boolean[][] {
  const t = PRODUCT_PRESETS[id].test;
  return relationFrom(n, (i, j) => t(i + 1, j + 1), m);
}

export type EndoPresetId = 'equal' | 'leq' | 'less' | 'neq' | 'divides' | 'parity' | 'near' | 'successor' | 'empty' | 'full';

/** Relations on X = {1, …, n}, for the properties demo. */
export const ENDO_PRESETS: Record<EndoPresetId, { label: string; test: (a: number, b: number) => boolean }> = {
  successor: { label: 'b = a + 1', test: (a, b) => b === a + 1 },
  equal: { label: '=', test: (a, b) => a === b },
  leq: { label: '≤', test: (a, b) => a <= b },
  less: { label: '<', test: (a, b) => a < b },
  neq: { label: '≠', test: (a, b) => a !== b },
  divides: { label: 'divides', test: (a, b) => b % a === 0 },
  parity: { label: 'same parity', test: (a, b) => (a - b) % 2 === 0 },
  near: { label: '|a − b| ≤ 1', test: (a, b) => Math.abs(a - b) <= 1 },
  empty: { label: 'empty', test: () => false },
  full: { label: 'everything', test: () => true },
};

export function endoPreset(id: EndoPresetId, n: number): boolean[][] {
  const t = ENDO_PRESETS[id].test;
  return relationFrom(n, (i, j) => t(i + 1, j + 1));
}

// ---------- closures, one step at a time ----------

/** The pairs of `after` that are not in `before` (same shape), row by row. */
export function addedPairs(before: Relation, after: Relation): [number, number][] {
  const out: [number, number][] = [];
  after.forEach((row, a) => row.forEach((x, b) => x && !before[a][b] && out.push([a, b])));
  return out;
}

export interface WarshallStep {
  /** The pivot: pairs a R k and k R b produce a R b. */
  k: number;
  /** The relation after this pivot. */
  matrix: boolean[][];
  /** The pairs this pivot added. */
  added: [number, number][];
}

/**
 * Warshall's algorithm, one pivot at a time. After pivot k the relation contains a R b whenever
 * there is a path from a to b whose intermediate points are all among 0, …, k; after the last pivot
 * it is the transitive closure. There is one step per element (none for the empty set).
 */
export function warshallSteps(r: Relation): WarshallStep[] {
  const n = r.length;
  let cur = r.map((row) => row.slice());
  const out: WarshallStep[] = [];
  for (let k = 0; k < n; k++) {
    const next = cur.map((row) => row.slice());
    // Reading from `cur` (the relation before this pivot) gives the same result as the in-place
    // version, because row k and column k do not change during pivot k.
    for (let a = 0; a < n; a++) if (cur[a][k]) for (let b = 0; b < n; b++) if (cur[k][b]) next[a][b] = true;
    out.push({ k, matrix: next, added: addedPairs(cur, next) });
    cur = next;
  }
  return out;
}

// ---------- when is a relation a function? ----------

/** The rows with no partner and the rows with two or more: a relation is a function when both are empty. */
export function rowDefects(r: Relation): { none: number[]; several: number[] } {
  const none: number[] = [];
  const several: number[] = [];
  r.forEach((row, a) => {
    const k = row.filter(Boolean).length;
    if (k === 0) none.push(a);
    else if (k > 1) several.push(a);
  });
  return { none, several };
}

// ---------- relations between real numbers ----------

export type RealRelationId = 'circle' | 'upper' | 'parabola' | 'sideways' | 'sqrt';

export interface RealDomain {
  lo: number;
  hi: number;
  label: string;
}

interface RealRelation {
  /** The defining condition, as plain text with Unicode scripts. */
  label: string;
  /** The set the inputs x come from. */
  domain: RealDomain;
  /** Every y with (x, y) in the relation, smallest first. */
  ys: (x: number) => number[];
}

const sqrtOrNull = (t: number): number | null => (t < 0 ? null : Math.sqrt(t));

/** Both square roots of t ≥ 0 (just one when t = 0), none when t < 0. */
function bothRoots(t: number): number[] {
  const s = sqrtOrNull(t);
  if (s === null) return [];
  return s === 0 ? [0] : [-s, s];
}

export const REAL_RELATIONS: Record<RealRelationId, RealRelation> = {
  circle: { label: 'x² + y² = 4', domain: { lo: -2, hi: 2, label: '[−2, 2]' }, ys: (x) => bothRoots(4 - x * x) },
  upper: {
    label: 'x² + y² = 4 and y ≥ 0',
    domain: { lo: -2, hi: 2, label: '[−2, 2]' },
    ys: (x) => {
      const s = sqrtOrNull(4 - x * x);
      return s === null ? [] : [s];
    },
  },
  parabola: { label: 'y = x²', domain: { lo: -Infinity, hi: Infinity, label: 'ℝ' }, ys: (x) => [x * x] },
  sideways: { label: 'x = y²', domain: { lo: 0, hi: Infinity, label: '[0, ∞)' }, ys: (x) => bothRoots(x) },
  sqrt: {
    label: 'y = √x',
    domain: { lo: -Infinity, hi: Infinity, label: 'ℝ' },
    ys: (x) => {
      const s = sqrtOrNull(x);
      return s === null ? [] : [s];
    },
  },
};

export function inDomain(d: RealDomain, x: number): boolean {
  return x >= d.lo && x <= d.hi;
}

export interface RealVerdict {
  isFunction: boolean;
  /** An input in the domain with no partner or with two or more, or null when it is a function. */
  witness: { x: number; ys: number[] } | null;
}

/** Inputs tried for a witness, tidy numbers first. */
const PROBES = [0, 1, -1, 0.5, -0.5, 1.5, -1.5, 2, -2, 3, -3];

/**
 * The vertical line test on a relation between real numbers: it is a function from its domain to ℝ
 * when every x in the domain has exactly one y. Each relation here is a union of continuous
 * branches over intervals with endpoints among the probes, so a defect, if there is one, shows up at
 * one of the probe inputs (checked in the tests against a fine scan).
 */
export function realVerdict(id: RealRelationId): RealVerdict {
  const rel = REAL_RELATIONS[id];
  for (const x of PROBES) {
    if (!inDomain(rel.domain, x)) continue;
    const ys = rel.ys(x);
    if (ys.length !== 1) return { isFunction: false, witness: { x, ys } };
  }
  return { isFunction: true, witness: null };
}

/** A real number for a readout: whole numbers plainly, others to two places, with a real minus sign. */
export function formatReal(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const r = Math.round(x * 100) / 100;
  const s = Number.isInteger(r) ? String(Math.abs(r)) : Math.abs(r).toFixed(2);
  return r < 0 ? `−${s}` : s;
}
