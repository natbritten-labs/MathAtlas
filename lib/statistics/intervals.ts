/**
 * Confidence intervals, judged by simulation.
 *
 * Three families live here: intervals for a mean (z with σ known, z with s
 * plugged in, and Student's t), intervals for a proportion (Wald and Wilson,
 * with their exact coverage), and bootstrap percentile intervals for any
 * statistic. Each comes with a function that repeats the whole procedure on
 * a population whose truth is known and counts how often the interval covers.
 */
import { normalPdf, normalQuantile, tCdf, tPdf, tQuantile, binomialPmf } from './distributions';
import { proportionWaldInterval, proportionWilsonInterval, zCritical, type Interval } from './describe';
import { correlatedNormals, exponential, normal, randInt, studentT, uniform, type Rng } from './random';

// ---- populations with a known truth ------------------------------------------

export type PopulationName = 'normal' | 'skewed' | 'heavy' | 'uniform';

export interface Population {
  name: PopulationName;
  mean: number;
  sd: number;
  /** The largest possible value; Infinity when the population has no upper edge. */
  max: number;
  draw: (rng: Rng) => number;
  pdf: (x: number) => number;
  /** The inverse of the cumulative distribution function. */
  quantile: (u: number) => number;
}

/** Every population has the same mean; all but the uniform have the same standard deviation too. */
export const POP_MEAN = 10;
export const POP_SD = 2;
const HEAVY_DF = 3;
/** A t variable with 3 degrees of freedom has variance 3. */
const HEAVY_SCALE = POP_SD / Math.sqrt(HEAVY_DF);
const UNIFORM_TOP = 20;

export const POPULATIONS: Record<PopulationName, Population> = {
  normal: {
    name: 'normal',
    mean: POP_MEAN,
    sd: POP_SD,
    max: Infinity,
    draw: (rng) => normal(rng, POP_MEAN, POP_SD),
    pdf: (x) => normalPdf(x, POP_MEAN, POP_SD),
    quantile: (u) => normalQuantile(u, POP_MEAN, POP_SD),
  },
  // an exponential with mean 2, shifted to start at 8
  skewed: {
    name: 'skewed',
    mean: POP_MEAN,
    sd: POP_SD,
    max: Infinity,
    draw: (rng) => POP_MEAN - POP_SD + exponential(rng, POP_SD),
    pdf: (x) => (x < POP_MEAN - POP_SD ? 0 : Math.exp(-(x - (POP_MEAN - POP_SD)) / POP_SD) / POP_SD),
    quantile: (u) => POP_MEAN - POP_SD - POP_SD * Math.log(1 - u),
  },
  // Student's t with 3 degrees of freedom, rescaled to standard deviation 2
  heavy: {
    name: 'heavy',
    mean: POP_MEAN,
    sd: POP_SD,
    max: Infinity,
    draw: (rng) => POP_MEAN + HEAVY_SCALE * studentT(rng, HEAVY_DF),
    pdf: (x) => tPdf((x - POP_MEAN) / HEAVY_SCALE, HEAVY_DF) / HEAVY_SCALE,
    quantile: (u) => POP_MEAN + HEAVY_SCALE * tQuantile(u, HEAVY_DF),
  },
  uniform: {
    name: 'uniform',
    mean: UNIFORM_TOP / 2,
    sd: UNIFORM_TOP / Math.sqrt(12),
    max: UNIFORM_TOP,
    draw: (rng) => uniform(rng, 0, UNIFORM_TOP),
    pdf: (x) => (x < 0 || x > UNIFORM_TOP ? 0 : 1 / UNIFORM_TOP),
    quantile: (u) => UNIFORM_TOP * u,
  },
};

/** A random sample of n values from a population. */
export function drawSample(rng: Rng, population: Population, n: number, out = new Float64Array(n)): Float64Array {
  for (let i = 0; i < n; i++) out[i] = population.draw(rng);
  return out;
}

// ---- intervals for a mean -----------------------------------------------------

/** z with σ known; z with the sample's s plugged in for σ; Student's t. */
export type MeanMethod = 'z-known' | 'z-plugin' | 't';

export interface Summary {
  mean: number;
  /** Sample standard deviation (divisor n − 1); 0 for a single value. */
  sd: number;
}

/** Mean and standard deviation in one pass over the values. */
export function summarise(xs: ArrayLike<number>): Summary {
  const n = xs.length;
  let total = 0;
  for (let i = 0; i < n; i++) total += xs[i];
  const mean = total / n;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (xs[i] - mean) ** 2;
  return { mean, sd: n > 1 ? Math.sqrt(ss / (n - 1)) : 0 };
}

/** The multiplier of the standard error: z* for the two z methods, t* on n − 1 degrees of freedom for t. */
export function criticalValue(method: MeanMethod, level: number, n: number): number {
  return method === 't' ? tQuantile(1 - (1 - level) / 2, n - 1) : zCritical(level);
}

export interface MeanInterval extends Interval {
  mean: number;
  /** The standard error used: σ/√n when σ is known, otherwise s/√n. */
  se: number;
  critical: number;
  margin: number;
}

/** The interval x̄ ± critical × standard error, from a sample's summary. `sigma` is used only by 'z-known'. */
export function intervalFromSummary(
  summary: Summary,
  n: number,
  level: number,
  method: MeanMethod,
  sigma = NaN,
): MeanInterval {
  const se = (method === 'z-known' ? sigma : summary.sd) / Math.sqrt(n);
  const critical = criticalValue(method, level, n);
  const margin = critical * se;
  return { mean: summary.mean, se, critical, margin, lo: summary.mean - margin, hi: summary.mean + margin };
}

/** A confidence interval for the mean of the population the values came from. */
export function meanInterval(xs: ArrayLike<number>, level: number, method: MeanMethod, sigma = NaN): MeanInterval {
  return intervalFromSummary(summarise(xs), xs.length, level, method, sigma);
}

export function covers(interval: Interval, truth: number): boolean {
  return interval.lo <= truth && truth <= interval.hi;
}

export interface Coverage {
  reps: number;
  covered: number;
  /** Misses with the whole interval below the truth, and above it. */
  missedLow: number;
  missedHigh: number;
}

export function coverageRate(c: Coverage): number {
  return c.reps ? c.covered / c.reps : NaN;
}

/**
 * A 95% band for the long-run rate behind `hits` out of `reps` (a Wilson
 * interval): how far a counted percentage can sit from the rate it estimates.
 */
export function rateBand(hits: number, reps: number): Interval {
  return proportionWilsonInterval(hits, reps, 0.95);
}

/**
 * Judge the first `count` samples, given by their means and standard
 * deviations, at a confidence level and method: how many of their intervals
 * contain the truth. `sigma` is used only by 'z-known'.
 */
export function countCoverage(
  means: ArrayLike<number>,
  sds: ArrayLike<number>,
  count: number,
  n: number,
  level: number,
  method: MeanMethod,
  truth: number,
  sigma = NaN,
): Coverage {
  const out: Coverage = { reps: count, covered: 0, missedLow: 0, missedHigh: 0 };
  const factor = criticalValue(method, level, n) / Math.sqrt(n);
  for (let i = 0; i < count; i++) {
    const margin = factor * (method === 'z-known' ? sigma : sds[i]);
    if (means[i] + margin < truth) out.missedLow++;
    else if (means[i] - margin > truth) out.missedHigh++;
    else out.covered++;
  }
  return out;
}

/** Repeat "draw a sample of n, build the interval, check it against μ" and count. */
export function simulateCoverage(
  rng: Rng,
  population: Population,
  n: number,
  level: number,
  method: MeanMethod,
  reps: number,
): Coverage {
  const means = new Float64Array(reps);
  const sds = new Float64Array(reps);
  const buffer = new Float64Array(n);
  for (let r = 0; r < reps; r++) {
    const s = summarise(drawSample(rng, population, n, buffer));
    means[r] = s.mean;
    sds[r] = s.sd;
  }
  return countCoverage(means, sds, reps, n, level, method, population.mean, population.sd);
}

// ---- Student's statistic -------------------------------------------------------

/** (x̄ − μ)/(s/√n): how many estimated standard errors the sample mean sits from μ. */
export function tStatistic(xs: ArrayLike<number>, mu: number): number {
  const s = summarise(xs);
  return (s.mean - mu) / (s.sd / Math.sqrt(xs.length));
}

/** The t statistic of `reps` samples of size n, each measured against the population's true mean. */
export function simulateTStatistics(rng: Rng, population: Population, n: number, reps: number): Float64Array {
  const out = new Float64Array(reps);
  const buffer = new Float64Array(n);
  for (let r = 0; r < reps; r++) out[r] = tStatistic(drawSample(rng, population, n, buffer), population.mean);
  return out;
}

/** The fraction of values further from zero than the cutoff. NaN (a sample with no spread) counts as beyond. */
export function fractionBeyond(values: ArrayLike<number>, cutoff: number): number {
  let beyond = 0;
  for (let i = 0; i < values.length; i++) if (!(Math.abs(values[i]) <= cutoff)) beyond++;
  return values.length ? beyond / values.length : NaN;
}

/** For normal data, the exact chance that |t| on n − 1 degrees of freedom exceeds the cutoff. */
export function tTailArea(cutoff: number, n: number): number {
  return 2 * (1 - tCdf(cutoff, n - 1));
}

/** For normal data, the exact coverage of x̄ ± z* s/√n, the interval that treats s as if it were σ. */
export function pluginCoverage(n: number, level = 0.95): number {
  return 1 - tTailArea(zCritical(level), n);
}

// ---- proportions: exact coverage of Wald and Wilson -----------------------------

export type ProportionMethod = 'wald' | 'wilson';

/**
 * The exact coverage of an interval for a proportion when the truth is p:
 * the total binomial probability of the counts whose interval contains p.
 */
export function proportionCoverage(n: number, p: number, method: ProportionMethod, level = 0.95): number {
  const build = method === 'wald' ? proportionWaldInterval : proportionWilsonInterval;
  let total = 0;
  for (let k = 0; k <= n; k++) if (covers(build(k, n, level), p)) total += binomialPmf(k, n, p);
  return total;
}

// ---- the bootstrap --------------------------------------------------------------

export type BootStatistic = 'mean' | 'median' | 'trimmed' | 'max' | 'correlation';

/** The fraction dropped from each end by the trimmed mean. */
export const TRIM = 0.2;

/** One sample: values, or pairs when `y` is present. */
export interface Dataset {
  x: ArrayLike<number>;
  y?: ArrayLike<number>;
}

/** Reusable working space for resampling a dataset of n points. */
export interface Scratch {
  indices: Int32Array;
  x: Float64Array;
  y: Float64Array;
}

export function makeScratch(n: number): Scratch {
  return { indices: new Int32Array(n), x: new Float64Array(n), y: new Float64Array(n) };
}

function sortedCopy(xs: ArrayLike<number>): Float64Array {
  return Float64Array.from(xs as ArrayLike<number>).sort();
}

/** A statistic of a dataset. Agrees with `mean`, `median`, `trimmedMean` and `correlation` in describe.ts. */
export function statisticOf(statistic: BootStatistic, x: ArrayLike<number>, y?: ArrayLike<number>): number {
  const n = x.length;
  switch (statistic) {
    case 'mean':
      return summarise(x).mean;
    case 'median': {
      const s = sortedCopy(x);
      return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    }
    case 'trimmed': {
      const s = sortedCopy(x);
      const k = Math.floor(n * TRIM);
      let total = 0;
      for (let i = k; i < n - k; i++) total += s[i];
      return total / (n - 2 * k);
    }
    case 'max': {
      let top = -Infinity;
      for (let i = 0; i < n; i++) if (x[i] > top) top = x[i];
      return top;
    }
    case 'correlation': {
      if (!y) return NaN;
      const mx = summarise(x).mean;
      const my = summarise(y).mean;
      let sxx = 0;
      let syy = 0;
      let sxy = 0;
      for (let i = 0; i < n; i++) {
        sxx += (x[i] - mx) ** 2;
        syy += (y[i] - my) ** 2;
        sxy += (x[i] - mx) * (y[i] - my);
      }
      return sxy / Math.sqrt(sxx * syy);
    }
  }
}

/** n indices drawn with replacement from 0 … n − 1: which points a bootstrap resample takes. */
export function resampleIndices(rng: Rng, n: number, out: Int32Array = new Int32Array(n)): Int32Array {
  for (let i = 0; i < n; i++) out[i] = randInt(rng, n);
  return out;
}

/** How many times each of the n original points appears in a resample. */
export function multiplicities(indices: ArrayLike<number>, n: number): Int32Array {
  const counts = new Int32Array(n);
  for (let i = 0; i < indices.length; i++) counts[indices[i]]++;
  return counts;
}

/** The fraction of the n original points that a resample left out altogether. */
export function leftOutFraction(indices: ArrayLike<number>, n: number): number {
  const counts = multiplicities(indices, n);
  let missing = 0;
  for (let i = 0; i < n; i++) if (counts[i] === 0) missing++;
  return missing / n;
}

/** The expected fraction left out, (1 − 1/n)ⁿ, which tends to 1/e ≈ 0.368. */
export function expectedLeftOut(n: number): number {
  return Math.pow(1 - 1 / n, n);
}

/** The statistic of the resample that takes the given indices. */
export function statisticOfResample(
  statistic: BootStatistic,
  data: Dataset,
  indices: ArrayLike<number>,
  scratch: Scratch,
): number {
  const n = indices.length;
  for (let i = 0; i < n; i++) scratch.x[i] = data.x[indices[i]];
  if (data.y) for (let i = 0; i < n; i++) scratch.y[i] = data.y[indices[i]];
  return statisticOf(statistic, scratch.x, data.y ? scratch.y : undefined);
}

/** The statistic of each of B bootstrap resamples of the data. */
export function bootstrap(rng: Rng, data: Dataset, statistic: BootStatistic, B: number): Float64Array {
  const n = data.x.length;
  const scratch = makeScratch(n);
  const out = new Float64Array(B);
  for (let b = 0; b < B; b++) {
    out[b] = statisticOfResample(statistic, data, resampleIndices(rng, n, scratch.indices), scratch);
  }
  return out;
}

/** The standard deviation of a set of values (divisor n − 1), ignoring any that are not finite. */
export function spread(values: ArrayLike<number>): number {
  const finite = Array.from(values).filter(Number.isFinite);
  return summarise(finite).sd;
}

/**
 * The percentile interval: the middle `level` of the bootstrap values, read
 * off by linear interpolation between order statistics. Values that are not
 * finite (a resample in which a correlation is undefined) are set aside.
 */
export function percentileInterval(values: ArrayLike<number>, level = 0.95): Interval {
  const s = Float64Array.from(Array.from(values).filter(Number.isFinite)).sort();
  if (s.length === 0) return { lo: NaN, hi: NaN };
  const at = (p: number) => {
    const h = (s.length - 1) * p;
    const lo = Math.floor(h);
    const hi = Math.ceil(h);
    return s[lo] + (h - lo) * (s[hi] - s[lo]);
  };
  const tail = (1 - level) / 2;
  return { lo: at(tail), hi: at(1 - tail) };
}

// ---- where a bootstrap sample comes from, when the truth is known ---------------

/** A source of samples: one of the populations, or correlated normal pairs. */
export type Source = { kind: 'values'; population: Population } | { kind: 'pairs'; rho: number };

/** A fresh sample of n points from the source. */
export function drawDataset(rng: Rng, source: Source, n: number): Dataset {
  if (source.kind === 'values') return { x: drawSample(rng, source.population, n) };
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [a, b] = correlatedNormals(rng, source.rho);
    x[i] = POP_MEAN + POP_SD * a;
    y[i] = POP_MEAN + POP_SD * b;
  }
  return { x, y };
}

/**
 * The population's own value of a statistic: what the statistic settles on
 * as the sample grows. Infinite for the maximum of a population with no
 * upper edge; NaN where the statistic does not apply to the source.
 */
export function trueStatistic(source: Source, statistic: BootStatistic): number {
  if (source.kind === 'pairs') return statistic === 'correlation' ? source.rho : NaN;
  const p = source.population;
  switch (statistic) {
    case 'mean':
      return p.mean;
    case 'median':
      return p.quantile(0.5);
    case 'trimmed': {
      // the average of the quantile function over the middle 1 − 2·TRIM (midpoint rule)
      const steps = 4000;
      let total = 0;
      for (let i = 0; i < steps; i++) total += p.quantile(TRIM + ((1 - 2 * TRIM) * (i + 0.5)) / steps);
      return total / steps;
    }
    case 'max':
      return p.max;
    case 'correlation':
      return NaN;
  }
}

/** The statistic of `reps` fresh samples of size n: its true sampling distribution, by simulation. */
export function simulateStatistic(
  rng: Rng,
  source: Source,
  n: number,
  statistic: BootStatistic,
  reps: number,
): Float64Array {
  const out = new Float64Array(reps);
  for (let r = 0; r < reps; r++) {
    const d = drawDataset(rng, source, n);
    out[r] = statisticOf(statistic, d.x, d.y);
  }
  return out;
}

/**
 * One trial of the whole bootstrap procedure: draw a fresh sample, resample
 * it B times, and report whether the percentile interval caught the truth.
 */
export function bootstrapTrial(
  rng: Rng,
  source: Source,
  n: number,
  statistic: BootStatistic,
  level: number,
  B: number,
): { interval: Interval; covered: boolean } {
  const interval = percentileInterval(bootstrap(rng, drawDataset(rng, source, n), statistic, B), level);
  return { interval, covered: covers(interval, trueStatistic(source, statistic)) };
}

/** Coverage of the percentile interval over `reps` trials. */
export function bootstrapCoverage(
  rng: Rng,
  source: Source,
  n: number,
  statistic: BootStatistic,
  level: number,
  B: number,
  reps: number,
): Coverage {
  const truth = trueStatistic(source, statistic);
  const out: Coverage = { reps, covered: 0, missedLow: 0, missedHigh: 0 };
  for (let r = 0; r < reps; r++) {
    const { interval, covered } = bootstrapTrial(rng, source, n, statistic, level, B);
    if (covered) out.covered++;
    else if (interval.hi < truth) out.missedLow++;
    else out.missedHigh++;
  }
  return out;
}
