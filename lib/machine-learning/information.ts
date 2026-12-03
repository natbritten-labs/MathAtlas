/**
 * Information theory primitives for the Machine Learning module.
 *
 * Centerpieces:
 *   - Shannon entropy:    H(p) = − Σ p_i log p_i
 *   - Cross-entropy:      H(p, q) = − Σ p_i log q_i
 *   - KL divergence:      KL(p ‖ q) = Σ p_i log(p_i / q_i) = H(p, q) − H(p)
 *
 * All categorical functions take base-2 logs by default — the units are bits.
 * The Gaussian KL closed form uses natural log (units are nats); we convert
 * to bits where it improves cross-comparability with the categorical demos.
 */

const LN2 = Math.log(2);
const EPS = 1e-12;

/**
 * Safe log helper. Returns 0 when x = 0 (so 0 log 0 := 0, the standard
 * convention from limit lim_{x→0+} x log x = 0).
 */
function xlog(x: number, base: 'bits' | 'nats' = 'bits'): number {
  if (x <= 0) return 0;
  return base === 'bits' ? Math.log(x) / LN2 : Math.log(x);
}

/**
 * Shannon entropy of a categorical distribution. Returns bits by default.
 */
export function entropy(p: number[], base: 'bits' | 'nats' = 'bits'): number {
  let h = 0;
  for (const pi of p) {
    if (pi <= 0) continue;
    h -= pi * xlog(pi, base);
  }
  return h;
}

/**
 * Cross-entropy H(p, q) = − Σ p_i log q_i.
 *
 * If q_i = 0 anywhere p_i > 0 the cross-entropy is infinite. We clamp q to
 * EPS to keep finite values for slider-driven UIs, but the math limit is
 * still divergent.
 */
export function crossEntropy(
  p: number[],
  q: number[],
  base: 'bits' | 'nats' = 'bits'
): number {
  if (p.length !== q.length) {
    throw new Error('crossEntropy: distributions must have the same length');
  }
  let h = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] <= 0) continue;
    const qi = Math.max(EPS, q[i]);
    h -= p[i] * xlog(qi, base);
  }
  return h;
}

/**
 * Maximum entropy for k classes is log(k) (uniform distribution).
 */
export function maxEntropy(k: number, base: 'bits' | 'nats' = 'bits'): number {
  return xlog(k, base);
}

/**
 * Numerically-stable softmax. Subtracts the max before exponentiating to
 * avoid overflow. Returns a probability vector summing to 1.
 */
export function softmax(logits: number[]): number[] {
  if (logits.length === 0) return [];
  let m = -Infinity;
  for (const z of logits) if (z > m) m = z;
  let s = 0;
  const out = new Array<number>(logits.length);
  for (let i = 0; i < logits.length; i++) {
    out[i] = Math.exp(logits[i] - m);
    s += out[i];
  }
  for (let i = 0; i < logits.length; i++) out[i] /= s;
  return out;
}

/**
 * Renormalize a vector of nonnegative weights to a probability distribution.
 * Returns the uniform distribution if the input sums to zero (degenerate).
 */
export function normalize(w: number[]): number[] {
  const k = w.length;
  if (k === 0) return [];
  let s = 0;
  for (const wi of w) s += Math.max(0, wi);
  if (s <= 0) return new Array(k).fill(1 / k);
  return w.map((wi) => Math.max(0, wi) / s);
}

// -----------------------------------------------------------------------------
// Gaussian closed forms
// -----------------------------------------------------------------------------

/**
 * Probability density of N(μ, σ²) at x.
 */
export function gaussianPdf(x: number, mu: number, sigma: number): number {
  const s = Math.max(EPS, sigma);
  const z = (x - mu) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

/**
 * KL divergence between two univariate Gaussians, closed form (in nats):
 *
 *   KL( N(μ_p, σ_p²) ‖ N(μ_q, σ_q²) )
 *     = log(σ_q / σ_p)
 *       + (σ_p² + (μ_p − μ_q)²) / (2 σ_q²)
 *       − 1/2
 *
 * Asymmetric in p, q. Returns nats by default.
 */
export function gaussianKL(
  muP: number,
  sigmaP: number,
  muQ: number,
  sigmaQ: number,
  base: 'bits' | 'nats' = 'nats'
): number {
  const sp = Math.max(EPS, sigmaP);
  const sq = Math.max(EPS, sigmaQ);
  const nats =
    Math.log(sq / sp) + (sp * sp + (muP - muQ) * (muP - muQ)) / (2 * sq * sq) - 0.5;
  const value = Math.max(0, nats);
  return base === 'bits' ? value / LN2 : value;
}

/**
 * Binary cross-entropy loss for label y ∈ {0, 1} with predicted probability p:
 *
 *   ℓ(p; y) = − y log(p) − (1 − y) log(1 − p)
 *
 * Returns natural-log loss (nats) by default — this is the standard "log-loss"
 * used in scikit-learn and most deep-learning frameworks.
 */
export function binaryCrossEntropy(
  p: number,
  y: 0 | 1,
  base: 'bits' | 'nats' = 'nats'
): number {
  const pc = Math.min(1 - EPS, Math.max(EPS, p));
  const nats = -(y * Math.log(pc) + (1 - y) * Math.log(1 - pc));
  return base === 'bits' ? nats / LN2 : nats;
}
