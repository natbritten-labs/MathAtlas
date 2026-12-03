/**
 * Gaussian elimination in exact fractions, with a record of every row operation, and what it tells
 * you: rank, pivots, the reduced row echelon form, solutions of Ax = b, and bases for the four
 * fundamental subspaces.
 *
 * Exact arithmetic means a demo can show each step as the reader would write it by hand, and a
 * rank or "no solution" verdict is never the product of rounding.
 */

import { F_ONE, F_ZERO, fAdd, fDiv, fFormat, fIsZero, fMul, fNeg, fSub, fromNumber, fToNumber, type Fraction } from './fraction';
import type { Matrix, Vec } from './dense';

export type FMatrix = Fraction[][];

/** A float matrix as exact fractions (each entry rounded to `places` decimals first). */
export function toFractions(a: Matrix, places = 6): FMatrix {
  return a.map((r) => r.map((x) => fromNumber(x, places)));
}

export function fromFractions(a: FMatrix): Matrix {
  return a.map((r) => r.map(fToNumber));
}

/** One elementary row operation. Rows are numbered from 0. */
export type RowOp =
  | { kind: 'swap'; i: number; j: number }
  | { kind: 'scale'; i: number; factor: Fraction }
  | { kind: 'add'; target: number; source: number; factor: Fraction };

export interface EliminationStep {
  op: RowOp;
  /** The matrix after this operation. */
  matrix: FMatrix;
  /** The pivot (row, column) this step was working on. */
  pivot: [number, number];
}

/** A row operation in words with 1-based row names: "R₂ → R₂ − 3/2·R₁". */
export function describeRowOp(op: RowOp): string {
  const sub = (i: number) => `R${String(i + 1).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])}`;
  if (op.kind === 'swap') return `${sub(op.i)} ↔ ${sub(op.j)}`;
  if (op.kind === 'scale') return `${sub(op.i)} → ${fFormat(op.factor)}·${sub(op.i)}`;
  const neg = op.factor.n < BigInt(0);
  const mag = neg ? fNeg(op.factor) : op.factor;
  const coeff = mag.n === mag.d ? '' : `${fFormat(mag)}·`;
  return `${sub(op.target)} → ${sub(op.target)} ${neg ? '−' : '+'} ${coeff}${sub(op.source)}`;
}

export function applyRowOp(a: FMatrix, op: RowOp): FMatrix {
  const out = a.map((r) => r.slice());
  if (op.kind === 'swap') [out[op.i], out[op.j]] = [out[op.j], out[op.i]];
  else if (op.kind === 'scale') out[op.i] = out[op.i].map((x) => fMul(x, op.factor));
  else out[op.target] = out[op.target].map((x, k) => fAdd(x, fMul(op.factor, a[op.source][k])));
  return out;
}

export interface RrefResult {
  rref: FMatrix;
  /** Pivot column of each pivot row, in order. */
  pivots: number[];
  rank: number;
  steps: EliminationStep[];
}

/**
 * Row-reduce to reduced row echelon form. `columnLimit` restricts pivots to the first columns (for
 * an augmented matrix [A | b], pass the number of columns of A so b never becomes a pivot column).
 * With `reduced` false it stops at echelon form (forward elimination only, no scaling).
 */
export function rref(a: FMatrix, options: { columnLimit?: number; reduced?: boolean } = {}): RrefResult {
  const m = a.length;
  const n = m === 0 ? 0 : a[0].length;
  const limit = Math.min(options.columnLimit ?? n, n);
  const reduced = options.reduced ?? true;
  let cur = a.map((r) => r.slice());
  const steps: EliminationStep[] = [];
  const pivots: number[] = [];
  const push = (op: RowOp, pivot: [number, number]) => {
    cur = applyRowOp(cur, op);
    steps.push({ op, matrix: cur, pivot });
  };
  let row = 0;
  for (let col = 0; col < limit && row < m; col++) {
    let p = -1;
    for (let i = row; i < m; i++) {
      if (!fIsZero(cur[i][col])) {
        p = i;
        break;
      }
    }
    if (p < 0) continue;
    if (p !== row) push({ kind: 'swap', i: row, j: p }, [row, col]);
    if (reduced && !(cur[row][col].n === cur[row][col].d)) {
      push({ kind: 'scale', i: row, factor: fDiv(F_ONE, cur[row][col]) as Fraction }, [row, col]);
    }
    for (let i = reduced ? 0 : row + 1; i < m; i++) {
      if (i === row || fIsZero(cur[i][col])) continue;
      const factor = fNeg(fDiv(cur[i][col], cur[row][col]) as Fraction);
      push({ kind: 'add', target: i, source: row, factor }, [row, col]);
    }
    pivots.push(col);
    row++;
  }
  return { rref: cur, pivots, rank: pivots.length, steps };
}

export function rank(a: Matrix): number {
  return rref(toFractions(a)).rank;
}

export type SolveResult =
  | { kind: 'unique'; solution: Fraction[] }
  | { kind: 'infinite'; particular: Fraction[]; nullBasis: Fraction[][]; free: number[] }
  | { kind: 'none'; inconsistentRow: number };

/** Solve A x = b exactly: one solution, a particular solution plus the null space, or none. */
export function solveExact(a: FMatrix, b: Fraction[]): SolveResult & { steps: EliminationStep[] } {
  const n = a.length === 0 ? 0 : a[0].length;
  const aug = a.map((r, i) => [...r, b[i]]);
  const { rref: R, pivots, steps } = rref(aug, { columnLimit: n });
  for (let i = pivots.length; i < R.length; i++) {
    if (!fIsZero(R[i][n])) return { kind: 'none', inconsistentRow: i, steps };
  }
  const particular: Fraction[] = new Array(n).fill(F_ZERO);
  pivots.forEach((c, i) => (particular[c] = R[i][n]));
  if (pivots.length === n) return { kind: 'unique', solution: particular, steps };
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j));
  return { kind: 'infinite', particular, nullBasis: nullBasisFromRref(R, pivots, n), free, steps };
}

function nullBasisFromRref(R: FMatrix, pivots: number[], n: number): Fraction[][] {
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j));
  return free.map((f) => {
    const v: Fraction[] = new Array(n).fill(F_ZERO);
    v[f] = F_ONE;
    pivots.forEach((c, i) => (v[c] = fNeg(R[i][f])));
    return v;
  });
}

export interface FourSubspaces {
  rank: number;
  /** Basis of the column space C(A) ⊆ ℝᵐ: the pivot columns of A itself. */
  column: Fraction[][];
  /** Basis of the row space C(Aᵀ) ⊆ ℝⁿ: the nonzero rows of the RREF. */
  row: Fraction[][];
  /** Basis of the null space N(A) ⊆ ℝⁿ: one vector per free column. */
  nullSpace: Fraction[][];
  /** Basis of the left null space N(Aᵀ) ⊆ ℝᵐ. */
  leftNull: Fraction[][];
}

function transposeF(a: FMatrix): FMatrix {
  if (a.length === 0) return [];
  return a[0].map((_, j) => a.map((r) => r[j]));
}

/** Bases for the four fundamental subspaces of an m × n matrix. */
export function fourSubspaces(a: FMatrix): FourSubspaces {
  const n = a.length === 0 ? 0 : a[0].length;
  const { rref: R, pivots, rank: r } = rref(a);
  const column = pivots.map((c) => a.map((row) => row[c]));
  const row = R.slice(0, r).map((x) => x.slice());
  const nullSpace = nullBasisFromRref(R, pivots, n);
  const at = transposeF(a);
  const T = rref(at);
  const leftNull = nullBasisFromRref(T.rref, T.pivots, a.length);
  return { rank: r, column, row, nullSpace, leftNull };
}

/** A·x exactly. */
export function fMatVec(a: FMatrix, x: Fraction[]): Fraction[] {
  return a.map((r) => r.reduce((s, v, k) => fAdd(s, fMul(v, x[k])), F_ZERO));
}

/** The determinant exactly, by elimination. */
export function detExact(a: FMatrix): Fraction {
  const n = a.length;
  const cur = a.map((r) => r.slice());
  let d: Fraction = F_ONE;
  for (let c = 0; c < n; c++) {
    let p = -1;
    for (let i = c; i < n; i++) {
      if (!fIsZero(cur[i][c])) {
        p = i;
        break;
      }
    }
    if (p < 0) return F_ZERO;
    if (p !== c) {
      [cur[p], cur[c]] = [cur[c], cur[p]];
      d = fNeg(d);
    }
    d = fMul(d, cur[c][c]);
    for (let i = c + 1; i < n; i++) {
      const f = fDiv(cur[i][c], cur[c][c]) as Fraction;
      cur[i] = cur[i].map((x, k) => fSub(x, fMul(f, cur[c][k])));
    }
  }
  return d;
}

/** The float vector of an exact one. */
export function toVec(x: Fraction[]): Vec {
  return x.map(fToNumber);
}
