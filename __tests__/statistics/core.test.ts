import { describe, expect, it } from 'vitest';
import {
  betaCdf, betaQuantile, binomialCdf, binomialPmf, chiSquaredCdf, chiSquaredQuantile, choose, fCdf, fQuantile,
  gammaP, hypergeometricPmf, logGamma, normalCdf, normalQuantile, normalSf, poissonCdf, poissonPmf, tCdf, tPdf, tQuantile,
} from '@/lib/statistics/distributions';
import {
  chiSquaredGoodnessOfFit, chiSquaredIndependence, correlation, fitLine, fiveNumberSummary, histogram, mad, mean, median,
  proportionWaldInterval, proportionWilsonInterval, quantile, ranks, sd, spearman, tTestOneSample, tTestPaired, tTestTwoSample,
  trimmedMean, variance, zCritical,
} from '@/lib/statistics/describe';
import {
  binomial, chiSquared, correlatedNormals, exponential, mulberry32, normal, poisson, resample, sampleWithoutReplacement, studentT,
} from '@/lib/statistics/random';
import { ANSCOMBE, BERKELEY, CHALLENGER, MENDEL, SALK, SLEEP } from '@/lib/statistics/datasets';

describe('distributions', () => {
  it('special functions', () => {
    expect(Math.exp(logGamma(6))).toBeCloseTo(120, 9);
    expect(gammaP(1, 2)).toBeCloseTo(1 - Math.exp(-2), 12);
    expect(choose(8, 4)).toBe(70);
    expect(choose(52, 5)).toBe(2598960);
  });
  it('normal', () => {
    expect(normalCdf(1.96)).toBeCloseTo(0.9750021048517795, 12);
    expect(normalCdf(-1)).toBeCloseTo(0.15865525393145707, 12);
    expect(normalSf(5)).toBeCloseTo(2.866515718791933e-7, 15);
    expect(normalQuantile(0.975)).toBeCloseTo(1.959963984540054, 10);
    expect(normalQuantile(0.001)).toBeCloseTo(-3.090232306167813, 9);
    for (const p of [1e-6, 0.01, 0.3, 0.5, 0.9, 0.9999]) expect(normalCdf(normalQuantile(p))).toBeCloseTo(p, 11);
    expect(zCritical(0.95)).toBeCloseTo(1.96, 2);
  });
  it('Student t matches the printed tables', () => {
    expect(tQuantile(0.975, 9)).toBeCloseTo(2.262157, 5);
    expect(tQuantile(0.975, 1)).toBeCloseTo(12.7062, 3);
    expect(tQuantile(0.95, 20)).toBeCloseTo(1.724718, 5);
    expect(tQuantile(0.995, 5)).toBeCloseTo(4.032143, 5);
    expect(tCdf(0, 7)).toBeCloseTo(0.5, 12);
    expect(tCdf(-2.262157, 9)).toBeCloseTo(0.025, 6);
    expect(tQuantile(0.975, 1e6)).toBeCloseTo(1.96, 3);
    let area = 0;
    for (let x = -60; x < 60; x += 0.001) area += tPdf(x, 3) * 0.001;
    expect(area).toBeCloseTo(1, 3);
  });
  it('chi-squared and F', () => {
    expect(chiSquaredQuantile(0.95, 1)).toBeCloseTo(3.841459, 5);
    expect(chiSquaredQuantile(0.95, 10)).toBeCloseTo(18.30704, 4);
    expect(chiSquaredCdf(3.841459, 1)).toBeCloseTo(0.95, 6);
    expect(fQuantile(0.95, 3, 20)).toBeCloseTo(3.098391, 4);
    expect(fQuantile(0.95, 1, 9)).toBeCloseTo(tQuantile(0.975, 9) ** 2, 5);
    expect(fCdf(1, 5, 5)).toBeCloseTo(0.5, 10);
  });
  it('beta', () => {
    expect(betaCdf(0.5, 2, 2)).toBeCloseTo(0.5, 12);
    expect(betaCdf(0.3, 2, 5)).toBeCloseTo(0.579825, 6);
    expect(betaQuantile(0.975, 8, 4)).toBeCloseTo(0.890743, 4);
  });
  it('discrete distributions', () => {
    let total = 0;
    for (let k = 0; k <= 20; k++) total += binomialPmf(k, 20, 0.3);
    expect(total).toBeCloseTo(1, 12);
    let partial = 0;
    for (let k = 0; k <= 7; k++) partial += binomialPmf(k, 20, 0.3);
    expect(binomialCdf(7, 20, 0.3)).toBeCloseTo(partial, 11);
    expect(poissonPmf(3, 2)).toBeCloseTo((8 / 6) * Math.exp(-2), 12);
    expect(poissonCdf(3, 2)).toBeCloseTo(Math.exp(-2) * (1 + 2 + 2 + 8 / 6), 11);
    // The lady tasting tea: all four cups right has probability 1/70.
    expect(hypergeometricPmf(4, 8, 4, 4)).toBeCloseTo(1 / 70, 12);
    expect(hypergeometricPmf(3, 8, 4, 4)).toBeCloseTo(16 / 70, 12);
  });
});

describe('descriptive statistics', () => {
  const xs = [2, 4, 4, 4, 5, 5, 7, 9];
  it('centre and spread', () => {
    expect(mean(xs)).toBe(5);
    expect(variance(xs, true)).toBe(4);
    expect(sd(xs)).toBeCloseTo(Math.sqrt(32 / 7), 12);
    expect(median(xs)).toBe(4.5);
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2);
    expect(quantile([1, 2, 3, 4], 0.25)).toBe(1.75);
    expect(fiveNumberSummary([1, 2, 3, 4, 5])).toEqual({ min: 1, q1: 2, median: 3, q3: 4, max: 5 });
    expect(trimmedMean([1, 2, 3, 4, 100], 0.2)).toBe(3);
    expect(mad([1, 2, 3, 4, 100])).toBeCloseTo(1.4826, 4);
  });
  it('ranks and correlation', () => {
    expect(ranks([10, 20, 20, 5])).toEqual([2, 3.5, 3.5, 1]);
    expect(correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 12);
    expect(spearman([1, 2, 3, 4], [1, 8, 27, 64])).toBeCloseTo(1, 12);
  });
  it('histogram', () => {
    const h = histogram([0.1, 0.2, 0.6, 0.99, 1.5, -1], 2, 0, 1);
    expect(h.counts).toEqual([3, 3]);
    expect(h.edges).toEqual([0, 0.5, 1]);
  });
});

describe('classic datasets reproduce their published summaries', () => {
  it("Anscombe's quartet", () => {
    for (const d of ANSCOMBE) {
      expect(d.x.length).toBe(11);
      expect(mean(d.x)).toBeCloseTo(9, 10);
      expect(mean(d.y)).toBeCloseTo(7.5, 2);
      expect(variance(d.x)).toBeCloseTo(11, 10);
      expect(variance(d.y)).toBeCloseTo(4.125, 1);
      const fit = fitLine(d.x, d.y);
      expect(fit.r).toBeCloseTo(0.816, 2);
      expect(fit.intercept).toBeCloseTo(3.0, 1);
      expect(fit.slope).toBeCloseTo(0.5, 2);
    }
  });
  it("Student's sleep data", () => {
    const t = tTestPaired(SLEEP.drug1, SLEEP.drug2);
    expect(t.estimate).toBeCloseTo(1.58, 10);
    expect(t.t).toBeCloseTo(4.0621, 3);
    expect(t.df).toBe(9);
    expect(t.p).toBeCloseTo(0.002833, 5);
    expect(t.interval.lo).toBeCloseTo(0.7001, 3);
    expect(t.interval.hi).toBeCloseTo(2.4599, 3);
    const welch = tTestTwoSample(SLEEP.drug1, SLEEP.drug2);
    expect(welch.t).toBeCloseTo(1.8608, 3);
    expect(welch.df).toBeCloseTo(17.776, 2);
    expect(welch.p).toBeCloseTo(0.07939, 4);
    expect(tTestOneSample(SLEEP.drug1).estimate).toBeCloseTo(0.75, 10);
  });
  it('Berkeley admissions', () => {
    const men = BERKELEY.reduce((a, d) => [a[0] + d.men.admitted, a[1] + d.men.rejected], [0, 0]);
    const women = BERKELEY.reduce((a, d) => [a[0] + d.women.admitted, a[1] + d.women.rejected], [0, 0]);
    expect(men).toEqual([1198, 1493]);
    expect(women).toEqual([557, 1278]);
    expect(men[0] / (men[0] + men[1])).toBeCloseTo(0.445, 3);
    expect(women[0] / (women[0] + women[1])).toBeCloseTo(0.304, 3);
    const higherForWomen = BERKELEY.filter(
      (d) => d.women.admitted / (d.women.admitted + d.women.rejected) > d.men.admitted / (d.men.admitted + d.men.rejected),
    ).map((d) => d.department);
    expect(higherForWomen).toEqual(['A', 'B', 'D', 'F']);
    expect(chiSquaredIndependence([men, women]).p).toBeLessThan(1e-10);
  });
  it('Challenger', () => {
    expect(CHALLENGER.length).toBe(23);
    expect(CHALLENGER.filter((f) => f.distress === 1).length).toBe(7);
    expect(Math.min(...CHALLENGER.map((f) => f.temperature))).toBe(53);
    // Every flight below 65 °F had distress; most above did not.
    expect(CHALLENGER.filter((f) => f.temperature < 65).every((f) => f.distress === 1)).toBe(true);
  });
  it('Salk trial', () => {
    const rateV = (SALK.vaccine.cases / SALK.vaccine.children) * 100000;
    const rateP = (SALK.placebo.cases / SALK.placebo.children) * 100000;
    expect(rateV).toBeCloseTo(28.4, 1);
    expect(rateP).toBeCloseTo(70.6, 1);
    const test = chiSquaredIndependence([
      [SALK.vaccine.cases, SALK.vaccine.children - SALK.vaccine.cases],
      [SALK.placebo.cases, SALK.placebo.children - SALK.placebo.cases],
    ]);
    expect(test.p).toBeLessThan(1e-8);
  });
  it("Mendel's peas fit 3 : 1 closely", () => {
    const shape = chiSquaredGoodnessOfFit([MENDEL.seedShape.dominant, MENDEL.seedShape.recessive], [0.75, 0.25]);
    expect(shape.statistic).toBeCloseTo(0.2629, 3);
    expect(shape.p).toBeCloseTo(0.608, 2);
    const colour = chiSquaredGoodnessOfFit([MENDEL.seedColour.dominant, MENDEL.seedColour.recessive], [0.75, 0.25]);
    expect(colour.statistic).toBeCloseTo(0.015, 2);
  });
});

describe('intervals for a proportion', () => {
  it('Wald and Wilson', () => {
    const wald = proportionWaldInterval(40, 100);
    expect(wald.lo).toBeCloseTo(0.304, 3);
    expect(wald.hi).toBeCloseTo(0.496, 3);
    const wilson = proportionWilsonInterval(40, 100);
    expect(wilson.lo).toBeCloseTo(0.3094, 3);
    expect(wilson.hi).toBeCloseTo(0.4980, 3);
    expect(proportionWilsonInterval(0, 10).lo).toBeCloseTo(0, 12);
    expect(proportionWilsonInterval(0, 10).hi).toBeGreaterThan(0.2);
  });
});

describe('random generators', () => {
  const stats = (draw: () => number, n = 200000) => {
    const xs = Array.from({ length: n }, draw);
    return { m: mean(xs), v: variance(xs) };
  };
  it('are reproducible', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('have the right moments', () => {
    const rng = mulberry32(1);
    let s = stats(() => normal(rng, 3, 2));
    expect(s.m).toBeCloseTo(3, 1);
    expect(s.v).toBeCloseTo(4, 1);
    s = stats(() => exponential(rng, 2));
    expect(s.m).toBeCloseTo(2, 1);
    expect(s.v).toBeCloseTo(4, 0);
    for (const [n, p] of [[10, 0.3], [200, 0.4], [1000, 0.02], [5000, 0.5]] as const) {
      s = stats(() => binomial(rng, n, p), 60000);
      expect(Math.abs(s.m - n * p)).toBeLessThan(0.02 * n * p + 0.05);
      expect(Math.abs(s.v / (n * p * (1 - p)) - 1)).toBeLessThan(0.04);
    }
    for (const mu of [0.5, 4, 25, 80, 400]) {
      s = stats(() => poisson(rng, mu), 60000);
      expect(Math.abs(s.m / mu - 1)).toBeLessThan(0.02);
      expect(Math.abs(s.v / mu - 1)).toBeLessThan(0.04);
    }
    s = stats(() => chiSquared(rng, 5));
    expect(s.m).toBeCloseTo(5, 1);
    expect(s.v / 10).toBeCloseTo(1, 1);
    s = stats(() => studentT(rng, 8));
    expect(s.v).toBeCloseTo(8 / 6, 1);
  });
  it('binomial draws follow the binomial distribution', () => {
    const rng = mulberry32(3);
    const n = 100;
    const p = 0.37;
    const counts = new Array<number>(n + 1).fill(0);
    const N = 200000;
    for (let i = 0; i < N; i++) counts[binomial(rng, n, p)]++;
    for (let k = 25; k <= 50; k++) expect(Math.abs(counts[k] / N - binomialPmf(k, n, p))).toBeLessThan(0.004);
  });
  it('resampling', () => {
    const rng = mulberry32(5);
    const data = [1, 2, 3, 4, 5, 6];
    expect(resample(rng, data).every((x) => data.includes(x))).toBe(true);
    const sub = sampleWithoutReplacement(rng, data, 4);
    expect(new Set(sub).size).toBe(4);
    const pairs = Array.from({ length: 50000 }, () => correlatedNormals(rng, 0.6));
    expect(correlation(pairs.map((q) => q[0]), pairs.map((q) => q[1]))).toBeCloseTo(0.6, 1);
  });
});
