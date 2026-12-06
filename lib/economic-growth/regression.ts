/**
 * Least squares for the growth regressions: ordinary least squares with any
 * number of regressors (an intercept is always included), conventional
 * standard errors, R², and two-stage least squares for one endogenous
 * regressor with one instrument.
 */

export interface OlsFit {
  /** Intercept first, then one coefficient per regressor. */
  coef: number[];
  se: number[];
  r2: number;
  n: number;
  residuals: number[];
  fitted: number[];
}

/** Solve the symmetric positive-definite system A x = b by Gaussian elimination with pivoting. */
function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

function invert(A: number[][]): number[][] | null {
  const n = A.length;
  const cols: number[][] = [];
  for (let j = 0; j < n; j++) {
    const e = Array.from({ length: n }, (_, i) => (i === j ? 1 : 0));
    const x = solve(A, e);
    if (!x) return null;
    cols.push(x);
  }
  return A.map((_, i) => cols.map((c) => c[i]));
}

/**
 * Regress y on the columns of `xs` (each an array the same length as y) plus
 * an intercept. Returns null when there are too few observations or the
 * regressors are collinear.
 */
export function ols(y: readonly number[], xs: readonly (readonly number[])[]): OlsFit | null {
  const n = y.length;
  const k = xs.length + 1;
  if (n <= k) return null;
  const row = (i: number) => [1, ...xs.map((x) => x[i])];
  const XtX = Array.from({ length: k }, () => new Array(k).fill(0));
  const Xty = new Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    const r = row(i);
    for (let a = 0; a < k; a++) {
      Xty[a] += r[a] * y[i];
      for (let b = 0; b < k; b++) XtX[a][b] += r[a] * r[b];
    }
  }
  const inv = invert(XtX);
  if (!inv) return null;
  const coef = inv.map((r) => r.reduce((s, v, j) => s + v * Xty[j], 0));
  const fitted = Array.from({ length: n }, (_, i) => row(i).reduce((s, v, j) => s + v * coef[j], 0));
  const residuals = y.map((v, i) => v - fitted[i]);
  const sse = residuals.reduce((s, e) => s + e * e, 0);
  const mean = y.reduce((s, v) => s + v, 0) / n;
  const sst = y.reduce((s, v) => s + (v - mean) ** 2, 0);
  const sigma2 = sse / (n - k);
  const se = inv.map((r, j) => Math.sqrt(Math.max(0, r[j] * sigma2)));
  return { coef, se, r2: sst > 0 ? 1 - sse / sst : 0, n, residuals, fitted };
}

export interface IvFit {
  /** Second stage: intercept, then the coefficient on the endogenous regressor, then controls. */
  coef: number[];
  se: number[];
  /** First stage: intercept, instrument, then controls. */
  firstStage: OlsFit;
  /** F statistic for the excluded instrument in the first stage (t²). */
  firstStageF: number;
  n: number;
}

/**
 * Two-stage least squares: y on x, instrumenting x with z, with optional
 * exogenous controls. Standard errors use the structural residuals
 * y − Xβ (not the second-stage residuals), as Stata's ivreg does.
 */
export function iv(
  y: readonly number[],
  x: readonly number[],
  z: readonly number[],
  controls: readonly (readonly number[])[] = [],
): IvFit | null {
  const first = ols(x, [z, ...controls]);
  if (!first) return null;
  const xhat = first.fitted;
  const second = ols(y, [xhat, ...controls]);
  if (!second) return null;
  const n = y.length;
  const k = 2 + controls.length;
  // structural residuals use the actual x
  const resid = y.map((v, i) => v - second.coef[0] - second.coef[1] * x[i] - controls.reduce((s, c, j) => s + second.coef[2 + j] * c[i], 0));
  const sigma2 = resid.reduce((s, e) => s + e * e, 0) / (n - k);
  const secondSse = second.residuals.reduce((s, e) => s + e * e, 0) / (n - k);
  const scale = Math.sqrt(sigma2 / secondSse);
  const se = second.se.map((s) => s * scale);
  const t = first.coef[1] / first.se[1];
  return { coef: second.coef, se, firstStage: first, firstStageF: t * t, n };
}

/** Pearson correlation; 0 when either variable is constant. */
export function correlation(xs: readonly number[], ys: readonly number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
}

/**
 * Frisch–Waugh–Lovell: the residuals of x and of y after regressing each on
 * the controls. Plotting one against the other shows the partial relationship,
 * and the slope through them equals x's coefficient in the full regression.
 */
export function partialOut(
  x: readonly number[],
  y: readonly number[],
  controls: readonly (readonly number[])[],
): { x: number[]; y: number[] } | null {
  if (controls.length === 0) {
    const mx = x.reduce((s, v) => s + v, 0) / x.length;
    const my = y.reduce((s, v) => s + v, 0) / y.length;
    return { x: x.map((v) => v - mx), y: y.map((v) => v - my) };
  }
  const fx = ols(x, controls);
  const fy = ols(y, controls);
  // returning the raw values here would plot them as if they were residuals
  if (!fx || !fy) return null;
  return { x: fx.residuals, y: fy.residuals };
}
