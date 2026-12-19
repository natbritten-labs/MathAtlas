/**
 * The limit theorems: running averages for the laws of large numbers, the Galton board and
 * exact sums of dice for the central limit theorem, and the heavy-tailed sources for which both
 * fail.
 */

import { normalCdf } from '@/lib/statistics/distributions';
import { cauchy, exponential, pareto, randn, type Rng } from './random';

export type SourceId = 'coin' | 'die' | 'exponential' | 'normal' | 'pareto3' | 'pareto15' | 'cauchy';

export interface Source {
  id: SourceId;
  name: string;
  sample: (rng: Rng) => number;
  /** NaN when it does not exist. */
  mean: number;
  variance: number;
  note: string;
}

export const SOURCES: readonly Source[] = [
  { id: 'coin', name: 'Coin (1 = heads)', sample: (r) => (r() < 0.5 ? 1 : 0), mean: 0.5, variance: 0.25, note: 'bounded' },
  { id: 'die', name: 'Die', sample: (r) => 1 + Math.floor(r() * 6), mean: 3.5, variance: 35 / 12, note: 'bounded' },
  { id: 'exponential', name: 'Exponential', sample: (r) => exponential(r, 1), mean: 1, variance: 1, note: 'skewed, light tail' },
  { id: 'normal', name: 'Normal', sample: (r) => randn(r), mean: 0, variance: 1, note: 'the bell curve itself' },
  { id: 'pareto3', name: 'Pareto, α = 3', sample: (r) => pareto(r, 3), mean: 1.5, variance: 0.75, note: 'heavy tail, finite variance' },
  { id: 'pareto15', name: 'Pareto, α = 1.5', sample: (r) => pareto(r, 1.5), mean: 3, variance: Infinity, note: 'mean exists, variance infinite' },
  { id: 'cauchy', name: 'Cauchy', sample: (r) => cauchy(r), mean: NaN, variance: NaN, note: 'no mean at all' },
];

export function getSource(id: SourceId): Source {
  return SOURCES.find((s) => s.id === id) ?? SOURCES[0];
}

/** Running means of a fresh sample of length n, recorded at roughly log-spaced checkpoints. */
export function runningMeanPath(rng: Rng, source: Source, n: number, points = 240): { n: number; mean: number }[] {
  const marks = checkpoints(n, points);
  const out: { n: number; mean: number }[] = [];
  let sum = 0;
  let m = 0;
  for (let i = 1; i <= n; i++) {
    sum += source.sample(rng);
    if (i === marks[m]) {
      out.push({ n: i, mean: sum / i });
      m++;
    }
  }
  return out;
}

/** About `points` distinct integers from 1 to n, spaced evenly on a log scale, ending at n. */
export function checkpoints(n: number, points = 240): number[] {
  const out: number[] = [];
  for (let i = 0; i < points; i++) {
    const v = Math.round(Math.exp((Math.log(n) * i) / Math.max(1, points - 1)));
    if (!out.length || v > out[out.length - 1]) out.push(Math.min(n, v));
  }
  if (out[out.length - 1] !== n) out.push(n);
  return out;
}

// ---------------------------------------------------------------------------
// The Galton board
// ---------------------------------------------------------------------------

/** One ball through `rows` rows of pins, bouncing right with probability p: the bin it lands in and its path. */
export function galtonDrop(rng: Rng, rows: number, p = 0.5): { bin: number; path: number[] } {
  const path = [0];
  let bin = 0;
  for (let r = 0; r < rows; r++) {
    if (rng() < p) bin++;
    path.push(bin);
  }
  return { bin, path };
}

// ---------------------------------------------------------------------------
// How far a distribution is from normal
// ---------------------------------------------------------------------------

/**
 * Kolmogorov distance between a discrete distribution (value → probability) and the normal with
 * the same mean and variance: the largest gap between the two cumulative distributions, checked
 * just before and at each atom.
 */
export function distanceFromNormal(dist: Map<number, number>): number {
  const entries = [...dist.entries()].sort((a, b) => a[0] - b[0]);
  const mean = entries.reduce((s, [v, p]) => s + v * p, 0);
  const variance = entries.reduce((s, [v, p]) => s + (v - mean) ** 2 * p, 0);
  const sd = Math.sqrt(variance);
  if (!(sd > 0)) return 1;
  let cum = 0;
  let worst = 0;
  for (const [v, p] of entries) {
    const phi = normalCdf(v, mean, sd);
    worst = Math.max(worst, Math.abs(cum - phi));
    cum += p;
    worst = Math.max(worst, Math.abs(cum - phi));
  }
  return worst;
}

/**
 * Standardised sums (S − nμ)/(σ√n) for sources with a variance; for the others, scaled by the
 * spread that does exist: Cauchy sums divided by n are Cauchy again, so they are shown as S/n.
 */
export function scaledSums(rng: Rng, source: Source, n: number, count: number): number[] {
  const out: number[] = [];
  const finite = Number.isFinite(source.variance) && Number.isFinite(source.mean);
  for (let c = 0; c < count; c++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += source.sample(rng);
    out.push(finite ? (s - n * source.mean) / Math.sqrt(source.variance * n) : Number.isFinite(source.mean) ? s / n - source.mean : s / n);
  }
  return out;
}

/** Share of values outside [−z, z], against the normal's 2(1 − Φ(z)). */
export function tailShare(values: readonly number[], z: number): { observed: number; normal: number } {
  const outside = values.filter((v) => Math.abs(v) > z).length;
  return { observed: values.length ? outside / values.length : 0, normal: 2 * (1 - normalCdf(z)) };
}

/**
 * A running-mean path like `runningMeanPath`, together with the last step at which the running
 * mean was more than eps from `target`. The strong law says that, with probability 1, there is
 * such a last step: after it the mean never leaves the band again.
 */
export function runningMeanWithExit(
  rng: Rng,
  source: Source,
  n: number,
  target: number,
  eps: number,
  points = 240,
): { path: { n: number; mean: number }[]; lastExit: number } {
  const marks = checkpoints(n, points);
  const path: { n: number; mean: number }[] = [];
  let sum = 0;
  let m = 0;
  let lastExit = 0;
  for (let i = 1; i <= n; i++) {
    sum += source.sample(rng);
    const mean = sum / i;
    if (!(Math.abs(mean - target) <= eps)) lastExit = i;
    if (i === marks[m]) {
      path.push({ n: i, mean });
      m++;
    }
  }
  return { path, lastExit };
}

/** Means of `count` independent samples of size n. */
export function sampleMeansOf(rng: Rng, source: Source, n: number, count: number): number[] {
  const out: number[] = [];
  for (let c = 0; c < count; c++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += source.sample(rng);
    out.push(s / n);
  }
  return out;
}

/**
 * Running means of `paths` coin-flip sequences (heads with probability p), recorded at the given
 * checkpoints (ascending). Row r holds path r's means at each checkpoint.
 */
export function coinMeanPaths(rng: Rng, p: number, marks: readonly number[], paths: number): number[][] {
  const out: number[][] = [];
  for (let r = 0; r < paths; r++) {
    const row: number[] = [];
    let heads = 0;
    let i = 0;
    for (const m of marks) {
      for (; i < m; i++) if (rng() < p) heads++;
      row.push(heads / m);
    }
    out.push(row);
  }
  return out;
}
