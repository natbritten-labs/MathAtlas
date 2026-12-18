/**
 * Bayes' theorem: a diagnostic test as natural frequencies, repeated tests, the arithmetic of
 * the Sally Clark case, and updating a belief about a coin one flip at a time.
 */

import { logBeta } from '@/lib/statistics/distributions';

export interface TestCounts {
  truePositives: number;
  falseNegatives: number;
  falsePositives: number;
  trueNegatives: number;
  /** P(ill | positive). */
  ppv: number;
  /** P(well | negative). */
  npv: number;
}

/** Expected counts in a population for a test with the given sensitivity and specificity. */
export function testCounts(population: number, prevalence: number, sensitivity: number, specificity: number): TestCounts {
  const ill = population * prevalence;
  const well = population - ill;
  const truePositives = ill * sensitivity;
  const falseNegatives = ill - truePositives;
  const trueNegatives = well * specificity;
  const falsePositives = well - trueNegatives;
  const pos = truePositives + falsePositives;
  const neg = trueNegatives + falseNegatives;
  return {
    truePositives,
    falseNegatives,
    falsePositives,
    trueNegatives,
    ppv: pos > 0 ? truePositives / pos : 0,
    npv: neg > 0 ? trueNegatives / neg : 0,
  };
}

/** P(ill | k positive results in a row), treating the results as independent given the truth. */
export function posteriorAfterPositives(prior: number, sensitivity: number, specificity: number, k: number): number {
  let p = prior;
  for (let i = 0; i < k; i++) {
    const num = p * sensitivity;
    const den = num + (1 - p) * (1 - specificity);
    p = den > 0 ? num / den : p;
  }
  return p;
}

/** Odds form: posterior odds = prior odds × likelihood ratio. */
export function posteriorFromOdds(prior: number, likelihoodRatio: number): number {
  if (prior <= 0) return 0;
  if (prior >= 1) return 1;
  const odds = (prior / (1 - prior)) * likelihoodRatio;
  return Number.isFinite(odds) ? odds / (1 + odds) : 1;
}

// ---------------------------------------------------------------------------
// The two explanations of two infant deaths
// ---------------------------------------------------------------------------

export interface TwoDeathsInputs {
  /** Chance of one sudden infant death in a family like this one. Meadow used 1 in 8,543. */
  sidsRate: number;
  /** How many times likelier a second SIDS death is, given a first (1 = independent). */
  sidsDependence: number;
  /** Chance that a baby in such a family is murdered by a parent. */
  murderRate: number;
  /** How many times likelier a second murder is, given a first. */
  murderDependence: number;
}

/**
 * Both explanations are rare. What matters is how rare each is compared with the other: the
 * chance of innocence given two deaths is P(two SIDS)/(P(two SIDS) + P(two murders)).
 */
export function twoDeaths(q: TwoDeathsInputs) {
  const twoSids = q.sidsRate * Math.min(1, q.sidsRate * q.sidsDependence);
  const twoMurders = q.murderRate * Math.min(1, q.murderRate * q.murderDependence);
  const total = twoSids + twoMurders;
  return {
    twoSids,
    twoMurders,
    /** The figure put to the jury: one SIDS death squared, as if independent. */
    squared: q.sidsRate * q.sidsRate,
    pInnocent: total > 0 ? twoSids / total : 0.5,
  };
}

// ---------------------------------------------------------------------------
// Updating a belief about a coin
// ---------------------------------------------------------------------------

/** A grid of candidate head-probabilities 0, 1/(m−1), …, 1. */
export function biasGrid(m = 101): number[] {
  return Array.from({ length: m }, (_, i) => i / (m - 1));
}

export type PriorShape = 'flat' | 'fair' | 'sceptical-of-fair';

/** Prior weights over the grid. */
export function priorWeights(grid: readonly number[], shape: PriorShape): number[] {
  const raw = grid.map((p) => {
    if (shape === 'flat') return 1;
    const bump = Math.exp(-((p - 0.5) ** 2) / (2 * 0.05 ** 2));
    return shape === 'fair' ? bump + 1e-3 : 1 - 0.95 * bump;
  });
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((w) => w / total);
}

/** Posterior after `heads` heads and `tails` tails, computed in logs so long runs stay finite. */
export function posteriorWeights(grid: readonly number[], prior: readonly number[], heads: number, tails: number): number[] {
  const logs = grid.map((p, i) => {
    if (prior[i] <= 0) return -Infinity;
    const lh = heads > 0 ? heads * Math.log(p) : 0;
    const lt = tails > 0 ? tails * Math.log(1 - p) : 0;
    return Math.log(prior[i]) + lh + lt;
  });
  const top = Math.max(...logs);
  if (!Number.isFinite(top)) return prior.slice();
  const w = logs.map((l) => (Number.isFinite(l) ? Math.exp(l - top) : 0));
  const total = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / total);
}

export function gridMean(grid: readonly number[], w: readonly number[]): number {
  return grid.reduce((s, p, i) => s + p * w[i], 0);
}

/** The narrowest central interval holding at least `mass` of the weights: [lo, hi]. */
export function gridInterval(grid: readonly number[], w: readonly number[], mass = 0.95): [number, number] {
  const tail = (1 - mass) / 2;
  let acc = 0;
  let lo = grid[0];
  for (let i = 0; i < grid.length; i++) {
    acc += w[i];
    if (acc > tail) {
      lo = grid[i];
      break;
    }
  }
  acc = 0;
  let hi = grid[grid.length - 1];
  for (let i = grid.length - 1; i >= 0; i--) {
    acc += w[i];
    if (acc > tail) {
      hi = grid[i];
      break;
    }
  }
  return [lo, hi];
}

/** Density of Beta(a, b) at x, for checking the flat-prior grid against the exact posterior. */
export function betaDensity(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0;
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logBeta(a, b));
}
