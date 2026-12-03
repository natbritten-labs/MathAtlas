/**
 * Counting the microstates of a horizon.
 *
 * Treat the horizon as an isolated horizon: an inner boundary of space punctured
 * by the links of a spin network. Each puncture of spin j contributes
 * 8 pi gamma sqrt(j(j+1)) Planck areas to the horizon and 2j+1 orientations to
 * the state count. Fix the total area and count -- the log of the number of
 * states comes out proportional to the area, which is the Bekenstein-Hawking
 * result, and the proportionality constant fixes the Barbero-Immirzi parameter.
 */

import { BARBERO_IMMIRZI, GAMMA_SPIN_HALF_COUNT } from './constants';
import { punctureArea, spinLadder } from './spectra';

/** The Bekenstein-Hawking entropy of a horizon of the given area, in Planck areas. */
export function bekensteinHawking(areaPlanck: number): number {
  return areaPlanck / 4;
}

/**
 * The simplified count in which every puncture carries j = 1/2. Then a horizon of
 * area A has N = A / (4 sqrt(3) pi gamma) punctures, each contributing a factor
 * of 2, so S = N ln 2. Demanding S = A/4 gives gamma = ln2 / (pi sqrt3).
 */
function spinHalfPunctureCount(areaPlanck: number, gamma: number = BARBERO_IMMIRZI): number {
  return areaPlanck / punctureArea(0.5, gamma);
}

export function spinHalfEntropy(areaPlanck: number, gamma: number = BARBERO_IMMIRZI): number {
  return spinHalfPunctureCount(areaPlanck, gamma) * Math.LN2;
}

/** The gamma that makes the simplified count reproduce A/4 exactly. */
export function gammaFromSpinHalfCount(): number {
  return GAMMA_SPIN_HALF_COUNT;
}

export interface CountingResult {
  /** Natural log of the number of horizon states below the area cutoff. */
  logStates: number;
  /** Entropy per unit area, which the counting is supposed to pin at 1/4. */
  slope: number;
  /** Fraction of the entropy carried by each spin, to show that j = 1/2 dominates. */
  spinWeights: { spin: number; weight: number }[];
}

/**
 * The fuller count: sum over all ordered sequences of punctures whose total area
 * does not exceed the horizon area, weighting each puncture of spin j by its
 * 2j+1 orientations.
 *
 * Ordered sequences are the right thing to count because the punctures sit at
 * distinguishable points of the horizon. The recursion
 *
 *     N(A) = sum_j (2j+1) N(A - a_j)
 *
 * is solved here by discretising the area axis; the answer grows exponentially in
 * A, so log N is linear in A and the slope is the entropy density.
 */
export function countHorizonStates(
  areaPlanck: number,
  gamma: number = BARBERO_IMMIRZI,
  jMax = 4,
  resolution = 0.02
): CountingResult {
  const ladder = spinLadder(jMax);
  const costs = ladder.map((j) => Math.round(punctureArea(j, gamma) / resolution));
  const weights = ladder.map((j) => 2 * j + 1);
  const bins = Math.max(1, Math.round(areaPlanck / resolution));

  // Work with logs so the exponential growth does not overflow.
  const logCount = new Float64Array(bins + 1).fill(-Infinity);
  logCount[0] = 0;
  const contribution = new Float64Array(ladder.length).fill(-Infinity);

  for (let bin = 1; bin <= bins; bin++) {
    let max = -Infinity;
    for (let i = 0; i < ladder.length; i++) {
      const previous = bin - costs[i];
      contribution[i] = previous >= 0 ? logCount[previous] + Math.log(weights[i]) : -Infinity;
      if (contribution[i] > max) max = contribution[i];
    }
    if (max === -Infinity) {
      logCount[bin] = -Infinity;
      continue;
    }
    let sum = 0;
    for (let i = 0; i < ladder.length; i++) sum += Math.exp(contribution[i] - max);
    logCount[bin] = max + Math.log(sum);
  }

  // Entropy weight of each spin: its share of the final sum.
  let max = -Infinity;
  for (let i = 0; i < ladder.length; i++) {
    const previous = bins - costs[i];
    contribution[i] = previous >= 0 ? logCount[previous] + Math.log(weights[i]) : -Infinity;
    if (contribution[i] > max) max = contribution[i];
  }
  const shares = ladder.map((_, i) => Math.exp(contribution[i] - max));
  const shareTotal = shares.reduce((s, v) => s + v, 0) || 1;

  const logStates = logCount[bins];
  return {
    logStates: Number.isFinite(logStates) ? logStates : 0,
    slope: Number.isFinite(logStates) ? logStates / areaPlanck : 0,
    spinWeights: ladder.map((spin, i) => ({ spin, weight: shares[i] / shareTotal })),
  };
}

/**
 * Solve for the gamma at which the full count reproduces S = A/4, by bisection on
 * the entropy density. This is what "the Barbero-Immirzi parameter is fixed by
 * black hole entropy" means operationally.
 */
export function gammaFromFullCount(areaPlanck = 200, jMax = 4, resolution = 0.02): number {
  const slopeAt = (gamma: number) => countHorizonStates(areaPlanck, gamma, jMax, resolution).slope;
  let lo = 0.05;
  let hi = 1.5;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    // Larger gamma means larger area per puncture, so fewer punctures and a smaller slope.
    if (slopeAt(mid) > 0.25) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Hawking temperature of a Schwarzschild horizon of the given area, in Planck units. */
export function hawkingTemperature(areaPlanck: number): number {
  const radius = Math.sqrt(areaPlanck / (4 * Math.PI));
  return 1 / (8 * Math.PI * (radius / 2));
}
