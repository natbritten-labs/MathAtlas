/**
 * Running-time bounds for k-SAT, all expressed as an exponent rate: a bound
 * of 2^(r·n) has rate r. Brute force has rate 1; ETH says the best rate for
 * 3-SAT is a positive constant; SETH says the best rate for k-SAT tends to 1.
 *
 * Subexponential bounds such as 2^(n/√log n) have a rate that depends on n
 * and tends to 0, which is exactly what refutes ETH.
 * Those are written as functions of L = log₂ n, so that astronomically large
 * n (like 2^65536) are still representable. Hidden O-constants are explicit
 * parameters; with c = 1 the curves are illustrations, not the papers’
 * actual constants.
 */

/** Schöning's random walk (1999): (2 − 2/k)ⁿ, so rate log₂(2 − 2/k). */
export function schoningRate(k: number): number {
  return Math.log2(2 - 2 / k);
}

/**
 * μ_k = Σ_{j≥1} 1 / (j (j + 1/(k−1))), summed to convergence. The digamma
 * identity Σ 1/(j(j+a)) = (ψ(1+a) + γ)/a would also do; this is simpler.
 */
function ppszMu(k: number): number {
  const a = 1 / (k - 1);
  let s = 0;
  for (let j = 1; j <= 200000; j++) s += 1 / (j * (j + a));
  // tail ≈ ∫_{J}^{∞} dx / x² = 1/J
  return s + 1 / 200000;
}

/**
 * PPSZ (Paturi–Pudlák–Saks–Zane 2005; Hertli 2011 for formulas with many
 * solutions): rate 1 − μ_k/(k−1). For k = 3, μ₃ = 4 − 4 ln 2,
 * so the rate is exactly 2 ln 2 − 1 ≈ 0.3863: about 1.307ⁿ.
 */
export function ppszRate(k: number): number {
  return 1 - ppszMu(k) / (k - 1);
}

/** The base b of a bound bⁿ with the given rate. */
export function baseFromRate(rate: number): number {
  return 2 ** rate;
}

/** Shape of the October 2026 bounds, as a rate depending on L = log₂ n. */
export type ClaimedBound = 'lean' | 'manuscript' | 'sparse';

/**
 * Rates for the bounds in the two October 2026 claims, with a constant c in
 * front (the true constants are not given explicitly):
 *  - lean:       2^(c·n·(log log n)² / √log n) — the bound OpenAI’s Lean
 *                formalization proves (openai/math, lean/docs/378.md)
 *  - manuscript: 2^(c·n·log log n / √log n) — OpenAI’s manuscript for general
 *                m, and the bound in Anthropic’s paper and Lean statement
 *                (anthropics/formal-math, eth/MainResults.lean, with a k² factor)
 *  - sparse:     2^(c·n / √log n) — OpenAI’s manuscript when m ≤ D·n
 * Logs are base 2. Below L = 2 (n < 4), log log n ≤ 0 and the shapes are
 * meaningless, so the rate is clamped to 1 there.
 */
export function claimedRate(bound: ClaimedBound, L: number, c = 1): number {
  if (L <= 2) return 1;
  const ll = Math.log2(L);
  const root = Math.sqrt(L);
  switch (bound) {
    case 'lean':
      return (c * ll * ll) / root;
    case 'manuscript':
      return (c * ll) / root;
    case 'sparse':
      return c / root;
  }
}

/**
 * The smallest L = log₂ n beyond which the claimed bound's rate stays below
 * `target` (1 for brute force, ppszRate(3) for the best known 3-SAT
 * algorithm). Every claimed rate rises then falls in L, so we bisect on the
 * falling side, past the peak.
 */
export function crossoverLog2n(bound: ClaimedBound, target: number, c = 1): number {
  // scan for the peak of the rate curve
  let peak = 2.0001;
  let best = -Infinity;
  for (let L = 2.0001; L < 1e4; L *= 1.01) {
    const r = claimedRate(bound, L, c);
    if (r > best) {
      best = r;
      peak = L;
    }
  }
  // already below target even at the peak: below it for every n > 4
  if (best < target) return 2;
  let lo = peak;
  let hi = peak * 2;
  while (claimedRate(bound, hi, c) >= target) {
    lo = hi;
    hi *= 2;
    if (hi > 1e300) return Infinity;
  }
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (claimedRate(bound, mid, c) < target) hi = mid;
    else lo = mid;
  }
  return hi;
}
