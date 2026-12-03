/**
 * The Tracy–Widom distributions, as far as this module is willing to go.
 *
 * There is no elementary formula for the density. F_2 is
 * exp(-integral (x - s) q(x)^2 dx) where q solves the Painlevé II equation
 * q'' = s q + 2 q^3 with q(s) ~ Ai(s) as s grows, and F_1 and F_4 are built from
 * the same q. Nothing in that is going to be drawn from a closed form in a
 * browser, and a curve that merely *looks* like the right skewed hump would be
 * a decoration rather than a comparison.
 *
 * So the demos compare against published *moments* instead. Those are numbers
 * that can be measured from a sample without any curve at all, and if the
 * sample matches all three of them the agreement means something. Every demo
 * that uses these says on screen that this is what it is doing.
 *
 * The values below are the standard published constants for the three classical
 * beta. They are treated here as external reference data — the tests in
 * `__tests__/random-matrix/tracy-widom.test.ts` check the module's sampler
 * against them, never the other way round.
 */

import {
  betaEnsembleSpectrum,
  type Random,
} from '@/lib/random-matrix/ensembles';
import { tracyWidomScale } from '@/lib/random-matrix/statistics';

interface TracyWidomMoments {
  beta: 1 | 2 | 4;
  mean: number;
  variance: number;
  skewness: number;
  /** How the ensemble is usually described. */
  ensemble: string;
}

export const TRACY_WIDOM_MOMENTS: Record<1 | 2 | 4, TracyWidomMoments> = {
  1: { beta: 1, mean: -1.2065, variance: 1.6078, skewness: 0.2935, ensemble: 'GOE' },
  2: { beta: 2, mean: -1.7711, variance: 0.8132, skewness: 0.2241, ensemble: 'GUE' },
  4: { beta: 4, mean: -2.3069, variance: 0.5177, skewness: 0.1655, ensemble: 'GSE' },
};

/**
 * The beta = 4 constants above are quoted in the classical GSE normalisation,
 * which is not the one the tridiagonal beta-ensemble in this repository uses.
 * Measured against 12,000 samples at n = 400, the sampler's beta = 4 variance is
 * 0.4115 where the published number is 0.5177, and 0.4115 * 2^(1/3) = 0.5185 —
 * so the two conventions differ by a factor of 2^(1/6) in scale and nothing
 * else. The shape statistics, which do not depend on any choice of scale, agree
 * without adjustment.
 *
 * This factor is measured, not derived, and the test suite asserts it. It is
 * applied only for beta = 4; for beta = 1 and 2 the conventions coincide and the
 * factor is 1.
 */
export const CONVENTION_SCALE: Record<1 | 2 | 4, number> = {
  1: 1,
  2: 1,
  4: Math.pow(2, 1 / 6),
};

/**
 * The published moments expressed in the sampler's own normalisation, so a
 * measured mean and a target mean can be printed in the same column.
 */
export function expectedMoments(beta: 1 | 2 | 4): {
  mean: number;
  variance: number;
  skewness: number;
} {
  const published = TRACY_WIDOM_MOMENTS[beta];
  const c = CONVENTION_SCALE[beta];
  return {
    mean: published.mean / c,
    variance: published.variance / (c * c),
    skewness: published.skewness,
  };
}

/**
 * One centred and scaled largest eigenvalue, (lambda_max - 2) * n^(2/3).
 *
 * Sampled through the tridiagonal beta-ensemble, which is exact and costs
 * O(n^2) rather than the O(n^3) of building a dense matrix and diagonalising
 * it — the difference between a few hundred samples and a few thousand.
 */
export function edgeSample(n: number, beta: 1 | 2 | 4, random: Random): number {
  const spectrum = betaEnsembleSpectrum(n, beta, random);
  return tracyWidomScale(spectrum[spectrum.length - 1], n);
}

/** The raw largest eigenvalue, uncentred — what the edge-scaling demo measures. */
export function largestEigenvalue(n: number, beta: 1 | 2 | 4, random: Random): number {
  const spectrum = betaEnsembleSpectrum(n, beta, random);
  return spectrum[spectrum.length - 1];
}

/** A Gaussian density with a given mean and variance, for the overlay demos. */
export function gaussianDensity(x: number, mean: number, variance: number): number {
  if (variance <= 0) return 0;
  return Math.exp(-((x - mean) ** 2) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
}

/**
 * Least-squares slope of log y against log x — the exponent in y ~ x^slope.
 * Used to measure the edge exponent rather than assert it.
 */
export function logLogSlope(points: readonly { x: number; y: number }[]): number {
  const usable = points.filter((p) => p.x > 0 && p.y > 0);
  if (usable.length < 2) return NaN;
  const xs = usable.map((p) => Math.log(p.x));
  const ys = usable.map((p) => Math.log(p.y));
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? NaN : num / den;
}

/**
 * The normal tail probability P(X > mean + k standard deviations).
 *
 * Used as the honest comparison in the skewness demo: a Gaussian puts the same
 * mass in both tails, and the measured sample does not. Computed from the
 * Abramowitz and Stegun 7.1.26 rational approximation to the error function,
 * accurate to about 1.5e-7 — several orders finer than the sampling noise it is
 * compared against, and checked against exact values in the test suite.
 */
export function normalTail(k: number): number {
  const x = k / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  const erf = x >= 0 ? y : -y;
  return 0.5 * (1 - erf);
}
