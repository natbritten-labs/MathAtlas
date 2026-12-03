/**
 * Power, multiple testing and researcher degrees of freedom: the mathematics
 * behind the lesson "When Tests Mislead".
 *
 * Three parts.
 *  1. Power and sample size for comparing two group means, and how much the
 *     estimates that reach significance exaggerate the truth.
 *  2. Many tests at once: the family-wise error rate, and the Bonferroni,
 *     Holm and Benjamini–Hochberg procedures.
 *  3. A simulated study of an effect that is exactly zero, analysed in up to
 *     36 defensible ways, and a simulated literature passed through a
 *     publication filter.
 *
 * Part 1 uses the z test with a known standard deviation of 1 in each group,
 * so the two-curves picture is exact: the test statistic is N(0, 1) under the
 * null and N(δ, 1) under the alternative, with δ = d·√(n/2). The t test,
 * which has to estimate the standard deviation, needs slightly larger samples
 * (see `requiredSampleSizeT`).
 */

import { mean, sd, tTestOneSample, tTestTwoSample } from './describe';
import { normalCdf, normalPdf, normalQuantile, normalSf } from './distributions';
import { correlatedNormals, randn, type Rng } from './random';

// ---------------------------------------------------------------------------
// 1. Power
// ---------------------------------------------------------------------------

/** The two-sided critical value: reject when |z| exceeds it. 1.96 for α = 0.05. */
export function criticalZ(alpha: number): number {
  return normalQuantile(1 - alpha / 2);
}

/** The significance level whose two-sided critical value is c. */
export function alphaForCritical(c: number): number {
  return 2 * normalSf(Math.abs(c));
}

/** Standard error of the difference of two group means, n per group, unit standard deviation. */
export function differenceSe(n: number): number {
  return Math.sqrt(2 / n);
}

/** Where the test statistic is centred when the true effect is d standard deviations: δ = d·√(n/2). */
export function noncentrality(d: number, n: number): number {
  return d / differenceSe(n);
}

/** Power of a two-sided z test whose statistic is N(δ, 1): P(|Z| > c). */
export function powerAtShift(delta: number, alpha: number): number {
  const c = criticalZ(alpha);
  return normalSf(c - delta) + normalCdf(-c - delta);
}

/** Power of the two-sided two-sample z test: effect d (in standard deviations), n per group. */
export function powerTwoSample(d: number, n: number, alpha = 0.05): number {
  return powerAtShift(noncentrality(d, n), alpha);
}

/**
 * The smallest n per group at which the two-sample z test reaches the target
 * power. 63 for d = 0.5 and 393 for d = 0.2 at α = 0.05 and 80% power.
 */
export function requiredSampleSize(d: number, alpha = 0.05, power = 0.8): number {
  const size = Math.abs(d);
  if (!(size > 0)) return Infinity;
  const zs = criticalZ(alpha) + normalQuantile(power);
  let n = Math.max(2, Math.ceil(2 * (zs / size) ** 2));
  // the textbook formula ignores the far tail; settle on the exact smallest n
  while (n > 2 && powerTwoSample(size, n - 1, alpha) >= power) n--;
  while (powerTwoSample(size, n, alpha) < power) n++;
  return n;
}

/**
 * Sample size per group for the two-sample t test, by Guenther's correction
 * to the normal formula: add z²/4, where z is the two-sided critical value.
 * It gives the standard table values 64 for d = 0.5 and 394 for d = 0.2.
 */
export function requiredSampleSizeT(d: number, alpha = 0.05, power = 0.8): number {
  const size = Math.abs(d);
  if (!(size > 0)) return Infinity;
  const c = criticalZ(alpha);
  return Math.ceil(2 * ((c + normalQuantile(power)) / size) ** 2 + (c * c) / 4);
}

export interface SignificantSummary {
  /** Chance of a significant result. */
  power: number;
  /** Average estimate over every study. */
  meanAll: number;
  /** Average estimate among the significant studies only. */
  meanSignificant: number;
  /** meanSignificant as a multiple of the true effect. */
  exaggeration: number;
  /** Average size |estimate| among significant studies as a multiple of the truth (the Type M error). */
  typeM: number;
  /** Share of significant studies whose estimate has the wrong sign (the Type S error). */
  typeS: number;
}

/**
 * What the significant studies report, in exact form. The estimate is
 * N(d, 2/n); conditioning on |z| > c gives truncated-normal means.
 */
export function significantTheory(d: number, n: number, alpha = 0.05): SignificantSummary {
  const se = differenceSe(n);
  const delta = d / se;
  const c = criticalZ(alpha);
  const upper = normalSf(c - delta);
  const lower = normalCdf(-c - delta);
  const power = upper + lower;
  // E[Z; Z > c] and E[Z; Z < −c] for Z ~ N(δ, 1)
  const upperMean = delta * upper + normalPdf(c - delta);
  const lowerMean = delta * lower - normalPdf(c + delta);
  const meanSignificant = (se * (upperMean + lowerMean)) / power;
  const meanAbs = (se * (upperMean - lowerMean)) / power;
  return {
    power,
    meanAll: d,
    meanSignificant,
    exaggeration: meanSignificant / d,
    typeM: meanAbs / Math.abs(d),
    typeS: (d >= 0 ? lower : upper) / power,
  };
}

/** One simulated study: n people in each group, the treated group shifted by d. The estimated effect. */
export function simulateEstimate(rng: Rng, d: number, n: number): number {
  let control = 0;
  let treated = 0;
  for (let i = 0; i < n; i++) {
    control += randn(rng);
    treated += d + randn(rng);
  }
  return (treated - control) / n;
}

/** Whether an estimated effect from n per group is significant in the two-sided z test. */
export function isSignificant(estimate: number, n: number, alpha = 0.05): boolean {
  return Math.abs(estimate) / differenceSe(n) > criticalZ(alpha);
}

/** Running totals over simulated studies, for the winner's curse. */
export interface CurseTally {
  studies: number;
  significant: number;
  wrongSign: number;
  sumAll: number;
  sumSignificant: number;
  sumAbsSignificant: number;
}

export function newCurseTally(): CurseTally {
  return { studies: 0, significant: 0, wrongSign: 0, sumAll: 0, sumSignificant: 0, sumAbsSignificant: 0 };
}

export function addToCurse(tally: CurseTally, estimate: number, significant: boolean, d: number): void {
  tally.studies++;
  tally.sumAll += estimate;
  if (!significant) return;
  tally.significant++;
  tally.sumSignificant += estimate;
  tally.sumAbsSignificant += Math.abs(estimate);
  if (estimate * d < 0) tally.wrongSign++;
}

export function curseSummary(tally: CurseTally, d: number): SignificantSummary {
  const meanSignificant = tally.sumSignificant / tally.significant;
  return {
    power: tally.significant / tally.studies,
    meanAll: tally.sumAll / tally.studies,
    meanSignificant,
    exaggeration: meanSignificant / d,
    typeM: tally.sumAbsSignificant / tally.significant / Math.abs(d),
    typeS: tally.wrongSign / tally.significant,
  };
}

// ---------------------------------------------------------------------------
// 2. Many tests at once
// ---------------------------------------------------------------------------

/** Chance of at least one false alarm among m independent tests of true nulls: 1 − (1 − α)^m. */
export function familyWiseErrorRate(m: number, alpha = 0.05): number {
  return 1 - Math.pow(1 - alpha, m);
}

export const CORRECTIONS = ['none', 'bonferroni', 'holm', 'bh'] as const;
export type Correction = (typeof CORRECTIONS)[number];

/**
 * The bar the k-th smallest of m p-values is held to (k from 1).
 *  - none: α for every test;
 *  - Bonferroni: α/m for every test;
 *  - Holm: α/(m − k + 1), stepping down from the smallest;
 *  - Benjamini–Hochberg: k·q/m, a straight line through the origin.
 */
export function thresholdAtRank(method: Correction, rank: number, m: number, level = 0.05): number {
  switch (method) {
    case 'none':
      return level;
    case 'bonferroni':
      return level / m;
    case 'holm':
      return level / (m - rank + 1);
    case 'bh':
      return (level * rank) / m;
  }
}

/** Indices of the p-values from smallest to largest. */
export function orderOfP(ps: ArrayLike<number>): number[] {
  return Array.from({ length: ps.length }, (_, i) => i).sort((a, b) => ps[a] - ps[b]);
}

/**
 * Which hypotheses each procedure rejects. Holm steps down (stop at the first
 * p-value above its bar); Benjamini–Hochberg steps up (find the last p-value
 * under the line and reject everything up to it).
 */
export function rejectWith(method: Correction, ps: ArrayLike<number>, level = 0.05): boolean[] {
  const m = ps.length;
  const reject = new Array<boolean>(m).fill(false);
  if (method === 'none' || method === 'bonferroni') {
    const bar = thresholdAtRank(method, 1, m, level);
    for (let i = 0; i < m; i++) reject[i] = ps[i] <= bar;
    return reject;
  }
  const order = orderOfP(ps);
  let cut = 0;
  if (method === 'holm') {
    while (cut < m && ps[order[cut]] <= thresholdAtRank('holm', cut + 1, m, level)) cut++;
  } else {
    for (let k = m; k >= 1; k--) {
      if (ps[order[k - 1]] <= thresholdAtRank('bh', k, m, level)) {
        cut = k;
        break;
      }
    }
  }
  for (let k = 0; k < cut; k++) reject[order[k]] = true;
  return reject;
}

/**
 * Two-sided p-values for a family of independent z tests. A test of a true
 * null has statistic N(0, 1); a real effect shifts it to N(δ, 1).
 */
export function drawFamily(rng: Rng, real: ArrayLike<boolean>, delta: number): Float64Array {
  const ps = new Float64Array(real.length);
  for (let i = 0; i < real.length; i++) {
    const z = randn(rng) + (real[i] ? delta : 0);
    ps[i] = 2 * normalSf(Math.abs(z));
  }
  return ps;
}

export interface DiscoveryCount {
  discoveries: number;
  /** Rejected hypotheses whose null was true. */
  falseDiscoveries: number;
  /** Rejected hypotheses whose effect was real. */
  trueDiscoveries: number;
  /** falseDiscoveries / discoveries, or 0 when nothing was rejected. */
  falseDiscoveryProportion: number;
}

export function countDiscoveries(reject: ArrayLike<boolean>, real: ArrayLike<boolean>): DiscoveryCount {
  let falseDiscoveries = 0;
  let trueDiscoveries = 0;
  for (let i = 0; i < reject.length; i++) {
    if (!reject[i]) continue;
    if (real[i]) trueDiscoveries++;
    else falseDiscoveries++;
  }
  const discoveries = falseDiscoveries + trueDiscoveries;
  return {
    discoveries,
    falseDiscoveries,
    trueDiscoveries,
    falseDiscoveryProportion: discoveries ? falseDiscoveries / discoveries : 0,
  };
}

/** Running totals for one procedure over repeated studies. */
export interface FamilyTally {
  studies: number;
  /** Studies with at least one false discovery. */
  withFalseDiscovery: number;
  /** Studies with at least one discovery of any kind. */
  withDiscovery: number;
  sumFalseDiscoveryProportion: number;
  trueDiscoveries: number;
  realEffects: number;
}

export function newFamilyTally(): FamilyTally {
  return {
    studies: 0,
    withFalseDiscovery: 0,
    withDiscovery: 0,
    sumFalseDiscoveryProportion: 0,
    trueDiscoveries: 0,
    realEffects: 0,
  };
}

export function addToFamilyTally(tally: FamilyTally, found: DiscoveryCount, realEffects: number): void {
  tally.studies++;
  if (found.falseDiscoveries > 0) tally.withFalseDiscovery++;
  if (found.discoveries > 0) tally.withDiscovery++;
  tally.sumFalseDiscoveryProportion += found.falseDiscoveryProportion;
  tally.trueDiscoveries += found.trueDiscoveries;
  tally.realEffects += realEffects;
}

export interface FamilyRates {
  /** Share of studies with at least one false discovery. */
  familyWiseErrorRate: number;
  /** Average false discovery proportion: the false discovery rate. */
  falseDiscoveryRate: number;
  /** Share of the real effects that were found. */
  power: number;
  /** Share of studies with something to announce. */
  anyDiscovery: number;
}

export function familyRates(tally: FamilyTally): FamilyRates {
  return {
    familyWiseErrorRate: tally.withFalseDiscovery / tally.studies,
    falseDiscoveryRate: tally.sumFalseDiscoveryProportion / tally.studies,
    power: tally.trueDiscoveries / tally.realEffects,
    anyDiscovery: tally.withDiscovery / tally.studies,
  };
}

// ---------------------------------------------------------------------------
// 3. Researcher degrees of freedom
// ---------------------------------------------------------------------------

/** Participants per group in the planned study, and the extra batch a researcher may add. */
export const HACK_PLANNED = 20;
export const HACK_EXTRA = 10;
/** Correlation between the two outcome measures. */
export const HACK_CORRELATION = 0.5;

interface HackGroup {
  /** Outcome A, the one named in the plan. */
  a: Float64Array;
  /** Outcome B, a second measure of the same thing. */
  b: Float64Array;
  /** A binary characteristic unrelated to either outcome: subgroup 0 or 1. */
  subgroup: Uint8Array;
}

export interface HackStudy {
  control: HackGroup;
  treatment: HackGroup;
}

function drawHackGroup(rng: Rng): HackGroup {
  const size = HACK_PLANNED + HACK_EXTRA;
  const group: HackGroup = { a: new Float64Array(size), b: new Float64Array(size), subgroup: new Uint8Array(size) };
  for (let i = 0; i < size; i++) {
    const [a, b] = correlatedNormals(rng, HACK_CORRELATION);
    group.a[i] = a;
    group.b[i] = b;
    group.subgroup[i] = rng() < 0.5 ? 1 : 0;
  }
  return group;
}

/**
 * A study in which the treatment does nothing at all: both groups are drawn
 * from the same population. The first HACK_PLANNED participants of each group
 * are the planned sample; the rest are only seen if the researcher collects more.
 */
export function drawHackStudy(rng: Rng): HackStudy {
  return { control: drawHackGroup(rng), treatment: drawHackGroup(rng) };
}

export const LEVERS = ['outcomes', 'outliers', 'subgroups', 'moreData'] as const;
export type Lever = (typeof LEVERS)[number];

/** Levers as a bit mask, in the order of LEVERS. */
export function leverMask(levers: Iterable<Lever>): number {
  let mask = 0;
  for (const lever of levers) mask |= 1 << LEVERS.indexOf(lever);
  return mask;
}

export const ALL_LEVERS = (1 << LEVERS.length) - 1;

export interface HackAnalysis {
  /** 0: outcome A; 1: outcome B; 2: the average of the two. */
  outcome: 0 | 1 | 2;
  /** Drop values more than 2 standard deviations from the mean of the analysed sample. */
  dropOutliers: boolean;
  /** 0: everyone; 1: subgroup 0 only; 2: subgroup 1 only. */
  subset: 0 | 1 | 2;
  /** Include the extra batch of participants. */
  extended: boolean;
  /** The levers that must be enabled for this analysis to be available. */
  needs: number;
}

/** Every analysis the four levers allow: 3 outcomes × 2 outlier rules × 3 subsets × 2 sample sizes. */
export const HACK_ANALYSES: readonly HackAnalysis[] = (() => {
  const list: HackAnalysis[] = [];
  for (const extended of [false, true]) {
    for (const subset of [0, 1, 2] as const) {
      for (const dropOutliers of [false, true]) {
        for (const outcome of [0, 1, 2] as const) {
          const needs =
            (outcome ? 1 : 0) | (dropOutliers ? 2 : 0) | (subset ? 4 : 0) | (extended ? 8 : 0);
          list.push({ outcome, dropOutliers, subset, extended, needs });
        }
      }
    }
  }
  return list;
})();

export interface HackArm {
  /** Values that enter the test. */
  kept: number[];
  /** Values removed as outliers. */
  dropped: number[];
}

export interface HackResult {
  p: number;
  t: number;
  /** Treatment mean minus control mean. */
  estimate: number;
  control: HackArm;
  treatment: HackArm;
}

function selectValues(group: HackGroup, analysis: HackAnalysis): number[] {
  const size = analysis.extended ? HACK_PLANNED + HACK_EXTRA : HACK_PLANNED;
  const values: number[] = [];
  for (let i = 0; i < size; i++) {
    if (analysis.subset && group.subgroup[i] !== analysis.subset - 1) continue;
    values.push(analysis.outcome === 0 ? group.a[i] : analysis.outcome === 1 ? group.b[i] : (group.a[i] + group.b[i]) / 2);
  }
  return values;
}

/** Run one analysis of the study: Welch's two-sample t test on whatever the choices leave in. */
export function runAnalysis(study: HackStudy, analysis: HackAnalysis): HackResult {
  const control: HackArm = { kept: selectValues(study.control, analysis), dropped: [] };
  const treatment: HackArm = { kept: selectValues(study.treatment, analysis), dropped: [] };
  if (analysis.dropOutliers) {
    const all = control.kept.concat(treatment.kept);
    const centre = mean(all);
    const limit = 2 * sd(all);
    for (const arm of [control, treatment]) {
      arm.dropped = arm.kept.filter((v) => Math.abs(v - centre) > limit);
      arm.kept = arm.kept.filter((v) => Math.abs(v - centre) <= limit);
    }
  }
  if (control.kept.length < 2 || treatment.kept.length < 2) {
    return { p: 1, t: 0, estimate: 0, control, treatment };
  }
  const test = tTestTwoSample(control.kept, treatment.kept);
  if (!Number.isFinite(test.p)) return { p: 1, t: 0, estimate: test.estimate, control, treatment };
  return { p: test.p, t: test.t, estimate: test.estimate, control, treatment };
}

/** The p-value of every analysis in HACK_ANALYSES, in order. */
export function allPValues(study: HackStudy): Float64Array {
  const ps = new Float64Array(HACK_ANALYSES.length);
  for (let i = 0; i < ps.length; i++) ps[i] = runAnalysis(study, HACK_ANALYSES[i]).p;
  return ps;
}

/** Whether an analysis is open to a researcher with these levers enabled. */
export function isAvailable(analysis: HackAnalysis, mask: number): boolean {
  return (analysis.needs & ~mask) === 0;
}

/** The smallest p-value among the analyses the enabled levers allow, and which analysis gave it. */
export function bestAnalysis(ps: ArrayLike<number>, mask: number): { index: number; p: number } {
  let index = 0;
  for (let i = 1; i < HACK_ANALYSES.length; i++) {
    if (isAvailable(HACK_ANALYSES[i], mask) && ps[i] < ps[index]) index = i;
  }
  return { index, p: ps[index] };
}

/** False-positive counts over many researchers, for all 16 combinations of levers at once. */
export interface HackTally {
  researchers: number;
  /** hits[mask]: researchers whose best p-value with those levers fell below α. */
  hits: Uint32Array;
}

export function newHackTally(): HackTally {
  return { researchers: 0, hits: new Uint32Array(ALL_LEVERS + 1) };
}

/** One more researcher: a fresh study of a zero effect, analysed every way, scored for every lever set. */
export function addResearcher(tally: HackTally, rng: Rng, alpha = 0.05): void {
  const ps = allPValues(drawHackStudy(rng));
  tally.researchers++;
  for (let mask = 0; mask <= ALL_LEVERS; mask++) {
    if (bestAnalysis(ps, mask).p < alpha) tally.hits[mask]++;
  }
}

export function falsePositiveRate(tally: HackTally, mask: number): number {
  return tally.hits[mask] / tally.researchers;
}

export interface LiteratureStudy {
  /** Participants per group. */
  n: number;
  /** Treatment mean minus control mean, in standard deviations. */
  estimate: number;
  se: number;
  p: number;
  /** Passes the publication filter: significant, and in the hoped-for (positive) direction. */
  published: boolean;
}

/**
 * Honest studies of an effect that is exactly zero, one planned t test each,
 * with sample sizes spread evenly on a log scale across `sizes`.
 */
export function simulateLiterature(
  rng: Rng,
  count: number,
  sizes: readonly [number, number] = [10, 200],
  alpha = 0.05,
): LiteratureStudy[] {
  const studies: LiteratureStudy[] = [];
  const control: number[] = [];
  const treated: number[] = [];
  for (let s = 0; s < count; s++) {
    const n = Math.round(sizes[0] * Math.pow(sizes[1] / sizes[0], rng()));
    control.length = n;
    treated.length = n;
    for (let i = 0; i < n; i++) {
      control[i] = randn(rng);
      treated[i] = randn(rng);
    }
    const test = tTestTwoSample(control, treated);
    studies.push({ n, estimate: test.estimate, se: test.se, p: test.p, published: test.p < alpha && test.estimate > 0 });
  }
  return studies;
}

export interface LiteratureSummary {
  count: number;
  /** Plain average of the estimates. */
  mean: number;
  /** 95% confidence interval for that average, from a one-sample t test. */
  lo: number;
  hi: number;
  /** Two-sided p-value for "the average effect is zero". */
  p: number;
}

/** What a reader who averages the studies in front of them would conclude. */
export function summariseLiterature(studies: readonly LiteratureStudy[]): LiteratureSummary {
  const estimates = studies.map((s) => s.estimate);
  if (estimates.length < 2) {
    return { count: estimates.length, mean: estimates.length ? estimates[0] : NaN, lo: NaN, hi: NaN, p: NaN };
  }
  const test = tTestOneSample(estimates);
  return { count: estimates.length, mean: test.estimate, lo: test.interval.lo, hi: test.interval.hi, p: test.p };
}
