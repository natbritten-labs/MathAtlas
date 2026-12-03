import { describe, expect, it } from 'vitest';
import { correlation, mean, median, sd, tTestPaired, trimmedMean } from '@/lib/statistics/describe';
import { tQuantile } from '@/lib/statistics/distributions';
import { mulberry32 } from '@/lib/statistics/random';
import { ANSCOMBE, SLEEP } from '@/lib/statistics/datasets';
import {
  POPULATIONS,
  POP_MEAN,
  POP_SD,
  TRIM,
  bootstrap,
  bootstrapCoverage,
  coverageRate,
  covers,
  criticalValue,
  drawDataset,
  drawSample,
  expectedLeftOut,
  fractionBeyond,
  leftOutFraction,
  meanInterval,
  multiplicities,
  percentileInterval,
  pluginCoverage,
  proportionCoverage,
  rateBand,
  resampleIndices,
  simulateCoverage,
  simulateStatistic,
  simulateTStatistics,
  spread,
  statisticOf,
  tStatistic,
  tTailArea,
  trueStatistic,
  type PopulationName,
} from '@/lib/statistics/intervals';

const REPS = 20000;
/** Binomial standard error of a coverage near 95% counted over 20,000 repetitions: about 0.0015. */
const SE95 = Math.sqrt((0.95 * 0.05) / REPS);

describe('populations', () => {
  it('have the stated mean and standard deviation, and consistent pdf and quantile', () => {
    for (const name of ['normal', 'skewed', 'heavy', 'uniform'] as PopulationName[]) {
      const p = POPULATIONS[name];
      // the heavy-tailed population has infinite fourth moment, so its sample sd converges slowly
      const xs = drawSample(mulberry32(1), p, 200000);
      expect(mean(xs)).toBeCloseTo(p.mean, 1);
      expect(Math.abs(sd(xs) - p.sd)).toBeLessThan(name === 'heavy' ? 0.25 : 0.03);
      // the pdf integrates to u between the quantiles of 0.1 and 0.1 + u
      const a = p.quantile(0.1);
      const b = p.quantile(0.9);
      let area = 0;
      const steps = 4000;
      for (let i = 0; i < steps; i++) area += (p.pdf(a + ((b - a) * (i + 0.5)) / steps) * (b - a)) / steps;
      expect(area).toBeCloseTo(0.8, 4);
    }
    expect(POPULATIONS.normal.mean).toBe(POP_MEAN);
    expect(POPULATIONS.skewed.sd).toBe(POP_SD);
  });
});

describe('intervals for a mean', () => {
  it('reproduces Student’s sleep example', () => {
    const differences = SLEEP.drug1.map((a, i) => SLEEP.drug2[i] - a);
    const ci = meanInterval(differences, 0.95, 't');
    expect(ci.mean).toBeCloseTo(1.58, 10);
    expect(ci.se).toBeCloseTo(0.38896, 4);
    expect(ci.critical).toBeCloseTo(2.262157, 5);
    expect(ci.lo).toBeCloseTo(0.7, 2);
    expect(ci.hi).toBeCloseTo(2.46, 2);
    expect(tStatistic(differences, 0)).toBeCloseTo(4.0621, 3);
    const reference = tTestPaired(SLEEP.drug1, SLEEP.drug2);
    expect(ci.lo).toBeCloseTo(reference.interval.lo, 10);
    expect(ci.hi).toBeCloseTo(reference.interval.hi, 10);
    // treating s as σ gives a narrower interval
    const z = meanInterval(differences, 0.95, 'z-plugin');
    expect(z.margin).toBeLessThan(ci.margin);
    expect(z.critical).toBeCloseTo(1.96, 2);
  });

  it('uses σ only when it is known, and t* shrinks towards z*', () => {
    const xs = [8, 9, 10, 11, 14];
    const known = meanInterval(xs, 0.95, 'z-known', 2);
    expect(known.se).toBeCloseTo(2 / Math.sqrt(5), 12);
    expect(known.margin).toBeCloseTo((1.959964 * 2) / Math.sqrt(5), 5);
    expect(covers(known, 10)).toBe(true);
    expect(covers(known, 20)).toBe(false);
    const table = [2, 3, 4, 5, 6].map((n) => criticalValue('t', 0.95, n));
    [12.706, 4.303, 3.182, 2.776, 2.571].forEach((v, i) => expect(table[i]).toBeCloseTo(v, 3));
    expect(criticalValue('t', 0.95, 100000)).toBeCloseTo(1.96, 3);
  });

  it('the t interval covers 95% of the time for normal data, at any sample size', () => {
    // four standard errors of a binomial proportion is 0.6 of a percentage point; the spec allows 1
    for (const n of [5, 15, 50]) {
      const c = simulateCoverage(mulberry32(100 + n), POPULATIONS.normal, n, 0.95, 't', REPS);
      expect(c.covered + c.missedLow + c.missedHigh).toBe(REPS);
      expect(Math.abs(coverageRate(c) - 0.95)).toBeLessThan(4 * SE95);
      // misses fall on both sides about equally for a symmetric population
      expect(Math.abs(c.missedLow - c.missedHigh)).toBeLessThan(150);
    }
  });

  it('plugging s in for σ undercovers at small n, by exactly the amount t theory says', () => {
    const c5 = coverageRate(simulateCoverage(mulberry32(7), POPULATIONS.normal, 5, 0.95, 'z-plugin', REPS));
    expect(c5).toBeLessThan(0.9);
    expect(pluginCoverage(5)).toBeCloseTo(0.8784, 3);
    expect(Math.abs(c5 - pluginCoverage(5))).toBeLessThan(4 * Math.sqrt((0.88 * 0.12) / REPS));
    const c2 = coverageRate(simulateCoverage(mulberry32(8), POPULATIONS.normal, 2, 0.95, 'z-plugin', REPS));
    expect(pluginCoverage(2)).toBeCloseTo(0.7, 2);
    expect(Math.abs(c2 - pluginCoverage(2))).toBeLessThan(4 * Math.sqrt((0.7 * 0.3) / REPS));
    // with σ known the z interval is exact
    const known = coverageRate(simulateCoverage(mulberry32(9), POPULATIONS.normal, 5, 0.95, 'z-known', REPS));
    expect(Math.abs(known - 0.95)).toBeLessThan(4 * SE95);
    expect(pluginCoverage(1000)).toBeCloseTo(0.95, 3);
  });

  it('coverage rises with the confidence level', () => {
    const rates = [0.8, 0.9, 0.95, 0.99].map((level) =>
      coverageRate(simulateCoverage(mulberry32(11), POPULATIONS.normal, 12, level, 't', REPS)),
    );
    [0.8, 0.9, 0.95, 0.99].forEach((level, i) => {
      expect(Math.abs(rates[i] - level)).toBeLessThan(4 * Math.sqrt((level * (1 - level)) / REPS));
    });
    for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1]);
  });

  it('strong skew at small n costs the t interval some coverage, on one side', () => {
    const c = simulateCoverage(mulberry32(12), POPULATIONS.skewed, 5, 0.95, 't', REPS);
    expect(coverageRate(c)).toBeLessThan(0.9);
    expect(coverageRate(c)).toBeGreaterThan(0.85);
    // a right-skewed population makes the interval fall short of μ far more often than overshoot it
    expect(c.missedLow).toBeGreaterThan(5 * c.missedHigh);
  });

  it('the band around a counted rate has the binomial width', () => {
    const band = rateBand(953, 1000);
    expect(band.lo).toBeLessThan(0.953);
    expect(band.hi).toBeGreaterThan(0.953);
    expect(band.hi - band.lo).toBeCloseTo(2 * 1.96 * Math.sqrt((0.953 * 0.047) / 1000), 2);
  });
});

describe('Student’s statistic', () => {
  it('has the tail area of t on n − 1 degrees of freedom', () => {
    expect(tTailArea(1.96, 5)).toBeCloseTo(0.1216, 3);
    expect(tTailArea(1.96, 2)).toBeCloseTo(0.3003, 3);
    for (const n of [2, 5, 12, 30]) {
      const ts = simulateTStatistics(mulberry32(20 + n), POPULATIONS.normal, n, REPS);
      const theory = tTailArea(1.96, n);
      expect(Math.abs(fractionBeyond(ts, 1.96) - theory)).toBeLessThan(4 * Math.sqrt((theory * (1 - theory)) / REPS));
      // and beyond t* the area is the nominal 5%
      expect(Math.abs(fractionBeyond(ts, tQuantile(0.975, n - 1)) - 0.05)).toBeLessThan(4 * SE95);
    }
  });
});

describe('proportions', () => {
  it('Wald coverage dips well below nominal for n = 20 while Wilson stays close', () => {
    const grid = Array.from({ length: 91 }, (_, i) => 0.05 + i * 0.01);
    const wald = grid.map((p) => proportionCoverage(20, p, 'wald'));
    const wilson = grid.map((p) => proportionCoverage(20, p, 'wilson'));
    expect(Math.min(...wald)).toBeLessThan(0.9);
    // the worst case is p = 0.05: 0 successes gives the empty interval [0, 0], and so 0.95²⁰ = 36% of samples miss
    expect(Math.min(...wald)).toBeCloseTo(0.6389, 3);
    expect(wald[0]).toBeLessThan(1 - Math.pow(0.95, 20));
    expect(Math.min(...wilson)).toBeGreaterThan(0.92);
    expect(Math.max(...wald)).toBeLessThan(0.97);
    // on average over the grid Wald undercovers and Wilson does not
    expect(mean(wald)).toBeLessThan(0.93);
    expect(mean(wilson)).toBeGreaterThan(0.95);
    // a direct check of one value: n = 2, p = 0.5, Wald covers only when k = 1
    expect(proportionCoverage(2, 0.5, 'wald')).toBeCloseTo(0.5, 12);
  });
});

describe('the bootstrap', () => {
  const sample = Array.from(drawSample(mulberry32(3), POPULATIONS.skewed, 25));

  it('statistics agree with the reference implementations', () => {
    expect(statisticOf('mean', sample)).toBeCloseTo(mean(sample), 12);
    expect(statisticOf('median', sample)).toBeCloseTo(median(sample), 12);
    expect(statisticOf('median', sample.slice(1))).toBeCloseTo(median(sample.slice(1)), 12);
    expect(statisticOf('trimmed', sample)).toBeCloseTo(trimmedMean(sample, TRIM), 12);
    expect(statisticOf('max', sample)).toBe(Math.max(...sample));
    expect(statisticOf('correlation', ANSCOMBE[0].x, ANSCOMBE[0].y)).toBeCloseTo(correlation(ANSCOMBE[0].x, ANSCOMBE[0].y), 12);
    expect(statisticOf('correlation', ANSCOMBE[0].x, ANSCOMBE[0].y)).toBeCloseTo(0.816, 3);
  });

  it('the bootstrap standard error of a mean is close to s/√n', () => {
    const xs = drawSample(mulberry32(4), POPULATIONS.normal, 50);
    const boot = bootstrap(mulberry32(5), { x: xs }, 'mean', 4000);
    const formula = sd(xs) / Math.sqrt(50);
    // the bootstrap targets √((n − 1)/n) · s/√n, 1% below the formula, and 4,000 resamples add about 1% of noise
    expect(Math.abs(spread(boot) / formula - 1)).toBeLessThan(0.1);
    expect(Math.abs(spread(boot) / formula - Math.sqrt(49 / 50))).toBeLessThan(0.05);
    // centred on the sample's own mean, not on the truth
    expect(Math.abs(mean(boot) - mean(xs))).toBeLessThan(0.02);
  });

  it('a resample leaves out (1 − 1/n)ⁿ of the points on average', () => {
    expect(expectedLeftOut(1e6)).toBeCloseTo(Math.exp(-1), 6);
    expect(expectedLeftOut(25)).toBeCloseTo(0.3604, 4);
    const rng = mulberry32(6);
    for (const n of [5, 25, 100]) {
      let total = 0;
      const reps = 20000;
      for (let r = 0; r < reps; r++) total += leftOutFraction(resampleIndices(rng, n), n);
      // the sd of the left-out fraction is below 0.5/√n… well below 0.25 in any case
      expect(Math.abs(total / reps - expectedLeftOut(n))).toBeLessThan((4 * 0.25) / Math.sqrt(reps));
    }
    const counts = multiplicities([0, 0, 2, 3, 3, 3], 6);
    expect(Array.from(counts)).toEqual([2, 0, 1, 3, 0, 0]);
    expect(leftOutFraction([0, 0, 2, 3, 3, 3], 6)).toBeCloseTo(0.5, 12);
  });

  it('percentile intervals read off the middle of the values', () => {
    const values = Array.from({ length: 101 }, (_, i) => i);
    const middle = percentileInterval(values, 0.9);
    expect(middle.lo).toBeCloseTo(5, 10);
    expect(middle.hi).toBeCloseTo(95, 10);
    const ci = percentileInterval([3, NaN, 1, 2], 1);
    expect(ci).toEqual({ lo: 1, hi: 3 });
    expect(spread([1, NaN, 3])).toBeCloseTo(Math.SQRT2, 12);
  });

  it('knows the truth for each source', () => {
    const skewed = { kind: 'values', population: POPULATIONS.skewed } as const;
    expect(trueStatistic(skewed, 'mean')).toBe(10);
    expect(trueStatistic(skewed, 'median')).toBeCloseTo(8 + 2 * Math.log(2), 12);
    // exact 20% trimmed mean of a standard exponential: ((q₁ + 1)·0.8 − (q₂ + 1)·0.2)/0.6
    const exact = ((1 - Math.log(0.8)) * 0.8 - (1 - Math.log(0.2)) * 0.2) / 0.6;
    expect(trueStatistic(skewed, 'trimmed')).toBeCloseTo(8 + 2 * exact, 5);
    expect(trueStatistic(skewed, 'max')).toBe(Infinity);
    expect(trueStatistic({ kind: 'values', population: POPULATIONS.uniform }, 'max')).toBe(20);
    expect(trueStatistic({ kind: 'pairs', rho: 0.6 }, 'correlation')).toBe(0.6);
    // the sampling distribution of each statistic centres near its truth for a large sample
    for (const stat of ['median', 'trimmed'] as const) {
      const values = simulateStatistic(mulberry32(8), skewed, 400, stat, 300);
      expect(mean(values)).toBeCloseTo(trueStatistic(skewed, stat), 1);
    }
    const pairs = drawDataset(mulberry32(9), { kind: 'pairs', rho: 0.6 }, 20000);
    expect(statisticOf('correlation', pairs.x, pairs.y)).toBeCloseTo(0.6, 1);
  });

  it('the percentile interval for a normal mean, n = 50, covers close to 95%', () => {
    const source = { kind: 'values', population: POPULATIONS.normal } as const;
    // The long-run rate is about 94% (the percentile interval is slightly narrow at n = 50). Over 800
    // repetitions the binomial standard error is 0.8 points, so 90–97% is more than three of them either way.
    const c = bootstrapCoverage(mulberry32(10), source, 50, 'mean', 0.95, 500, 800);
    expect(coverageRate(c)).toBeGreaterThanOrEqual(0.9);
    expect(coverageRate(c)).toBeLessThanOrEqual(0.97);
    expect(c.covered + c.missedLow + c.missedHigh).toBe(800);
  });

  it('fails for the maximum: the interval almost never reaches the edge of the population', () => {
    const source = { kind: 'values', population: POPULATIONS.uniform } as const;
    const c = bootstrapCoverage(mulberry32(11), source, 25, 'max', 0.95, 300, 200);
    expect(c.covered).toBe(0);
    expect(c.missedLow).toBe(200);
  });
});
