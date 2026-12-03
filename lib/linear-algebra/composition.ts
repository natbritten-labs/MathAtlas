/**
 * Composition and inverses: the matrix product with a record of how each entry is made, the
 * Gauss–Jordan inverse in exact fractions (with the reason when there is none), a commuting check,
 * and named transformations and pairs for the "Composition and Inverses" lesson.
 *
 * Doing B and then A is the single transformation AB: (AB)x = A(Bx). Entry (i, j) of AB is row i of
 * A dotted with column j of B, and column j of AB is A applied to column j of B.
 */

import { F_ONE, F_ZERO, fDiv, fFormat, fIsZero, fNeg, type Fraction } from './fraction';
import { approxEqual, column, fmt, matMul, matVec, maxAbs, type Matrix, type Vec } from './dense';
import { fourSubspaces, rref, toFractions, type EliminationStep, type FMatrix } from './elimination';

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)]);

// ---------------------------------------------------------------------------------------------
// The product, entry by entry
// ---------------------------------------------------------------------------------------------

interface ProductEntry {
  /** Row of A and row of the product. */
  i: number;
  /** Column of B and column of the product. */
  j: number;
  /** The pairs multiplied: A[i][k] and B[k][j] for each k. */
  terms: [number, number][];
  value: number;
}

export interface ProductTrace {
  product: Matrix;
  /** Every entry of the product, row by row. */
  entries: ProductEntry[];
}

/** AB with a record of how each entry is computed, or null when the inner sizes disagree. */
export function productTrace(a: Matrix, b: Matrix): ProductTrace | null {
  const m = a.length;
  const n = m === 0 ? 0 : a[0].length;
  const p = b.length === 0 ? 0 : b[0].length;
  if (m === 0 || n === 0 || b.length !== n || p === 0) return null;
  const product: Matrix = [];
  const entries: ProductEntry[] = [];
  for (let i = 0; i < m; i++) {
    const row: number[] = [];
    for (let j = 0; j < p; j++) {
      const terms: [number, number][] = [];
      let value = 0;
      for (let k = 0; k < n; k++) {
        terms.push([a[i][k], b[k][j]]);
        value += a[i][k] * b[k][j];
      }
      row.push(value);
      entries.push({ i, j, terms, value });
    }
    product.push(row);
  }
  return { product, entries };
}

/** The dot product written out as on paper: "2·1 + 3·(−1) = −1". */
export function formatDotProduct(terms: readonly (readonly [number, number])[], value: number, digits = 2): string {
  const paren = (x: number) => {
    const s = fmt(x, digits);
    return s.startsWith('−') ? `(${s})` : s;
  };
  const body = terms.map(([x, y], k) => (k === 0 ? `${fmt(x, digits)}·${paren(y)}` : `${paren(x)}·${paren(y)}`)).join(' + ');
  return `${body} = ${fmt(value, digits)}`;
}

/** Column j of AB, computed as A times column j of B (null on a size mismatch). */
export function productColumn(a: Matrix, b: Matrix, j: number): Vec | null {
  if (b.length === 0 || j < 0 || j >= b[0].length) return null;
  return matVec(a, column(b, j));
}

/** Do A and B commute? Compares AB and BA to a tolerance scaled by the entries' size. */
export function commutes(a: Matrix, b: Matrix): { ab: Matrix; ba: Matrix; commute: boolean } | null {
  const ab = matMul(a, b);
  const ba = matMul(b, a);
  if (!ab || !ba || ab.length !== ba.length || ab[0].length !== ba[0].length) return null;
  const tol = 1e-9 * Math.max(1, maxAbs(ab), maxAbs(ba));
  return { ab, ba, commute: approxEqual(ab, ba, tol) };
}

// ---------------------------------------------------------------------------------------------
// The inverse by Gauss–Jordan on [A | I], in exact fractions
// ---------------------------------------------------------------------------------------------

export type InverseResult =
  | {
      kind: 'invertible';
      /** A⁻¹ exactly. */
      inverse: FMatrix;
      /** [A | I] before any step. */
      start: FMatrix;
      steps: EliminationStep[];
      rank: number;
    }
  | {
      kind: 'singular';
      start: FMatrix;
      steps: EliminationStep[];
      rank: number;
      /** Coefficients c with c₁a₁ + … + cₙaₙ = 0 (a dependent column relation, not all zero). */
      relation: Fraction[];
    }
  | { kind: 'not-square' };

/**
 * Invert A by row-reducing [A | I]: when the left half becomes I, the right half is A⁻¹. When a pivot
 * is missing (rank below n), there is no inverse, and the result carries the rank and a relation
 * among the columns that shows why. Entries are read as exact decimals (6 places).
 */
export function gaussJordanInverse(a: Matrix): InverseResult {
  const n = a.length;
  if (n === 0 || a.some((r) => r.length !== n)) return { kind: 'not-square' };
  const A = toFractions(a);
  const start: FMatrix = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? F_ONE : F_ZERO))]);
  const { rref: R, rank, steps } = rref(start, { columnLimit: n });
  if (rank < n) {
    const relation = fourSubspaces(A).nullSpace[0];
    return { kind: 'singular', start, steps, rank, relation };
  }
  return { kind: 'invertible', inverse: R.map((r) => r.slice(n)), start, steps, rank };
}

/**
 * A column relation in words, solved for the last column that appears: [−2, 1] → "a₂ = 2·a₁",
 * [1, 0] → "a₁ = 0". Columns are named a₁, a₂, ….
 */
export function describeRelation(c: readonly Fraction[], name = 'a'): string {
  let k = -1;
  for (let i = c.length - 1; i >= 0; i--) {
    if (!fIsZero(c[i])) {
      k = i;
      break;
    }
  }
  if (k < 0) return '';
  const parts: string[] = [];
  for (let i = 0; i < c.length; i++) {
    if (i === k || fIsZero(c[i])) continue;
    const coeff = fNeg(fDiv(c[i], c[k]) as Fraction);
    const neg = coeff.n < BigInt(0);
    const mag = neg ? fNeg(coeff) : coeff;
    const term = `${mag.n === mag.d ? '' : `${fFormat(mag)}·`}${name}${sub(i + 1)}`;
    parts.push(parts.length === 0 ? `${neg ? '−' : ''}${term}` : `${neg ? '−' : '+'} ${term}`);
  }
  return `${name}${sub(k + 1)} = ${parts.length === 0 ? '0' : parts.join(' ')}`;
}

/**
 * Two different inputs with the same output under a singular A: x and x + n, where n is a nonzero
 * vector A sends to 0 (from the column relation). Null when A has an inverse.
 */
export function collidingInputs(a: Matrix, x: Vec): [Vec, Vec] | null {
  const result = gaussJordanInverse(a);
  if (result.kind !== 'singular') return null;
  const nvec = result.relation.map((f) => Number(f.n) / Number(f.d));
  const len = Math.hypot(...nvec);
  if (!(len > 0)) return null;
  return [x, x.map((v, i) => v + (1.5 * nvec[i]) / len)];
}

// ---------------------------------------------------------------------------------------------
// Named transformations and pairs
// ---------------------------------------------------------------------------------------------

export interface NamedMatrix {
  id: string;
  label: string;
  matrix: Matrix;
}

/** Plane transformations to compose. All entries are whole or half numbers, so they read cleanly. */
export const TRANSFORMS: NamedMatrix[] = [
  { id: 'rotate', label: 'Rotate 90°', matrix: [[0, -1], [1, 0]] },
  { id: 'shear', label: 'Shear', matrix: [[1, 1], [0, 1]] },
  { id: 'reflect', label: 'Reflect in the x-axis', matrix: [[1, 0], [0, -1]] },
  { id: 'scale', label: 'Stretch', matrix: [[1.5, 0], [0, 0.5]] },
];

export interface NamedPair {
  id: string;
  label: string;
  /** Applied second. */
  a: Matrix;
  /** Applied first. */
  b: Matrix;
  /** Whether AB = BA. */
  commute: boolean;
  note: string;
}

export const NAMED_PAIRS: NamedPair[] = [
  {
    id: 'rotate-reflect',
    label: 'Rotation and reflection',
    a: [[0, -1], [1, 0]],
    b: [[1, 0], [0, -1]],
    commute: false,
    note: 'Reflecting and then rotating is a reflection in one diagonal; the other order reflects in the other diagonal.',
  },
  {
    id: 'two-shears',
    label: 'Two shears',
    a: [[1, 1], [0, 1]],
    b: [[1, 0], [1, 1]],
    commute: false,
    note: 'A sideways shear and an upward shear: each order gives a different slanted grid.',
  },
  {
    id: 'two-rotations',
    label: 'Two rotations',
    a: [[0, -1], [1, 0]],
    b: [[1, -1], [1, 1]],
    commute: true,
    note: 'Rotating by 90° and rotating by 45° while stretching by √2: turns about the same centre add up in either order.',
  },
];
