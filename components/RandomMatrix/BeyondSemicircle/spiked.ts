/**
 * Spiked sample covariance: the Baik–Ben Arous–Péché picture.
 *
 * The Marchenko–Pastur law says where the eigenvalues of a pure-noise sample
 * covariance matrix land. This file adds the thing a practitioner actually
 * wants: a real signal buried in that noise, and the question of when it
 * becomes visible.
 *
 * Population covariance is the identity plus one rank-one bump,
 * Sigma = I + h vv^T, so the population has a single eigenvalue 1 + h and the
 * rest are 1. The sample covariance of n draws in p dimensions then shows a
 * detached eigenvalue only if the bump is big enough, and "big enough" has an
 * exact answer that depends on the aspect ratio lambda = p / n.
 *
 * The two predictions below are checked against simulation in
 * `__tests__/random-matrix/beyond-semicircle.test.ts`.
 */

import { gaussian, type Random } from '@/lib/random-matrix/ensembles';
import { symmetricEigenvalues } from '@/lib/random-matrix/eigen';

/**
 * The smallest population spike 1 + h that produces a detached sample
 * eigenvalue, as a value of h. Below sqrt(lambda) the signal hides inside the
 * noise bulk no matter how much data you have at this aspect ratio.
 */
export function spikeThreshold(lambda: number): number {
  return Math.sqrt(lambda);
}

/**
 * Where the detached sample eigenvalue sits, for a population spike 1 + h above
 * the threshold: (1 + h)(1 + lambda / h).
 *
 * Note that it is strictly larger than the population value 1 + h — the sample
 * eigenvalue is biased upwards, which is the second thing this correction buys
 * you. Below the threshold there is no detached eigenvalue and the formula is
 * not meaningful; callers get the bulk edge instead.
 */
export function spikeLocation(h: number, lambda: number): number {
  if (h <= spikeThreshold(lambda)) return (1 + Math.sqrt(lambda)) ** 2;
  return (1 + h) * (1 + lambda / h);
}

/**
 * Sample covariance eigenvalues for p variables and n observations drawn from
 * the population covariance I + h vv^T.
 *
 * The signal is injected along a single coordinate direction, which costs no
 * generality: the spectrum of a covariance matrix does not know which way the
 * axes point.
 */
export function spikedWishartSpectrum(
  p: number,
  nSamples: number,
  h: number,
  random: Random,
): number[] {
  const amplitude = Math.sqrt(Math.max(0, h));
  const x = Array.from({ length: p }, () =>
    Array.from({ length: nSamples }, () => gaussian(random)),
  );
  // Add a common factor to the first coordinate: that row picks up variance h,
  // so the population covariance becomes I + h e1 e1^T exactly.
  if (amplitude > 0) {
    for (let k = 0; k < nSamples; k++) x[0][k] += amplitude * gaussian(random);
  }

  const s = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < p; i++) {
    for (let j = i; j < p; j++) {
      let sum = 0;
      for (let k = 0; k < nSamples; k++) sum += x[i][k] * x[j][k];
      const value = sum / nSamples;
      s[i][j] = value;
      s[j][i] = value;
    }
  }
  return symmetricEigenvalues(s);
}
