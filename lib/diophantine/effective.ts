/**
 * Effective and ineffective bounds, for the Ineffectivity lesson.
 *
 * An irrationality measure |α − p/q| > c·q^(−κ) with an explicit c is effective: it says exactly
 * how good the exponent of any particular p/q can be. Roth’s theorem gives κ = 2 + δ but only
 * “for all q beyond some point”, and the proof does not say where that point is. These helpers turn
 * both kinds of statement into curves and counts the demos can draw.
 */

/**
 * The largest exponent −log|α − p/q| / log q that a measure |α − p/q| > c·q^(−κ) allows at the
 * denominator q = 10^log10q: κ − log₁₀ c / log₁₀ q. Infinite at q = 1.
 */
export function measureExponentCap(c: number, kappa: number, log10q: number): number {
  if (!(log10q > 0) || !(c > 0)) return Infinity;
  return kappa - Math.log10(c) / log10q;
}

/**
 * The gap principle as a count: consecutive solutions of |α − p/q| < q^(−2−δ) satisfy
 * q₂ > q₁^(1+δ)/2, so log q grows by a factor of about 1 + δ each time, and the interval [Q, Q^K]
 * holds at most 1 + log K / log(1 + δ) of them once Q is large (the factor 1/2 is negligible there).
 */
export function gapCountBound(K: number, delta: number): number {
  const k = Math.max(1, Number.isFinite(K) ? K : 1);
  const d = Math.max(1e-6, Number.isFinite(delta) ? delta : 1);
  return 1 + Math.floor(Math.log(k) / Math.log(1 + d));
}

export interface RothDilemma {
  /** log₁₀ log₁₀ of the hypothetical first large solution q₁. */
  loglogQ1: number;
  /** log₁₀ log₁₀ of q₁^K, beyond which the proof rules out a second solution. */
  loglogCeiling: number;
  /** At most this many solutions lie in [q₁, q₁^K], by the gap principle. */
  countInWindow: number;
}

/**
 * Roth’s argument from two solutions. If one solution q₁ lies beyond the proof’s threshold, the
 * auxiliary polynomial rules out any second solution q₂ > q₁^K; so every later solution lies in
 * [q₁, q₁^K], and the gap principle caps how many there are. The bound depends on q₁, which nothing
 * in the proof locates. Inputs on a log log scale; K and δ as in the proof.
 */
export function rothDilemma(loglogQ1: number, K: number, delta: number): RothDilemma {
  const l = Number.isFinite(loglogQ1) ? Math.max(0, Math.min(1e6, loglogQ1)) : 0;
  const k = Math.max(1, Number.isFinite(K) ? K : 1);
  return { loglogQ1: l, loglogCeiling: l + Math.log10(k), countInWindow: gapCountBound(k, delta) };
}
