import { describe, expect, it } from 'vitest';
import {
  ALL_LEVERS, CORRECTIONS, HACK_ANALYSES, HACK_CORRELATION, HACK_EXTRA, HACK_PLANNED, LEVERS, addResearcher, addToCurse,
  addToFamilyTally, allPValues, alphaForCritical, bestAnalysis, countDiscoveries, criticalZ, curseSummary,
  differenceSe, drawFamily, drawHackStudy, falsePositiveRate, familyRates, familyWiseErrorRate, isAvailable,
  isSignificant, leverMask, newCurseTally, newFamilyTally, newHackTally, noncentrality, orderOfP, powerAtShift,
  powerTwoSample, rejectWith, requiredSampleSize, requiredSampleSizeT, runAnalysis, significantTheory,
  simulateEstimate, simulateLiterature, summariseLiterature, thresholdAtRank,
  type Correction, type FamilyTally,
} from '@/lib/statistics/power';
import { correlation, tTestTwoSample } from '@/lib/statistics/describe';
import { mulberry32 } from '@/lib/statistics/random';

/** Standard error of a simulated proportion p over `reps` repetitions. */
const binomialSe = (p: number, reps: number) => Math.sqrt((p * (1 - p)) / reps);

describe('power of a two-sample comparison (z test, known standard deviation)', () => {
  it('critical values and their inverse', () => {
    expect(criticalZ(0.05)).toBeCloseTo(1.959964, 5);
    expect(criticalZ(0.01)).toBeCloseTo(2.575829, 5);
    expect(alphaForCritical(criticalZ(0.03))).toBeCloseTo(0.03, 9);
    expect(differenceSe(8)).toBe(0.5);
    expect(noncentrality(0.5, 8)).toBe(1);
  });

  it('with no effect the power is α, and it rises with effect, sample size and α', () => {
    expect(powerTwoSample(0, 40, 0.05)).toBeCloseTo(0.05, 9);
    expect(powerAtShift(0, 0.01)).toBeCloseTo(0.01, 9);
    expect(powerTwoSample(0.5, 64)).toBeGreaterThan(powerTwoSample(0.5, 32));
    expect(powerTwoSample(0.8, 30)).toBeGreaterThan(powerTwoSample(0.5, 30));
    expect(powerTwoSample(0.5, 30, 0.05)).toBeGreaterThan(powerTwoSample(0.5, 30, 0.01));
    // symmetric in the sign of the effect
    expect(powerTwoSample(-0.5, 30)).toBeCloseTo(powerTwoSample(0.5, 30), 12);
  });

  it('the formula agrees with simulation to within 2 points', () => {
    // 4,000 studies: the standard error of a simulated power is at most 0.8 points, so 2 points is 2.5 se.
    const reps = 4000;
    const cases: [number, number, number][] = [
      [0.5, 20, 0.05],
      [0.2, 50, 0.05],
      [0.8, 26, 0.01],
      [0.5, 64, 0.05],
      [0.3, 100, 0.1],
    ];
    cases.forEach(([d, n, alpha], i) => {
      const rng = mulberry32(100 + i);
      let hits = 0;
      for (let r = 0; r < reps; r++) if (isSignificant(simulateEstimate(rng, d, n), n, alpha)) hits++;
      expect(Math.abs(hits / reps - powerTwoSample(d, n, alpha))).toBeLessThan(0.02);
    });
  });

  it('sample size for 80% power: 63 and 393 by the z test, 64 and 394 for the t test', () => {
    expect(requiredSampleSize(0.5)).toBe(63);
    expect(requiredSampleSize(0.2)).toBe(393);
    expect(requiredSampleSizeT(0.5)).toBe(64);
    expect(requiredSampleSizeT(0.2)).toBe(394);
    expect(requiredSampleSize(0)).toBe(Infinity);
    expect(requiredSampleSizeT(0)).toBe(Infinity);
    // it is the smallest n that reaches the target
    for (const d of [0.2, 0.35, 0.5, 0.8, 1.2]) {
      const n = requiredSampleSize(d, 0.05, 0.8);
      expect(powerTwoSample(d, n)).toBeGreaterThanOrEqual(0.8);
      expect(powerTwoSample(d, n - 1)).toBeLessThan(0.8);
    }
    expect(requiredSampleSize(0.5, 0.05, 0.9)).toBeGreaterThan(requiredSampleSize(0.5, 0.05, 0.8));
  });
});

describe('the winner’s curse', () => {
  it('significant estimates exaggerate under low power and not under high power', () => {
    const low = significantTheory(0.5, 20);
    expect(low.power).toBeCloseTo(powerTwoSample(0.5, 20), 12);
    expect(low.exaggeration).toBeGreaterThan(1.5);
    expect(low.typeM).toBeGreaterThanOrEqual(low.exaggeration);
    const high = significantTheory(0.5, 200);
    expect(high.power).toBeGreaterThan(0.99);
    expect(high.exaggeration).toBeLessThan(1.01);
    expect(high.typeS).toBeLessThan(1e-9);
    // a tiny effect in a small study: significant results are sometimes of the wrong sign
    const tiny = significantTheory(0.1, 20);
    expect(tiny.typeS).toBeGreaterThan(0.05);
    expect(tiny.typeM).toBeGreaterThan(5);
  });

  it('simulated studies reproduce the exaggeration factor the demo reports', () => {
    const d = 0.5;
    const n = 20;
    const rng = mulberry32(7);
    const tally = newCurseTally();
    const reps = 20000;
    for (let r = 0; r < reps; r++) {
      const estimate = simulateEstimate(rng, d, n);
      addToCurse(tally, estimate, isSignificant(estimate, n), d);
    }
    const sim = curseSummary(tally, d);
    const theory = significantTheory(d, n);
    expect(tally.studies).toBe(reps);
    // every study together is unbiased: se of the mean is √(2/20)/√20000 ≈ 0.002
    expect(Math.abs(sim.meanAll - d)).toBeLessThan(0.01);
    expect(Math.abs(sim.power - theory.power)).toBeLessThan(4 * binomialSe(theory.power, reps));
    // about 7,000 significant studies with sd under 0.2 each: se of their mean ≈ 0.0025, i.e. 0.005 in the ratio
    expect(sim.exaggeration).toBeGreaterThan(1.5);
    expect(Math.abs(sim.exaggeration - theory.exaggeration)).toBeLessThan(0.03);
    expect(Math.abs(sim.typeM - theory.typeM)).toBeLessThan(0.03);
    expect(Math.abs(sim.typeS - theory.typeS)).toBeLessThan(0.005);
  });

  it('wrong-sign significant results appear at the rate theory gives', () => {
    const d = 0.1;
    const n = 20;
    const rng = mulberry32(8);
    const tally = newCurseTally();
    for (let r = 0; r < 40000; r++) {
      const estimate = simulateEstimate(rng, d, n);
      addToCurse(tally, estimate, isSignificant(estimate, n), d);
    }
    const sim = curseSummary(tally, d);
    const theory = significantTheory(d, n);
    // about 2,300 significant studies: se of a share near 0.2 is about 0.008
    expect(Math.abs(sim.typeS - theory.typeS)).toBeLessThan(0.03);
    expect(Math.abs(sim.typeM - theory.typeM) / theory.typeM).toBeLessThan(0.05);
  });
});

describe('many tests at once', () => {
  it('family-wise error rate for independent true nulls', () => {
    expect(familyWiseErrorRate(1)).toBeCloseTo(0.05, 12);
    expect(familyWiseErrorRate(20)).toBeCloseTo(1 - 0.95 ** 20, 12);
    expect(familyWiseErrorRate(20)).toBeCloseTo(0.6415, 4);
    expect(familyWiseErrorRate(100, 0.01)).toBeCloseTo(1 - 0.99 ** 100, 12);
  });

  it('thresholds: flat, flat, stepping down, and a line through the origin', () => {
    expect(thresholdAtRank('none', 3, 20)).toBe(0.05);
    expect(thresholdAtRank('bonferroni', 3, 20)).toBeCloseTo(0.0025, 12);
    expect(thresholdAtRank('holm', 1, 20)).toBeCloseTo(0.0025, 12);
    expect(thresholdAtRank('holm', 20, 20)).toBeCloseTo(0.05, 12);
    expect(thresholdAtRank('bh', 1, 20)).toBeCloseTo(0.0025, 12);
    expect(thresholdAtRank('bh', 10, 20)).toBeCloseTo(0.025, 12);
    expect(thresholdAtRank('bh', 20, 20)).toBeCloseTo(0.05, 12);
  });

  it('a worked example separates the four procedures', () => {
    const ps = [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205, 0.212, 0.216];
    const counts = Object.fromEntries(
      CORRECTIONS.map((method) => [method, rejectWith(method, ps).filter(Boolean).length]),
    ) as Record<Correction, number>;
    // none: five below 0.05. Bonferroni: 0.005, one. Holm: 0.005 then 0.0056, stops at 0.008: one.
    // Benjamini–Hochberg: the largest k with p(k) ≤ 0.005k is k = 2.
    expect(counts).toEqual({ none: 5, bonferroni: 1, holm: 1, bh: 2 });
    // step-up: 0.02 is above its own bar at rank 1 (0.0167) but is carried by rank 3 (0.05 ≤ 0.05)
    expect(rejectWith('bh', [0.02, 0.03, 0.05])).toEqual([true, true, true]);
    expect(rejectWith('holm', [0.02, 0.03, 0.05])).toEqual([false, false, false]);
    // order does not matter
    expect(rejectWith('holm', [0.03, 0.001, 0.5])).toEqual([false, true, false]);
    expect(orderOfP([0.3, 0.1, 0.2])).toEqual([1, 2, 0]);
  });

  it('simulated family-wise rate of uncorrected tests matches 1 − (1 − α)^m', () => {
    const reps = 4000;
    [1, 5, 20, 50].forEach((m, i) => {
      const rng = mulberry32(200 + i);
      const real = new Array<boolean>(m).fill(false);
      let any = 0;
      for (let r = 0; r < reps; r++) if (rejectWith('none', drawFamily(rng, real, 0)).some(Boolean)) any++;
      const expected = familyWiseErrorRate(m);
      expect(Math.abs(any / reps - expected)).toBeLessThan(3.5 * binomialSe(expected, reps));
    });
  });

  function runFamilies(m: number, realCount: number, delta: number, reps: number, seed: number, level = 0.05) {
    const rng = mulberry32(seed);
    const real = Array.from({ length: m }, (_, i) => i < realCount);
    const tallies = Object.fromEntries(CORRECTIONS.map((c) => [c, newFamilyTally()])) as Record<Correction, FamilyTally>;
    let holmBelowBonferroni = 0;
    let bhBelowHolm = 0;
    for (let r = 0; r < reps; r++) {
      const ps = drawFamily(rng, real, delta);
      const found = Object.fromEntries(
        CORRECTIONS.map((c) => [c, countDiscoveries(rejectWith(c, ps, level), real)]),
      ) as Record<Correction, ReturnType<typeof countDiscoveries>>;
      for (const c of CORRECTIONS) addToFamilyTally(tallies[c], found[c], realCount);
      if (found.holm.discoveries < found.bonferroni.discoveries) holmBelowBonferroni++;
      if (found.bh.discoveries < found.holm.discoveries) bhBelowHolm++;
    }
    const rates = Object.fromEntries(CORRECTIONS.map((c) => [c, familyRates(tallies[c])])) as Record<
      Correction,
      ReturnType<typeof familyRates>
    >;
    return { rates, holmBelowBonferroni, bhBelowHolm };
  }

  it('Bonferroni and Holm hold the family-wise rate at α; Holm never rejects fewer', () => {
    const reps = 5000;
    // se of a rate near 0.05 over 5,000 studies is 0.003; allow 3 se above α
    const slack = 3 * binomialSe(0.05, reps);
    for (const [m, realCount, seed] of [[20, 0, 301], [20, 5, 302], [100, 10, 303]] as const) {
      const { rates, holmBelowBonferroni } = runFamilies(m, realCount, 3, reps, seed);
      expect(rates.bonferroni.familyWiseErrorRate).toBeLessThan(0.05 + slack);
      expect(rates.holm.familyWiseErrorRate).toBeLessThan(0.05 + slack);
      expect(holmBelowBonferroni).toBe(0);
      expect(rates.holm.power >= rates.bonferroni.power || realCount === 0).toBe(true);
      // without correction the family-wise rate is far above α
      expect(rates.none.familyWiseErrorRate).toBeGreaterThan(0.5);
    }
    // all nulls true: Bonferroni's rate is 1 − (1 − α/m)^m, just under α
    const { rates } = runFamilies(20, 0, 0, reps, 304);
    expect(Math.abs(rates.bonferroni.familyWiseErrorRate - familyWiseErrorRate(20, 0.05 / 20))).toBeLessThan(slack);
  });

  it('Benjamini–Hochberg keeps the false discovery rate at q × (share of true nulls) and finds more', () => {
    const reps = 5000;
    const q = 0.05;
    for (const [m, realCount, seed] of [[20, 5, 401], [100, 20, 402], [20, 0, 403]] as const) {
      const { rates, bhBelowHolm } = runFamilies(m, realCount, 3, reps, seed, q);
      const bound = (q * (m - realCount)) / m;
      // the false discovery proportion of one study lies in [0, 1] with mean ≤ 0.05: its sd is under 0.22,
      // so the average over 5,000 studies has se under 0.0031
      expect(rates.bh.falseDiscoveryRate).toBeLessThan(bound + 0.008);
      // for independent tests the bound is attained exactly
      expect(Math.abs(rates.bh.falseDiscoveryRate - bound)).toBeLessThan(0.008);
      expect(bhBelowHolm).toBe(0);
      if (realCount > 0) {
        expect(rates.bh.power).toBeGreaterThan(rates.holm.power);
        expect(rates.none.power).toBeGreaterThan(rates.bh.power);
        expect(rates.none.falseDiscoveryRate).toBeGreaterThan(rates.bh.falseDiscoveryRate);
      }
    }
  });

  it('real effects are found at the single-test power when nothing is corrected', () => {
    const reps = 3000;
    const { rates } = runFamilies(20, 10, 2.5, reps, 501);
    // 30,000 tests of real effects
    expect(Math.abs(rates.none.power - powerAtShift(2.5, 0.05))).toBeLessThan(4 * binomialSe(0.7, reps * 10));
    expect(rates.none.anyDiscovery).toBeGreaterThan(0.99);
  });
});

describe('researcher degrees of freedom', () => {
  it('36 analyses, the first of which is the planned one', () => {
    expect(HACK_ANALYSES).toHaveLength(36);
    expect(HACK_ANALYSES[0]).toEqual({ outcome: 0, dropOutliers: false, subset: 0, extended: false, needs: 0 });
    expect(HACK_ANALYSES.filter((a) => isAvailable(a, 0))).toHaveLength(1);
    expect(HACK_ANALYSES.filter((a) => isAvailable(a, leverMask(['outcomes'])))).toHaveLength(3);
    expect(HACK_ANALYSES.filter((a) => isAvailable(a, leverMask(['outliers', 'moreData'])))).toHaveLength(4);
    expect(HACK_ANALYSES.filter((a) => isAvailable(a, ALL_LEVERS))).toHaveLength(36);
    expect(leverMask(LEVERS)).toBe(ALL_LEVERS);
  });

  it('the planned analysis is a Welch t test on outcome A of the first 20 per group', () => {
    const study = drawHackStudy(mulberry32(11));
    const honest = runAnalysis(study, HACK_ANALYSES[0]);
    const direct = tTestTwoSample(
      Array.from(study.control.a.slice(0, HACK_PLANNED)),
      Array.from(study.treatment.a.slice(0, HACK_PLANNED)),
    );
    expect(honest.p).toBeCloseTo(direct.p, 12);
    expect(honest.estimate).toBeCloseTo(direct.estimate, 12);
    expect(honest.control.kept).toHaveLength(HACK_PLANNED);
    expect(honest.control.dropped).toHaveLength(0);
    expect(allPValues(study)[0]).toBe(honest.p);
  });

  it('each choice does what it says', () => {
    const study = drawHackStudy(mulberry32(12));
    const find = (o: number, x: boolean, s: number, e: boolean) =>
      HACK_ANALYSES.find((a) => a.outcome === o && a.dropOutliers === x && a.subset === s && a.extended === e)!;
    const extended = runAnalysis(study, find(1, false, 0, true));
    expect(extended.control.kept).toHaveLength(HACK_PLANNED + HACK_EXTRA);
    expect(extended.control.kept[3]).toBe(study.control.b[3]);
    const average = runAnalysis(study, find(2, false, 0, false));
    expect(average.treatment.kept[5]).toBeCloseTo((study.treatment.a[5] + study.treatment.b[5]) / 2, 12);
    const sub0 = runAnalysis(study, find(0, false, 1, false));
    const sub1 = runAnalysis(study, find(0, false, 2, false));
    expect(sub0.control.kept.length + sub1.control.kept.length).toBe(HACK_PLANNED);
    const trimmed = runAnalysis(study, find(0, true, 0, true));
    const all = trimmed.control.kept.length + trimmed.control.dropped.length;
    expect(all).toBe(HACK_PLANNED + HACK_EXTRA);
    const best = bestAnalysis(allPValues(study), ALL_LEVERS);
    expect(best.p).toBe(Math.min(...allPValues(study)));
    expect(bestAnalysis(allPValues(study), 0)).toEqual({ index: 0, p: allPValues(study)[0] });
  });

  it('the two outcomes are correlated about 0.5 and the treatment does nothing', () => {
    const rng = mulberry32(13);
    const a: number[] = [];
    const b: number[] = [];
    let difference = 0;
    for (let s = 0; s < 200; s++) {
      const study = drawHackStudy(rng);
      a.push(...study.control.a);
      b.push(...study.control.b);
      difference += runAnalysis(study, HACK_ANALYSES[0]).estimate;
    }
    expect(HACK_CORRELATION).toBe(0.5);
    expect(Math.abs(correlation(a, b) - HACK_CORRELATION)).toBeLessThan(0.04);
    // mean of 200 estimates, each with se √(2/20) ≈ 0.32: se 0.022
    expect(Math.abs(difference / 200)).toBeLessThan(0.07);
  });

  it('false positives: 5% with no levers, and never fewer as levers are added', () => {
    const tally = newHackTally();
    const rng = mulberry32(2011);
    const reps = 3000;
    for (let r = 0; r < reps; r++) addResearcher(tally, rng);
    expect(tally.researchers).toBe(reps);
    const rate = (mask: number) => falsePositiveRate(tally, mask);
    // se of a 5% rate over 3,000 researchers is 0.4 points; ±1 point is 2.5 se
    expect(Math.abs(rate(0) - 0.05)).toBeLessThan(0.01);
    // adding a lever only adds analyses to choose from, so the rate cannot fall
    for (let mask = 0; mask <= ALL_LEVERS; mask++) {
      for (let bit = 0; bit < LEVERS.length; bit++) {
        expect(rate(mask | (1 << bit))).toBeGreaterThanOrEqual(rate(mask));
      }
    }
    // each lever alone already does damage, and all four together exceed 30%
    for (const lever of LEVERS) expect(rate(leverMask([lever]))).toBeGreaterThan(rate(0) + 0.01);
    expect(rate(ALL_LEVERS)).toBeGreaterThan(0.3);
  });
});

describe('a literature behind a publication filter', () => {
  it('all the studies average to zero; the published ones do not', () => {
    const studies = simulateLiterature(mulberry32(5), 500);
    expect(studies).toHaveLength(500);
    expect(Math.min(...studies.map((s) => s.n))).toBeGreaterThanOrEqual(10);
    expect(Math.max(...studies.map((s) => s.n))).toBeLessThanOrEqual(200);
    const everything = summariseLiterature(studies);
    expect(everything.count).toBe(500);
    expect(everything.lo).toBeLessThan(0);
    expect(everything.hi).toBeGreaterThan(0);
    expect(everything.p).toBeGreaterThan(0.05);
    const published = studies.filter((s) => s.published);
    // about 2.5% of 500 pass: expect a handful, not dozens
    expect(published.length).toBeGreaterThanOrEqual(4);
    expect(published.length).toBeLessThanOrEqual(25);
    expect(published.every((s) => s.p < 0.05 && s.estimate > 0)).toBe(true);
    const visible = summariseLiterature(published);
    expect(visible.lo).toBeGreaterThan(0);
    expect(visible.p).toBeLessThan(0.001);
    expect(visible.mean).toBeGreaterThan(0.2);
  });

  it('the share significant in either direction is about 5%', () => {
    const studies = simulateLiterature(mulberry32(6), 4000, [10, 40]);
    const share = studies.filter((s) => s.p < 0.05).length / studies.length;
    expect(Math.abs(share - 0.05)).toBeLessThan(3.5 * binomialSe(0.05, 4000));
    expect(summariseLiterature(studies.slice(0, 1)).count).toBe(1);
    expect(Number.isNaN(summariseLiterature([]).mean)).toBe(true);
  });
});
