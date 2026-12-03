/**
 * Counts in boxes: Pearson's chi-squared statistic and what it does.
 *
 *  - Multinomial sampling (rolling a die n times) and the statistic
 *    χ² = Σ (observed − expected)² / expected, cell by cell.
 *  - Two-way tables: expected counts and residuals under independence, tables
 *    drawn at random with the margins held fixed, Fisher's exact test, and
 *    risk and odds ratios with their intervals.
 *  - Both tails of the chi-squared distribution, sums of independent
 *    statistics, and a simulated experimenter who tidies the data.
 */

import { chiSquaredCdf, hypergeometricPmf, logGamma } from './distributions';
import { chiSquaredIndependence, zCritical, type Interval } from './describe';
import { binomial, type Rng } from './random';

// ---------------------------------------------------------------------------
// Rolling dice: multinomial counts and Pearson's statistic
// ---------------------------------------------------------------------------

/** One roll: the index of a face drawn with the given probabilities. */
export function rollFace(rng: Rng, probabilities: readonly number[]): number {
  let u = rng();
  for (let i = 0; i < probabilities.length - 1; i++) {
    u -= probabilities[i];
    if (u < 0) return i;
  }
  return probabilities.length - 1;
}

/**
 * How many of n independent draws land in each category (a multinomial
 * draw), built from one binomial per category: given what earlier categories
 * took, the next takes a binomial share of what is left.
 */
export function multinomial(rng: Rng, n: number, probabilities: readonly number[]): number[] {
  const counts = new Array<number>(probabilities.length).fill(0);
  let left = n;
  let mass = 0;
  for (const p of probabilities) mass += p;
  for (let i = 0; i < probabilities.length - 1 && left > 0; i++) {
    const share = mass > 0 ? Math.min(1, Math.max(0, probabilities[i] / mass)) : 0;
    const x = share >= 1 ? left : share <= 0 ? 0 : binomial(rng, left, share);
    counts[i] = x;
    left -= x;
    mass -= probabilities[i];
  }
  counts[probabilities.length - 1] += left;
  return counts;
}

/** Each cell's share of Pearson's statistic: (observed − expected)² / expected. */
export function pearsonContributions(observed: readonly number[], expected: readonly number[]): number[] {
  return observed.map((o, i) => (expected[i] > 0 ? (o - expected[i]) ** 2 / expected[i] : 0));
}

/** Pearson's statistic χ² = Σ (observed − expected)² / expected. */
export function pearsonStatistic(observed: readonly number[], expected: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < observed.length; i++) {
    if (expected[i] > 0) total += (observed[i] - expected[i]) ** 2 / expected[i];
  }
  return total;
}

/**
 * Roll n times with probabilities `truth` and return Pearson's statistic
 * against the probabilities `hypothesis` (the same ones, by default, which
 * gives a draw from the statistic's null distribution).
 */
export function goodnessOfFitDraw(
  rng: Rng,
  n: number,
  truth: readonly number[],
  hypothesis: readonly number[] = truth,
): number {
  const counts = multinomial(rng, n, truth);
  let total = 0;
  for (let i = 0; i < counts.length; i++) {
    const e = n * hypothesis[i];
    total += (counts[i] - e) ** 2 / e;
  }
  return total;
}

/**
 * Move one probability to `value` and rescale the others in proportion, so
 * the whole set still sums to 1.
 */
export function setProbability(probabilities: readonly number[], index: number, value: number): number[] {
  const v = Math.min(1, Math.max(0, value));
  const rest = 1 - probabilities[index];
  const others = probabilities.length - 1;
  return probabilities.map((p, i) => {
    if (i === index) return v;
    return rest > 1e-12 ? (p / rest) * (1 - v) : (1 - v) / others;
  });
}

/**
 * How far a die is from the hypothesis, per roll: Σ (p − q)² / q. Multiplied
 * by n it is the amount by which the average of χ² exceeds its degrees of
 * freedom (the noncentrality).
 */
export function departurePerRoll(truth: readonly number[], hypothesis: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < truth.length; i++) total += (truth[i] - hypothesis[i]) ** 2 / hypothesis[i];
  return total;
}

// ---------------------------------------------------------------------------
// The two tails of the chi-squared distribution
// ---------------------------------------------------------------------------

/**
 * P(χ² ≥ x) on `df` degrees of freedom: the usual p-value. Uses a continued
 * fraction far out in the tail, so that very small probabilities keep their
 * leading digits instead of being lost in 1 − (something close to 1).
 */
export function chiSquaredRightTail(x: number, df: number): number {
  if (!(x > 0)) return 1;
  const a = df / 2;
  const z = x / 2;
  if (z < a + 1) return 1 - chiSquaredCdf(x, df);
  const tiny = 1e-300;
  let b = z + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return Math.exp(-z + a * Math.log(z) - logGamma(a)) * h;
}

/**
 * P(χ² ≤ x) on `df` degrees of freedom: the probability of a fit at least as
 * close as the one seen. Small values mean the data are suspiciously good.
 */
export function chiSquaredLeftTail(x: number, df: number): number {
  return chiSquaredCdf(x, df);
}

// ---------------------------------------------------------------------------
// Two-way tables
// ---------------------------------------------------------------------------

export type Table = readonly (readonly number[])[];

export interface Margins {
  rows: number[];
  columns: number[];
  total: number;
}

export function tableMargins(table: Table): Margins {
  const rows = table.map((r) => r.reduce((a, b) => a + b, 0));
  const columns = table[0].map((_, j) => table.reduce((a, r) => a + r[j], 0));
  return { rows, columns, total: rows.reduce((a, b) => a + b, 0) };
}

/** True when every row and every column holds at least one observation, so the test is defined. */
export function tableIsTestable(table: Table): boolean {
  const m = tableMargins(table);
  return table.length > 1 && table[0].length > 1 && m.rows.every((r) => r > 0) && m.columns.every((c) => c > 0);
}

export interface TableAnalysis {
  statistic: number;
  df: number;
  /** P(χ² ≥ statistic) by the chi-squared approximation. */
  p: number;
  /** Row total × column total / grand total. */
  expected: number[][];
  /** Pearson residuals (observed − expected) / √expected; their squares add up to χ². */
  residuals: number[][];
  smallestExpected: number;
}

/** Pearson's test of independence, with the residuals that show which cells drive it. */
export function analyseTable(table: Table): TableAnalysis {
  const test = chiSquaredIndependence(table);
  let smallestExpected = Infinity;
  const residuals = table.map((row, i) =>
    row.map((o, j) => {
      const e = test.expected[i][j];
      smallestExpected = Math.min(smallestExpected, e);
      return (o - e) / Math.sqrt(e);
    }),
  );
  return {
    statistic: test.statistic,
    df: test.df,
    p: chiSquaredRightTail(test.statistic, test.df),
    expected: test.expected,
    residuals,
    smallestExpected,
  };
}

/** The same study, `factor` times smaller: every count divided by the factor and rounded. */
export function shrinkTable(table: Table, factor: number): number[][] {
  return table.map((row) => row.map((v) => Math.round(v / factor)));
}

/**
 * The number of successes in n draws without replacement from a population
 * of N holding K successes. Inversion outwards from the mode, which takes a
 * number of steps of the order of the standard deviation.
 */
export function hypergeometric(rng: Rng, N: number, K: number, n: number): number {
  const lo = Math.max(0, n - (N - K));
  const hi = Math.min(n, K);
  if (lo >= hi) return lo;
  const mode = Math.min(hi, Math.max(lo, Math.floor(((n + 1) * (K + 1)) / (N + 2))));
  const pMode = hypergeometricPmf(mode, N, K, n);
  let u = rng() - pMode;
  if (u < 0) return mode;
  let up = mode;
  let down = mode;
  let pUp = pMode;
  let pDown = pMode;
  while (up < hi || down > lo) {
    if (up < hi) {
      // p(k + 1) / p(k) = (K − k)(n − k) / ((k + 1)(N − K − n + k + 1))
      pUp *= ((K - up) * (n - up)) / ((up + 1) * (N - K - n + up + 1));
      up++;
      u -= pUp;
      if (u < 0) return up;
    }
    if (down > lo) {
      pDown *= (down * (N - K - n + down)) / ((K - down + 1) * (n - down + 1));
      down--;
      u -= pDown;
      if (u < 0) return down;
    }
  }
  return mode;
}

/**
 * A table drawn at random with the given row and column totals, as it would
 * arise if rows and columns were independent (each cell in turn is a
 * hypergeometric draw from what is left).
 */
export function sampleTableFixedMargins(rng: Rng, rowTotals: readonly number[], columnTotals: readonly number[]): number[][] {
  const left = columnTotals.slice();
  let remaining = left.reduce((a, b) => a + b, 0);
  const table: number[][] = [];
  for (let i = 0; i < rowTotals.length; i++) {
    const row = new Array<number>(left.length).fill(0);
    if (i === rowTotals.length - 1) {
      for (let j = 0; j < left.length; j++) row[j] = left[j];
    } else {
      let need = rowTotals[i];
      let pool = remaining;
      for (let j = 0; j < left.length; j++) {
        const x = j === left.length - 1 ? need : hypergeometric(rng, pool, left[j], need);
        row[j] = x;
        need -= x;
        pool -= left[j];
        left[j] -= x;
      }
      remaining -= rowTotals[i];
    }
    table.push(row);
  }
  return table;
}

/** Pearson's statistic for one random table with the given margins: a draw from its null distribution. */
export function independenceDraw(rng: Rng, margins: Margins): number {
  const table = sampleTableFixedMargins(rng, margins.rows, margins.columns);
  let total = 0;
  for (let i = 0; i < table.length; i++) {
    for (let j = 0; j < table[i].length; j++) {
      const e = (margins.rows[i] * margins.columns[j]) / margins.total;
      total += (table[i][j] - e) ** 2 / e;
    }
  }
  return total;
}

export interface FisherExact {
  /** P(top-left count ≤ observed), with the margins fixed. */
  pLess: number;
  /** P(top-left count ≥ observed). */
  pGreater: number;
  /** The total probability of every table no more likely than the one observed. */
  pTwoSided: number;
}

/** Fisher's exact test for a 2 × 2 table [[a, b], [c, d]]: the hypergeometric distribution of a. */
export function fisherExact(table: Table): FisherExact {
  const [[a, b], [c, d]] = table;
  const N = a + b + c + d;
  const K = a + b;
  const n = a + c;
  const lo = Math.max(0, n - (N - K));
  const hi = Math.min(n, K);
  const pObserved = hypergeometricPmf(a, N, K, n);
  let pLess = 0;
  let pGreater = 0;
  let pTwoSided = 0;
  for (let k = lo; k <= hi; k++) {
    const p = hypergeometricPmf(k, N, K, n);
    if (k <= a) pLess += p;
    if (k >= a) pGreater += p;
    if (p <= pObserved * (1 + 1e-7)) pTwoSided += p;
  }
  return { pLess: Math.min(1, pLess), pGreater: Math.min(1, pGreater), pTwoSided: Math.min(1, pTwoSided) };
}

export interface Ratio {
  estimate: number;
  interval: Interval;
}

/**
 * Risk ratio (events1 / n1) / (events2 / n2), with the usual interval built
 * on the log scale: se(ln RR) = √(1/a − 1/n₁ + 1/c − 1/n₂).
 */
export function riskRatio(events1: number, n1: number, events2: number, n2: number, level = 0.95): Ratio {
  const estimate = events1 / n1 / (events2 / n2);
  const se = Math.sqrt(1 / events1 - 1 / n1 + 1 / events2 - 1 / n2);
  const z = zCritical(level);
  return { estimate, interval: { lo: estimate * Math.exp(-z * se), hi: estimate * Math.exp(z * se) } };
}

/** Odds ratio ad / bc for [[a, b], [c, d]], with Woolf's interval: se(ln OR) = √(1/a + 1/b + 1/c + 1/d). */
export function oddsRatio(table: Table, level = 0.95): Ratio {
  const [[a, b], [c, d]] = table;
  const estimate = (a * d) / (b * c);
  const se = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d);
  const z = zCritical(level);
  return { estimate, interval: { lo: estimate * Math.exp(-z * se), hi: estimate * Math.exp(z * se) } };
}

/** Risk difference events1 / n1 − events2 / n2 with its Wald interval. */
export function riskDifference(events1: number, n1: number, events2: number, n2: number, level = 0.95): Ratio {
  const p1 = events1 / n1;
  const p2 = events2 / n2;
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  const z = zCritical(level);
  return { estimate: p1 - p2, interval: { lo: p1 - p2 - z * se, hi: p1 - p2 + z * se } };
}

// ---------------------------------------------------------------------------
// Ratios, sums of statistics, and tidied data
// ---------------------------------------------------------------------------

/** Pearson's statistic (one degree of freedom) for two counts against a predicted share of the first. */
export function ratioChiSquared(dominant: number, recessive: number, share = 0.75): number {
  const n = dominant + recessive;
  return pearsonStatistic([dominant, recessive], [n * share, n * (1 - share)]);
}

/** One simulated experiment of n plants: the ratio dominant : recessive that turns up. */
export function ratioDraw(rng: Rng, n: number, share = 0.75): number {
  const dominant = binomial(rng, n, share);
  return dominant / (n - dominant);
}

export interface Counting {
  /** Batches of plants counted in each experiment. */
  batches: number;
  /** Plants in a batch. */
  batchSize: number;
  /** The true probability of the dominant form. */
  share: number;
  /**
   * The chance that a batch whose ratio is more than one standard error from
   * the prediction is thrown out and replaced by a fresh one (0 = honest).
   */
  tidy: number;
}

export const HONEST_COUNTING: Counting = { batches: 5, batchSize: 100, share: 0.75, tidy: 0 };

/**
 * One experiment counted in batches, returning its chi-squared statistic on
 * one degree of freedom. With `tidy` > 0 an assistant who knows what to
 * expect sometimes discards a batch that looks off and counts another; the
 * replacement is kept whatever it shows.
 */
export function countedExperiment(rng: Rng, counting: Counting): number {
  const { batches, batchSize, share, tidy } = counting;
  const sd = Math.sqrt(batchSize * share * (1 - share));
  let dominant = 0;
  for (let b = 0; b < batches; b++) {
    let x = binomial(rng, batchSize, share);
    if (tidy > 0 && Math.abs(x - batchSize * share) > sd && rng() < tidy) x = binomial(rng, batchSize, share);
    dominant += x;
  }
  const n = batches * batchSize;
  return (dominant - n * share) ** 2 / (n * share * (1 - share));
}

/** The statistics of `experiments` independent experiments, written into `out` (or a new array). */
export function countedExperiments(rng: Rng, experiments: number, counting: Counting, out?: Float32Array): Float32Array {
  const stats = out ?? new Float32Array(experiments);
  for (let i = 0; i < experiments; i++) stats[i] = countedExperiment(rng, counting);
  return stats;
}

/** The total chi-squared of several experiments; if they are honest it has that many degrees of freedom. */
export function totalChiSquared(rng: Rng, experiments: number, counting: Counting): number {
  let total = 0;
  for (let i = 0; i < experiments; i++) total += countedExperiment(rng, counting);
  return total;
}

/**
 * Fisher's totals for the whole of Mendel's published data ("Has Mendel's
 * Work Been Rediscovered?", Annals of Science, 1936). Quoted, not recomputed.
 * Fisher printed the probability of a worse fit as 0.99993, which leaves
 * 0.00007 for a fit at least as good; the chi-squared distribution evaluated
 * directly at 41.6 on 84 degrees of freedom gives about 0.00003.
 */
export const FISHER_ON_MENDEL = { chiSquared: 41.6, df: 84, printedLeftTail: 0.00007 } as const;
