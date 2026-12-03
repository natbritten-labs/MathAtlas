/**
 * Estimators and likelihood.
 *
 * Three families of recipe, each with its behaviour in closed form so that a
 * simulation can be checked against theory:
 *  - estimators of a variance (and of a standard deviation) that divide the
 *    sum of squares by n − 1, n or n + 1;
 *  - estimators of the largest serial number from a sample without
 *    replacement (the German tank problem);
 *  - maximum likelihood for the normal, exponential, Poisson and binomial
 *    models, with Fisher information.
 */

import { logChoose, logGamma, normalPdf, poissonPmf } from './distributions';
import { mean } from './describe';
import { exponential, normal, poisson, randInt, type Rng } from './random';

// ---------------------------------------------------------------------------
// Running moments of a stream of estimates
// ---------------------------------------------------------------------------

export interface RunningMoments {
  count: number;
  sum: number;
  sumSq: number;
}

export function createMoments(): RunningMoments {
  return { count: 0, sum: 0, sumSq: 0 };
}

export function addMoment(m: RunningMoments, x: number): void {
  m.count++;
  m.sum += x;
  m.sumSq += x * x;
}

export interface EstimatorSummary {
  /** Average of the estimates (in theory: the expected value). */
  mean: number;
  /** mean − target. */
  bias: number;
  /** Spread of the estimates about their own average. */
  variance: number;
  /** Average squared distance from the target; equals bias² + variance. */
  mse: number;
}

/**
 * Summary of the estimates seen so far against the true value. The variance
 * uses divisor `count`, so that mse = bias² + variance holds exactly.
 */
export function summariseMoments(m: RunningMoments, target: number): EstimatorSummary {
  if (m.count === 0) return { mean: NaN, bias: NaN, variance: NaN, mse: NaN };
  const avg = m.sum / m.count;
  const variance = Math.max(0, m.sumSq / m.count - avg * avg);
  const bias = avg - target;
  return { mean: avg, bias, variance, mse: bias * bias + variance };
}

// ---------------------------------------------------------------------------
// Estimating a variance: divide the sum of squares by n − 1, n or n + 1
// ---------------------------------------------------------------------------

/** The three recipes: the divisor is n + offset. */
export const DIVISOR_OFFSETS = [-1, 0, 1] as const;

/** Sum of squared deviations from the sample's own mean. */
export function sumOfSquares(xs: ArrayLike<number>): number {
  const m = mean(xs);
  let ss = 0;
  for (let i = 0; i < xs.length; i++) ss += (xs[i] - m) ** 2;
  return ss;
}

/** The three variance estimates from one sample, in the order of DIVISOR_OFFSETS. */
export function varianceEstimates(xs: ArrayLike<number>): [number, number, number] {
  const ss = sumOfSquares(xs);
  const n = xs.length;
  return [ss / (n - 1), ss / n, ss / (n + 1)];
}

export type PopulationShape = 'normal' | 'skewed';

export interface Population {
  mean: number;
  variance: number;
  /** Fourth standardised moment minus 3: zero for a normal population. */
  excessKurtosis: number;
  pdf: (x: number) => number;
  draw: (rng: Rng) => number;
}

/** Two populations with the same variance, 4, so the target does not move. */
export const POPULATIONS: Record<PopulationShape, Population> = {
  normal: {
    mean: 5,
    variance: 4,
    excessKurtosis: 0,
    pdf: (x) => normalPdf(x, 5, 2),
    draw: (rng) => normal(rng, 5, 2),
  },
  // An exponential with mean 2: standard deviation 2, excess kurtosis 6.
  skewed: {
    mean: 2,
    variance: 4,
    excessKurtosis: 6,
    pdf: (x) => (x < 0 ? 0 : 0.5 * Math.exp(-x / 2)),
    draw: (rng) => exponential(rng, 2),
  },
};

/**
 * Exact mean, bias, variance and mean squared error of SS/(n + offset) as an
 * estimator of σ², for independent draws from a population with the given
 * excess kurtosis κ. Uses E[SS] = (n − 1)σ² and
 * Var(S²) = σ⁴(2/(n − 1) + κ/n); for normal data κ = 0 and SS/σ² is χ² on
 * n − 1 degrees of freedom.
 */
export function varianceEstimatorTheory(
  n: number,
  offset: number,
  sigma2: number,
  excessKurtosis = 0,
): EstimatorSummary {
  const d = n + offset;
  const expected = ((n - 1) * sigma2) / d;
  const varS2 = sigma2 * sigma2 * (2 / (n - 1) + excessKurtosis / n);
  const variance = ((n - 1) / d) ** 2 * varS2;
  const bias = expected - sigma2;
  return { mean: expected, bias, variance, mse: bias * bias + variance };
}

/**
 * The divisor that minimises the mean squared error of SS/d as an estimator of
 * σ²: n + 1 for normal data, larger for heavier tails.
 */
export function mseOptimalDivisor(n: number, excessKurtosis = 0): number {
  return n + 1 + (excessKurtosis * (n - 1)) / n;
}

/**
 * E[S]/σ for normal data, where S² is the unbiased variance:
 * c₄(n) = √(2/(n − 1)) Γ(n/2)/Γ((n − 1)/2), always below 1.
 */
export function c4(n: number): number {
  return Math.sqrt(2 / (n - 1)) * Math.exp(logGamma(n / 2) - logGamma((n - 1) / 2));
}

/**
 * Exact behaviour of √(SS/(n + offset)) as an estimator of σ for normal data.
 */
export function sdEstimatorTheory(n: number, offset: number, sigma: number): EstimatorSummary {
  const ratio = (n - 1) / (n + offset);
  const expected = sigma * Math.sqrt(ratio) * c4(n);
  const variance = sigma * sigma * ratio - expected * expected;
  const bias = expected - sigma;
  return { mean: expected, bias, variance, mse: bias * bias + variance };
}

// ---------------------------------------------------------------------------
// The German tank problem
// ---------------------------------------------------------------------------

/** k distinct serial numbers from 1 … N, each subset equally likely (Floyd's algorithm). */
export function drawSerials(rng: Rng, N: number, k: number): number[] {
  const chosen = new Set<number>();
  for (let j = N - k + 1; j <= N; j++) {
    const t = 1 + randInt(rng, j);
    chosen.add(chosen.has(t) ? j : t);
  }
  return Array.from(chosen);
}

export const TANK_ESTIMATORS = ['mean', 'max', 'corrected'] as const;
export type TankEstimator = (typeof TANK_ESTIMATORS)[number];

/**
 * Three guesses at N from captured serial numbers:
 *  - mean: twice the sample mean minus 1;
 *  - max: the largest serial seen, m;
 *  - corrected: m + m/k − 1, the maximum plus the average gap.
 */
export function tankEstimates(serials: ArrayLike<number>): Record<TankEstimator, number> {
  const k = serials.length;
  let m = -Infinity;
  for (let i = 0; i < k; i++) if (serials[i] > m) m = serials[i];
  return { mean: 2 * mean(serials) - 1, max: m, corrected: m + m / k - 1 };
}

/** Exact mean and variance of each tank estimator for k serials from 1 … N. */
export function tankTheory(N: number, k: number): Record<TankEstimator, { mean: number; variance: number }> {
  const maxMean = (k * (N + 1)) / (k + 1);
  const maxVariance = (k * (N - k) * (N + 1)) / ((k + 1) ** 2 * (k + 2));
  return {
    mean: { mean: N, variance: ((N + 1) * (N - k)) / (3 * k) },
    max: { mean: maxMean, variance: maxVariance },
    corrected: { mean: N, variance: ((N - k) * (N + 1)) / (k * (k + 2)) },
  };
}

// ---------------------------------------------------------------------------
// Likelihood
// ---------------------------------------------------------------------------

const LOG_2PI = Math.log(2 * Math.PI);

/** Log-likelihood of a normal model from the sample size, mean and sum of squares. */
export function normalLogLikelihoodFromSummary(
  n: number,
  sampleMean: number,
  ss: number,
  mu: number,
  sigma: number,
): number {
  return -n * Math.log(sigma) - (n / 2) * LOG_2PI - (ss + n * (sampleMean - mu) ** 2) / (2 * sigma * sigma);
}

export function normalLogLikelihood(xs: ArrayLike<number>, mu: number, sigma: number): number {
  return normalLogLikelihoodFromSummary(xs.length, mean(xs), sumOfSquares(xs), mu, sigma);
}

/** Exponential model with rate λ: density λ e^(−λx). */
export function exponentialLogLikelihood(xs: ArrayLike<number>, rate: number): number {
  let total = 0;
  for (let i = 0; i < xs.length; i++) total += xs[i];
  return xs.length * Math.log(rate) - rate * total;
}

export function poissonLogLikelihood(xs: ArrayLike<number>, lambda: number): number {
  let ll = 0;
  for (let i = 0; i < xs.length; i++) ll += xs[i] * Math.log(lambda) - lambda - logGamma(xs[i] + 1);
  return ll;
}

/** Binomial model: `successes` out of `trials`, each with probability p. */
export function binomialLogLikelihood(successes: number, trials: number, p: number): number {
  return logChoose(trials, successes) + successes * Math.log(p) + (trials - successes) * Math.log(1 - p);
}

export function binomialMle(successes: number, trials: number): number {
  return successes / trials;
}

/** Fisher information about p in one Bernoulli trial. */
export function binomialInformation(p: number): number {
  return 1 / (p * (1 - p));
}

/** Maximum likelihood estimates for a normal model: x̄ and the divide-by-n standard deviation. */
export function normalMle(xs: ArrayLike<number>): { mu: number; sigma: number } {
  return { mu: mean(xs), sigma: Math.sqrt(sumOfSquares(xs) / xs.length) };
}

/** Fisher information in one normal observation about μ and about σ (the matrix is diagonal). */
export function normalInformation(sigma: number): { mu: number; sigma: number } {
  return { mu: 1 / (sigma * sigma), sigma: 2 / (sigma * sigma) };
}

/** The known standard deviation of the one-parameter normal model. */
export const KNOWN_SD = 2;

export type OneParameterModel = 'normal' | 'exponential' | 'poisson';

export interface LikelihoodModel {
  logLikelihood: (xs: ArrayLike<number>, theta: number) => number;
  /** The closed-form maximum likelihood estimate. */
  mle: (xs: ArrayLike<number>) => number;
  /** Fisher information about the parameter in a single observation. */
  information: (theta: number) => number;
  /** Density (or probability, for counts) of one observation x. */
  density: (x: number, theta: number) => number;
  draw: (rng: Rng, theta: number) => number;
}

export const LIKELIHOOD_MODELS: Record<OneParameterModel, LikelihoodModel> = {
  // Normal with unknown mean μ and known standard deviation KNOWN_SD.
  normal: {
    logLikelihood: (xs, mu) => normalLogLikelihood(xs, mu, KNOWN_SD),
    mle: (xs) => mean(xs),
    information: () => 1 / (KNOWN_SD * KNOWN_SD),
    density: (x, mu) => normalPdf(x, mu, KNOWN_SD),
    draw: (rng, mu) => normal(rng, mu, KNOWN_SD),
  },
  // Exponential with unknown rate λ.
  exponential: {
    logLikelihood: exponentialLogLikelihood,
    mle: (xs) => 1 / mean(xs),
    information: (rate) => 1 / (rate * rate),
    density: (x, rate) => (x < 0 ? 0 : rate * Math.exp(-rate * x)),
    draw: (rng, rate) => exponential(rng, 1 / rate),
  },
  // Poisson with unknown mean λ.
  poisson: {
    logLikelihood: poissonLogLikelihood,
    mle: (xs) => mean(xs),
    information: (lambda) => 1 / lambda,
    density: (x, lambda) => poissonPmf(Math.round(x), lambda),
    draw: (rng, lambda) => poisson(rng, lambda),
  },
};

/** The maximum likelihood estimate from one fresh sample of size n drawn at `theta`. */
export function simulateMle(rng: Rng, model: LikelihoodModel, theta: number, n: number): number {
  const xs = new Array<number>(n);
  for (let i = 0; i < n; i++) xs[i] = model.draw(rng, theta);
  return model.mle(xs);
}

/** Location of the maximum of a function with a single peak on [lo, hi] (golden-section search). */
export function maximise(f: (x: number) => number, lo: number, hi: number, tolerance = 1e-9): number {
  const ratio = (Math.sqrt(5) - 1) / 2;
  let a = lo;
  let b = hi;
  let c = b - ratio * (b - a);
  let d = a + ratio * (b - a);
  let fc = f(c);
  let fd = f(d);
  while (b - a > tolerance) {
    if (fc > fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - ratio * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + ratio * (b - a);
      fd = f(d);
    }
  }
  return (a + b) / 2;
}

/**
 * Observed information: minus the second derivative of a log-likelihood at
 * theta, by central differences. At the peak it measures how sharp the peak is.
 */
export function observedInformation(logLik: (theta: number) => number, theta: number, h = 1e-3): number {
  const step = h * Math.max(1, Math.abs(theta));
  return -(logLik(theta + step) - 2 * logLik(theta) + logLik(theta - step)) / (step * step);
}

/** The curvature-based standard error: 1/√(observed information at the peak). */
export function curvatureStandardError(logLik: (theta: number) => number, peak: number): number {
  return 1 / Math.sqrt(observedInformation(logLik, peak));
}

/** Gradient of the normal log-likelihood with respect to μ and σ. */
export function normalGradient(xs: ArrayLike<number>, mu: number, sigma: number): { mu: number; sigma: number } {
  const n = xs.length;
  const m = mean(xs);
  const aboutMu = sumOfSquares(xs) + n * (m - mu) ** 2;
  return { mu: (n * (m - mu)) / (sigma * sigma), sigma: -n / sigma + aboutMu / sigma ** 3 };
}

/**
 * One step of gradient ascent on the normal log-likelihood surface. The step
 * length starts in proportion to σ²/n and is halved until the step goes uphill
 * and changes σ by at most half.
 */
export function climbStep(
  xs: ArrayLike<number>,
  mu: number,
  sigma: number,
  rate = 0.25,
): { mu: number; sigma: number } {
  const g = normalGradient(xs, mu, sigma);
  const here = normalLogLikelihood(xs, mu, sigma);
  let t = (rate * sigma * sigma) / xs.length;
  for (let i = 0; i < 40; i++) {
    const next = { mu: mu + t * g.mu, sigma: sigma + t * g.sigma };
    if (
      next.sigma > 0 &&
      Math.abs(next.sigma - sigma) <= 0.5 * sigma &&
      normalLogLikelihood(xs, next.mu, next.sigma) > here
    ) {
      return next;
    }
    t /= 2;
  }
  return { mu, sigma };
}
