/**
 * Bayesian inference helpers for the Bayesian Inference lesson.
 *
 * Bayes' rule:   posterior(θ | data)  =  likelihood(data | θ) × prior(θ)  /  evidence
 *
 * The two conjugate families used here keep that update in closed form:
 *
 *   Beta–Binomial:   prior  Beta(α, β)              with k heads in n flips
 *                    →  posterior  Beta(α + k, β + n − k)
 *
 *   Normal–Normal:   prior  N(μ₀, 1/τ₀)             observations ~ N(μ, 1/τ), τ known
 *                    →  posterior precision  τ₀ + n·τ
 *                    →  posterior mean      (τ₀·μ₀ + τ·Σx) / (τ₀ + n·τ)
 *
 * MAP for ridge regression: argmin ||y − Xβ||² + λ||β||²  →  (XᵀX + λI)⁻¹ Xᵀy.
 * MLE is the same with λ = 0.
 */

// ─── Special functions ────────────────────────────────────────────────────────

/**
 * log Γ(x) via the Lanczos approximation.
 * Accurate to ~1e-10 for x > 0 — plenty for visualizing PDFs.
 */
function logGamma(x: number): number {
  if (x <= 0) return Infinity;
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) {
    // Reflection formula
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  }
  x -= 1;
  let a = p[0];
  const t = x + g + 0.5;
  for (let i = 1; i < p.length; i++) a += p[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** log B(α, β) = log Γ(α) + log Γ(β) − log Γ(α + β) */
function logBeta(alpha: number, beta: number): number {
  return logGamma(alpha) + logGamma(beta) - logGamma(alpha + beta);
}

// ─── Beta distribution ────────────────────────────────────────────────────────

/**
 * Beta(α, β) probability density at θ ∈ [0, 1].
 * Returns 0 outside the open interval and at the endpoints when the density
 * would be infinite — easier to plot.
 */
export function betaPdf(theta: number, alpha: number, beta: number): number {
  if (theta <= 0 || theta >= 1) return 0;
  const log =
    (alpha - 1) * Math.log(theta) +
    (beta - 1) * Math.log(1 - theta) -
    logBeta(alpha, beta);
  return Math.exp(log);
}

export interface BetaParams {
  alpha: number;
  beta: number;
}

/** Conjugate update for Beta–Binomial. */
export function updateBeta(prior: BetaParams, heads: number, tails: number): BetaParams {
  return { alpha: prior.alpha + heads, beta: prior.beta + tails };
}

/** Mean of a Beta(α, β). */
export function betaMean({ alpha, beta }: BetaParams): number {
  return alpha / (alpha + beta);
}

/** Mode of a Beta(α, β) — the MAP estimate. Defined when α, β > 1. */
export function betaMode({ alpha, beta }: BetaParams): number | null {
  if (alpha <= 1 || beta <= 1) return null;
  return (alpha - 1) / (alpha + beta - 2);
}

/** Variance of a Beta(α, β). */
export function betaVariance({ alpha, beta }: BetaParams): number {
  const s = alpha + beta;
  return (alpha * beta) / (s * s * (s + 1));
}

// ─── Normal distribution ──────────────────────────────────────────────────────

/** N(μ, σ²) density. */
export function normalPdf(x: number, mean: number, variance: number): number {
  const v = Math.max(1e-12, variance);
  const z = (x - mean);
  return Math.exp(-(z * z) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
}

export interface NormalParams {
  mean: number;
  /** σ² */
  variance: number;
}

/**
 * Normal–Normal conjugate update for the unknown mean μ, with the data
 * variance σ² known. Works in precision (τ = 1/σ²) for numerical stability.
 *
 * @param prior     prior N(μ₀, σ₀²) over μ
 * @param data      observed samples
 * @param dataVar   known σ² of each observation
 */
export function updateNormalMean(
  prior: NormalParams,
  data: number[],
  dataVar: number
): NormalParams {
  const tau0 = 1 / Math.max(1e-12, prior.variance);
  const tau = 1 / Math.max(1e-12, dataVar);
  const n = data.length;
  const sum = data.reduce((s, x) => s + x, 0);

  const postPrec = tau0 + n * tau;
  const postMean = (tau0 * prior.mean + tau * sum) / postPrec;

  return { mean: postMean, variance: 1 / postPrec };
}

/**
 * Likelihood of μ given the data, treated as a function of μ
 * (i.e. a Gaussian centred at the sample mean with variance σ²/n).
 * Returns the unnormalized density at μ — fine for plotting alongside
 * the prior and posterior since each is rescaled to the same axis.
 */
export function meanLikelihood(mu: number, data: number[], dataVar: number): number {
  if (data.length === 0) return 0;
  const sum = data.reduce((s, x) => s + x, 0);
  const xBar = sum / data.length;
  const v = dataVar / data.length;
  return normalPdf(mu, xBar, v);
}

// ─── Linear regression: MLE vs MAP (ridge) ────────────────────────────────────

interface RegressionFit {
  /** [intercept, slope] for the line y = β₀ + β₁ x */
  coefficients: [number, number];
}

/**
 * Closed-form solution for a single-feature regression with intercept.
 *
 *   β = (XᵀX + λI)⁻¹ Xᵀy
 *
 * Setting λ = 0 reproduces MLE / OLS. Larger λ pulls both coefficients
 * toward zero — this is the MAP estimate under a Gaussian prior on β.
 *
 * Only the slope is regularized in the conventional ridge formulation
 * (the intercept absorbs the mean of y); we follow that convention.
 */
export function fitRidge(xs: number[], ys: number[], lambda: number): RegressionFit {
  const n = xs.length;
  if (n === 0) return { coefficients: [0, 0] };

  // Use the standard ridge form that does not penalize the intercept.
  // Center x and y to decouple the intercept; then solve a 1-d ridge for the slope.
  const xMean = xs.reduce((s, x) => s + x, 0) / n;
  const yMean = ys.reduce((s, y) => s + y, 0) / n;

  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - xMean;
    sxx += dx * dx;
    sxy += dx * (ys[i] - yMean);
  }

  const slope = sxy / (sxx + lambda);
  const intercept = yMean - slope * xMean;
  return { coefficients: [intercept, slope] };
}

/**
 * Sum of squared residuals (the negative log-likelihood, up to constants).
 * Useful for showing "MAP minimizes loss + λ‖β‖²" on the demo readout.
 */
export function residualSumOfSquares(
  xs: number[],
  ys: number[],
  fit: RegressionFit
): number {
  const [b0, b1] = fit.coefficients;
  let sse = 0;
  for (let i = 0; i < xs.length; i++) {
    const r = ys[i] - (b0 + b1 * xs[i]);
    sse += r * r;
  }
  return sse;
}

/**
 * Convenience: predict y at a given x for a fitted line.
 */
export function predict(fit: RegressionFit, x: number): number {
  const [b0, b1] = fit.coefficients;
  return b0 + b1 * x;
}
