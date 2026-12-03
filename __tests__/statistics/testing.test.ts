import { describe, expect, it } from 'vitest';
import {
  EXACT_LIMIT, JUST_SIGNIFICANT, approxPower, countTail, exactLabelTest, exactSignFlipTest, groupDifference,
  isExtreme, labelEnumeration, labelNullSd, labelSplitCount, newTailCounts, nullShare, observedDifference,
  randomLabelTest, randomLabels, randomSignFlipTest, randomSigns, runExperiment, serveTea, signEnumeration,
  signNullSd, signPatternCount, signedCentre, studentCurvePaired, studentCurveTwoGroup, tailP, tasterSignal,
  teaNullDistribution, teaPValue, teaSelections, teaThreshold, teaWays, teaWaysAtLeast, welchP,
} from '@/lib/statistics/testing';
import { SLEEP } from '@/lib/statistics/datasets';
import { mean, sd, tTestPaired, tTestTwoSample } from '@/lib/statistics/describe';
import { hypergeometricPmf } from '@/lib/statistics/distributions';
import { mulberry32, normal } from '@/lib/statistics/random';

const sleepDiffs = SLEEP.drug2.map((v, i) => v - SLEEP.drug1[i]);

/** Area under f between lo and hi by the midpoint rule. */
function integrate(f: (x: number) => number, lo: number, hi: number, steps = 40000): number {
  const h = (hi - lo) / steps;
  let total = 0;
  for (let i = 0; i < steps; i++) total += f(lo + (i + 0.5) * h);
  return total * h;
}

describe('the lady tasting tea', () => {
  it('eight cups, four of each: 1, 16, 36, 16, 1 ways out of 70', () => {
    expect(teaWays(8, 4)).toEqual([1, 16, 36, 16, 1]);
    expect(teaSelections(8, 4)).toBe(70);
    expect(teaPValue(8, 4, 4)).toBeCloseTo(1 / 70, 14);
    expect(teaPValue(8, 4, 3)).toBeCloseTo(17 / 70, 14);
    expect(teaWaysAtLeast(8, 4, 3)).toBe(17);
    expect(teaPValue(8, 4, 0)).toBe(1);
  });

  it('is a proper distribution, equal to the hypergeometric, for every design offered', () => {
    for (const cups of [6, 8, 10, 12]) {
      for (let milk = 1; milk < cups; milk++) {
        const dist = teaNullDistribution(cups, milk);
        expect(dist).toHaveLength(milk + 1);
        expect(dist.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
        dist.forEach((v, k) => expect(v).toBeCloseTo(hypergeometricPmf(k, cups, milk, milk), 12));
      }
    }
  });

  it('redesigns: six cups can only just convince, twelve cups forgive one mistake', () => {
    expect(teaPValue(6, 3, 3)).toBeCloseTo(1 / 20, 14);
    expect(teaThreshold(6, 3)).toBe(3);
    expect(teaThreshold(8, 4)).toBe(4);
    expect(teaPValue(10, 5, 4)).toBeCloseTo(26 / 252, 14);
    expect(teaThreshold(10, 5)).toBe(5);
    expect(teaPValue(12, 6, 5)).toBeCloseTo(37 / 924, 14);
    expect(teaThreshold(12, 6)).toBe(5);
    // one milk-first cup among six: even a perfect score has p = 1/6
    expect(teaThreshold(6, 1)).toBeNull();
  });

  it('a guessing taster follows the null distribution, a perfect one never errs', () => {
    expect(tasterSignal(0)).toBe(0);
    expect(tasterSignal(0.5)).toBe(2);
    expect(tasterSignal(1)).toBe(Infinity);
    const rng = mulberry32(11);
    const reps = 20000;
    const tally = [0, 0, 0, 0, 0];
    for (let r = 0; r < reps; r++) {
      const s = serveTea(rng, 8, 4, 0);
      expect(s.milkFirst.filter(Boolean)).toHaveLength(4);
      expect(s.chosen.filter(Boolean)).toHaveLength(4);
      expect(s.chosen.filter((c, i) => c && s.milkFirst[i])).toHaveLength(s.correct);
      tally[s.correct]++;
    }
    // each frequency within 4 binomial standard errors of its hypergeometric probability
    teaNullDistribution(8, 4).forEach((p, k) => {
      expect(Math.abs(tally[k] / reps - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / reps));
    });
    for (let r = 0; r < 200; r++) expect(serveTea(rng, 12, 5, 1).correct).toBe(5);
  });

  it('more skill convinces more often', () => {
    const convinced = (skill: number) => {
      const rng = mulberry32(5);
      let hits = 0;
      for (let r = 0; r < 4000; r++) if (serveTea(rng, 8, 4, skill).correct >= 4) hits++;
      return hits / 4000;
    };
    const rates = [0, 0.3, 0.6, 0.9].map(convinced);
    expect(Math.abs(rates[0] - 1 / 70)).toBeLessThan(4 * Math.sqrt((1 / 70) * (69 / 70) / 4000));
    expect(rates[1]).toBeGreaterThan(rates[0] + 0.02);
    expect(rates[2]).toBeGreaterThan(rates[1] + 0.1);
    expect(rates[3]).toBeGreaterThan(0.97);
  });
});

describe('rearranging data', () => {
  it('random labels mark exactly the right number, each item equally often', () => {
    const rng = mulberry32(3);
    const hits = new Array<number>(7).fill(0);
    const reps = 21000;
    for (let r = 0; r < reps; r++) {
      const labels = randomLabels(rng, 7, 3);
      expect(labels.reduce((s, v) => s + v, 0)).toBe(3);
      labels.forEach((v, i) => (hits[i] += v));
    }
    // each of 7 items is chosen with probability 3/7; 4 standard errors
    for (const h of hits) expect(Math.abs(h / reps - 3 / 7)).toBeLessThan(4 * Math.sqrt(((3 / 7) * (4 / 7)) / reps));
  });

  it('differences and signed centres', () => {
    expect(groupDifference([1, 2, 3, 10], [0, 0, 1, 1], 'mean')).toBeCloseTo(5, 12);
    expect(groupDifference([1, 2, 3, 10, 4], [0, 0, 1, 1, 1], 'median')).toBeCloseTo(2.5, 12);
    expect(observedDifference([1, 2], [3, 10], 'mean')).toBeCloseTo(5, 12);
    expect(signedCentre([1, 2, 3], [1, -1, 1], 'mean')).toBeCloseTo(2 / 3, 12);
    expect(signedCentre([1, 2, 3], [-1, -1, 1], 'median')).toBe(-1);
    const signs = randomSigns(mulberry32(1), 4000);
    expect(signs.every((s) => s === 1 || s === -1)).toBe(true);
    expect(Math.abs(mean(signs))).toBeLessThan(4 / Math.sqrt(4000));
  });

  it('ties count as extreme, despite rounding', () => {
    expect(isExtreme(0.1 + 0.2, 0.3, 'upper')).toBe(true);
    expect(isExtreme(-0.3, 0.1 + 0.2, 'two')).toBe(true);
    expect(isExtreme(-0.3, 0.3, 'upper')).toBe(false);
    expect(isExtreme(0.29, 0.3, 'two')).toBe(false);
    const t = newTailCounts();
    for (const v of [-2, -1, 0, 1, 2]) countTail(t, v, 1);
    expect(t).toEqual({ total: 5, upper: 2, twoSided: 4 });
    expect(tailP(t, 'upper')).toBe(0.4);
    expect(tailP(t, 'two')).toBe(0.8);
    expect(Number.isNaN(tailP(newTailCounts(), 'two'))).toBe(true);
  });

  it('enumerations visit every arrangement once, in slices', () => {
    expect(labelSplitCount(20, 10)).toBe(184756);
    expect(signPatternCount(10)).toBe(1024);
    expect(labelSplitCount(20, 10)).toBeLessThanOrEqual(EXACT_LIMIT);

    // five values, two in the second group: the ten differences in means, by hand
    const values = [1, 2, 4, 8, 16];
    const seen: number[] = [];
    const e = labelEnumeration(values, 2, 'mean');
    expect(e.total).toBe(10);
    expect(e.advance(4, (v) => seen.push(v))).toBe(false);
    expect(e.done).toBe(4);
    expect(e.advance(100, (v) => seen.push(v))).toBe(true);
    const byHand: number[] = [];
    for (let i = 0; i < 5; i++) {
      for (let j = i + 1; j < 5; j++) {
        const b = [values[i], values[j]];
        const a = values.filter((_, k) => k !== i && k !== j);
        byHand.push(mean(b) - mean(a));
      }
    }
    expect(seen.sort((p, q) => p - q)).toEqual(byHand.sort((p, q) => p - q));
    // and the mean of all of them is zero: relabelling favours neither group
    expect(mean(seen)).toBeCloseTo(0, 12);

    // medians agree with the direct calculation on every split
    const med: number[] = [];
    labelEnumeration([5, 1, 9, 3, 7, 2], 3, 'median').advance(Infinity, (v) => med.push(v));
    expect(med).toHaveLength(20);
    const direct: number[] = [];
    for (let m = 0; m < 64; m++) {
      const labels = [0, 1, 2, 3, 4, 5].map((i) => (m >> i) & 1);
      if (labels.reduce((s, v) => s + v, 0) === 3) direct.push(groupDifference([5, 1, 9, 3, 7, 2], labels, 'median'));
    }
    expect(med.sort((p, q) => p - q)).toEqual(direct.sort((p, q) => p - q));

    const signed: number[] = [];
    const s = signEnumeration([1, 2, 4], 'mean');
    expect(s.advance(3, (v) => signed.push(v))).toBe(false);
    expect(s.advance(Infinity, (v) => signed.push(v))).toBe(true);
    expect(signed.map((v) => Math.round(v * 3)).sort((p, q) => p - q)).toEqual([-7, -5, -3, -1, 1, 3, 5, 7]);
  });

  it('the spread of the null distribution has a closed form', () => {
    const a = [3.1, 4.7, 5.2, 6.0];
    const b = [4.4, 6.9, 7.3, 8.8, 5.5];
    const diffs: number[] = [];
    labelEnumeration([...a, ...b], b.length, 'mean').advance(Infinity, (v) => diffs.push(v));
    expect(sd(diffs, true)).toBeCloseTo(labelNullSd(a, b), 10);
    const flips: number[] = [];
    signEnumeration(sleepDiffs, 'mean').advance(Infinity, (v) => flips.push(v));
    expect(sd(flips, true)).toBeCloseTo(signNullSd(sleepDiffs), 10);
  });
});

describe("Student's sleep data", () => {
  it('paired, all 1,024 sign patterns: two-sided p = 4/1024', () => {
    const test = exactSignFlipTest(sleepDiffs);
    expect(test.observed).toBeCloseTo(1.58, 12);
    expect(test.counts.total).toBe(1024);
    // no patient did worse on drug 2 and one difference is zero, so only the
    // all-plus and all-minus patterns (each twice, for the zero) reach 1.58
    expect(test.counts.twoSided).toBe(4);
    expect(test.pTwoSided).toBeCloseTo(0.0039, 4);
    expect(test.pUpper).toBeCloseTo(2 / 1024, 14);
    // the classical shortcut
    expect(tTestPaired(SLEEP.drug1, SLEEP.drug2).p).toBeCloseTo(0.0028, 4);
  });

  it('as two independent groups, all 184,756 relabellings: two-sided p about 0.08', () => {
    const test = exactLabelTest(SLEEP.drug1, SLEEP.drug2);
    expect(test.observed).toBeCloseTo(1.58, 12);
    expect(test.counts.total).toBe(184756);
    expect(test.pTwoSided).toBeGreaterThan(0.075);
    expect(test.pTwoSided).toBeLessThan(0.085);
    // the same numbers, relabelled the other way round, give the same two-sided answer
    expect(exactLabelTest(SLEEP.drug2, SLEEP.drug1).pTwoSided).toBeCloseTo(test.pTwoSided, 12);
    expect(tTestTwoSample(SLEEP.drug1, SLEEP.drug2).p).toBeCloseTo(0.079, 3);
  });

  it('random shuffles converge to the exact p-values', () => {
    const exact = exactLabelTest(SLEEP.drug1, SLEEP.drug2).pTwoSided;
    const shuffles = 20000;
    const random = randomLabelTest(mulberry32(8), SLEEP.drug1, SLEEP.drug2, 'mean', shuffles);
    // 4 binomial standard errors
    expect(Math.abs(random.pTwoSided - exact)).toBeLessThan(4 * Math.sqrt((exact * (1 - exact)) / shuffles));

    const exactPaired = exactSignFlipTest(sleepDiffs).pTwoSided;
    const flips = 40000;
    const randomPaired = randomSignFlipTest(mulberry32(9), sleepDiffs, 'mean', flips);
    expect(Math.abs(randomPaired.pTwoSided - exactPaired)).toBeLessThan(
      4 * Math.sqrt((exactPaired * (1 - exactPaired)) / flips),
    );

    const exactMedian = exactLabelTest(SLEEP.drug1, SLEEP.drug2, 'median').pTwoSided;
    const randomMedian = randomLabelTest(mulberry32(10), SLEEP.drug1, SLEEP.drug2, 'median', 8000);
    expect(Math.abs(randomMedian.pTwoSided - exactMedian)).toBeLessThan(
      4 * Math.sqrt((exactMedian * (1 - exactMedian)) / 8000),
    );
  });

  it("the Student curve's tail areas are the t-tests' p-values", () => {
    // paired: the mean difference cannot exceed √(Σd²/n) in size
    const paired = studentCurvePaired(sleepDiffs);
    const limit = Math.sqrt(sleepDiffs.reduce((s, d) => s + d * d, 0) / sleepDiffs.length);
    expect(integrate(paired, -limit, limit)).toBeCloseTo(1, 3);
    expect(2 * integrate(paired, 1.58, limit)).toBeCloseTo(tTestPaired(SLEEP.drug1, SLEEP.drug2).p, 4);

    const two = studentCurveTwoGroup(SLEEP.drug1, SLEEP.drug2);
    const pooled: number[] = [...SLEEP.drug1, ...SLEEP.drug2];
    const grand = mean(pooled);
    const bound = Math.sqrt(pooled.reduce((s, x) => s + (x - grand) ** 2, 0) / 5);
    expect(integrate(two, -bound, bound)).toBeCloseTo(1, 3);
    expect(2 * integrate(two, 1.58, bound)).toBeCloseTo(tTestTwoSample(SLEEP.drug1, SLEEP.drug2, true).p, 4);
  });
});

describe('error rates', () => {
  it('a permutation test raises a false alarm about 5% of the time when nothing is going on', () => {
    const rng = mulberry32(21);
    const datasets = 2000;
    let alarms = 0;
    for (let d = 0; d < datasets; d++) {
      const a = Array.from({ length: 8 }, () => normal(rng, 10, 2));
      const b = Array.from({ length: 8 }, () => normal(rng, 10, 2));
      if (randomLabelTest(rng, a, b, 'mean', 300).pTwoSided <= 0.05) alarms++;
    }
    // binomial standard error √(0.05 × 0.95 / 2000) = 0.0049, so ±1.5 points is three of them
    expect(Math.abs(alarms / datasets - 0.05)).toBeLessThan(0.015);
  });

  it('Welch p-values match the reference implementation', () => {
    const rng = mulberry32(2);
    for (let r = 0; r < 20; r++) {
      const e = runExperiment(rng, 0.4, 12);
      const reference = tTestTwoSample(e.a, e.b);
      expect(e.p).toBeCloseTo(reference.p, 12);
      expect(e.difference).toBeCloseTo(reference.estimate, 12);
      expect(welchP(e.a, e.b).df).toBeCloseTo(reference.df, 10);
    }
  });

  it('under the null, p-values are uniform: every decile holds a tenth of them', () => {
    const rng = mulberry32(17);
    const runs = 20000;
    const deciles = new Array<number>(10).fill(0);
    for (let r = 0; r < runs; r++) deciles[Math.min(9, Math.floor(runExperiment(rng, 0, 10).p * 10))]++;
    // standard error √(0.1 × 0.9 / 20000) = 0.0021; ±1.5 points is seven of them
    for (const c of deciles) expect(Math.abs(c / runs - 0.1)).toBeLessThan(0.015);
  });

  it('simulated power matches the normal approximation within 3 points', () => {
    expect(approxPower(0, 50, 0.05)).toBeCloseTo(0.05, 12);
    expect(approxPower(0.5, 64, 0.05)).toBeCloseTo(0.807, 3);
    const rng = mulberry32(29);
    const runs = 4000;
    for (const [effect, n] of [[0.5, 64], [0.8, 26], [0.3, 100], [0.5, 30], [1, 40]] as const) {
      let hits = 0;
      for (let r = 0; r < runs; r++) if (runExperiment(rng, effect, n).p < 0.05) hits++;
      // simulation error is at most √(0.25/4000) = 0.008; the rest of the allowance is the approximation
      expect(Math.abs(hits / runs - approxPower(effect, n))).toBeLessThan(0.03);
    }
  });

  it('a just-significant result often comes from a true null', () => {
    expect(JUST_SIGNIFICANT).toEqual([0.04, 0.05]);
    expect(nullShare(10, 1000, 30, 1000, 0.5)).toBeCloseTo(0.25, 12);
    expect(nullShare(10, 1000, 30, 1000, 0.9)).toBeCloseTo(0.75, 12);
    expect(nullShare(10, 1000, 30, 1000, 0)).toBe(0);
    expect(Number.isNaN(nullShare(0, 0, 0, 0, 0.5))).toBe(true);
    expect(Number.isNaN(nullShare(0, 100, 0, 100, 0.5))).toBe(true);

    // 1% of null p-values land between 0.04 and 0.05; with a modest effect, not many more do
    const rng = mulberry32(41);
    const runs = 20000;
    let nullIn = 0;
    let altIn = 0;
    const inBand = (p: number) => p > JUST_SIGNIFICANT[0] && p < JUST_SIGNIFICANT[1];
    for (let r = 0; r < runs; r++) {
      if (inBand(runExperiment(rng, 0, 30).p)) nullIn++;
      if (inBand(runExperiment(rng, 0.5, 30).p)) altIn++;
    }
    // standard error √(0.01 × 0.99 / 20000) = 0.0007
    expect(Math.abs(nullIn / runs - 0.01)).toBeLessThan(0.003);
    const share = nullShare(nullIn, runs, altIn, runs, 0.5);
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.4);
  });
});
