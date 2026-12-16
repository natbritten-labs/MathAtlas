/**
 * Pure helpers for the Central Limit Theorem convergence demo: the four
 * source distributions, sampling of means, and the histogram each panel draws
 * in either the raw or the standardized view.
 */

type Rng = () => number;

export interface CLTDistribution {
  name: string;
  sample: (rng: Rng) => number;
  mean: number;
  variance: number;
}

function boxMullerNormal(rng: Rng, mu: number, sigma: number): number {
  const u1 = 1 - rng(); // in (0, 1], so the log is finite
  const u2 = rng();
  return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export const CLT_DISTRIBUTIONS: readonly CLTDistribution[] = [
  {
    name: 'Uniform [0,1]',
    sample: (rng) => rng(),
    mean: 0.5,
    variance: 1 / 12,
  },
  {
    name: 'Exponential (λ=1)',
    sample: (rng) => -Math.log(1 - rng()),
    mean: 1,
    variance: 1,
  },
  {
    name: 'Bernoulli (p=0.3)',
    sample: (rng) => (rng() < 0.3 ? 1 : 0),
    mean: 0.3,
    variance: 0.3 * 0.7,
  },
  {
    name: 'Bimodal',
    sample: (rng) => (rng() < 0.5 ? boxMullerNormal(rng, -2, 0.6) : boxMullerNormal(rng, 2, 0.6)),
    mean: 0,
    variance: 4.36, // E[X^2] = 0.5*(4+0.36) + 0.5*(4+0.36) = 4.36
  },
];

/** `count` sample means, each the average of `n` draws from `dist`. */
export function sampleMeans(dist: CLTDistribution, n: number, count: number, rng: Rng): number[] {
  const means: number[] = [];
  for (let i = 0; i < count; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) sum += dist.sample(rng);
    means.push(sum / n);
  }
  return means;
}

export type CLTViewMode = 'raw' | 'standardized';

/** Fixed z-range and bin count of the standardized view. */
const Z_RANGE = 4;
const NUM_BINS = 40;

/** Theoretical SD of the sample mean: σ/√n. */
export function sampleMeanSD(variance: number, n: number): number {
  return Math.sqrt(variance / n);
}

/** Sample standard deviation (n − 1 denominator); 0 for fewer than two values. */
export function empiricalSD(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const m = values.reduce((s, v) => s + v, 0) / values.length;
  const ss = values.reduce((s, v) => s + (v - m) ** 2, 0);
  return Math.sqrt(ss / (values.length - 1));
}

/** z = (x̄ − μ)/(σ/√n) for each sample mean. */
export function standardizeMeans(
  means: readonly number[],
  mean: number,
  variance: number,
  n: number,
): number[] {
  const sd = sampleMeanSD(variance, n);
  return means.map((x) => (x - mean) / sd);
}

/**
 * Counts values into `numBins` equal bins over [min, max]. Values past max go
 * in the last bin, values below min are dropped (the demo's original rule).
 */
export function binValues(
  values: readonly number[],
  min: number,
  max: number,
  numBins: number,
): number[] {
  const binWidth = (max - min) / numBins;
  const counts = new Array<number>(numBins).fill(0);
  for (const val of values) {
    const idx = Math.min(Math.floor((val - min) / binWidth), numBins - 1);
    if (idx >= 0 && idx < numBins) counts[idx]++;
  }
  return counts;
}

export interface PanelHistogram {
  rangeMin: number;
  rangeMax: number;
  binWidth: number;
  counts: number[];
  /** Mean and SD of the normal overlay, in the panel's x units. */
  curveMean: number;
  curveSD: number;
  /** Tick values for the x-axis, left to right. */
  ticks: number[];
  tickDigits: number;
}

/**
 * What one panel draws. Raw: sample means over μ ± 4σ (the population's
 * spread), with the N(μ, σ²/n) overlay. Standardized: z-scores over −4..4,
 * with the standard normal overlay.
 */
export function panelHistogram(
  means: readonly number[],
  dist: Pick<CLTDistribution, 'mean' | 'variance'>,
  n: number,
  mode: CLTViewMode,
  numBins = NUM_BINS,
): PanelHistogram {
  let rangeMin: number;
  let rangeMax: number;
  let values: readonly number[];
  let curveMean: number;
  let curveSD: number;
  if (mode === 'standardized') {
    rangeMin = -Z_RANGE;
    rangeMax = Z_RANGE;
    values = standardizeMeans(means, dist.mean, dist.variance, n);
    curveMean = 0;
    curveSD = 1;
  } else {
    const sigma = Math.sqrt(dist.variance);
    rangeMin = dist.mean - 4 * sigma;
    rangeMax = dist.mean + 4 * sigma;
    values = means;
    curveMean = dist.mean;
    curveSD = sampleMeanSD(dist.variance, n);
  }
  const ticks = [0, 1, 2, 3, 4].map((i) => rangeMin + ((rangeMax - rangeMin) * i) / 4);
  return {
    rangeMin,
    rangeMax,
    binWidth: (rangeMax - rangeMin) / numBins,
    counts: binValues(values, rangeMin, rangeMax, numBins),
    curveMean,
    curveSD,
    ticks,
    tickDigits: mode === 'standardized' ? 0 : 1,
  };
}

/** The x-axis caption for each view. */
export function axisLabel(mode: CLTViewMode): string {
  return mode === 'standardized'
    ? 'z = (x̄ − μ)/(σ/√n)'
    : 'sample mean x̄';
}
