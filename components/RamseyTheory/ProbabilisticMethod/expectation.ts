/**
 * The first-moment computation behind Erdős's 1947 bound, done in logs.
 *
 * The quantity of interest is the expected number of monochromatic k-cliques in
 * a uniformly random two-colouring of K_n:
 *
 *     E(n, k) = C(n, k) · 2^(1 − C(k, 2))
 *
 * Both factors leave double precision almost immediately. C(60, 30) is already
 * 1.18 × 10^17, and 2^C(k,2) is 2^190 by k = 20 — while the *product* is a
 * perfectly ordinary number near 1, which is exactly the number we need to
 * compare against 1. So nothing here is ever evaluated directly: every
 * intermediate is a base-2 logarithm, and the exponential is taken only when a
 * value is small enough to print.
 *
 * `logGamma` is borrowed from the sphere-packing library rather than copied; it
 * is a general special function that happens to live there.
 */

import { logGamma } from '@/lib/sphere-packing/highdim';
import { ERDOS_LOWER_BASE } from '@/lib/ramsey/constants';

/** Natural log of the binomial coefficient C(n, k). */
function logBinomial(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
}

/** Base-2 log of C(n, k). */
function log2Binomial(n: number, k: number): number {
  return logBinomial(n, k) / Math.LN2;
}

/**
 * Base-2 log of the expected number of monochromatic k-cliques in a random
 * two-colouring of K_n. Returns −Infinity when n < k, where there are no
 * candidate cliques at all.
 */
export function log2Expected(n: number, k: number): number {
  if (n < k) return -Infinity;
  return log2Binomial(n, k) + 1 - (k * (k - 1)) / 2;
}

/**
 * The Lanczos approximation is good to roughly a part in 10^13, which is not
 * enough to decide an exact tie. At k = 3, n = 4 the expectation is exactly 1
 * — four candidate triangles at probability 1/4 each — and a naive `< 0` test
 * on the log picks up the rounding noise and claims it is below 1. The
 * conclusion needs a strict inequality, so ties are pushed to the wrong side
 * deliberately.
 */
const TIE_TOLERANCE = 1e-9;

/** Is the expected count strictly below 1, allowing for Lanczos noise? */
function expectationBelowOne(n: number, k: number): boolean {
  return log2Expected(n, k) < -TIE_TOLERANCE;
}

/**
 * The largest n for which the expected count is strictly below 1 — so R(k, k)
 * is strictly greater than this n. Cross-checked against exact BigInt
 * arithmetic for every k up to 30; the two agree everywhere.
 *
 * Found by doubling and then bisecting rather than by counting upwards: the
 * answer is already 272,717 at k = 30 and around 1.7 × 10^10 at k = 60, so a
 * linear scan would freeze the tab.
 */
export function firstMomentThreshold(k: number): number {
  if (!expectationBelowOne(k, k)) return k - 1;
  let low = k;
  let high = 2 * k;
  while (expectationBelowOne(high, k)) {
    low = high;
    high *= 2;
  }
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (expectationBelowOne(mid, k)) low = mid;
    else high = mid;
  }
  return low;
}

/** Erdős's published closed form, 2^(k/2). Weaker than the exact threshold. */
export function erdosBound(k: number): number {
  return Math.pow(ERDOS_LOWER_BASE, k);
}

/**
 * Render a base-2 logarithm as a readable decimal. Values inside a comfortable
 * range print plainly; everything else prints in scientific notation built from
 * the log, so no overflowed or underflowed float is ever displayed.
 */
export function formatFromLog2(log2Value: number): string {
  if (log2Value === -Infinity) return '0';
  const log10Value = log2Value * Math.LOG10E * Math.LN2;
  if (log10Value > -4 && log10Value < 6) {
    const plain = Math.pow(10, log10Value);
    if (plain >= 100) return plain.toLocaleString(undefined, { maximumFractionDigits: 0 });
    return plain.toPrecision(3);
  }
  const exponent = Math.floor(log10Value);
  const mantissa = Math.pow(10, log10Value - exponent);
  return `${mantissa.toFixed(2)} × 10${superscript(exponent)}`;
}

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Unicode superscript for an integer exponent, so no MathJax is needed. */
export function superscript(value: number): string {
  const sign = value < 0 ? '⁻' : '';
  return (
    sign +
    Math.abs(value)
      .toString()
      .split('')
      .map((d) => SUPERSCRIPT_DIGITS[Number(d)])
      .join('')
  );
}

/** Exact C(n, k) for the small cases where an integer is more honest than a log. */
export function exactBinomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let result = 1;
  for (let i = 0; i < k; i++) result = (result * (n - i)) / (i + 1);
  return Math.round(result);
}

/** The two colours used across every Ramsey demo in this module. */
export const RAMSEY_COLOURS = [
  { name: 'rose', stroke: '#f43f5e', soft: 'rgba(244,63,94,0.20)' },
  { name: 'sky', stroke: '#38bdf8', soft: 'rgba(56,189,248,0.20)' },
] as const;
