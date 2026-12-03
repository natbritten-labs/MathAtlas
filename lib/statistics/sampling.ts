/**
 * Samples and populations.
 *
 * Three pieces, one for each demo of the lesson:
 *  - a population given as a density the reader can draw (piecewise constant
 *    on a grid), with exact mean, variance, quantiles and sampling, and the
 *    sampling distribution of a statistic computed from samples of it;
 *  - a simulated electorate with a wealthier minority, polled either by a
 *    random sample or by a mailing list that over-represents that minority
 *    and hears back from the two sides at different rates;
 *  - the square-root law: margin of error, the finite population correction,
 *    and the funnel of group averages against group size.
 */

import { mean, median, sd, zCritical } from './describe';
import { randn, sampleBeta, type Rng } from './random';

/** The 97.5% point of the normal distribution, the "1.96" of a 95% margin of error. */
export const Z95 = zCritical(0.95);

// ---------------------------------------------------------------------------
// A population as a drawn density
// ---------------------------------------------------------------------------

/** A probability density that is constant on each of `bins` equal cells of [lo, hi]. */
export interface Density {
  lo: number;
  hi: number;
  bins: number;
  width: number;
  /** Probability of each cell; sums to 1. */
  probs: number[];
  /** Cumulative probability up to the right edge of each cell; the last entry is 1. */
  cdf: number[];
  mean: number;
  variance: number;
  sd: number;
  /** The smallest and largest values the population can produce. */
  supportMin: number;
  supportMax: number;
}

export const DENSITY_BINS = 50;
export const DENSITY_RANGE: [number, number] = [0, 10];

/**
 * Turn non-negative heights into a density. Negative and non-finite heights
 * count as zero; if nothing is left the density is uniform.
 */
export function buildDensity(weights: readonly number[], lo = DENSITY_RANGE[0], hi = DENSITY_RANGE[1]): Density {
  const bins = weights.length;
  const width = (hi - lo) / bins;
  const clean = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  let total = 0;
  for (const w of clean) total += w;
  const probs = total > 0 ? clean.map((w) => w / total) : clean.map(() => 1 / bins);
  const cdf: number[] = [];
  let run = 0;
  let m = 0;
  for (let i = 0; i < bins; i++) {
    run += probs[i];
    cdf.push(run);
    m += probs[i] * (lo + (i + 0.5) * width);
  }
  cdf[bins - 1] = 1;
  // within a cell the value is uniform, which adds width²/12 to the variance
  let v = (width * width) / 12;
  for (let i = 0; i < bins; i++) {
    const d = lo + (i + 0.5) * width - m;
    v += probs[i] * d * d;
  }
  let first = 0;
  while (first < bins - 1 && probs[first] === 0) first++;
  let last = bins - 1;
  while (last > 0 && probs[last] === 0) last--;
  return {
    lo,
    hi,
    bins,
    width,
    probs,
    cdf,
    mean: m,
    variance: v,
    sd: Math.sqrt(v),
    supportMin: lo + first * width,
    supportMax: lo + (last + 1) * width,
  };
}

export type PresetName = 'normal' | 'skewed' | 'bimodal' | 'uniform' | 'wild';

const bump = (x: number, centre: number, spread: number) => Math.exp(-((x - centre) ** 2) / (2 * spread * spread));

const PRESET_SHAPES: Record<PresetName, (x: number) => number> = {
  normal: (x) => bump(x, 5, 1.2),
  skewed: (x) => Math.pow(x, 1.5) * Math.exp(-x / 1.1),
  bimodal: (x) => 0.9 * bump(x, 2.4, 0.7) + bump(x, 7.3, 0.85),
  uniform: (x) => (x >= 2 && x <= 8 ? 1 : 0),
  wild: (x) => bump(x, 2.4, 0.8) + 0.22 * bump(x, 9.1, 0.22),
};

/** Heights of a preset population on the drawing grid, scaled so the tallest is 1. */
export function presetWeights(
  name: PresetName,
  bins = DENSITY_BINS,
  lo = DENSITY_RANGE[0],
  hi = DENSITY_RANGE[1],
): number[] {
  const width = (hi - lo) / bins;
  const raw = Array.from({ length: bins }, (_, i) => PRESET_SHAPES[name](lo + (i + 0.5) * width));
  const top = Math.max(...raw);
  return raw.map((h) => (h / top < 0.004 ? 0 : h / top));
}

/**
 * One stroke of the reader's pen: set the height at `toBin`, and fill in the
 * cells between it and the previous pointer position in a straight line.
 */
export function paintWeights(
  weights: readonly number[],
  fromBin: number,
  fromHeight: number,
  toBin: number,
  toHeight: number,
): number[] {
  const out = weights.slice();
  const clampBin = (b: number) => Math.min(out.length - 1, Math.max(0, Math.round(b)));
  const clampHeight = (h: number) => Math.min(1, Math.max(0, h));
  const a = clampBin(fromBin);
  const b = clampBin(toBin);
  if (a === b) {
    out[b] = clampHeight(toHeight);
    return out;
  }
  const step = a < b ? 1 : -1;
  for (let i = a; i !== b + step; i += step) {
    const t = (i - a) / (b - a);
    out[i] = clampHeight(fromHeight + (toHeight - fromHeight) * t);
  }
  return out;
}

function cellOf(d: Density, x: number): number {
  return Math.min(d.bins - 1, Math.max(0, Math.floor((x - d.lo) / d.width)));
}

/** The density at x. */
export function densityPdf(d: Density, x: number): number {
  if (x < d.lo || x > d.hi) return 0;
  return d.probs[cellOf(d, x)] / d.width;
}

/** The probability of a value at most x. */
export function densityCdf(d: Density, x: number): number {
  if (x <= d.lo) return 0;
  if (x >= d.hi) return 1;
  const i = cellOf(d, x);
  const before = i === 0 ? 0 : d.cdf[i - 1];
  return before + (d.probs[i] * (x - (d.lo + i * d.width))) / d.width;
}

/** The value below which a fraction u of the population lies (0 ≤ u < 1). */
export function densityQuantile(d: Density, u: number): number {
  // first cell whose cumulative probability exceeds u
  let a = 0;
  let b = d.bins - 1;
  while (a < b) {
    const mid = (a + b) >> 1;
    if (d.cdf[mid] > u) b = mid;
    else a = mid + 1;
  }
  const before = a === 0 ? 0 : d.cdf[a - 1];
  const p = d.probs[a];
  const frac = p > 0 ? Math.min(1, Math.max(0, (u - before) / p)) : 0;
  return d.lo + (a + frac) * d.width;
}

/** One value drawn from the population (inverse-cdf sampling: exact for this density). */
export function sampleDensity(rng: Rng, d: Density): number {
  return densityQuantile(d, rng());
}

/** A sample of n independent values from the population. */
export function drawSample(rng: Rng, d: Density, n: number): Float64Array {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = densityQuantile(d, rng());
  return out;
}

export type StatisticName = 'mean' | 'median' | 'sd' | 'max';

/** The chosen statistic of a sample. The sd of a single value is taken as 0. */
export function statisticOf(name: StatisticName, xs: ArrayLike<number>): number {
  switch (name) {
    case 'mean':
      return mean(xs);
    case 'median':
      return median(xs);
    case 'sd':
      return xs.length < 2 ? 0 : sd(xs);
    case 'max': {
      let m = -Infinity;
      for (let i = 0; i < xs.length; i++) if (xs[i] > m) m = xs[i];
      return m;
    }
  }
}

/** The population quantity each statistic is trying to find. */
export function trueValue(d: Density, name: StatisticName): number {
  switch (name) {
    case 'mean':
      return d.mean;
    case 'median':
      return densityQuantile(d, 0.5);
    case 'sd':
      return d.sd;
    case 'max':
      return d.supportMax;
  }
}

/** The standard error of a sample mean: σ/√n. */
export function standardError(sigma: number, n: number): number {
  return sigma / Math.sqrt(n);
}

/** For normal data the median's standard error is about √(π/2) ≈ 1.2533 times the mean's. */
export const MEDIAN_SE_FACTOR = Math.sqrt(Math.PI / 2);

/** The exact density of the largest of n values: n F(x)ⁿ⁻¹ f(x). */
export function maximumPdf(d: Density, n: number, x: number): number {
  const f = densityPdf(d, x);
  if (f === 0) return 0;
  return n * Math.pow(densityCdf(d, x), n - 1) * f;
}

/** A running count, mean and standard deviation (Welford's update). */
export interface Moments {
  count: number;
  mean: number;
  /** Sum of squared deviations from the running mean. */
  ss: number;
}

export function newMoments(): Moments {
  return { count: 0, mean: 0, ss: 0 };
}

export function addToMoments(m: Moments, x: number): void {
  m.count++;
  const delta = x - m.mean;
  m.mean += delta / m.count;
  m.ss += delta * (x - m.mean);
}

/** The standard deviation of the values added so far (n − 1 in the denominator). */
export function momentsSd(m: Moments): number {
  return m.count < 2 ? 0 : Math.sqrt(m.ss / (m.count - 1));
}

/** `reps` values of a statistic, each from a fresh sample of size n: its sampling distribution. */
export function simulateStatistic(
  rng: Rng,
  d: Density,
  n: number,
  name: StatisticName,
  reps: number,
): Float64Array {
  const out = new Float64Array(reps);
  for (let r = 0; r < reps; r++) out[r] = statisticOf(name, drawSample(rng, d, n));
  return out;
}

// ---------------------------------------------------------------------------
// Counting draws
// ---------------------------------------------------------------------------

/**
 * Successes in n independent trials, exact, and fast for any n and p: large
 * counts are split through a beta variate (the k-th smallest of n uniforms is
 * Beta(k, n + 1 − k)), and rare events are found by geometric skips.
 */
export function binomialDraw(rng: Rng, n: number, p: number): number {
  if (n <= 0 || !(p > 0)) return 0;
  if (p >= 1) return n;
  if (p > 0.5) return n - binomialDraw(rng, n, 1 - p);
  if (n <= 60) {
    let count = 0;
    for (let i = 0; i < n; i++) if (rng() < p) count++;
    return count;
  }
  if (n * p > 12) {
    const k = Math.floor((n + 1) / 2);
    const x = sampleBeta(rng, k, n + 1 - k);
    return x >= p ? binomialDraw(rng, k - 1, p / x) : k + binomialDraw(rng, n - k, (p - x) / (1 - x));
  }
  // few successes among many trials: jump from one success to the next
  const logq = Math.log1p(-p);
  let count = 0;
  let position = 0;
  for (;;) {
    position += Math.floor(Math.log(1 - rng()) / logq) + 1;
    if (position > n) return count;
    count++;
  }
}

/**
 * How many of n people drawn without replacement, from a population of N of
 * whom K say yes, say yes. One person at a time, so exact.
 */
export function hypergeometricDraw(rng: Rng, N: number, K: number, n: number): number {
  if (n >= N) return K;
  if (n > N / 2) return K - hypergeometricDraw(rng, N, K, N - n);
  let yes = 0;
  for (let i = 0; i < n; i++) {
    if (rng() * (N - i) < K - yes) yes++;
  }
  return yes;
}

// ---------------------------------------------------------------------------
// Margin of error
// ---------------------------------------------------------------------------

/** √((N − n)/(N − 1)): how much sampling without replacement from N shrinks the standard error. */
export function finitePopulationCorrection(N: number, n: number): number {
  if (N <= 1 || n >= N) return 0;
  return Math.sqrt((N - n) / (N - 1));
}

/**
 * The 95% margin of error of a sample proportion, 1.96 √(p(1 − p)/n), as a
 * fraction. Give the population size N to apply the finite population correction.
 */
export function marginOfError(p: number, n: number, N = Infinity): number {
  const base = Z95 * Math.sqrt((p * (1 - p)) / n);
  return Number.isFinite(N) ? base * finitePopulationCorrection(N, n) : base;
}

/** One poll's estimate of a proportion p: from an endless population, or from N people without replacement. */
export function pollEstimate(rng: Rng, p: number, n: number, N = Infinity): number {
  if (Number.isFinite(N)) return hypergeometricDraw(rng, N, Math.round(p * N), n) / n;
  return binomialDraw(rng, n, p) / n;
}

// ---------------------------------------------------------------------------
// A simulated electorate and two ways to poll it
// ---------------------------------------------------------------------------

/**
 * Voters choose candidate A or candidate B. A minority of wealthier
 * households leans to B; everyone else leans to A.
 */
export interface Electorate {
  /** True share of all voters supporting A. */
  support: number;
  /** Share of voters in wealthier households. */
  wealthyShare: number;
  /** Support for A among the wealthier households, and among everyone else. */
  supportWealthy: number;
  supportOthers: number;
}

/**
 * An electorate with overall support `support` for A, in which support among
 * the wealthier households is `gap` lower than among the rest (the gap is
 * narrowed where it would push a share outside 0…1).
 */
export function makeElectorate(support: number, wealthyShare = 0.3, gap = 0.4): Electorate {
  const g = Math.min(gap, support / (1 - wealthyShare), (1 - support) / wealthyShare);
  return {
    support,
    wealthyShare,
    supportWealthy: support - (1 - wealthyShare) * g,
    supportOthers: support + wealthyShare * g,
  };
}

export interface MailInDesign {
  /** Ballots sent out. */
  mailed: number;
  /** How many times likelier a wealthier household is to be on the mailing list than another. */
  listTilt: number;
  /** Chance that a supporter of A, or of B, who receives a ballot sends it back. */
  replyRateA: number;
  replyRateB: number;
}

/** The share of the mailing list made up of wealthier households. */
export function listWealthyShare(e: Electorate, listTilt: number): number {
  const w = e.wealthyShare * listTilt;
  return w / (w + 1 - e.wealthyShare);
}

/**
 * What a mail-in poll converges to as the mailing grows: support for A on the
 * list, then among those who reply. `bias` is that limit minus the truth.
 */
export function mailInExpected(e: Electorate, design: Omit<MailInDesign, 'mailed'>) {
  const lw = listWealthyShare(e, design.listTilt);
  const listSupport = lw * e.supportWealthy + (1 - lw) * e.supportOthers;
  const repliesA = listSupport * design.replyRateA;
  const repliesB = (1 - listSupport) * design.replyRateB;
  const replyRate = repliesA + repliesB;
  const estimate = replyRate > 0 ? repliesA / replyRate : NaN;
  return { listWealthyShare: lw, listSupport, replyRate, estimate, bias: estimate - e.support };
}

interface StratumCount {
  /** Answers received from this part of the electorate. */
  polled: number;
  /** How many of them were for A. */
  forA: number;
}

export interface PollResult {
  /** Answers received. */
  n: number;
  forA: number;
  /** Share for A among the answers. */
  estimate: number;
  /** The pollster's stated 95% margin of error, 1.96 √(p̂(1 − p̂)/n). */
  margin: number;
  wealthy: StratumCount;
  others: StratumCount;
}

function pollResult(wealthy: StratumCount, others: StratumCount): PollResult {
  const n = wealthy.polled + others.polled;
  const forA = wealthy.forA + others.forA;
  const estimate = n > 0 ? forA / n : NaN;
  return { n, forA, estimate, margin: n > 0 ? marginOfError(estimate, n) : NaN, wealthy, others };
}

/** A simple random sample of n voters: every voter equally likely to be asked, and all answer. */
export function randomPoll(rng: Rng, e: Electorate, n: number): PollResult {
  const nWealthy = binomialDraw(rng, n, e.wealthyShare);
  const wealthy = { polled: nWealthy, forA: binomialDraw(rng, nWealthy, e.supportWealthy) };
  const others = { polled: n - nWealthy, forA: binomialDraw(rng, n - nWealthy, e.supportOthers) };
  return pollResult(wealthy, others);
}

/** A mail-in poll: ballots go to a tilted list, and each side replies at its own rate. */
export function mailInPoll(rng: Rng, e: Electorate, design: MailInDesign): PollResult {
  const mailedWealthy = binomialDraw(rng, design.mailed, listWealthyShare(e, design.listTilt));
  const stratum = (mailed: number, support: number): StratumCount => {
    const supportersOfA = binomialDraw(rng, mailed, support);
    const forA = binomialDraw(rng, supportersOfA, design.replyRateA);
    const forB = binomialDraw(rng, mailed - supportersOfA, design.replyRateB);
    return { polled: forA + forB, forA };
  };
  const wealthy = stratum(mailedWealthy, e.supportWealthy);
  const others = stratum(design.mailed - mailedWealthy, e.supportOthers);
  return pollResult(wealthy, others);
}

// ---------------------------------------------------------------------------
// The funnel: averages of small groups spread more
// ---------------------------------------------------------------------------

export interface Group {
  size: number;
  /** The observed average of the group's members. */
  average: number;
}

/**
 * Groups of different sizes whose members all come from the same normal
 * distribution, so that no group is truly better than another. Sizes are
 * spread evenly on a log scale. The average of n normal values is itself
 * normal with standard deviation σ/√n, which is how it is drawn.
 */
export function simulateFunnel(
  rng: Rng,
  groups: number,
  minSize: number,
  maxSize: number,
  mu: number,
  sigma: number,
): Group[] {
  const out: Group[] = [];
  const span = Math.log(maxSize / minSize);
  for (let i = 0; i < groups; i++) {
    const size = Math.round(minSize * Math.exp(rng() * span));
    out.push({ size, average: mu + standardError(sigma, size) * randn(rng) });
  }
  return out;
}

/**
 * Who tops and who props up the league table. Returns the cut-off averages
 * for the top and bottom `fraction` of groups, the median size of each end,
 * and the share of each end that comes from the smallest quarter of groups.
 */
export function funnelSummary(groups: readonly Group[], fraction = 0.05) {
  const k = Math.max(1, Math.round(groups.length * fraction));
  const byAverage = groups.slice().sort((a, b) => a.average - b.average);
  const bottom = byAverage.slice(0, k);
  const top = byAverage.slice(-k);
  const sizes = groups.map((g) => g.size).sort((a, b) => a - b);
  const smallCutoff = sizes[Math.max(0, Math.ceil(sizes.length / 4) - 1)];
  const small = (gs: readonly Group[]) => gs.filter((g) => g.size <= smallCutoff).length / gs.length;
  return {
    count: k,
    topCutoff: top[0].average,
    bottomCutoff: bottom[bottom.length - 1].average,
    smallCutoff,
    medianSize: median(sizes),
    medianSizeTop: median(top.map((g) => g.size)),
    medianSizeBottom: median(bottom.map((g) => g.size)),
    smallShareTop: small(top),
    smallShareBottom: small(bottom),
  };
}
