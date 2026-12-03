/**
 * Least-squares fitting for the "Least Squares" lesson: straight lines through points, polynomial fits
 * of degree 0 … 10, three ways of solving the same problem (the pseudoinverse, QR, and the normal
 * equations AᵀAx = Aᵀb), R², a train / test split, and the condition numbers that explain why QR
 * beats the normal equations and why x should be centred and scaled before it is raised to powers.
 */
import {
  cols,
  dot,
  matVec,
  rows,
  solve,
  transpose,
  matMul,
  type Matrix,
  type Vec,
} from './dense';
import { conditionNumber, leastSquares, numericalRank, qr } from './decompositions';

/** The largest polynomial degree the demos offer. */
export const MAX_DEGREE = 10;

// ---------------------------------------------------------------------------------------------
// Design matrices

/** The design matrix of a polynomial fit: columns 1, x, x², …, x^degree. */
export function polyDesign(x: readonly number[], degree: number): Matrix {
  return x.map((t) => {
    const row: number[] = [];
    let p = 1;
    for (let k = 0; k <= degree; k++) {
      row.push(p);
      p *= t;
    }
    return row;
  });
}

/** An affine change of variable u = (x − centre) / half that maps an interval onto [−1, 1]. */
export interface Scaling {
  centre: number;
  half: number;
}

/** The scaling that sends the smallest x to −1 and the largest to 1 (half = 1 if all x are equal). */
export function scalingFor(x: readonly number[]): Scaling {
  if (x.length === 0) return { centre: 0, half: 1 };
  const lo = Math.min(...x);
  const hi = Math.max(...x);
  const half = (hi - lo) / 2;
  return { centre: (hi + lo) / 2, half: half > 0 ? half : 1 };
}

/** The identity change of variable (raw x). */
export const RAW: Scaling = { centre: 0, half: 1 };

export const scaleValue = (x: number, s: Scaling) => (x - s.centre) / s.half;

/** AᵀA, the matrix of the normal equations. */
export function normalMatrix(a: Matrix): Matrix {
  return matMul(transpose(a), a) as Matrix;
}

// ---------------------------------------------------------------------------------------------
// Three solvers for min |Ax − b|

/** Solve the normal equations AᵀA x = Aᵀb by LU, or null when AᵀA is singular to working precision. */
export function solveNormalEquations(a: Matrix, b: Vec): Vec | null {
  if (rows(a) === 0 || rows(a) !== b.length) return null;
  const x = solve(normalMatrix(a), matVec(transpose(a), b) as Vec, 1e-13);
  return x && x.every(Number.isFinite) ? x : null;
}

/**
 * Least squares by Householder QR: A = QR, then back-substitute R₁x = (Qᵀb)₁ using the top n rows.
 * Never forms AᵀA. Null when A has (numerically) dependent columns or fewer rows than columns.
 */
export function solveByQR(a: Matrix, b: Vec): Vec | null {
  const m = rows(a);
  const n = cols(a);
  if (m < n || n === 0 || b.length !== m) return null;
  const { Q, R } = qr(a);
  const qtb = matVec(transpose(Q), b) as Vec;
  const big = Math.max(...R.slice(0, n).map((r, i) => Math.abs(r[i])), 1e-300);
  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    if (Math.abs(R[i][i]) <= 1e-13 * big) return null;
    let s = qtb[i];
    for (let j = i + 1; j < n; j++) s -= R[i][j] * x[j];
    x[i] = s / R[i][i];
  }
  return x.every(Number.isFinite) ? x : null;
}

export type Method = 'pseudoinverse' | 'qr' | 'normal';

/** Minimise |Ax − b| by the chosen method (the pseudoinverse always answers; the others may give null). */
export function solveLeastSquares(a: Matrix, b: Vec, method: Method): Vec | null {
  if (method === 'qr') return solveByQR(a, b);
  if (method === 'normal') return solveNormalEquations(a, b);
  if (rows(a) === 0 || rows(a) !== b.length) return null;
  return leastSquares(a, b).x;
}

// ---------------------------------------------------------------------------------------------
// Measuring a fit

/** The sum of squared differences between y and the fitted values. */
export function sumSquares(y: readonly number[], fitted: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < y.length; i++) s += (y[i] - fitted[i]) ** 2;
  return s;
}

/**
 * R² = 1 − SSE / SST, the share of the spread of y about its mean that the fit accounts for. Null when
 * there is no spread to account for (fewer than two values, or all equal).
 */
export function rSquared(y: readonly number[], fitted: readonly number[]): number | null {
  if (y.length < 2) return null;
  const mean = y.reduce((s, t) => s + t, 0) / y.length;
  const sst = y.reduce((s, t) => s + (t - mean) ** 2, 0);
  if (sst <= 1e-12 * Math.max(1, mean * mean) * y.length) return null;
  return 1 - sumSquares(y, fitted) / sst;
}

/** Evaluate c₀ + c₁t + … + c_d t^d by Horner's rule. */
export function evalPoly(coeffs: readonly number[], t: number): number {
  let s = 0;
  for (let k = coeffs.length - 1; k >= 0; k--) s = s * t + coeffs[k];
  return s;
}

// ---------------------------------------------------------------------------------------------
// Straight lines

export interface Line {
  intercept: number;
  slope: number;
}

/** The line through two points, or null when they share an x (a vertical line has no slope). */
export function lineThrough(p: { x: number; y: number }, q: { x: number; y: number }): Line | null {
  const dx = q.x - p.x;
  if (Math.abs(dx) < 1e-9) return null;
  const slope = (q.y - p.y) / dx;
  return { intercept: p.y - slope * p.x, slope };
}

/** Vertical residuals yᵢ − (c + m xᵢ) of a line, and their sum of squares. */
export function lineErrors(x: readonly number[], y: readonly number[], line: Line): { residuals: number[]; sse: number } {
  const residuals = x.map((t, i) => y[i] - (line.intercept + line.slope * t));
  return { residuals, sse: residuals.reduce((s, r) => s + r * r, 0) };
}

export interface LineFit extends Line {
  fitted: number[];
  residuals: number[];
  sse: number;
  /** Null when y has no spread. */
  r2: number | null;
  /**
   * False when every x is the same: the columns 1 and x of A are parallel, many lines tie, and the one
   * returned is the horizontal line through the mean of the y’s.
   */
  unique: boolean;
}

/** The least-squares line y = c + m x through the points, or null with no points. */
export function fitLine(x: readonly number[], y: readonly number[]): LineFit | null {
  if (x.length === 0 || x.length !== y.length) return null;
  // Fit y = c′ + m(x − x̄) and convert back: centring keeps the two columns far from parallel even
  // when every x is large (years, say), so no accuracy is lost.
  const mean = x.reduce((s, t) => s + t, 0) / x.length;
  const a = polyDesign(
    x.map((t) => t - mean),
    1,
  );
  const ls = leastSquares(a, y.slice());
  return {
    intercept: ls.x[0] - ls.x[1] * mean,
    slope: ls.x[1],
    fitted: ls.fitted,
    residuals: ls.residual,
    sse: ls.sse,
    r2: rSquared(y, ls.fitted),
    unique: numericalRank(a, 1e-9) === 2,
  };
}

// ---------------------------------------------------------------------------------------------
// Three points and a line, seen in ℝ³ (lesson demo 2)

export interface ThreePointPicture {
  /** The columns of A = [1 x]: (1, 1, 1) and (x₁, x₂, x₃). */
  ones: Vec;
  xs: Vec;
  b: Vec;
  /** The projection of b onto the column space, b̂ = A x̂. */
  bHat: Vec;
  /** e = b − b̂. */
  e: Vec;
  /** x̂ = (c, m). */
  coeffs: Vec;
  /** Aᵀe: both entries are zero for the least-squares fit. */
  ate: Vec;
  /** 2 when the column space is a plane, 1 when every x is the same (a line). */
  rank: number;
}

export function threePointPicture(xs: readonly number[], ys: readonly number[]): ThreePointPicture {
  const a = polyDesign(xs, 1);
  const ls = leastSquares(a, ys.slice());
  return {
    ones: [1, 1, 1],
    xs: xs.slice(),
    b: ys.slice(),
    bHat: ls.fitted,
    e: ls.residual,
    coeffs: ls.x,
    ate: matVec(transpose(a), ls.residual) as Vec,
    rank: numericalRank(a, 1e-9),
  };
}

// ---------------------------------------------------------------------------------------------
// Polynomial fits with a train / test split (lesson demo 3)

export interface PolyFit {
  degree: number;
  /** x is replaced by u = (x − centre) / half before it is raised to powers. */
  scaling: Scaling;
  /** Coefficients in u, lowest power first. */
  coeffs: Vec;
  /** The fitted value at x. */
  predict: (x: number) => number;
  trainCount: number;
  testCount: number;
  /** Root-mean-square error on the years fitted, and on the years after the cut-off (null if none). */
  trainRmse: number;
  testRmse: number | null;
  /** R² on the training years (null when they have no spread). */
  r2: number | null;
}

/**
 * Fit a polynomial of the given degree by QR to the points with x ≤ cutoff, on x centred and scaled
 * so the training x run from −1 to 1, and score it on the points after the cut-off. Null when there
 * are too few training points to determine the coefficients.
 */
export function polyFitSplit(x: readonly number[], y: readonly number[], degree: number, cutoff: number): PolyFit | null {
  const trainIdx: number[] = [];
  const testIdx: number[] = [];
  x.forEach((t, i) => (t <= cutoff ? trainIdx : testIdx).push(i));
  if (trainIdx.length < degree + 1 || degree < 0) return null;
  const tx = trainIdx.map((i) => x[i]);
  const ty = trainIdx.map((i) => y[i]);
  const scaling = scalingFor(tx);
  const a = polyDesign(tx.map((t) => scaleValue(t, scaling)), degree);
  const coeffs = solveByQR(a, ty);
  if (!coeffs) return null;
  const predict = (t: number) => evalPoly(coeffs, scaleValue(t, scaling));
  const trainFitted = tx.map(predict);
  const rmse = (idx: number[]) => Math.sqrt(idx.reduce((s, i) => s + (y[i] - predict(x[i])) ** 2, 0) / idx.length);
  return {
    degree,
    scaling,
    coeffs,
    predict,
    trainCount: trainIdx.length,
    testCount: testIdx.length,
    trainRmse: Math.sqrt(sumSquares(ty, trainFitted) / ty.length),
    testRmse: testIdx.length > 0 ? rmse(testIdx) : null,
    r2: rSquared(ty, trainFitted),
  };
}

/**
 * Beyond about 1/ε ≈ 4.5 × 10¹⁵ (ε the double-precision unit roundoff, 2⁻⁵³ … 2⁻⁵² depending on the
 * convention) a computed condition number is itself mostly rounding error: the matrix is singular to
 * working precision. The demos show such values as "≥ 10¹⁶".
 */
export const CONDITION_CEILING = 1e16;

export interface Conditioning {
  degree: number;
  /** cond(A) and cond(AᵀA) for raw x and for x centred and scaled onto [−1, 1]; may be Infinity. */
  rawA: number;
  rawNormal: number;
  scaledA: number;
  scaledNormal: number;
}

/** Condition numbers of the polynomial design matrix and its normal matrix, for degrees 0 … maxDegree. */
export function conditioningTable(x: readonly number[], maxDegree = MAX_DEGREE): Conditioning[] {
  const s = scalingFor(x);
  const u = x.map((t) => scaleValue(t, s));
  const out: Conditioning[] = [];
  for (let d = 0; d <= maxDegree; d++) {
    const raw = polyDesign(x, d);
    const scaled = polyDesign(u, d);
    out.push({
      degree: d,
      rawA: conditionNumber(raw),
      rawNormal: conditionNumber(normalMatrix(raw)),
      scaledA: conditionNumber(scaled),
      scaledNormal: conditionNumber(normalMatrix(scaled)),
    });
  }
  return out;
}

/**
 * The same polynomial fitted three ways, for comparing accuracy: the sum of squared errors left by
 * each method (null when the method gives up), with A built on raw or on scaled x.
 */
export function compareMethods(
  x: readonly number[],
  y: readonly number[],
  degree: number,
  scaling: Scaling,
): Record<Method, number | null> {
  const a = polyDesign(x.map((t) => scaleValue(t, scaling)), degree);
  const result = {} as Record<Method, number | null>;
  for (const method of ['pseudoinverse', 'qr', 'normal'] as const) {
    const c = solveLeastSquares(a, y.slice(), method);
    if (!c) {
      result[method] = null;
      continue;
    }
    const fitted = matVec(a, c) as Vec;
    const s = sumSquares(y, fitted);
    result[method] = Number.isFinite(s) ? s : null;
  }
  return result;
}

/** The largest |aⱼ · r| over the columns of A, scaled by |aⱼ||r|: zero when r ⊥ every column. */
export function residualAngleCheck(a: Matrix, r: Vec): number {
  const rn = Math.sqrt(dot(r, r));
  if (rn === 0) return 0;
  return Math.max(
    0,
    ...transpose(a).map((c) => {
      const cn = Math.sqrt(dot(c, c));
      return cn === 0 ? 0 : Math.abs(dot(c, r)) / (cn * rn);
    }),
  );
}
