/**
 * Split and list: Ryan Williams’s 2005 reduction from CNF-SAT to Orthogonal
 * Vectors.
 *
 * Split the n variables into halves A and B. For every assignment α to A make
 * an m-bit vector u_α whose bit j is 1 exactly when α does NOT satisfy clause j
 * through its A-literals; likewise v_β for B. Then α ∪ β satisfies the formula
 * iff no clause is left unsatisfied by both halves, i.e. iff u_α · v_β = 0.
 * So the number of orthogonal pairs equals the number of satisfying
 * assignments, and N = 2^{n/2} vectors per side give N² = 2ⁿ pairs.
 */

import { type Assignment, type Formula, isSatisfied } from './cnf';

/** One listed half-assignment and its clause vector. */
interface HalfVector {
  /** Values of the half's variables, in the order of `vars`. */
  values: boolean[];
  /** bits[j] = 1 iff this half-assignment satisfies no literal of clause j. */
  bits: number[];
}

export interface OVInstance {
  /** Variables in half A (the first ⌊n/2⌋) and half B (the rest). */
  aVars: number[];
  bVars: number[];
  /** 2^|A| vectors for A and 2^|B| for B, in binary counting order (first variable most significant). */
  U: HalfVector[];
  V: HalfVector[];
  /** Dimension = number of clauses. */
  d: number;
}

/** Split 1..n into A = 1..⌊n/2⌋ and B = ⌊n/2⌋+1..n (uneven when n is odd). */
export function splitVariables(n: number): { aVars: number[]; bVars: number[] } {
  const half = Math.floor(n / 2);
  return {
    aVars: Array.from({ length: half }, (_, i) => i + 1),
    bVars: Array.from({ length: n - half }, (_, i) => half + i + 1),
  };
}

/** List all 2^|vars| assignments to `vars` and their clause vectors. */
function listHalf(formula: Formula, vars: number[]): HalfVector[] {
  const k = vars.length;
  const pos = new Map(vars.map((v, i) => [v, i]));
  const out: HalfVector[] = [];
  for (let idx = 0; idx < 2 ** k; idx++) {
    const values = vars.map((_, i) => Math.floor(idx / 2 ** (k - 1 - i)) % 2 === 1);
    const bits = formula.clauses.map((clause) => {
      const satisfied = clause.some((lit) => {
        const p = pos.get(Math.abs(lit));
        if (p === undefined) return false;
        return lit > 0 ? values[p] : !values[p];
      });
      return satisfied ? 0 : 1;
    });
    out.push({ values, bits });
  }
  return out;
}

export function reduceToOV(formula: Formula): OVInstance {
  const { aVars, bVars } = splitVariables(formula.n);
  return {
    aVars,
    bVars,
    U: listHalf(formula, aVars),
    V: listHalf(formula, bVars),
    d: formula.clauses.length,
  };
}

/** Inner product of two 0/1 vectors: the number of coordinates where both are 1. */
export function dot(u: number[], v: number[]): number {
  let s = 0;
  for (let j = 0; j < u.length; j++) s += u[j] & v[j];
  return s;
}

/** Coordinates where both vectors have a 1 (the clauses neither half satisfies). */
export function overlap(u: number[], v: number[]): number[] {
  const out: number[] = [];
  for (let j = 0; j < u.length; j++) if (u[j] && v[j]) out.push(j);
  return out;
}

/** The full assignment α ∪ β (indexed 1..n). */
export function combine(inst: OVInstance, ai: number, bi: number): Assignment {
  const n = inst.aVars.length + inst.bVars.length;
  const a: Assignment = new Array(n + 1).fill(false);
  inst.aVars.forEach((v, i) => (a[v] = inst.U[ai].values[i]));
  inst.bVars.forEach((v, i) => (a[v] = inst.V[bi].values[i]));
  return a;
}

/** The N_A × N_B matrix of inner products, row-major: products[ai * N_B + bi]. */
export function dotMatrix(inst: OVInstance): number[] {
  const out: number[] = [];
  for (const u of inst.U) for (const v of inst.V) out.push(dot(u.bits, v.bits));
  return out;
}

/** Brute-force OV: count all orthogonal pairs, N_A · N_B inner products. */
export function countOrthogonalPairs(U: number[][], V: number[][]): number {
  let count = 0;
  for (const u of U) for (const v of V) if (dot(u, v) === 0) count++;
  return count;
}

/** Brute-force OV decision: the first orthogonal pair in row-major order, or null. */
export function findOrthogonalPair(U: number[][], V: number[][]): [number, number] | null {
  for (let i = 0; i < U.length; i++) for (let j = 0; j < V.length; j++) if (dot(U[i], V[j]) === 0) return [i, j];
  return null;
}

/** Convenience: decide SAT through the reduction, returning a satisfying assignment or null. */
export function solveViaOV(formula: Formula): Assignment | null {
  const inst = reduceToOV(formula);
  const pair = findOrthogonalPair(
    inst.U.map((h) => h.bits),
    inst.V.map((h) => h.bits)
  );
  if (!pair) return null;
  const a = combine(inst, pair[0], pair[1]);
  return isSatisfied(formula, a) ? a : null;
}
