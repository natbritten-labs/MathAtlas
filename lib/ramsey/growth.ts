/**
 * Growth rates for the multicolour triangle Ramsey number, and the statement
 * that closed the question in 2026.
 *
 * Everything is in log space. The quantities here — k factorial, c to the k,
 * and k to the k — overflow a double before k reaches 200, and the interesting
 * behaviour continues well past that.
 */

import { ASTRA_EXPLICIT_CONSTANT } from './constants';
import { logGamma } from '@/lib/sphere-packing/highdim';

/** Natural log of k factorial, via log-gamma. */
export function logFactorial(k: number): number {
  return logGamma(k + 1);
}

/**
 * Log base 10 of the classical upper bound, e·k! + 1.
 *
 * This comes from a greedy neighbourhood argument and has been known since the
 * 1930s. Its shape is k^Theta(k) — which is why the 2026 result, matching that
 * shape from below, closes the question rather than merely improving it.
 */
export function log10ClassicalUpperBound(k: number): number {
  // log(e * k! + 1), keeping the trailing +1 rather than dropping it: at k = 2
  // it is the difference between 5.44 and 6, which is the difference between
  // this curve sitting under the true value of R_2(3) and over it.
  const logProduct = 1 + logFactorial(k);
  return (logProduct + Math.log1p(Math.exp(-logProduct))) / Math.LN10;
}

/**
 * Log base 10 of a purely exponential lower bound, base^k.
 *
 * Before 2026 every known lower bound for R_k(3) had this shape. The best
 * constructive bases sit a little above 3; the exact value is not the point,
 * the *shape* is — exponential, against a factorial ceiling.
 */
export function log10ExponentialLowerBound(k: number, base = 3.199): number {
  return (k * Math.log(base)) / Math.LN10;
}

/**
 * Log base 10 of Astra's explicit lower bound,
 *
 *   ( (1/(6·e^38)) · k^(1/3) / log k )^k
 *
 * exactly as stated in the Lean certificate.
 *
 * IMPORTANT: this is an asymptotic statement, not a usable number. The constant
 * 1/(6·e^38) is about 5 × 10^-18, so the bracket does not exceed 1 until k is
 * astronomically large, and below that the "bound" is a positive number smaller
 * than one — true, and completely vacuous. Plot it only to show the shape, and
 * say so.
 */
export function log10AstraExplicitBound(k: number): number {
  if (k < 2) return Number.NEGATIVE_INFINITY;
  const bracket =
    Math.log(ASTRA_EXPLICIT_CONSTANT) + Math.log(k) / 3 - Math.log(Math.log(k));
  return (k * bracket) / Math.LN10;
}

/**
 * The dimension at which Astra's explicit bracket finally exceeds 1, so the
 * explicit bound starts saying anything at all.
 *
 * Solves (1/(6·e^38)) · k^(1/3) / log k = 1 by bisection. The answer is about
 * 1.7 × 10^58, which is the honest headline: the theorem is about the limit,
 * not about any k a person will ever write down. For comparison, there are
 * roughly 10^80 atoms in the observable universe.
 */
export function astraBoundBecomesMeaningfulAt(): number {
  const bracketLog = (k: number) =>
    Math.log(ASTRA_EXPLICIT_CONSTANT) + Math.log(k) / 3 - Math.log(Math.log(k));

  let low = Math.E + 1;
  let high = 1e300;
  for (let i = 0; i < 2000; i++) {
    const mid = Math.sqrt(low * high);
    if (bracketLog(mid) < 0) low = mid;
    else high = mid;
  }
  return high;
}

/**
 * The quantity Erdős asked about: R_k(3)^(1/k).
 *
 * He offered $100 for a proof that this stays bounded. Under the 2026 result it
 * grows like k^(1/3)/log k, so it diverges — and the prize question is answered
 * the other way. Returns the growth *shape*, not a value of R_k(3) itself.
 */
export function kthRootGrowthShape(k: number): number {
  if (k < 3) return 0;
  return Math.pow(k, 1 / 3) / Math.log(k);
}

/**
 * log10 of R_k(3) under the k^Theta(k) answer, with Theta taken as 1.
 * Used only to show the shape of the truth between the old bounds.
 */
export function log10ThetaShape(k: number): number {
  return (k * Math.log(k)) / Math.LN10;
}
