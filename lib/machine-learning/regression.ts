/**
 * Fitting curves to points: polynomial least squares (optionally ridge-regularised), gradient
 * descent on the same loss, robust fits by iteratively reweighted least squares, and the
 * experiments of the generalisation lesson: train and test error, the bias–variance split,
 * k-fold cross-validation, and double descent with random features.
 *
 * Inputs x live in [−1, 1], so powers of x stay of order one and the fits stay well conditioned.
 */

import { mulberry32, randn, type Rng } from '@/lib/rl/random';
import { dot, leastSquares, pseudoInverseSolve, type Matrix } from './linalg';

export interface Sample {
  x: number;
  y: number;
}

export type TruthKind = 'wave' | 'line' | 'bump' | 'step';

/** The hidden functions the data are drawn from. */
export const TRUTHS: Record<TruthKind, { label: string; f: (x: number) => number }> = {
  wave: { label: 'A wave', f: (x) => 0.9 * Math.sin(2.6 * x) + 0.25 * x },
  line: { label: 'A straight line', f: (x) => 0.7 * x - 0.1 },
  bump: { label: 'A bump', f: (x) => 1.3 * Math.exp(-6 * x * x) - 0.4 },
  step: { label: 'A step', f: (x) => (x < 0.1 ? -0.5 : 0.6) },
};

/**
 * n points with x on [−1, 1] and y = f(x) + Gaussian noise. With `spread`, x is uniform within
 * each of n equal slices of the interval, so the data always reach both ends.
 */
export function sampleCurve(f: (x: number) => number, n: number, noise: number, seed: number | Rng, spread = false): Sample[] {
  const rng = typeof seed === 'number' ? mulberry32(seed) : seed;
  const out: Sample[] = [];
  const count = Math.max(0, Math.min(5000, Math.floor(n)));
  for (let i = 0; i < count; i++) {
    const x = spread ? -1 + ((i + rng()) * 2) / count : rng() * 2 - 1;
    out.push({ x, y: f(x) + noise * randn(rng) });
  }
  return out;
}

export const MAX_DEGREE = 15;

/** The row 1, x, x², …, x^degree. */
export function polyRow(x: number, degree: number): number[] {
  const row = [1];
  for (let k = 1; k <= degree; k++) row.push(row[k - 1] * x);
  return row;
}

/** Coefficients c₀…c_d of the least-squares polynomial of the given degree (ridge λ on all but c₀). */
export function fitPolynomial(data: readonly Sample[], degree: number, lambda = 0): number[] {
  const d = Math.max(0, Math.min(MAX_DEGREE, Math.floor(degree)));
  if (data.length === 0) return new Array(d + 1).fill(0);
  const X: Matrix = data.map((s) => polyRow(s.x, d));
  const y = data.map((s) => s.y);
  if (lambda > 0) {
    // Leave the intercept unpenalised: centre y, fit the rest with ridge, then restore the mean.
    const my = y.reduce((a, b) => a + b, 0) / y.length;
    const means = X[0].map((_, j) => X.reduce((a, r) => a + r[j], 0) / X.length);
    const Xc = X.map((r) => r.slice(1).map((v, j) => v - means[j + 1]));
    const w = d === 0 ? [] : leastSquares(Xc, y.map((v) => v - my), lambda) ?? new Array(d).fill(0);
    const c0 = my - w.reduce((a, wj, j) => a + wj * means[j + 1], 0);
    return [c0, ...w];
  }
  const w = leastSquares(X, y);
  // Too few distinct points for this degree: fall back to the smallest-norm exact fit.
  return w ?? leastSquares(X, y, 1e-10) ?? new Array(d + 1).fill(0);
}

export function evalPolynomial(c: readonly number[], x: number): number {
  let s = 0;
  for (let k = c.length - 1; k >= 0; k--) s = s * x + c[k];
  return s;
}

export function meanSquaredError(data: readonly Sample[], predict: (x: number) => number): number {
  if (data.length === 0) return 0;
  let s = 0;
  for (const p of data) s += (predict(p.x) - p.y) ** 2;
  return s / data.length;
}

/** Closed-form least-squares line y = b + w·x. */
export function fitLine(data: readonly Sample[]): { b: number; w: number } {
  const [b, w] = fitPolynomial(data, 1);
  return { b, w };
}

/**
 * Gradient descent on the mean squared error of a line y = b + w·x, from (b0, w0). Returns every
 * iterate with its loss, stopping early if the loss blows up.
 */
export function lineGradientDescent(
  data: readonly Sample[],
  start: { b: number; w: number },
  lr: number,
  steps: number,
): { b: number; w: number; loss: number }[] {
  let { b, w } = start;
  const n = Math.max(1, data.length);
  const lossOf = (bb: number, ww: number) => meanSquaredError(data, (x) => bb + ww * x);
  const path = [{ b, w, loss: lossOf(b, w) }];
  for (let t = 0; t < Math.min(steps, 5000); t++) {
    let gb = 0;
    let gw = 0;
    for (const p of data) {
      const r = b + w * p.x - p.y;
      gb += (2 * r) / n;
      gw += (2 * r * p.x) / n;
    }
    b -= lr * gb;
    w -= lr * gw;
    const loss = lossOf(b, w);
    if (!Number.isFinite(loss) || loss > 1e12) break;
    path.push({ b, w, loss });
  }
  return path;
}

/**
 * The Hessian of the line's mean squared error is 2·[[1, x̄], [x̄, mean x²]]. Gradient descent
 * converges exactly when the step size is below 2 / (its largest eigenvalue).
 */
export function lineStepLimit(data: readonly Sample[]): number {
  const n = Math.max(1, data.length);
  const mx = data.reduce((a, p) => a + p.x, 0) / n;
  const mxx = data.reduce((a, p) => a + p.x * p.x, 0) / n;
  const tr = 1 + mxx;
  const det = mxx - mx * mx;
  const lmax = 2 * ((tr + Math.sqrt(Math.max(0, tr * tr - 4 * det))) / 2);
  return 2 / lmax;
}

export type RobustLoss = 'squares' | 'absolute' | 'huber';

/**
 * Fit a line minimising Σ ρ(residual) by iteratively reweighted least squares. 'absolute' is
 * least absolute deviations; 'huber' is squared within ±delta and linear outside.
 */
export function robustLine(data: readonly Sample[], loss: RobustLoss, delta = 0.3, iterations = 60): { b: number; w: number } {
  let { b, w } = fitLine(data);
  if (loss === 'squares' || data.length < 2) return { b, w };
  for (let it = 0; it < iterations; it++) {
    const weights = data.map((p) => {
      const r = Math.abs(b + w * p.x - p.y);
      if (loss === 'absolute') return 1 / Math.max(r, 1e-6);
      return r <= delta ? 1 : delta / r;
    });
    const sw = weights.reduce((a, v) => a + v, 0);
    const mx = data.reduce((a, p, i) => a + weights[i] * p.x, 0) / sw;
    const my = data.reduce((a, p, i) => a + weights[i] * p.y, 0) / sw;
    let sxx = 0;
    let sxy = 0;
    data.forEach((p, i) => {
      sxx += weights[i] * (p.x - mx) ** 2;
      sxy += weights[i] * (p.x - mx) * (p.y - my);
    });
    const nw = sxx > 1e-15 ? sxy / sxx : 0;
    const nb = my - nw * mx;
    const done = Math.abs(nw - w) + Math.abs(nb - b) < 1e-12;
    w = nw;
    b = nb;
    if (done) break;
  }
  return { b, w };
}

/** Sum of ρ(residual) for the robust losses, for reporting. */
export function robustLoss(data: readonly Sample[], fit: { b: number; w: number }, loss: RobustLoss, delta = 0.3): number {
  let s = 0;
  for (const p of data) {
    const r = Math.abs(fit.b + fit.w * p.x - p.y);
    s += loss === 'squares' ? r * r : loss === 'absolute' ? r : r <= delta ? 0.5 * r * r : delta * (r - 0.5 * delta);
  }
  return s;
}

/**
 * Bias² and variance of the degree-d polynomial fit, estimated by refitting on `trials` fresh
 * training sets of size n and averaging over a grid of x. Their sum plus the noise variance is
 * the expected test error.
 */
export function biasVariance(
  f: (x: number) => number,
  degree: number,
  n: number,
  noise: number,
  trials: number,
  seed: number,
  lambda = 0,
): { bias2: number; variance: number; noise: number; fits: number[][] } {
  const rng = mulberry32(seed);
  const grid = Array.from({ length: 37 }, (_, i) => -0.9 + i / 20);
  const preds = grid.map(() => [] as number[]);
  const fits: number[][] = [];
  for (let t = 0; t < trials; t++) {
    const c = fitPolynomial(sampleCurve(f, n, noise, rng, true), degree, lambda);
    fits.push(c);
    grid.forEach((x, i) => preds[i].push(evalPolynomial(c, x)));
  }
  let bias2 = 0;
  let variance = 0;
  grid.forEach((x, i) => {
    const m = preds[i].reduce((a, v) => a + v, 0) / trials;
    bias2 += (m - f(x)) ** 2;
    variance += preds[i].reduce((a, v) => a + (v - m) ** 2, 0) / trials;
  });
  return { bias2: bias2 / grid.length, variance: variance / grid.length, noise: noise * noise, fits };
}

/** Mean validation error of k-fold cross-validation, the folds taken in order (shuffle first). */
export function kFoldError(data: readonly Sample[], k: number, fit: (train: Sample[]) => (x: number) => number): number {
  const folds = Math.max(2, Math.min(data.length, Math.floor(k)));
  let total = 0;
  for (let f = 0; f < folds; f++) {
    const val = data.filter((_, i) => i % folds === f);
    const train = data.filter((_, i) => i % folds !== f);
    total += meanSquaredError(val, fit(train));
  }
  return total / folds;
}

/**
 * Random ReLU features on [−1, 1]: φⱼ(x) = max(0, ±(x − kⱼ)) with the knot kⱼ uniform on
 * [−1, 1] and the sign random. Fitting a linear model on p of them is a one-hidden-layer network
 * whose first layer is frozen at random values.
 */
export function randomFeatures(p: number, seed: number): (x: number) => number[] {
  const rng = mulberry32(seed);
  const s: number[] = [];
  const k: number[] = [];
  for (let j = 0; j < p; j++) {
    s.push(rng() < 0.5 ? -1 : 1);
    k.push(rng() * 2 - 1);
  }
  return (x) => s.map((sj, j) => Math.max(0, sj * (x - k[j])));
}

/**
 * Test error of least squares on p random features, for each p in `ps`, averaged over `seeds`
 * feature draws. With λ = 0 the fit is the pseudoinverse (minimum-norm) solution; once the
 * features can interpolate the data the test error spikes, then falls again as p grows (double
 * descent).
 */
export function doubleDescent(
  train: readonly Sample[],
  test: readonly Sample[],
  ps: readonly number[],
  lambda: number,
  seeds: number,
  seed0 = 1,
): { p: number; train: number; test: number }[] {
  return ps.map((p) => {
    let tr = 0;
    let te = 0;
    for (let s = 0; s < seeds; s++) {
      const phi = randomFeatures(p, seed0 + 7919 * s + p);
      const X = train.map((d) => phi(d.x));
      const y = train.map((d) => d.y);
      const w = lambda > 0 ? leastSquares(X, y, lambda) ?? new Array(p).fill(0) : pseudoInverseSolve(X, y);
      const predict = (x: number) => dot(phi(x), w);
      tr += meanSquaredError(train, predict);
      te += meanSquaredError(test, predict);
    }
    return { p, train: tr / seeds, test: te / seeds };
  });
}
