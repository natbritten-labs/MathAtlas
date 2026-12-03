/**
 * Bayesian statistics for the Statistics module.
 *
 * Three pieces, one per demo of the lesson:
 *  - a proportion θ with any prior at all, updated on a grid (so a prior drawn
 *    freehand works), beside the exact beta–binomial results it should match;
 *  - a random-walk Metropolis sampler in two dimensions with its diagnostics,
 *    and the posterior of the logistic model for the Challenger flights;
 *  - James–Stein and empirical-Bayes shrinkage of many means at once.
 */

import { CHALLENGER } from './datasets';
import { mean, type Interval } from './describe';
import { betaCdf, betaPdf, betaQuantile, binomialPmf, logBeta, logChoose } from './distributions';
import { fitLogistic, logistic } from './models';
import { binomial, normal, randn, type Rng } from './random';

// ---------------------------------------------------------------------------
// A proportion on a grid
// ---------------------------------------------------------------------------

/**
 * The interval [0, 1] is cut into this many equal cells; a distribution for θ
 * is a density value at the midpoint of each cell, scaled so that the values
 * average 1 (which makes the cell masses sum to 1).
 */
export const GRID_CELLS = 400;

/** The midpoint of cell i. */
export function gridTheta(i: number, cells = GRID_CELLS): number {
  return (i + 0.5) / cells;
}

/**
 * Rescale non-negative heights into a density on the grid. Heights that are
 * all zero stay all zero: there is nothing to normalise.
 */
export function normaliseDensity(heights: ArrayLike<number>): Float64Array {
  const cells = heights.length;
  const out = new Float64Array(cells);
  let total = 0;
  for (let i = 0; i < cells; i++) total += Math.max(0, heights[i]);
  if (!(total > 0)) return out;
  for (let i = 0; i < cells; i++) out[i] = (Math.max(0, heights[i]) * cells) / total;
  return out;
}

/** The flat prior: every value of θ equally plausible beforehand. */
export function flatPrior(cells = GRID_CELLS): Float64Array {
  return new Float64Array(cells).fill(1);
}

/** A Beta(a, b) prior on the grid. */
export function betaPrior(a: number, b: number, cells = GRID_CELLS): Float64Array {
  const heights = new Float64Array(cells);
  for (let i = 0; i < cells; i++) heights[i] = betaPdf(gridTheta(i, cells), a, b);
  return normaliseDensity(heights);
}

/**
 * Posterior ∝ prior × likelihood for k successes in n trials, cell by cell.
 * Worked in logarithms so that thousands of observations do not underflow.
 * Wherever the prior is exactly zero the posterior is exactly zero, whatever
 * the data say.
 */
export function gridPosterior(prior: ArrayLike<number>, k: number, n: number): Float64Array {
  const cells = prior.length;
  const logs = new Float64Array(cells);
  let best = -Infinity;
  for (let i = 0; i < cells; i++) {
    if (!(prior[i] > 0)) {
      logs[i] = -Infinity;
      continue;
    }
    const theta = gridTheta(i, cells);
    logs[i] = Math.log(prior[i]) + k * Math.log(theta) + (n - k) * Math.log(1 - theta);
    if (logs[i] > best) best = logs[i];
  }
  const heights = new Float64Array(cells);
  if (best === -Infinity) return heights;
  for (let i = 0; i < cells; i++) heights[i] = Math.exp(logs[i] - best);
  return normaliseDensity(heights);
}

/** The mean of a grid density. */
export function gridMean(density: ArrayLike<number>): number {
  const cells = density.length;
  let total = 0;
  for (let i = 0; i < cells; i++) total += density[i] * gridTheta(i, cells);
  return total / cells;
}

/** The value of θ below which a fraction p of the probability lies (linear within a cell). */
function gridQuantile(density: ArrayLike<number>, p: number): number {
  const cells = density.length;
  let below = 0;
  for (let i = 0; i < cells; i++) {
    const mass = density[i] / cells;
    if (below + mass >= p && mass > 0) return (i + (p - below) / mass) / cells;
    below += mass;
  }
  return 1;
}

/** The equal-tailed credible interval: it holds `level` of the posterior probability. */
export function gridInterval(density: ArrayLike<number>, level = 0.95): Interval {
  return { lo: gridQuantile(density, (1 - level) / 2), hi: gridQuantile(density, (1 + level) / 2) };
}

/** The probability that θ exceeds x. */
export function gridProbabilityAbove(density: ArrayLike<number>, x: number): number {
  const cells = density.length;
  const position = Math.min(cells, Math.max(0, x * cells));
  const cell = Math.min(cells - 1, Math.floor(position));
  let total = density[cell] * (cell + 1 - position);
  for (let i = cell + 1; i < cells; i++) total += density[i];
  return total / cells;
}

/**
 * Total variation distance between two grid densities: the largest
 * difference in the probability they give to any set. 0 when they agree,
 * 1 when they never overlap.
 */
export function totalVariation(p: ArrayLike<number>, q: ArrayLike<number>): number {
  let total = 0;
  for (let i = 0; i < p.length; i++) total += Math.abs(p[i] - q[i]);
  return total / (2 * p.length);
}

// ---------------------------------------------------------------------------
// Beta–binomial: the same update with a formula
// ---------------------------------------------------------------------------

export interface BetaParams {
  a: number;
  b: number;
}

/** A Beta(a, b) prior and k successes in n trials give a Beta(a + k, b + n − k) posterior. */
export function betaUpdate(prior: BetaParams, k: number, n: number): BetaParams {
  return { a: prior.a + k, b: prior.b + n - k };
}

export function betaMean({ a, b }: BetaParams): number {
  return a / (a + b);
}

/** The equal-tailed credible interval of a beta distribution. */
export function betaInterval({ a, b }: BetaParams, level = 0.95): Interval {
  return { lo: betaQuantile((1 - level) / 2, a, b), hi: betaQuantile((1 + level) / 2, a, b) };
}

/** P(θ > x) under a beta distribution. */
export function betaProbabilityAbove({ a, b }: BetaParams, x: number): number {
  return 1 - betaCdf(x, a, b);
}

/**
 * Posterior predictive probability of j successes in the next m trials, with
 * the uncertainty about θ averaged out (the beta–binomial distribution).
 */
export function betaPredictive({ a, b }: BetaParams, m: number, j: number): number {
  if (j < 0 || j > m) return 0;
  return Math.exp(logChoose(m, j) + logBeta(a + j, b + m - j) - logBeta(a, b));
}

/** The flat-prior 95% credible interval for every possible count k = 0 … n. */
export function flatPriorIntervals(n: number, level = 0.95): Interval[] {
  return Array.from({ length: n + 1 }, (_, k) => betaInterval(betaUpdate({ a: 1, b: 1 }, k, n), level));
}

/**
 * How often the flat-prior credible interval contains θ over repeated
 * datasets of size n: its frequentist coverage, summed exactly over the
 * binomial distribution of the count.
 */
export function credibleCoverage(n: number, theta: number, level = 0.95): number {
  const intervals = flatPriorIntervals(n, level);
  let total = 0;
  for (let k = 0; k <= n; k++) {
    if (intervals[k].lo <= theta && theta <= intervals[k].hi) total += binomialPmf(k, n, theta);
  }
  return total;
}

// ---------------------------------------------------------------------------
// Random-walk Metropolis in two dimensions
// ---------------------------------------------------------------------------

export type LogTarget = (x: number, y: number) => number;

export interface ChainState {
  x: number;
  y: number;
  /** Log of the (unnormalised) target density at the current position. */
  logp: number;
}

export interface MetropolisMove {
  fromX: number;
  fromY: number;
  /** The proposed position, whether or not the walker went there. */
  toX: number;
  toY: number;
  /** Target density at the proposal divided by the density at the current position. */
  ratio: number;
  accepted: boolean;
}

export function startChain(logTarget: LogTarget, x: number, y: number): ChainState {
  return { x, y, logp: logTarget(x, y) };
}

/**
 * One Metropolis step, updating `state` in place. Propose a normal jump with
 * standard deviations `scale`; move there if the target is higher, and
 * otherwise with probability equal to the ratio of the two densities. Only
 * the ratio is used, so the target need not be normalised.
 */
export function metropolisStep(
  logTarget: LogTarget,
  state: ChainState,
  scale: readonly [number, number],
  rng: Rng,
): MetropolisMove {
  const toX = state.x + scale[0] * randn(rng);
  const toY = state.y + scale[1] * randn(rng);
  const logp = logTarget(toX, toY);
  const ratio = Math.exp(logp - state.logp);
  const accepted = ratio >= 1 || rng() < ratio;
  const move = { fromX: state.x, fromY: state.y, toX, toY, ratio, accepted };
  if (accepted) {
    state.x = toX;
    state.y = toY;
    state.logp = logp;
  }
  return move;
}

export interface Chain {
  xs: Float64Array;
  ys: Float64Array;
  logps: Float64Array;
  acceptanceRate: number;
}

/** Run the sampler for `steps` steps from a starting point, recording every position. */
export function runMetropolis(
  logTarget: LogTarget,
  start: readonly [number, number],
  scale: readonly [number, number],
  steps: number,
  rng: Rng,
): Chain {
  const state = startChain(logTarget, start[0], start[1]);
  const xs = new Float64Array(steps);
  const ys = new Float64Array(steps);
  const logps = new Float64Array(steps);
  let accepted = 0;
  for (let i = 0; i < steps; i++) {
    if (metropolisStep(logTarget, state, scale, rng).accepted) accepted++;
    xs[i] = state.x;
    ys[i] = state.y;
    logps[i] = state.logp;
  }
  return { xs, ys, logps, acceptanceRate: steps ? accepted / steps : NaN };
}

/**
 * Sample autocorrelations of a series at lags 0 … maxLag, for the draws from
 * `from` up to (not including) `to`.
 */
export function autocorrelation(xs: ArrayLike<number>, maxLag: number, from = 0, to = xs.length): number[] {
  const n = to - from;
  if (n < 2) return [1];
  let m = 0;
  for (let i = from; i < to; i++) m += xs[i];
  m /= n;
  let c0 = 0;
  for (let i = from; i < to; i++) c0 += (xs[i] - m) * (xs[i] - m);
  const lags = Math.min(maxLag, n - 1);
  const out = [1];
  if (!(c0 > 0)) {
    for (let lag = 1; lag <= lags; lag++) out.push(1);
    return out;
  }
  for (let lag = 1; lag <= lags; lag++) {
    let c = 0;
    for (let i = from; i + lag < to; i++) c += (xs[i] - m) * (xs[i + lag] - m);
    out.push(c / c0);
  }
  return out;
}

/**
 * Effective sample size from a list of autocorrelations: n/(1 + 2Σρ), with
 * the sum stopped at the first pair of lags whose total is no longer positive
 * (Geyer's rule). If the list runs out before that happens the true value is
 * smaller still, and `truncated` says so.
 */
export function effectiveSampleSize(n: number, acf: readonly number[]): { ess: number; truncated: boolean } {
  let total = 0;
  let truncated = true;
  for (let lag = 1; lag + 1 < acf.length; lag += 2) {
    const pair = acf[lag] + acf[lag + 1];
    if (!(pair > 0)) {
      truncated = false;
      break;
    }
    total += pair;
  }
  return { ess: Math.min(n, n / (1 + 2 * total)), truncated };
}

// ---------------------------------------------------------------------------
// The Challenger posterior
// ---------------------------------------------------------------------------

/** Mean launch temperature of the 23 flights; the model is centred here. */
export const CHALLENGER_MEAN_TEMPERATURE = mean(CHALLENGER.map((f) => f.temperature));

const CENTRED = Float64Array.from(CHALLENGER, (f) => f.temperature - CHALLENGER_MEAN_TEMPERATURE);
const DISTRESS = CHALLENGER.map((f) => f.distress);

/**
 * Log posterior of the logistic model P(distress) = logistic(c + b·(t − t̄))
 * for the 23 flights, with flat priors on c and b — so it is the
 * log-likelihood, up to a constant. c is the log-odds of distress at the mean
 * temperature; the usual intercept at 0 °F is a = c − b·t̄.
 */
export function challengerLogPosterior(c: number, b: number): number {
  let total = 0;
  for (let i = 0; i < CENTRED.length; i++) {
    const eta = c + b * CENTRED[i];
    // ln(1 + e^η) without overflow
    total += (DISTRESS[i] ? eta : 0) - (eta > 0 ? eta + Math.log1p(Math.exp(-eta)) : Math.log1p(Math.exp(eta)));
  }
  return total;
}

/** The intercept at 0 °F from the centred one. */
export function uncentredIntercept(c: number, b: number): number {
  return c - b * CHALLENGER_MEAN_TEMPERATURE;
}

/** Probability of O-ring distress at a temperature in °F, for one pair of parameters. */
export function distressProbability(c: number, b: number, temperature: number): number {
  return logistic(c + b * (temperature - CHALLENGER_MEAN_TEMPERATURE));
}

/** The maximum likelihood fit of the same model, centred and uncentred, with standard errors. */
export function challengerMle(): { c: number; b: number; a: number; cSe: number; bSe: number } {
  const fit = fitLogistic([Array.from(CENTRED)], DISTRESS);
  const [c, b] = fit.coefficients;
  return { c, b, a: uncentredIntercept(c, b), cSe: fit.standardErrors[0], bSe: fit.standardErrors[1] };
}

// ---------------------------------------------------------------------------
// Shrinkage: James–Stein and empirical Bayes
// ---------------------------------------------------------------------------

/** The batting average around which simulated players' true abilities are scattered. */
export const LEAGUE_MEAN = 0.265;

export interface Season {
  /** Each player's true probability of a hit. */
  truth: number[];
  /** Hits divided by at-bats: the early-season average. */
  observed: number[];
  atBats: number;
}

/**
 * A simulated early season: true abilities are normal around LEAGUE_MEAN with
 * standard deviation `spread` (kept inside 0.05 … 0.6), and each player's
 * hits are binomial in the same number of at-bats.
 */
export function simulateSeason(rng: Rng, players: number, atBats: number, spread: number): Season {
  const truth: number[] = [];
  const observed: number[] = [];
  for (let i = 0; i < players; i++) {
    const ability = Math.min(0.6, Math.max(0.05, normal(rng, LEAGUE_MEAN, spread)));
    truth.push(ability);
    observed.push(binomial(rng, atBats, ability) / atBats);
  }
  return { truth, observed, atBats };
}

/** The sampling variance of an average of `atBats` yes/no trials with success probability p. */
export function binomialVariance(p: number, atBats: number): number {
  return (p * (1 - p)) / atBats;
}

/**
 * Pull every observation a fraction s of the way to a target (by default
 * their own grand mean): s = 0 leaves them alone, s = 1 gives everyone the
 * target.
 */
export function shrink(observed: readonly number[], s: number, target = mean(observed)): number[] {
  return observed.map((y) => y + s * (target - y));
}

function sumSquaresAbout(observed: readonly number[], centre: number): number {
  let total = 0;
  for (const y of observed) total += (y - centre) * (y - centre);
  return total;
}

/**
 * The positive-part James–Stein shrinkage fraction for observations with
 * common sampling variance `variance`, between 0 and 1.
 *
 * Towards a fixed target it is (k − 2)·variance/Σ(y − target)², and the
 * guarantee needs k ≥ 3. Towards the grand mean, which has to be estimated
 * from the same observations, one more is lost: (k − 3)·variance/Σ(y − ȳ)²,
 * and the guarantee needs k ≥ 4.
 */
export function jamesSteinShrinkage(observed: readonly number[], variance: number, target?: number): number {
  const k = observed.length;
  const scatter = sumSquaresAbout(observed, target ?? mean(observed));
  const numerator = (target === undefined ? k - 3 : k - 2) * variance;
  if (!(numerator > 0)) return 0;
  if (!(scatter > 0)) return 1;
  return Math.min(1, numerator / scatter);
}

/**
 * Empirical Bayes by the method of moments: the observed averages scatter
 * with variance (sampling variance + variance of true abilities), so the
 * spread of true abilities can be estimated by subtraction and the posterior
 * mean shrinks by variance/(variance + spread²).
 */
export function empiricalBayes(observed: readonly number[], variance: number): { spread: number; shrinkage: number } {
  const k = observed.length;
  if (k < 2) return { spread: NaN, shrinkage: 0 };
  const scatter = sumSquaresAbout(observed, mean(observed)) / (k - 1);
  const between = Math.max(0, scatter - variance);
  return { spread: Math.sqrt(between), shrinkage: scatter > 0 ? Math.min(1, variance / scatter) : 1 };
}

/** Σ(estimate − truth)². */
export function totalSquaredError(estimates: readonly number[], truth: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < truth.length; i++) total += (estimates[i] - truth[i]) * (estimates[i] - truth[i]);
  return total;
}

/**
 * The shrinkage fraction that would have minimised the total squared error
 * for these observations, given the truth. The error is a quadratic in s,
 * Σ((y − θ) − s(y − target))², so the minimum is at
 * Σ(y − target)(y − θ)/Σ(y − target)². Not clipped to 0 … 1.
 */
export function oracleShrinkage(observed: readonly number[], truth: readonly number[], target = mean(observed)): number {
  let cross = 0;
  let scatter = 0;
  for (let i = 0; i < observed.length; i++) {
    cross += (observed[i] - target) * (observed[i] - truth[i]);
    scatter += (observed[i] - target) * (observed[i] - target);
  }
  return scatter > 0 ? cross / scatter : 0;
}

/**
 * The shrinkage that minimises expected squared error when true values have
 * variance `between` about the target and observations add noise of variance
 * `variance`: the posterior-mean weight variance/(variance + between).
 */
export function expectedOptimalShrinkage(variance: number, between: number): number {
  return variance + between > 0 ? variance / (variance + between) : 1;
}

/** What one season says about shrinkage: the pieces the Stein's Paradox demo adds up over many seasons. */
export interface SeasonResult {
  /** The James–Stein fraction, towards the grand mean, with the binomial variance at the grand mean plugged in. */
  shrinkage: number;
  rawError: number;
  steinError: number;
  pooledError: number;
  /** Squared error for the player with the highest true ability, without and with shrinkage. */
  bestRaw: number;
  bestStein: number;
}

export function judgeSeason(season: Season): SeasonResult {
  const { observed, truth, atBats } = season;
  const centre = mean(observed);
  const shrinkage = jamesSteinShrinkage(observed, binomialVariance(centre, atBats));
  const stein = shrink(observed, shrinkage, centre);
  let best = 0;
  for (let i = 1; i < truth.length; i++) if (truth[i] > truth[best]) best = i;
  return {
    shrinkage,
    rawError: totalSquaredError(observed, truth),
    steinError: totalSquaredError(stein, truth),
    pooledError: totalSquaredError(shrink(observed, 1, centre), truth),
    bestRaw: (observed[best] - truth[best]) ** 2,
    bestStein: (stein[best] - truth[best]) ** 2,
  };
}
