/**
 * The four fundamental subspaces, for the "Rank and Null Space" lesson.
 *
 *  - Preset matrices of each shape and rank (`CRUSH_PRESETS_2`, `CRUSH_PRESETS_3`, `FOUR_PRESETS`,
 *    `SOLVE_PRESETS`); the tests check every declared rank exactly.
 *  - `subspacePicture(A)`: exact bases of the column space, row space, null space and left null space
 *    (from `fourSubspaces`, by row reduction in fractions), plus orthonormal versions of each for
 *    drawing (Gram–Schmidt on the exact bases), so a dimension shown on screen is never a rounding
 *    artefact.
 *  - `projectOnto`, `nearestInColumnSpace`, `splitInput`: the closest reachable output to b, and an
 *    input split into its row-space part and its null-space part (x = x_r + x_n, with A x = A x_r).
 *  - `rightSide`, `solutionSet`, `solutionPoint`: a right-hand side b built exactly from column-space
 *    and left-null-space coordinates; the whole solution set of A x = b as a particular solution plus
 *    the null space; one point of it.
 *  - `clipLineToBox`, `outputReach`: what the 3D pictures need to draw a line and to size a view.
 */
import { type Matrix, type Vec, dot, matVec, vAdd, vScale, vSub } from './dense';
import { gramSchmidt } from './decompositions';
import { F_ZERO, fAdd, fMul, type Fraction } from './fraction';
import { fourSubspaces, solveExact, toFractions, toVec, type FourSubspaces } from './elimination';

// ---------------------------------------------------------------------------------------------
// Presets

export interface RankPreset {
  id: string;
  label: string;
  /** The rank, as declared (the tests check it by exact row reduction). */
  rank: number;
  matrix: Matrix;
}

/** 2 × 2 matrices of rank 2, 1 and 0, for the plane version of "What gets crushed". */
export const CRUSH_PRESETS_2: RankPreset[] = [
  { id: 'r2', label: 'Rank 2', rank: 2, matrix: [[1.5, 0.5], [-0.5, 1]] },
  { id: 'r1', label: 'Rank 1', rank: 1, matrix: [[1, 2], [0.5, 1]] },
  { id: 'r0', label: 'Rank 0', rank: 0, matrix: [[0, 0], [0, 0]] },
];

/** 3 × 3 matrices of rank 3, 2, 1 and 0. Entries are small so A x stays in view for |xᵢ| ≤ 2. */
export const CRUSH_PRESETS_3: RankPreset[] = [
  { id: 'r3', label: 'Rank 3', rank: 3, matrix: [[1, 0.5, 0], [0, 1, 0.5], [0.5, 0, 1]] },
  // Third column = first + second, so (1, 1, −1) is crushed.
  { id: 'r2', label: 'Rank 2', rank: 2, matrix: [[1, 0, 1], [0, 1, 1], [1, 1, 2]] },
  // Every column is a multiple of (1, 0.5, 1): A = u vᵀ with v = (0.5, 1, −0.5).
  { id: 'r1', label: 'Rank 1', rank: 1, matrix: [[0.5, 1, -0.5], [0.25, 0.5, -0.25], [0.5, 1, -0.5]] },
  { id: 'r0', label: 'Rank 0', rank: 0, matrix: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] },
];

/** Wide and tall matrices for the four-subspaces picture. */
export const FOUR_PRESETS: RankPreset[] = [
  { id: 'w2', label: '2 × 3, rank 2', rank: 2, matrix: [[1, 0, 1], [0, 1, 1]] },
  { id: 'w1', label: '2 × 3, rank 1', rank: 1, matrix: [[1, 2, 1], [2, 4, 2]] },
  { id: 't2', label: '3 × 2, rank 2', rank: 2, matrix: [[1, 0], [1, 1], [0, 1]] },
  { id: 't1', label: '3 × 2, rank 1', rank: 1, matrix: [[1, -1], [2, -2], [1, -1]] },
];

/** Rank-deficient 3 × 3 matrices for "All the solutions". */
export const SOLVE_PRESETS: RankPreset[] = [
  // Third column = second − first: null space along (1, −1, 1).
  { id: 'a', label: 'Rank 2', rank: 2, matrix: [[1, 2, 1], [0, 1, 1], [1, 3, 2]] },
  // Third row = first − second: null space along (1, −1, −1).
  { id: 'b', label: 'Rank 2, another', rank: 2, matrix: [[1, 1, 0], [1, 0, 1], [0, 1, -1]] },
  // Every row a multiple of (1, 1, 1): the solutions form a plane.
  { id: 'c', label: 'Rank 1', rank: 1, matrix: [[1, 1, 1], [1, 1, 1], [0.5, 0.5, 0.5]] },
];

// ---------------------------------------------------------------------------------------------
// The four subspaces

export interface SubspacePicture {
  m: number;
  n: number;
  rank: number;
  /** n − rank: the dimension of the null space. */
  nullity: number;
  /** Exact bases (fractions), as row reduction gives them. */
  exact: FourSubspaces;
  /** Orthonormal bases of the same spaces, for drawing and projecting. */
  column: Vec[];
  row: Vec[];
  nullSpace: Vec[];
  leftNull: Vec[];
}

/** Gram–Schmidt on an exact basis: an orthonormal basis of the same subspace. */
function orthonormal(basis: Fraction[][]): Vec[] {
  return gramSchmidt(basis.map(toVec)).basis;
}

/** Exact and orthonormal bases of the four fundamental subspaces of A (entries rounded to 6 decimals). */
export function subspacePicture(a: Matrix): SubspacePicture {
  const m = a.length;
  const n = m === 0 ? 0 : a[0].length;
  const exact = fourSubspaces(toFractions(a));
  return {
    m,
    n,
    rank: exact.rank,
    nullity: n - exact.rank,
    exact,
    column: orthonormal(exact.column),
    row: orthonormal(exact.row),
    nullSpace: orthonormal(exact.nullSpace),
    leftNull: orthonormal(exact.leftNull),
  };
}

/** The orthogonal projection of v onto the span of an orthonormal basis (the zero vector for an empty basis). */
export function projectOnto(basis: readonly Vec[], v: Vec): Vec {
  let p: Vec = v.map(() => 0);
  for (const q of basis) p = vAdd(p, vScale(q, dot(v, q)));
  return p;
}

export interface Nearest {
  /** The point of the column space closest to b. */
  point: Vec;
  /** b − point: perpendicular to the column space (it lies in the left null space). */
  residual: Vec;
  distance: number;
}

/** The closest output A can reach to b: the projection of b onto the column space. */
export function nearestInColumnSpace(pic: SubspacePicture, b: Vec): Nearest {
  const point = projectOnto(pic.column, b);
  const residual = vSub(b, point);
  return { point, residual, distance: Math.hypot(...residual) };
}

/** An input split into its row-space part and its null-space part: x = rowPart + nullPart, rowPart ⊥ nullPart. */
export function splitInput(pic: SubspacePicture, x: Vec): { rowPart: Vec; nullPart: Vec } {
  const nullPart = projectOnto(pic.nullSpace, x);
  return { rowPart: vSub(x, nullPart), nullPart };
}

// ---------------------------------------------------------------------------------------------
// Solving A x = b

function combine(basis: Fraction[][], coefs: readonly Fraction[], length: number): Fraction[] {
  const out: Fraction[] = new Array(length).fill(F_ZERO);
  basis.forEach((v, k) => {
    const c = coefs[k] ?? F_ZERO;
    for (let i = 0; i < length; i++) out[i] = fAdd(out[i], fMul(c, v[i]));
  });
  return out;
}

/**
 * b = Σ colCoefsᵢ · (column-space basis vector i) + Σ leftCoefsⱼ · (left-null-space basis vector j),
 * exactly. Since the two spaces together fill ℝᵐ, every b can be written this way, and b is in the
 * column space exactly when every left coefficient is zero.
 */
export function rightSide(subspaces: FourSubspaces, m: number, colCoefs: readonly Fraction[], leftCoefs: readonly Fraction[]): Fraction[] {
  const a = combine(subspaces.column, colCoefs, m);
  const b = combine(subspaces.leftNull, leftCoefs, m);
  return a.map((x, i) => fAdd(x, b[i]));
}

export type SolutionSet =
  | { kind: 'none' }
  /** Every solution is particular + a combination of nullBasis (empty when the solution is unique). */
  | { kind: 'some'; particular: Fraction[]; nullBasis: Fraction[][] };

/** All solutions of A x = b, exactly: none, or one particular solution plus the null space. */
export function solutionSet(a: Matrix, b: readonly Fraction[]): SolutionSet {
  const s = solveExact(toFractions(a), b.slice());
  if (s.kind === 'none') return { kind: 'none' };
  if (s.kind === 'unique') return { kind: 'some', particular: s.solution, nullBasis: [] };
  return { kind: 'some', particular: s.particular, nullBasis: s.nullBasis };
}

/** The solution particular + Σ coefsₖ · nullBasisₖ (floating point, for drawing and animating). */
export function solutionPoint(particular: readonly Fraction[], nullBasis: readonly Fraction[][], coefs: readonly number[]): Vec {
  let x = toVec(particular.slice());
  nullBasis.forEach((v, k) => (x = vAdd(x, vScale(toVec(v.slice()), coefs[k] ?? 0))));
  return x;
}

/** A x in floating point; a size mismatch (which the demos never produce) gives NaNs, shown as "—". */
export function apply(a: Matrix, x: Vec): Vec {
  return matVec(a, x) ?? a.map(() => NaN);
}

/** A x − b in floating point (the demos show it to two decimals). */
export function residualOf(a: Matrix, x: Vec, b: Vec): Vec {
  return vSub(apply(a, x), b);
}

// ---------------------------------------------------------------------------------------------
// Drawing helpers

/**
 * The parameter range [t0, t1] for which p + t·d stays inside the cube |xᵢ| ≤ half, or null when the
 * line misses the cube or d is (nearly) zero.
 */
export function clipLineToBox(p: Vec, d: Vec, half: number): [number, number] | null {
  if (Math.hypot(...d) < 1e-12) return null;
  let t0 = -Infinity;
  let t1 = Infinity;
  for (let i = 0; i < p.length; i++) {
    if (Math.abs(d[i]) < 1e-12) {
      if (Math.abs(p[i]) > half) return null;
      continue;
    }
    let a = (-half - p[i]) / d[i];
    let b = (half - p[i]) / d[i];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
  }
  return t0 <= t1 ? [t0, t1] : null;
}

/** The largest |(A x)ᵢ| over inputs with every |xⱼ| ≤ half: half × the largest absolute row sum. */
export function outputReach(a: Matrix, half: number): number {
  let best = 0;
  for (const row of a) best = Math.max(best, row.reduce((s, x) => s + Math.abs(x), 0));
  return best * half;
}

/**
 * A power-of-two drawing scale (1, 1/2, 1/4, …, never below 1/64) that keeps `reach` within `room`,
 * so a picture rescales in clear steps instead of jittering as the reader drags.
 */
export function drawingScale(reach: number, room: number): number {
  let s = 1;
  if (!Number.isFinite(reach)) return 1 / 64;
  while (reach * s > room && s > 1 / 64) s /= 2;
  return s;
}
