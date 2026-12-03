/**
 * Descriptive statistics and the classical one- and two-sample procedures,
 * written so that each number a demo displays can be traced to one function.
 */

import { chiSquaredCdf, normalCdf, normalQuantile, tCdf, tQuantile } from './distributions';

function sum(xs: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i];
  return s;
}

export function mean(xs: ArrayLike<number>): number {
  return xs.length === 0 ? NaN : sum(xs) / xs.length;
}

/** Variance with divisor n − 1 (the default) or n (`population = true`). */
export function variance(xs: ArrayLike<number>, population = false): number {
  const n = xs.length;
  if (n < (population ? 1 : 2)) return NaN;
  const m = mean(xs);
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (xs[i] - m) ** 2;
  return ss / (population ? n : n - 1);
}

export function sd(xs: ArrayLike<number>, population = false): number {
  return Math.sqrt(variance(xs, population));
}

export function sorted(xs: ArrayLike<number>): number[] {
  return Array.from(xs).sort((a, b) => a - b);
}

/**
 * The p-th quantile by linear interpolation between order statistics
 * (the default "type 7" rule of R and NumPy).
 */
export function quantile(xs: ArrayLike<number>, p: number, alreadySorted = false): number {
  const s = alreadySorted ? (xs as number[]) : sorted(xs);
  if (s.length === 0) return NaN;
  const h = (s.length - 1) * Math.min(1, Math.max(0, p));
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  return s[lo] + (h - lo) * (s[hi] - s[lo]);
}

export function median(xs: ArrayLike<number>): number {
  return quantile(xs, 0.5);
}

export interface FiveNumbers {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
}

export function fiveNumberSummary(xs: ArrayLike<number>): FiveNumbers {
  const s = sorted(xs);
  return { min: s[0], q1: quantile(s, 0.25, true), median: quantile(s, 0.5, true), q3: quantile(s, 0.75, true), max: s[s.length - 1] };
}

/** Median absolute deviation, scaled to estimate the standard deviation of normal data. */
export function mad(xs: ArrayLike<number>): number {
  const m = median(xs);
  return 1.4826 * median(Array.from(xs, (x) => Math.abs(x - m)));
}

/** Mean after dropping the given fraction of values from each end. */
export function trimmedMean(xs: ArrayLike<number>, fraction: number): number {
  const s = sorted(xs);
  const k = Math.floor(s.length * fraction);
  return mean(s.slice(k, s.length - k));
}

export function covariance(xs: ArrayLike<number>, ys: ArrayLike<number>): number {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let s = 0;
  for (let i = 0; i < n; i++) s += (xs[i] - mx) * (ys[i] - my);
  return s / (n - 1);
}

/** Pearson's correlation coefficient. */
export function correlation(xs: ArrayLike<number>, ys: ArrayLike<number>): number {
  return covariance(xs, ys) / (sd(xs) * sd(ys));
}

/** Ranks 1 … n, with tied values sharing the average of their ranks. */
export function ranks(xs: ArrayLike<number>): number[] {
  const order = Array.from(xs, (x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(xs.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[order[k][1]] = r;
    i = j + 1;
  }
  return out;
}

/** Spearman's rank correlation. */
export function spearman(xs: ArrayLike<number>, ys: ArrayLike<number>): number {
  return correlation(ranks(xs), ranks(ys));
}

export interface Histogram {
  /** Bin edges, length counts.length + 1. */
  edges: number[];
  counts: number[];
  width: number;
}

/** Counts in equal-width bins across [lo, hi]; values outside are clamped into the end bins. */
export function histogram(xs: ArrayLike<number>, bins: number, lo: number, hi: number): Histogram {
  const counts = new Array<number>(bins).fill(0);
  const width = (hi - lo) / bins;
  for (let i = 0; i < xs.length; i++) {
    const b = Math.min(bins - 1, Math.max(0, Math.floor((xs[i] - lo) / width)));
    counts[b]++;
  }
  const edges = Array.from({ length: bins + 1 }, (_, i) => lo + i * width);
  return { edges, counts, width };
}

// ---------------------------------------------------------------------------
// Least squares for one predictor
// ---------------------------------------------------------------------------

export interface LineFit {
  intercept: number;
  slope: number;
  r: number;
  rSquared: number;
  /** Residual standard error, with n − 2 degrees of freedom. */
  sigma: number;
  slopeSe: number;
  interceptSe: number;
  /** t statistic and two-sided p-value for the hypothesis slope = 0. */
  t: number;
  p: number;
  residuals: number[];
  /** Leverage of each point (diagonal of the hat matrix). */
  leverage: number[];
  n: number;
}

export function fitLine(xs: ArrayLike<number>, ys: ArrayLike<number>): LineFit {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const residuals = Array.from({ length: n }, (_, i) => ys[i] - intercept - slope * xs[i]);
  const rss = residuals.reduce((a, e) => a + e * e, 0);
  const sigma = Math.sqrt(rss / (n - 2));
  const slopeSe = sigma / Math.sqrt(sxx);
  const interceptSe = sigma * Math.sqrt(1 / n + (mx * mx) / sxx);
  const r = sxy / Math.sqrt(sxx * syy);
  const t = slope / slopeSe;
  const leverage = Array.from({ length: n }, (_, i) => 1 / n + (xs[i] - mx) ** 2 / sxx);
  return { intercept, slope, r, rSquared: r * r, sigma, slopeSe, interceptSe, t, p: twoSidedT(t, n - 2), residuals, leverage, n };
}

// ---------------------------------------------------------------------------
// Classical tests and intervals
// ---------------------------------------------------------------------------

/** Two-sided p-value for a t statistic. */
export function twoSidedT(t: number, df: number): number {
  return 2 * (1 - tCdf(Math.abs(t), df));
}

/** Two-sided p-value for a z statistic. */
export function twoSidedZ(z: number): number {
  return 2 * (1 - normalCdf(Math.abs(z)));
}

export interface Interval {
  lo: number;
  hi: number;
}

export interface TTest {
  estimate: number;
  se: number;
  t: number;
  df: number;
  p: number;
  interval: Interval;
}

/** One-sample t test of mean = mu0, with a confidence interval for the mean. */
export function tTestOneSample(xs: ArrayLike<number>, mu0 = 0, level = 0.95): TTest {
  const n = xs.length;
  const m = mean(xs);
  const se = sd(xs) / Math.sqrt(n);
  const t = (m - mu0) / se;
  const df = n - 1;
  const crit = tQuantile(1 - (1 - level) / 2, df);
  return { estimate: m, se, t, df, p: twoSidedT(t, df), interval: { lo: m - crit * se, hi: m + crit * se } };
}

/** Paired t test: a one-sample test on the differences ys − xs. */
export function tTestPaired(xs: ArrayLike<number>, ys: ArrayLike<number>, level = 0.95): TTest {
  return tTestOneSample(Array.from(xs, (x, i) => ys[i] - x), 0, level);
}

/**
 * Two-sample t test for the difference of means (second minus first):
 * Welch's unequal-variance version by default, or Student's pooled version.
 */
export function tTestTwoSample(xs: ArrayLike<number>, ys: ArrayLike<number>, pooled = false, level = 0.95): TTest {
  const n1 = xs.length;
  const n2 = ys.length;
  const v1 = variance(xs);
  const v2 = variance(ys);
  const estimate = mean(ys) - mean(xs);
  let se: number;
  let df: number;
  if (pooled) {
    const sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
    se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
    df = n1 + n2 - 2;
  } else {
    se = Math.sqrt(v1 / n1 + v2 / n2);
    df = (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1));
  }
  const t = estimate / se;
  const crit = tQuantile(1 - (1 - level) / 2, df);
  return { estimate, se, t, df, p: twoSidedT(t, df), interval: { lo: estimate - crit * se, hi: estimate + crit * se } };
}

/** The z multiplier for a two-sided interval at the given confidence level (1.96 for 95%). */
export function zCritical(level = 0.95): number {
  return normalQuantile(1 - (1 - level) / 2);
}

/** Wald interval for a proportion: p̂ ± z √(p̂(1 − p̂)/n). */
export function proportionWaldInterval(successes: number, n: number, level = 0.95): Interval {
  const p = successes / n;
  const half = zCritical(level) * Math.sqrt((p * (1 - p)) / n);
  return { lo: p - half, hi: p + half };
}

/** Wilson score interval for a proportion, which keeps its coverage for small n. */
export function proportionWilsonInterval(successes: number, n: number, level = 0.95): Interval {
  const z = zCritical(level);
  const p = successes / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { lo: centre - half, hi: centre + half };
}

export interface ChiSquaredTest {
  statistic: number;
  df: number;
  p: number;
  expected: number[][];
}

/** Pearson's chi-squared test of independence for a table of counts. */
export function chiSquaredIndependence(table: readonly (readonly number[])[]): ChiSquaredTest {
  const rows = table.length;
  const cols = table[0].length;
  const rowTotals = table.map((r) => sum(r));
  const colTotals = Array.from({ length: cols }, (_, j) => table.reduce((a, r) => a + r[j], 0));
  const total = sum(rowTotals);
  let statistic = 0;
  const expected = table.map((r, i) =>
    r.map((observed, j) => {
      const e = (rowTotals[i] * colTotals[j]) / total;
      statistic += (observed - e) ** 2 / e;
      return e;
    }),
  );
  const df = (rows - 1) * (cols - 1);
  return { statistic, df, p: 1 - chiSquaredCdf(statistic, df), expected };
}

/** Pearson's chi-squared goodness-of-fit test against given probabilities. */
export function chiSquaredGoodnessOfFit(observed: readonly number[], probabilities: readonly number[]): ChiSquaredTest {
  const total = sum(observed);
  const expected = probabilities.map((p) => p * total);
  const statistic = observed.reduce((a, o, i) => a + (o - expected[i]) ** 2 / expected[i], 0);
  const df = observed.length - 1;
  return { statistic, df, p: 1 - chiSquaredCdf(statistic, df), expected: [expected] };
}
