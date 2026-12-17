/**
 * Statistics of Collatz orbits: leading digits against Benford's law, and total stopping times
 * against the random-walk model.
 *
 * Benford's law to base 10 says the leading digit d appears with frequency log₁₀(1 + 1/d), which
 * holds for a sequence exactly when log₁₀ of its terms is uniformly distributed mod 1 (Diaconis
 * 1977). Lagarias and Soundararajan ("Benford's law for the 3x + 1 function", J. London Math. Soc.
 * 74 (2006) 289–303, Theorem 2.1) proved that for X ≥ 2^N, all but at most c(B) N^{−1/36} X seeds
 * x₀ ≤ X have first N iterates of T whose base-B logarithms have discrepancy at most 2 N^{−1/36}.
 * Kontorovich and Miller (Acta Arith. 120 (2005) 269–297) had shown a related statement for ratios
 * of odd iterates in a double limit.
 *
 * The random-walk model: each shortcut step T(n) = n/2 or (3n + 1)/2 multiplies by about 1/2 or
 * 3/2 with equal chance, so ln n performs a walk with drift μ = −½ ln(4/3) and step variance
 * s² = (ln 3)²/4. Its first passage from ln n down to 0 takes about ln n/|μ| = 6.952 ln n steps
 * (the constant 2/ln(4/3) ≈ 6.95212 of Lagarias–Weiss 1992), with variance ln n · s²/|μ|³, so
 * (σ∞(n) − 6.952 ln n)/√(ln n) is roughly normal with standard deviation about 10.07.
 */

import { ONE, ZERO, THREE, log10Big, logBig } from './core';
import type { Rng } from '@/lib/rl/random';

/** Benford's frequencies log₁₀(1 + 1/d), indexed 1..9 (index 0 is 0). */
export const BENFORD: readonly number[] = [0, ...Array.from({ length: 9 }, (_, i) => Math.log10(1 + 1 / (i + 1)))];

/** The leading decimal digit of a positive integer (exact, from its digits). */
export function leadingDigit(n: bigint | number): number {
  if (typeof n === 'number') {
    if (!(n > 0) || !Number.isFinite(n)) throw new RangeError('leadingDigit needs a positive number');
    const e = n.toExponential(15);
    return Number(e[0]);
  }
  if (n <= ZERO) throw new RangeError('leadingDigit needs a positive integer');
  return Number(n.toString()[0]);
}

/** How many of the values start with each digit 1..9 (index 0 unused). */
export function digitCounts(values: Iterable<bigint | number>): number[] {
  const c = new Array(10).fill(0);
  for (const v of values) c[leadingDigit(v)]++;
  return c;
}

/** Pearson's chi-squared statistic of digit counts against Benford's law (8 degrees of freedom). */
export function chiSquared(counts: readonly number[]): number {
  const total = counts.slice(1, 10).reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  let x = 0;
  for (let d = 1; d <= 9; d++) {
    const e = total * BENFORD[d];
    x += (counts[d] - e) ** 2 / e;
  }
  return x;
}

/** The 5% critical value of chi-squared with 8 degrees of freedom. */
export const CHI2_8_CRITICAL = 15.507;

/** Total variation distance between the digit proportions and Benford's law. */
export function benfordDistance(counts: readonly number[]): number {
  const total = counts.slice(1, 10).reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  let s = 0;
  for (let d = 1; d <= 9; d++) s += Math.abs(counts[d] / total - BENFORD[d]);
  return s / 2;
}

/** The fractional part of log₁₀ n: where n sits on the "mantissa circle". */
export function mantissa(n: bigint | number): number {
  // From the significant digits, so exact powers of 10 give exactly 0.
  const digits = typeof n === 'number' ? n.toExponential(15).replace(/e.*$/, '').replace('.', '') : n.toString().slice(0, 16);
  const m = Math.log10(Number(`${digits[0]}.${digits.slice(1)}`));
  return m >= 1 ? 0 : Math.max(0, m);
}

/**
 * The discrepancy D of numbers in [0, 1): the largest gap between the proportion falling in an
 * interval and the interval's length, over all intervals (the translation-invariant version used by
 * Lagarias and Soundararajan, computed as D⁺ + D⁻ from the sorted values).
 */
export function discrepancy(values: readonly number[]): number {
  const n = values.length;
  if (n === 0) return 0;
  const s = Float64Array.from(values).sort();
  let plus = 0;
  let minus = 0;
  for (let i = 0; i < n; i++) {
    plus = Math.max(plus, (i + 1) / n - s[i]);
    minus = Math.max(minus, s[i] - i / n);
  }
  return Math.min(1, plus + minus);
}

/** Lagarias–Soundararajan's bound 2N^{−1/36} on the discrepancy of the first N iterates. */
export function lsBound(N: number): number {
  return 2 * Math.max(1, N) ** (-1 / 36);
}

/** The values of the orbit of n under the shortcut map T, from n until 1 (or `maxSteps` steps). */
export function shortcutOrbit(n: bigint, maxSteps = 200_000): bigint[] {
  if (n < ONE) throw new RangeError('shortcutOrbit needs a positive integer');
  const values = [n];
  let x = n;
  while (x !== ONE && values.length <= maxSteps) {
    x = (x & ONE) === ZERO ? x >> ONE : (THREE * x + ONE) >> ONE;
    values.push(x);
  }
  return values;
}

/** Total stopping time under T: shortcut steps from n to 1, or null past `maxSteps`. */
export function shortcutStoppingTime(n: bigint, maxSteps = 1_000_000): number | null {
  if (n < ONE) throw new RangeError('shortcutStoppingTime needs a positive integer');
  let x = n;
  let k = 0;
  while (x !== ONE) {
    if (k >= maxSteps) return null;
    x = (x & ONE) === ZERO ? x >> ONE : (THREE * x + ONE) >> ONE;
    k++;
  }
  return k;
}

/** Drift, step variance and the resulting first-passage constants of the random-walk model. */
export const WALK = (() => {
  const drift = -0.5 * Math.log(4 / 3);
  const stepVariance = Math.log(3) ** 2 / 4;
  return {
    drift,
    stepVariance,
    /** Expected T-steps per unit of ln n: 2/ln(4/3) ≈ 6.95212. */
    meanPerLog: 1 / -drift,
    /** Standard deviation of (σ∞ − 6.952 ln n)/√ln n: √(s²/|μ|³) ≈ 10.07. */
    sdPerRootLog: Math.sqrt(stepVariance / (-drift) ** 3),
  };
})();

/** The normalised stopping time (σ∞(n) − 6.952 ln n)/√ln n. */
export function normalisedStoppingTime(n: bigint, steps: number): number {
  const L = Math.max(1e-9, logBig(n));
  return (steps - WALK.meanPerLog * L) / Math.sqrt(L);
}

/** The standard normal CDF, by the Abramowitz–Stegun 7.1.26 approximation of erf (error < 1.5 × 10⁻⁷). */
export function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

/** Kolmogorov–Smirnov distance between a sample and N(mean, sd²). */
export function ksNormal(values: readonly number[], mean: number, sd: number): number {
  const n = values.length;
  if (n === 0 || !(sd > 0)) return 0;
  const s = Float64Array.from(values).sort();
  let d = 0;
  for (let i = 0; i < n; i++) {
    const F = normalCdf((s[i] - mean) / sd);
    d = Math.max(d, Math.abs((i + 1) / n - F), Math.abs(F - i / n));
  }
  return d;
}

/**
 * Sequences to compare on the mantissa circle, as their log₁₀ values (computed exactly in
 * logarithms, so 2^k and 3^k need no BigInt): the T-orbit of a start, powers of 2 and of 3, the
 * whole numbers 1..N, and the random-walk model of the orbit, with seeded coin flips.
 */
export type MantissaSequence = 'orbit' | 'powers-2' | 'powers-3' | 'integers' | 'model';

export function mantissaSequence(kind: MantissaSequence, count: number, start: bigint, rng: Rng): number[] {
  const out: number[] = [];
  switch (kind) {
    case 'orbit': {
      const values = shortcutOrbit(start, count - 1);
      for (const v of values) out.push(mantissa(v));
      return out;
    }
    case 'powers-2':
      for (let k = 0; k < count; k++) out.push(frac(k * Math.LOG10E * Math.LN2));
      return out;
    case 'powers-3':
      for (let k = 0; k < count; k++) out.push(frac(k * Math.log10(3)));
      return out;
    case 'integers':
      for (let k = 1; k <= count; k++) out.push(frac(Math.log10(k)));
      return out;
    case 'model': {
      let y = log10Big(start);
      const up = Math.log10(1.5);
      const down = Math.log10(0.5);
      for (let k = 0; k < count; k++) {
        out.push(frac(y));
        y += rng() < 0.5 ? up : down;
      }
      return out;
    }
  }
}

function frac(x: number): number {
  return x - Math.floor(x);
}
