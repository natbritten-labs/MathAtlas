/**
 * Models and overfitting: least squares with several predictors, polynomial
 * fits of any degree, training error against test error, cross-validation,
 * the criteria that try to choose a model (adjusted R², AIC, BIC), stepwise
 * selection, and logistic regression.
 *
 * Everything is solved by Householder QR on the design matrix, never by
 * forming XᵀX, and polynomials are fitted in the Chebyshev basis: the raw
 * powers 1, x, x², …, x¹⁵ are so nearly parallel as columns that a
 * degree-15 fit in them loses most of its digits.
 */

import { mean, quantile, twoSidedT, twoSidedZ } from './describe';
import { chiSquaredCdf, tQuantile } from './distributions';
import { normal, randInt, shuffle, uniform, type Rng } from './random';

type Column = ArrayLike<number>;

// ---------------------------------------------------------------------------
// Least squares by Householder QR
// ---------------------------------------------------------------------------

interface Solution {
  coefficients: number[];
  /** Number of columns that were not (numerically) combinations of earlier ones. */
  rank: number;
  /** Diagonal of (XᵀX)⁻¹, or null when the columns are linearly dependent. */
  inverseDiagonal: number[] | null;
}

/**
 * Minimise |y − Xb|² where X has the given columns. A column that is a
 * combination of earlier ones gets coefficient 0, so the answer is still a
 * least-squares solution when the columns are dependent.
 */
function solve(columns: readonly Column[], y: Column): Solution {
  const n = y.length;
  const p = columns.length;
  if (p > n) throw new Error('more coefficients than observations');
  const a = columns.map((c) => Float64Array.from(c));
  const b = Float64Array.from(y);
  const pivot = new Array<number>(p).fill(-1);
  let r = 0;
  for (let j = 0; j < p && r < n; j++) {
    const col = a[j];
    let whole = 0;
    let below = 0;
    for (let i = 0; i < n; i++) {
      whole += col[i] * col[i];
      if (i >= r) below += col[i] * col[i];
    }
    const norm = Math.sqrt(below);
    if (norm === 0 || norm <= 1e-10 * Math.sqrt(whole)) continue;
    const alpha = col[r] > 0 ? -norm : norm;
    const v0 = col[r] - alpha;
    const vtv = v0 * v0 + below - col[r] * col[r];
    const reflect = (x: Float64Array) => {
      let dot = v0 * x[r];
      for (let i = r + 1; i < n; i++) dot += col[i] * x[i];
      const f = (2 * dot) / vtv;
      x[r] -= f * v0;
      for (let i = r + 1; i < n; i++) x[i] -= f * col[i];
    };
    for (let k = j + 1; k < p; k++) reflect(a[k]);
    reflect(b);
    col[r] = alpha;
    for (let i = r + 1; i < n; i++) col[i] = 0;
    pivot[j] = r;
    r++;
  }
  const coefficients = new Array<number>(p).fill(0);
  for (let j = p - 1; j >= 0; j--) {
    const row = pivot[j];
    if (row < 0) continue;
    let s = b[row];
    for (let k = j + 1; k < p; k++) s -= a[k][row] * coefficients[k];
    coefficients[j] = s / a[j][row];
  }
  let inverseDiagonal: number[] | null = null;
  if (r === p) {
    // (XᵀX)⁻¹ = R⁻¹R⁻ᵀ. Solve R·u = e_k for each k; row j of R⁻¹ is (u_j for k = j … p − 1).
    inverseDiagonal = new Array<number>(p).fill(0);
    const u = new Float64Array(p);
    for (let k = 0; k < p; k++) {
      for (let j = k; j >= 0; j--) {
        let s = j === k ? 1 : 0;
        for (let m = j + 1; m <= k; m++) s -= a[m][j] * u[m];
        u[j] = s / a[j][j];
        inverseDiagonal[j] += u[j] * u[j];
      }
    }
  }
  return { coefficients, rank: r, inverseDiagonal };
}

function ones(n: number): Float64Array {
  return new Float64Array(n).fill(1);
}

// ---------------------------------------------------------------------------
// Regression with several predictors
// ---------------------------------------------------------------------------

export interface RegressionFit {
  n: number;
  /** Number of coefficients, counting the intercept. */
  parameters: number;
  /** Residual degrees of freedom, n − parameters. */
  df: number;
  /** Intercept first, then one coefficient per predictor. */
  coefficients: number[];
  /** Standard error, t statistic, two-sided p-value and 95% interval of each coefficient (NaN when df = 0). */
  standardErrors: number[];
  t: number[];
  p: number[];
  intervals: [number, number][];
  residuals: number[];
  rss: number;
  tss: number;
  rSquared: number;
  /** 1 − (RSS/df)/(TSS/(n − 1)); NaN when no degrees of freedom are left. */
  adjustedRSquared: number;
  /** Residual standard error, √(RSS/df). */
  sigma: number;
  /** Gaussian log-likelihood at the least-squares fit, with σ² = RSS/n. */
  logLik: number;
  /** 2k − 2 ln L and k ln n − 2 ln L, where k counts the coefficients and the error variance. */
  aic: number;
  bic: number;
}

/** Least squares of y on an intercept and the given predictor columns. */
export function fitRegression(predictors: readonly Column[], y: Column): RegressionFit {
  const n = y.length;
  const columns = [ones(n), ...predictors];
  const parameters = columns.length;
  const { coefficients, rank, inverseDiagonal } = solve(columns, y);
  const df = n - parameters;
  const saturated = rank >= n;
  const my = mean(y);
  const residuals = new Array<number>(n);
  let rss = 0;
  let tss = 0;
  for (let i = 0; i < n; i++) {
    let fitted = 0;
    for (let j = 0; j < parameters; j++) fitted += coefficients[j] * columns[j][i];
    residuals[i] = saturated ? 0 : y[i] - fitted;
    rss += residuals[i] * residuals[i];
    tss += (y[i] - my) ** 2;
  }
  const sigma = df > 0 ? Math.sqrt(rss / df) : NaN;
  const usable = df > 0 && inverseDiagonal !== null;
  const tCrit = usable ? tQuantile(0.975, df) : NaN;
  const standardErrors = coefficients.map((_, j) => (usable ? sigma * Math.sqrt(inverseDiagonal[j]) : NaN));
  const t = coefficients.map((c, j) => c / standardErrors[j]);
  const logLik = rss > 0 ? (-n / 2) * (Math.log(2 * Math.PI) + Math.log(rss / n) + 1) : Infinity;
  const k = parameters + 1;
  return {
    n,
    parameters,
    df,
    coefficients,
    standardErrors,
    t,
    p: t.map((v) => (usable ? twoSidedT(v, df) : NaN)),
    intervals: coefficients.map((c, j) => [c - tCrit * standardErrors[j], c + tCrit * standardErrors[j]]),
    residuals,
    rss,
    tss,
    rSquared: 1 - rss / tss,
    adjustedRSquared: df > 0 ? 1 - rss / df / (tss / (n - 1)) : NaN,
    sigma,
    logLik,
    aic: 2 * k - 2 * logLik,
    bic: k * Math.log(n) - 2 * logLik,
  };
}

/** Mean squared prediction error of a fitted regression on other data with the same predictors. */
export function predictionMse(fit: RegressionFit, predictors: readonly Column[], y: Column): number {
  let total = 0;
  for (let i = 0; i < y.length; i++) {
    let fitted = fit.coefficients[0];
    for (let j = 0; j < predictors.length; j++) fitted += fit.coefficients[j + 1] * predictors[j][i];
    total += (y[i] - fitted) ** 2;
  }
  return total / y.length;
}

// ---------------------------------------------------------------------------
// Polynomials of any degree
// ---------------------------------------------------------------------------

export type Domain = readonly [number, number];

/** The Chebyshev polynomials T₀ … T_degree at x, with the domain rescaled to [−1, 1]. */
function chebyshev(x: number, degree: number, [lo, hi]: Domain): number[] {
  const u = (2 * x - lo - hi) / (hi - lo);
  const out = new Array<number>(degree + 1);
  out[0] = 1;
  if (degree >= 1) out[1] = u;
  for (let k = 2; k <= degree; k++) out[k] = 2 * u * out[k - 1] - out[k - 2];
  return out;
}

export interface PolynomialFit {
  /** The degree fitted: the degree asked for, or n − 1 if that is smaller. */
  degree: number;
  /** Coefficients of T₀ … T_degree. */
  coefficients: number[];
  domain: Domain;
}

/**
 * The least-squares polynomial of the given degree. A polynomial of degree
 * n − 1 already passes through n points, so higher degrees are capped there.
 */
export function fitPolynomial(xs: Column, ys: Column, degree: number, domain: Domain): PolynomialFit {
  const n = xs.length;
  const d = Math.max(0, Math.min(degree, n - 1));
  const columns = Array.from({ length: d + 1 }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    const row = chebyshev(xs[i], d, domain);
    for (let k = 0; k <= d; k++) columns[k][i] = row[k];
  }
  return { degree: d, coefficients: solve(columns, ys).coefficients, domain };
}

export function predictPolynomial(fit: PolynomialFit, x: number): number {
  const row = chebyshev(x, fit.degree, fit.domain);
  let s = 0;
  for (let k = 0; k <= fit.degree; k++) s += fit.coefficients[k] * row[k];
  return s;
}

/** Mean squared error of a polynomial on a set of points. */
export function polynomialMse(fit: PolynomialFit, xs: Column, ys: Column): number {
  let total = 0;
  for (let i = 0; i < xs.length; i++) total += (ys[i] - predictPolynomial(fit, xs[i])) ** 2;
  return total / xs.length;
}

export interface Points {
  xs: number[];
  ys: number[];
}

/** Training and test mean squared error of the polynomial fits of degree 0 … maxDegree. */
export function errorsByDegree(train: Points, test: Points, maxDegree: number, domain: Domain) {
  const training: number[] = [];
  const testing: number[] = [];
  for (let d = 0; d <= maxDegree; d++) {
    const fit = fitPolynomial(train.xs, train.ys, d, domain);
    training.push(polynomialMse(fit, train.xs, train.ys));
    testing.push(polynomialMse(fit, test.xs, test.ys));
  }
  return { training, testing };
}

/** A random split of n observations into k folds of nearly equal size: the fold (0 … k − 1) of each. */
export function foldLabels(n: number, k: number, rng: Rng): number[] {
  return shuffle(rng, Array.from({ length: n }, (_, i) => i % k));
}

export interface PolynomialCv {
  /** Mean squared error over all held-out predictions. */
  mse: number;
  /** Mean squared error within each fold when it was the one held out. */
  foldMse: number[];
  /** Each point's residual from the fit that did not see it. */
  heldOutResiduals: number[];
  /** The fit made with each fold held out. */
  fits: PolynomialFit[];
}

/** k-fold cross-validation of a polynomial of one degree: fit without each fold, predict that fold. */
export function crossValidatePolynomial(
  xs: Column,
  ys: Column,
  degree: number,
  labels: readonly number[],
  domain: Domain,
): PolynomialCv {
  const k = Math.max(...labels) + 1;
  const heldOutResiduals = new Array<number>(xs.length).fill(0);
  const foldMse: number[] = [];
  const fits: PolynomialFit[] = [];
  let total = 0;
  for (let fold = 0; fold < k; fold++) {
    const tx: number[] = [];
    const ty: number[] = [];
    for (let i = 0; i < xs.length; i++) {
      if (labels[i] !== fold) {
        tx.push(xs[i]);
        ty.push(ys[i]);
      }
    }
    const fit = fitPolynomial(tx, ty, degree, domain);
    fits.push(fit);
    let sum = 0;
    let count = 0;
    for (let i = 0; i < xs.length; i++) {
      if (labels[i] !== fold) continue;
      heldOutResiduals[i] = ys[i] - predictPolynomial(fit, xs[i]);
      sum += heldOutResiduals[i] ** 2;
      count++;
    }
    foldMse.push(count ? sum / count : NaN);
    total += sum;
  }
  return { mse: total / xs.length, foldMse, heldOutResiduals, fits };
}

/** The cross-validated error of each degree 0 … maxDegree, on the same folds. */
export function cvByDegree(xs: Column, ys: Column, maxDegree: number, labels: readonly number[], domain: Domain): number[] {
  return Array.from({ length: maxDegree + 1 }, (_, d) => crossValidatePolynomial(xs, ys, d, labels, domain).mse);
}

/** Index of the smallest finite value. */
export function argMin(values: readonly number[]): number {
  let best = -1;
  for (let i = 0; i < values.length; i++) {
    if (Number.isFinite(values[i]) && (best < 0 || values[i] < values[best])) best = i;
  }
  return best;
}

export type TruthId = 'sine' | 'line' | 'step';

/** The hidden curves of the first demo, on 0 ≤ x ≤ 1. */
export const TRUTHS: Record<TruthId, { label: string; f: (x: number) => number }> = {
  sine: { label: 'Gentle sine', f: (x) => Math.sin(2 * Math.PI * x) },
  line: { label: 'Straight line', f: (x) => 1.6 * x - 0.8 },
  step: { label: 'Step-like', f: (x) => 0.8 * Math.tanh(14 * (x - 0.5)) },
};

/** n points at uniformly random x in [0, 1], on the curve plus normal noise. */
export function sampleCurve(rng: Rng, f: (x: number) => number, n: number, noise: number): Points {
  const xs = Array.from({ length: n }, () => uniform(rng, 0, 1));
  return { xs, ys: addNoise(rng, f, xs, noise) };
}

/** Fresh noisy responses at the same x values: another dataset from the same world. */
export function addNoise(rng: Rng, f: (x: number) => number, xs: readonly number[], noise: number): number[] {
  return xs.map((x) => normal(rng, f(x), noise));
}

// ---------------------------------------------------------------------------
// Real predictors among junk
// ---------------------------------------------------------------------------

export interface JunkWorld {
  /** Observed response and predictor columns; the first `effects.length` columns are the real ones. */
  y: number[];
  columns: number[][];
  /** True coefficient of every column: the effects, then zeros. */
  truth: number[];
  intercept: number;
  sigma: number;
  /** A large fresh sample from the same world, to judge predictions on. */
  freshY: number[];
  freshColumns: number[][];
}

/**
 * A simulated world: y = intercept + Σ effect·x + noise, where every column
 * (real or junk) is independent standard normal and the junk columns have no
 * effect whatever. Pass no effects for a world in which nothing is real.
 */
export function makeJunkWorld(
  rng: Rng,
  { n = 40, effects = [1, 0.6], junk = 37, sigma = 1, intercept = 0, fresh = 2000 }: {
    n?: number;
    effects?: readonly number[];
    junk?: number;
    sigma?: number;
    intercept?: number;
    fresh?: number;
  } = {},
): JunkWorld {
  const truth = [...effects, ...new Array<number>(junk).fill(0)];
  const draw = (size: number) => {
    const columns = truth.map(() => Array.from({ length: size }, () => normal(rng)));
    const y = Array.from({ length: size }, (_, i) => {
      let m = intercept;
      for (let j = 0; j < effects.length; j++) m += effects[j] * columns[j][i];
      return normal(rng, m, sigma);
    });
    return { columns, y };
  };
  const seen = draw(n);
  const unseen = draw(fresh);
  return { y: seen.y, columns: seen.columns, truth, intercept, sigma, freshY: unseen.y, freshColumns: unseen.columns };
}

export interface StepwiseStep {
  /** Index of the column added at this step. */
  column: number;
  /** Two-sided p-value of its coefficient in the model at the moment it entered. */
  p: number;
  /** R² of the model after it entered. */
  rSquared: number;
}

/**
 * The forward stepwise path: starting from the intercept alone, repeatedly
 * add the candidate whose coefficient has the smallest p-value (equivalently,
 * the one that lowers the residual sum of squares most), for `steps` steps.
 */
export function stepwisePath(columns: readonly Column[], y: Column, steps: number): StepwiseStep[] {
  const n = y.length;
  const centre = (c: Column) => {
    const m = mean(c);
    return Float64Array.from(c, (v) => v - m);
  };
  const dot = (u: Float64Array, v: Float64Array) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += u[i] * v[i];
    return s;
  };
  // Keep the response and every candidate as residuals from the current model.
  const r = centre(y);
  const z = columns.map(centre);
  const scale = z.map((c) => dot(c, c));
  const tss = dot(r, r);
  let rss = tss;
  const used = new Set<number>();
  const path: StepwiseStep[] = [];
  const limit = Math.min(steps, columns.length, n - 2);
  for (let s = 0; s < limit; s++) {
    let best = -1;
    let bestDrop = -1;
    for (let j = 0; j < z.length; j++) {
      if (used.has(j)) continue;
      const zz = dot(z[j], z[j]);
      if (zz <= 1e-10 * scale[j]) continue;
      const drop = dot(z[j], r) ** 2 / zz;
      if (drop > bestDrop) {
        bestDrop = drop;
        best = j;
      }
    }
    if (best < 0) break;
    const zb = z[best];
    const zz = dot(zb, zb);
    const beta = dot(zb, r) / zz;
    for (let i = 0; i < n; i++) r[i] -= beta * zb[i];
    for (let j = 0; j < z.length; j++) {
      if (j === best || used.has(j)) continue;
      const g = dot(z[j], zb) / zz;
      for (let i = 0; i < n; i++) z[j][i] -= g * zb[i];
    }
    used.add(best);
    rss = Math.max(0, rss - bestDrop);
    const df = n - (s + 2);
    const t = Math.sqrt((df * bestDrop) / rss);
    path.push({ column: best, p: twoSidedT(t, df), rSquared: 1 - rss / tss });
  }
  return path;
}

/**
 * Forward stepwise selection by p-value: follow the stepwise path for as long
 * as the entering predictor has p below `alpha`.
 */
export function forwardStepwise(columns: readonly Column[], y: Column, alpha = 0.05, maxSteps = 12): StepwiseStep[] {
  const path = stepwisePath(columns, y, maxSteps);
  const stop = path.findIndex((s) => !(s.p < alpha));
  return stop < 0 ? path : path.slice(0, stop);
}

export interface StepwiseCv {
  /** Cross-validated mean squared error of "search, then keep the first s predictors", for s = 0 … maxSize. */
  mse: number[];
  /** The size with the smallest cross-validated error. */
  bestSize: number;
}

/**
 * Judge the stepwise search by cross-validation. The whole search is repeated
 * inside every fold, on the training part only, and each model size is scored
 * on the held-out part. Scoring a model on data that helped to choose its
 * predictors would not be a test.
 */
export function crossValidateStepwise(
  columns: readonly Column[],
  y: Column,
  labels: readonly number[],
  maxSize = 6,
): StepwiseCv {
  const n = y.length;
  const k = Math.max(...labels) + 1;
  const total = new Array<number>(maxSize + 1).fill(0);
  for (let fold = 0; fold < k; fold++) {
    const inside: number[] = [];
    const outside: number[] = [];
    for (let i = 0; i < n; i++) (labels[i] === fold ? outside : inside).push(i);
    const pick = (c: Column, rows: number[]) => rows.map((i) => c[i]);
    const trainColumns = columns.map((c) => pick(c, inside));
    const trainY = pick(y, inside);
    const testY = pick(y, outside);
    const path = stepwisePath(trainColumns, trainY, maxSize);
    for (let size = 0; size <= maxSize; size++) {
      const chosen = path.slice(0, Math.min(size, path.length)).map((s) => s.column);
      const fit = fitRegression(chosen.map((j) => trainColumns[j]), trainY);
      total[size] += predictionMse(fit, chosen.map((j) => pick(columns[j], outside)), testY) * outside.length;
    }
  }
  const mse = total.map((t) => t / n);
  return { mse, bestSize: argMin(mse) };
}

// ---------------------------------------------------------------------------
// Logistic regression
// ---------------------------------------------------------------------------

/** The logistic function 1/(1 + e^(−z)). */
export function logistic(z: number): number {
  return z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
}

/** Log-likelihood of yes/no outcomes under intercept + Σ coefficient·predictor on the log-odds scale. */
function logisticLogLik(coefficients: readonly number[], columns: readonly Column[], y: Column): number {
  let ll = 0;
  for (let i = 0; i < y.length; i++) {
    let eta = 0;
    for (let j = 0; j < columns.length; j++) eta += coefficients[j] * columns[j][i];
    // ln p = −ln(1 + e^(−η)) and ln(1 − p) = −ln(1 + e^η), computed without overflow
    const log1pExp = (v: number) => (v > 0 ? v + Math.log1p(Math.exp(-v)) : Math.log1p(Math.exp(v)));
    ll -= y[i] ? log1pExp(-eta) : log1pExp(eta);
  }
  return ll;
}

interface LogisticStep {
  coefficients: number[];
  logLik: number;
}

export interface LogisticFit {
  /** Intercept first, then one coefficient per predictor, on the log-odds scale. */
  coefficients: number[];
  standardErrors: number[];
  /** Wald statistics coefficient/se and their two-sided normal p-values. */
  z: number[];
  p: number[];
  logLik: number;
  /** Log-likelihood of the model with an intercept only. */
  nullLogLik: number;
  /** Likelihood-ratio statistic 2(ln L − ln L₀) for all predictors at once, and its χ² p-value. */
  lrStatistic: number;
  lrP: number;
  converged: boolean;
  /**
   * True when the outcomes can be split perfectly (or all but perfectly) by
   * the predictors: the likelihood then has no maximum, and the coefficients
   * run off towards infinity.
   */
  separated: boolean;
  /** Every iterate, starting from all coefficients zero. */
  path: LogisticStep[];
}

/**
 * Maximum-likelihood logistic regression by iteratively reweighted least
 * squares (Newton's method): each step is a weighted least-squares fit to a
 * "working response". A step that would lower the likelihood is halved.
 */
export function fitLogistic(
  predictors: readonly Column[],
  y: Column,
  { maxIterations = 25, tolerance = 1e-10 }: { maxIterations?: number; tolerance?: number } = {},
): LogisticFit {
  const n = y.length;
  const columns = [ones(n), ...predictors];
  const p = columns.length;
  let beta = new Array<number>(p).fill(0);
  let ll = logisticLogLik(beta, columns, y);
  const path: LogisticStep[] = [{ coefficients: beta, logLik: ll }];
  let converged = false;

  const weighted = (at: readonly number[]) => {
    const scaled = columns.map(() => new Float64Array(n));
    const working = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let eta = 0;
      for (let j = 0; j < p; j++) eta += at[j] * columns[j][i];
      const prob = logistic(eta);
      const w = Math.max(prob * (1 - prob), 1e-12);
      const root = Math.sqrt(w);
      for (let j = 0; j < p; j++) scaled[j][i] = root * columns[j][i];
      working[i] = root * (eta + (y[i] - prob) / w);
    }
    return solve(scaled, working);
  };

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const target = weighted(beta).coefficients;
    let next = target;
    let nextLl = logisticLogLik(next, columns, y);
    for (let halving = 0; halving < 20 && !(nextLl >= ll); halving++) {
      next = next.map((v, j) => (v + beta[j]) / 2);
      nextLl = logisticLogLik(next, columns, y);
    }
    if (!(nextLl >= ll)) break;
    const gain = nextLl - ll;
    beta = next;
    ll = nextLl;
    path.push({ coefficients: beta, logLik: ll });
    if (gain < tolerance) {
      converged = true;
      break;
    }
  }

  const info = weighted(beta).inverseDiagonal;
  const standardErrors = beta.map((_, j) => (info ? Math.sqrt(info[j]) : NaN));
  const z = beta.map((b, j) => b / standardErrors[j]);
  const ybar = mean(y);
  const nullLogLik =
    ybar <= 0 || ybar >= 1 ? 0 : n * (ybar * Math.log(ybar) + (1 - ybar) * Math.log(1 - ybar));
  const lrStatistic = Math.max(0, 2 * (ll - nullLogLik));
  return {
    coefficients: beta,
    standardErrors,
    z,
    p: z.map((v) => twoSidedZ(v)),
    logLik: ll,
    nullLogLik,
    lrStatistic,
    lrP: predictors.length ? 1 - chiSquaredCdf(lrStatistic, predictors.length) : NaN,
    converged,
    separated: !converged || ll > -1e-6 * n,
    path,
  };
}

/** The fitted probability at one predictor value, for a logistic model with a single predictor. */
export function logisticCurve(coefficients: readonly number[], x: number): number {
  return logistic(coefficients[0] + coefficients[1] * x);
}

/**
 * One bootstrap replicate of a one-predictor logistic fit: resample the
 * observations with replacement, refit, and return the fitted probability at
 * each grid value.
 */
export function bootstrapLogisticCurve(rng: Rng, xs: Column, ys: Column, grid: readonly number[]): number[] {
  const n = xs.length;
  const bx = new Array<number>(n);
  const by = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const pick = randInt(rng, n);
    bx[i] = xs[pick];
    by[i] = ys[pick];
  }
  const { coefficients } = fitLogistic([bx], by);
  return grid.map((x) => logisticCurve(coefficients, x));
}

/** Pointwise percentile band of a set of curves evaluated on a common grid. */
export function pointwiseBand(curves: readonly (readonly number[])[], level = 0.95): { lower: number[]; upper: number[] } {
  const lower: number[] = [];
  const upper: number[] = [];
  const points = curves.length ? curves[0].length : 0;
  for (let g = 0; g < points; g++) {
    const values = curves.map((c) => c[g]).sort((a, b) => a - b);
    lower.push(quantile(values, (1 - level) / 2, true));
    upper.push(quantile(values, (1 + level) / 2, true));
  }
  return { lower, upper };
}
