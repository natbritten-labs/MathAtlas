/**
 * Hypothesis tests, built from the question they answer: how often would
 * chance alone do at least as well as what was seen?
 *
 *  - Fisher's tea-tasting experiment: the exact null distribution of the
 *    number of cups named correctly, for any number of cups and any split.
 *  - Permutation tests: shuffle the group labels (two independent groups) or
 *    flip the sign of each difference (paired data), exactly by enumeration
 *    when the arrangements are few enough, by random shuffles otherwise.
 *  - The behaviour of p-values themselves over repeated experiments.
 */

import { choose, normalCdf, normalQuantile, tPdf } from './distributions';
import { mean, median, twoSidedT } from './describe';
import { normal, randn, type Rng } from './random';

// ---------------------------------------------------------------------------
// The lady tasting tea
// ---------------------------------------------------------------------------

/**
 * The number of ways to pick `milkFirst` cups out of `cups` and get exactly k
 * of the milk-first cups right, for k = 0 … milkFirst: C(m, k)·C(N − m, m − k).
 */
export function teaWays(cups: number, milkFirst: number): number[] {
  const ways: number[] = [];
  for (let k = 0; k <= milkFirst; k++) ways.push(choose(milkFirst, k) * choose(cups - milkFirst, milkFirst - k));
  return ways;
}

/** The number of equally likely selections open to a taster who is guessing: C(N, m). */
export function teaSelections(cups: number, milkFirst: number): number {
  return choose(cups, milkFirst);
}

/** The probability of each number correct if the taster is guessing (a hypergeometric distribution). */
export function teaNullDistribution(cups: number, milkFirst: number): number[] {
  const total = teaSelections(cups, milkFirst);
  return teaWays(cups, milkFirst).map((w) => w / total);
}

/** The number of selections that do at least as well as `correct`. */
export function teaWaysAtLeast(cups: number, milkFirst: number, correct: number): number {
  const ways = teaWays(cups, milkFirst);
  let total = 0;
  for (let k = Math.max(0, correct); k <= milkFirst; k++) total += ways[k];
  return total;
}

/** The p-value: the probability of at least `correct` right by guessing alone. */
export function teaPValue(cups: number, milkFirst: number, correct: number): number {
  return teaWaysAtLeast(cups, milkFirst, correct) / teaSelections(cups, milkFirst);
}

/** The smallest number correct whose p-value is at most alpha, or null when even a perfect score falls short. */
export function teaThreshold(cups: number, milkFirst: number, alpha = 0.05): number | null {
  const total = teaSelections(cups, milkFirst);
  for (let k = 0; k <= milkFirst; k++) {
    // compare whole numbers of selections so that 1/20 counts as "at most 0.05"
    if (teaWaysAtLeast(cups, milkFirst, k) <= alpha * total + 1e-9) return k;
  }
  return null;
}

/**
 * How strongly a milk-first cup stands out to a taster of the given skill
 * (0 = pure guessing, 1 = never wrong), in units of her cup-to-cup noise.
 */
export function tasterSignal(skill: number): number {
  if (skill <= 0) return 0;
  if (skill >= 1) return Infinity;
  return (2 * skill) / (1 - skill);
}

export interface TeaServing {
  /** Which cups truly had the milk poured first, in tray order. */
  milkFirst: boolean[];
  /** Which cups the taster named as milk-first (always as many as there are). */
  chosen: boolean[];
  /** How many of her choices are right. */
  correct: number;
}

/**
 * One run of the experiment. The cups are arranged at random; the taster
 * senses each cup as its signal plus standard normal noise and names the
 * `milkFirst` cups that seem most milk-first. With skill 0 her choice is a
 * uniformly random selection, which is exactly the null hypothesis.
 */
export function serveTea(rng: Rng, cups: number, milkFirst: number, skill: number): TeaServing {
  const truth = randomLabels(rng, cups, milkFirst);
  const signal = tasterSignal(skill);
  const scores = new Array<number>(cups);
  for (let i = 0; i < cups; i++) {
    const noise = randn(rng);
    scores[i] = signal === Infinity ? (truth[i] ? 1e9 : 0) + noise : truth[i] * signal + noise;
  }
  const order = Array.from({ length: cups }, (_, i) => i).sort((i, j) => scores[j] - scores[i]);
  const chosen = new Array<boolean>(cups).fill(false);
  let correct = 0;
  for (let r = 0; r < milkFirst; r++) {
    chosen[order[r]] = true;
    if (truth[order[r]]) correct++;
  }
  return { milkFirst: Array.from(truth, (v) => v === 1), chosen, correct };
}

// ---------------------------------------------------------------------------
// Permutation tests
// ---------------------------------------------------------------------------

/** What is compared between the groups. */
export type Centre = 'mean' | 'median';

/** `sided: 'upper'` asks only whether the second group is higher; `'two'` counts both directions. */
export type Sided = 'two' | 'upper';

function centreOf(xs: ArrayLike<number>, stat: Centre): number {
  return stat === 'mean' ? mean(xs) : median(xs);
}

/** A random labelling of n items with exactly `ones` of them marked 1, every such labelling equally likely. */
export function randomLabels(rng: Rng, n: number, ones: number): Uint8Array {
  const labels = new Uint8Array(n);
  let left = ones;
  for (let i = 0; i < n && left > 0; i++) {
    if (rng() * (n - i) < left) {
      labels[i] = 1;
      left--;
    }
  }
  return labels;
}

/** Centre of the items labelled 1 minus centre of the items labelled 0. */
export function groupDifference(values: ArrayLike<number>, labels: ArrayLike<number>, stat: Centre): number {
  const a: number[] = [];
  const b: number[] = [];
  for (let i = 0; i < values.length; i++) (labels[i] ? b : a).push(values[i]);
  return centreOf(b, stat) - centreOf(a, stat);
}

/** n independent fair signs, each +1 or −1. */
export function randomSigns(rng: Rng, n: number): Int8Array {
  const signs = new Int8Array(n);
  for (let i = 0; i < n; i++) signs[i] = rng() < 0.5 ? -1 : 1;
  return signs;
}

/** Centre of the differences after each is multiplied by its sign. */
export function signedCentre(diffs: ArrayLike<number>, signs: ArrayLike<number>, stat: Centre): number {
  const flipped = new Array<number>(diffs.length);
  for (let i = 0; i < diffs.length; i++) flipped[i] = diffs[i] * signs[i];
  return centreOf(flipped, stat);
}

/**
 * Is a rearranged statistic at least as extreme as the observed one? Ties
 * count, with a tolerance for rounding: real data are full of exact ties.
 */
export function isExtreme(value: number, observed: number, sided: Sided): boolean {
  const eps = 1e-9 * (1 + Math.abs(observed));
  return sided === 'upper' ? value >= observed - eps : Math.abs(value) >= Math.abs(observed) - eps;
}

/** Running counts of rearrangements at least as extreme as the observed statistic. */
export interface TailCounts {
  total: number;
  upper: number;
  twoSided: number;
}

export function newTailCounts(): TailCounts {
  return { total: 0, upper: 0, twoSided: 0 };
}

export function countTail(t: TailCounts, value: number, observed: number): void {
  t.total++;
  if (isExtreme(value, observed, 'upper')) t.upper++;
  if (isExtreme(value, observed, 'two')) t.twoSided++;
}

/** The p-value: the fraction of rearrangements at least as extreme as the observation. */
export function tailP(t: TailCounts, sided: Sided): number {
  return t.total === 0 ? NaN : (sided === 'upper' ? t.upper : t.twoSided) / t.total;
}

/** Enumerate exactly when there are at most this many rearrangements. */
export const EXACT_LIMIT = 250_000;

/** The number of ways to relabel n items with `ones` in the second group: C(n, ones). */
export function labelSplitCount(n: number, ones: number): number {
  return choose(n, ones);
}

/** The number of sign patterns for n paired differences: 2ⁿ. */
export function signPatternCount(n: number): number {
  return 2 ** n;
}

/** A complete list of rearrangements that can be worked through a slice at a time. */
export interface Enumeration {
  readonly total: number;
  /** How many rearrangements have been visited. */
  done: number;
  /** Visit up to `maxSteps` more; returns true once every rearrangement has been visited. */
  advance(maxSteps: number, visit: (value: number) => void): boolean;
}

/**
 * Every way of giving `ones` of the values the second label, with the
 * difference in centres for each. Works on the values in sorted order, so the
 * medians need no sorting. At most 30 values.
 */
export function labelEnumeration(values: ArrayLike<number>, ones: number, stat: Centre): Enumeration {
  const xs = Array.from(values).sort((p, q) => p - q);
  const n = xs.length;
  if (n > 30) throw new Error('labelEnumeration handles at most 30 values');
  const zeros = n - ones;
  let grand = 0;
  for (const x of xs) grand += x;
  const a = new Float64Array(zeros);
  const b = new Float64Array(ones);
  const mid = (buf: Float64Array) => {
    const m = buf.length;
    return m % 2 === 1 ? buf[(m - 1) / 2] : (buf[m / 2 - 1] + buf[m / 2]) / 2;
  };
  let mask = ones === 0 ? 0 : 2 ** ones - 1;
  const enumeration: Enumeration = {
    total: labelSplitCount(n, ones),
    done: 0,
    advance(maxSteps, visit) {
      let steps = 0;
      while (enumeration.done < enumeration.total && steps < maxSteps) {
        let value: number;
        if (stat === 'mean') {
          let sumB = 0;
          for (let i = 0; i < n; i++) if ((mask >>> i) & 1) sumB += xs[i];
          value = sumB / ones - (grand - sumB) / zeros;
        } else {
          let ia = 0;
          let ib = 0;
          for (let i = 0; i < n; i++) {
            if ((mask >>> i) & 1) b[ib++] = xs[i];
            else a[ia++] = xs[i];
          }
          value = mid(b) - mid(a);
        }
        visit(value);
        enumeration.done++;
        steps++;
        if (enumeration.done < enumeration.total) {
          // the next larger number with the same count of set bits
          const low = mask & -mask;
          const ripple = mask + low;
          mask = (((ripple ^ mask) >>> 2) / low) | ripple;
        }
      }
      return enumeration.done >= enumeration.total;
    },
  };
  return enumeration;
}

/** Every pattern of signs on the differences, with the centre of the signed differences for each. At most 30 differences. */
export function signEnumeration(diffs: ArrayLike<number>, stat: Centre): Enumeration {
  const n = diffs.length;
  if (n > 30) throw new Error('signEnumeration handles at most 30 differences');
  const buf = new Array<number>(n);
  let mask = 0;
  const enumeration: Enumeration = {
    total: signPatternCount(n),
    done: 0,
    advance(maxSteps, visit) {
      let steps = 0;
      while (enumeration.done < enumeration.total && steps < maxSteps) {
        for (let i = 0; i < n; i++) buf[i] = (mask >>> i) & 1 ? -diffs[i] : diffs[i];
        visit(centreOf(buf, stat));
        mask++;
        enumeration.done++;
        steps++;
      }
      return enumeration.done >= enumeration.total;
    },
  };
  return enumeration;
}

export interface PermutationTest {
  /** The statistic on the data as observed. */
  observed: number;
  /** Rearrangements examined, and how many were at least as extreme. */
  counts: TailCounts;
  pTwoSided: number;
  pUpper: number;
}

function finish(observed: number, counts: TailCounts): PermutationTest {
  return { observed, counts, pTwoSided: tailP(counts, 'two'), pUpper: tailP(counts, 'upper') };
}

/** The observed difference, second group minus first. */
export function observedDifference(a: ArrayLike<number>, b: ArrayLike<number>, stat: Centre): number {
  return centreOf(b, stat) - centreOf(a, stat);
}

function pooledValues(a: ArrayLike<number>, b: ArrayLike<number>): number[] {
  return [...Array.from(a), ...Array.from(b)];
}

/** The exact permutation test for two independent groups: every relabelling. */
export function exactLabelTest(a: ArrayLike<number>, b: ArrayLike<number>, stat: Centre = 'mean'): PermutationTest {
  const observed = observedDifference(a, b, stat);
  const counts = newTailCounts();
  labelEnumeration(pooledValues(a, b), b.length, stat).advance(Infinity, (v) => countTail(counts, v, observed));
  return finish(observed, counts);
}

/** The permutation test for two independent groups by random relabelling. */
export function randomLabelTest(
  rng: Rng,
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  stat: Centre,
  shuffles: number,
): PermutationTest {
  const observed = observedDifference(a, b, stat);
  const pooled = pooledValues(a, b);
  const counts = newTailCounts();
  for (let s = 0; s < shuffles; s++) {
    countTail(counts, groupDifference(pooled, randomLabels(rng, pooled.length, b.length), stat), observed);
  }
  return finish(observed, counts);
}

/** The exact sign-flip test for paired differences: every pattern of signs. */
export function exactSignFlipTest(diffs: ArrayLike<number>, stat: Centre = 'mean'): PermutationTest {
  const observed = centreOf(diffs, stat);
  const counts = newTailCounts();
  signEnumeration(diffs, stat).advance(Infinity, (v) => countTail(counts, v, observed));
  return finish(observed, counts);
}

/** The sign-flip test for paired differences by random signs. */
export function randomSignFlipTest(rng: Rng, diffs: ArrayLike<number>, stat: Centre, shuffles: number): PermutationTest {
  const observed = centreOf(diffs, stat);
  const counts = newTailCounts();
  for (let s = 0; s < shuffles; s++) {
    countTail(counts, signedCentre(diffs, randomSigns(rng, diffs.length), stat), observed);
  }
  return finish(observed, counts);
}

/** The exact standard deviation of the difference in means over all relabellings. */
export function labelNullSd(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const pooled = pooledValues(a, b);
  const n = pooled.length;
  const m = mean(pooled);
  let ss = 0;
  for (const x of pooled) ss += (x - m) ** 2;
  return Math.sqrt((ss / (n - 1)) * (n / (a.length * b.length)));
}

/** The exact standard deviation of the mean difference over all sign patterns. */
export function signNullSd(diffs: ArrayLike<number>): number {
  let q = 0;
  for (let i = 0; i < diffs.length; i++) q += diffs[i] ** 2;
  return Math.sqrt(q) / diffs.length;
}

/**
 * What Student's t distribution predicts for the permutation distribution of
 * the difference in means D between two groups. Over relabellings the total
 * sum of squares T is fixed, so the pooled t statistic is an increasing
 * function of D alone, t = D·√(c(N − 2)/(T − cD²)) with c = n₁n₂/N. Changing
 * variables in the t density on N − 2 degrees of freedom gives a density for D
 * whose tail areas are exactly the pooled t-test's p-values.
 */
export function studentCurveTwoGroup(a: ArrayLike<number>, b: ArrayLike<number>): (d: number) => number {
  const pooled = pooledValues(a, b);
  const n = pooled.length;
  const m = mean(pooled);
  let total = 0;
  for (const x of pooled) total += (x - m) ** 2;
  const c = (a.length * b.length) / n;
  const df = n - 2;
  return (d) => {
    const rest = total - c * d * d;
    if (!(rest > 0)) return 0;
    const t = d * Math.sqrt((c * df) / rest);
    return (tPdf(t, df) * Math.sqrt(c * df) * total) / rest ** 1.5;
  };
}

/**
 * The same for paired data: over sign flips Σd² = Q is fixed, so the paired t
 * statistic is t = m·√(n(n − 1)/(Q − nm²)) for the mean difference m.
 */
export function studentCurvePaired(diffs: ArrayLike<number>): (m: number) => number {
  const n = diffs.length;
  let q = 0;
  for (let i = 0; i < n; i++) q += diffs[i] ** 2;
  const df = n - 1;
  return (m) => {
    const rest = q - n * m * m;
    if (!(rest > 0)) return 0;
    const t = m * Math.sqrt((n * df) / rest);
    return (tPdf(t, df) * Math.sqrt(n * df) * q) / rest ** 1.5;
  };
}

// ---------------------------------------------------------------------------
// What p-values do
// ---------------------------------------------------------------------------

export interface Experiment {
  /** Control group: n draws from a normal with mean 0 and standard deviation 1. */
  a: Float64Array;
  /** Treatment group: n draws from a normal with mean `effect` and standard deviation 1. */
  b: Float64Array;
  /** Treatment mean minus control mean. */
  difference: number;
  /** Two-sided p-value from Welch's two-sample t-test. */
  p: number;
}

/** Two-sided p-value of Welch's t-test for two samples, without the interval. */
export function welchP(a: ArrayLike<number>, b: ArrayLike<number>): { difference: number; t: number; df: number; p: number } {
  const n1 = a.length;
  const n2 = b.length;
  const m1 = mean(a);
  const m2 = mean(b);
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < n1; i++) s1 += (a[i] - m1) ** 2;
  for (let i = 0; i < n2; i++) s2 += (b[i] - m2) ** 2;
  const q1 = s1 / (n1 - 1) / n1;
  const q2 = s2 / (n2 - 1) / n2;
  const t = (m2 - m1) / Math.sqrt(q1 + q2);
  const df = (q1 + q2) ** 2 / (q1 ** 2 / (n1 - 1) + q2 ** 2 / (n2 - 1));
  return { difference: m2 - m1, t, df, p: twoSidedT(t, df) };
}

/** One whole experiment: two samples of n and the p-value of the test comparing them. */
export function runExperiment(rng: Rng, effect: number, n: number): Experiment {
  const a = new Float64Array(n);
  const b = new Float64Array(n);
  for (let i = 0; i < n; i++) a[i] = normal(rng, 0, 1);
  for (let i = 0; i < n; i++) b[i] = normal(rng, effect, 1);
  const { difference, p } = welchP(a, b);
  return { a, b, difference, p };
}

/**
 * Power of the two-sided two-sample test at level alpha by the normal
 * approximation: the difference in means has standard error √(2/n), so the
 * test statistic is roughly normal about effect·√(n/2). Good for n of about
 * 20 per group and up; it flatters smaller samples.
 */
export function approxPower(effect: number, n: number, alpha = 0.05): number {
  const z = normalQuantile(1 - alpha / 2);
  const shift = effect * Math.sqrt(n / 2);
  return normalCdf(shift - z) + normalCdf(-shift - z);
}

/** The band of "just significant" p-values examined in the third demo. */
export const JUST_SIGNIFICANT: readonly [number, number] = [0.04, 0.05];

/**
 * Among results whose p-value fell in some band, the share that came from
 * true nulls, when a fraction `priorNull` of all hypotheses tested are true
 * nulls. `nullIn / nullRuns` and `altIn / altRuns` are the simulated chances
 * of landing in the band under the null and under the alternative.
 */
export function nullShare(nullIn: number, nullRuns: number, altIn: number, altRuns: number, priorNull: number): number {
  if (nullRuns === 0 || altRuns === 0) return NaN;
  const fromNull = priorNull * (nullIn / nullRuns);
  const fromAlt = (1 - priorNull) * (altIn / altRuns);
  return fromNull + fromAlt === 0 ? NaN : fromNull / (fromNull + fromAlt);
}
