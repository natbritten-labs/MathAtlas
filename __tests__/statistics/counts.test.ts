import { describe, expect, it } from 'vitest';
import {
  FISHER_ON_MENDEL, HONEST_COUNTING, analyseTable, chiSquaredLeftTail, chiSquaredRightTail, countedExperiment,
  countedExperiments, departurePerRoll, fisherExact, goodnessOfFitDraw, hypergeometric, independenceDraw, multinomial,
  oddsRatio, pearsonContributions, pearsonStatistic, ratioChiSquared, ratioDraw, riskDifference, riskRatio, rollFace,
  sampleTableFixedMargins, setProbability, shrinkTable, tableIsTestable, tableMargins, totalChiSquared,
} from '@/lib/statistics/counts';
import { MENDEL, SALK } from '@/lib/statistics/datasets';
import { chiSquaredGoodnessOfFit, chiSquaredIndependence, mean, quantile, variance } from '@/lib/statistics/describe';
import { chiSquaredCdf, chiSquaredQuantile, hypergeometricPmf, normalCdf } from '@/lib/statistics/distributions';
import { mulberry32 } from '@/lib/statistics/random';

const FAIR = [1, 1, 1, 1, 1, 1].map((v) => v / 6);
const SALK_TABLE = [
  [SALK.vaccine.cases, SALK.vaccine.children - SALK.vaccine.cases],
  [SALK.placebo.cases, SALK.placebo.children - SALK.placebo.cases],
];

describe('multinomial counts', () => {
  it('sum to n, with means n·p and binomial variances', () => {
    const rng = mulberry32(11);
    const probs = [0.1, 0.25, 0.05, 0.3, 0.2, 0.1];
    const n = 500;
    const reps = 4000;
    const columns = probs.map(() => [] as number[]);
    for (let r = 0; r < reps; r++) {
      const counts = multinomial(rng, n, probs);
      expect(counts.reduce((a, b) => a + b, 0)).toBe(n);
      counts.forEach((c, i) => columns[i].push(c));
    }
    probs.forEach((p, i) => {
      const se = Math.sqrt((n * p * (1 - p)) / reps);
      // within 4 standard errors of the mean n·p
      expect(Math.abs(mean(columns[i]) - n * p)).toBeLessThan(4 * se);
      // the variance of a sample variance of 4000 near-normal values is about 2σ⁴/4000: 4.5% relative sd
      expect(variance(columns[i]) / (n * p * (1 - p))).toBeGreaterThan(0.85);
      expect(variance(columns[i]) / (n * p * (1 - p))).toBeLessThan(1.15);
    });
  });

  it('handles zero probabilities, n = 0 and single rolls', () => {
    const rng = mulberry32(3);
    expect(multinomial(rng, 0, FAIR)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(multinomial(rng, 50, [0, 1, 0])).toEqual([0, 50, 0]);
    const counts = multinomial(rng, 1000, [0.5, 0, 0.5]);
    expect(counts[1]).toBe(0);
    expect(counts[0] + counts[2]).toBe(1000);
    const faces = new Array(6).fill(0);
    for (let i = 0; i < 60000; i++) faces[rollFace(rng, FAIR)]++;
    // each face 10,000 ± 4 × √(60000 · 1/6 · 5/6) = ± 365
    faces.forEach((f) => expect(Math.abs(f - 10000)).toBeLessThan(365));
  });

  it('keeps the probabilities summing to 1 when one slider moves', () => {
    const moved = setProbability(FAIR, 5, 0.3);
    expect(moved[5]).toBeCloseTo(0.3, 12);
    expect(moved.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    moved.slice(0, 5).forEach((p) => expect(p).toBeCloseTo(0.14, 12));
    const all = setProbability([0, 0, 1], 2, 0.4);
    expect(all).toEqual([0.3, 0.3, 0.4]);
    expect(setProbability(moved, 0, 1).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
});

describe('Pearson’s statistic for a die', () => {
  it('is the sum of its contributions and agrees with the reference implementation', () => {
    const observed = [8, 12, 9, 11, 6, 14];
    const expected = observed.map(() => 10);
    const parts = pearsonContributions(observed, expected);
    expect(parts).toEqual([0.4, 0.4, 0.1, 0.1, 1.6, 1.6]);
    expect(pearsonStatistic(observed, expected)).toBeCloseTo(4.2, 12);
    expect(pearsonStatistic(observed, expected)).toBeCloseTo(chiSquaredGoodnessOfFit(observed, FAIR).statistic, 12);
  });

  it('a fair die at n = 600 follows chi-squared(5): quantiles and a 5% false-alarm rate', () => {
    const rng = mulberry32(2024);
    const reps = 20000;
    const stats: number[] = [];
    for (let r = 0; r < reps; r++) stats.push(goodnessOfFitDraw(rng, 600, FAIR));
    // The standard error of a sample quantile is √(q(1 − q)/reps) / density; at these four
    // points that is 0.03, 0.07, 0.11 and 0.3, so the tolerances below are 4 or more of them.
    expect(quantile(stats, 0.5)).toBeCloseTo(chiSquaredQuantile(0.5, 5), 0);
    expect(Math.abs(quantile(stats, 0.5) - 4.351)).toBeLessThan(0.15);
    expect(Math.abs(quantile(stats, 0.9) - 9.236)).toBeLessThan(0.3);
    expect(Math.abs(quantile(stats, 0.95) - 11.07)).toBeLessThan(0.45);
    expect(Math.abs(quantile(stats, 0.99) - 15.086)).toBeLessThan(1.2);
    const critical = chiSquaredQuantile(0.95, 5);
    const falseAlarms = stats.filter((s) => s > critical).length / reps;
    // binomial standard error √(0.05 · 0.95 / 20000) = 0.0015; the spec's tolerance of 1% is generous
    expect(Math.abs(falseAlarms - 0.05)).toBeLessThan(0.01);
    expect(Math.abs(mean(stats) - 5)).toBeLessThan(0.1);
  });

  it('a loaded die raises the average statistic by n times its departure', () => {
    const loaded = setProbability(FAIR, 5, 0.2);
    expect(departurePerRoll(FAIR, FAIR)).toBe(0);
    expect(departurePerRoll(loaded, FAIR)).toBeCloseTo(0.008, 10);
    const rng = mulberry32(5);
    const reps = 4000;
    for (const n of [60, 6000]) {
      let total = 0;
      for (let r = 0; r < reps; r++) total += goodnessOfFitDraw(rng, n, loaded, FAIR);
      // E χ² ≈ 5 + n × departure: 5.5 at n = 60 (invisible), 53 at n = 6000 (obvious); sd of the
      // mean is about √(2·5 + 4·nδ)/√reps, under 0.25 in both cases.
      expect(Math.abs(total / reps - (5 + n * 0.008))).toBeLessThan(n === 60 ? 0.25 : 1);
    }
  });
});

describe('the two tails of chi-squared', () => {
  it('right and left tails add to one and match the cdf', () => {
    for (const df of [1, 2, 5, 12, 84]) {
      for (const x of [0.01, 0.5, 1, df, df + 1.9, df + 2.1, 3 * df + 5]) {
        expect(chiSquaredRightTail(x, df) + chiSquaredLeftTail(x, df)).toBeCloseTo(1, 10);
        expect(chiSquaredLeftTail(x, df)).toBe(chiSquaredCdf(x, df));
      }
    }
    expect(chiSquaredRightTail(0, 5)).toBe(1);
    expect(chiSquaredRightTail(11.0705, 5)).toBeCloseTo(0.05, 5);
    expect(chiSquaredRightTail(3.841459, 1)).toBeCloseTo(0.05, 6);
  });

  it('keeps tiny right-tail probabilities: exp(−x/2) exactly on two degrees of freedom', () => {
    for (const x of [10, 50, 200, 1000]) {
      expect(chiSquaredRightTail(x, 2) / Math.exp(-x / 2)).toBeCloseTo(1, 10);
    }
    // one degree of freedom: 2 × the normal tail beyond 10 standard deviations = 1.524 × 10⁻²³
    expect(chiSquaredRightTail(100, 1) / 1.5239706e-23).toBeCloseTo(1, 5);
  });

  it('Fisher’s total for Mendel, 41.6 on 84 degrees of freedom, lies far in the left tail', () => {
    // Fisher printed 0.99993 for the probability of a worse fit, 7 in 100,000 for a better one.
    // The chi-squared distribution itself gives about 3 in 100,000; the Wilson–Hilferty normal
    // approximation, an independent check, agrees (z = −4.01, tail 3.1 × 10⁻⁵).
    const left = chiSquaredLeftTail(FISHER_ON_MENDEL.chiSquared, FISHER_ON_MENDEL.df);
    expect(left).toBeGreaterThan(2e-5);
    expect(left).toBeLessThan(4e-5);
    expect(left).toBeLessThan(FISHER_ON_MENDEL.printedLeftTail);
    const { chiSquared: x, df } = FISHER_ON_MENDEL;
    const z = (Math.cbrt(x / df) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df));
    expect(z).toBeCloseTo(-4.01, 2);
    expect(left / normalCdf(z)).toBeGreaterThan(0.85);
    expect(left / normalCdf(z)).toBeLessThan(1.15);
  });
});

describe('two-way tables', () => {
  it('Salk: expected counts, residuals and a chi-squared of about 36', () => {
    const analysis = analyseTable(SALK_TABLE);
    const margins = tableMargins(SALK_TABLE);
    expect(margins.rows).toEqual([200745, 201229]);
    expect(margins.columns).toEqual([199, 401775]);
    expect(margins.total).toBe(401974);
    expect(analysis.expected[0][0]).toBeCloseTo((200745 * 199) / 401974, 9);
    expect(analysis.expected[0][0]).toBeCloseTo(99.38, 2);
    expect(analysis.statistic).toBeCloseTo(chiSquaredIndependence(SALK_TABLE).statistic, 12);
    expect(analysis.statistic).toBeGreaterThan(36);
    expect(analysis.statistic).toBeLessThan(36.3);
    expect(analysis.df).toBe(1);
    let squares = 0;
    analysis.residuals.forEach((row) => row.forEach((r) => (squares += r * r)));
    expect(squares).toBeCloseTo(analysis.statistic, 9);
    expect(analysis.residuals[0][0]).toBeLessThan(-4);
    expect(analysis.residuals[1][0]).toBeGreaterThan(4);
    expect(analysis.smallestExpected).toBeCloseTo(99.38, 2);
    expect(analysis.p).toBeGreaterThan(1e-9);
    expect(analysis.p).toBeLessThan(3e-9);
  });

  it('Fisher’s exact test: 1/70 for the tea table, and the same order of magnitude as chi-squared on Salk', () => {
    const tea = fisherExact([[4, 0], [0, 4]]);
    expect(tea.pGreater).toBeCloseTo(1 / 70, 14);
    expect(tea.pLess).toBeCloseTo(1, 12);
    expect(tea.pTwoSided).toBeCloseTo(2 / 70, 14);
    expect(fisherExact([[3, 1], [1, 3]]).pGreater).toBeCloseTo(17 / 70, 13);

    const salk = fisherExact(SALK_TABLE);
    const chi = analyseTable(SALK_TABLE).p;
    expect(salk.pLess).toBeLessThan(salk.pTwoSided);
    expect(salk.pGreater).toBeGreaterThan(0.999999);
    expect(Math.abs(Math.log10(salk.pTwoSided) - Math.log10(chi))).toBeLessThan(1);
    expect(salk.pTwoSided).toBeLessThan(1e-8);
    expect(salk.pTwoSided).toBeGreaterThan(1e-10);
  });

  it('Salk: risk ratio 0.402 (0.30 to 0.55), odds ratio almost the same, 42 fewer cases per 100,000', () => {
    const rr = riskRatio(SALK.vaccine.cases, SALK.vaccine.children, SALK.placebo.cases, SALK.placebo.children);
    expect(rr.estimate).toBeCloseTo(0.402, 3);
    expect(rr.interval.lo).toBeCloseTo(0.296, 3);
    expect(rr.interval.hi).toBeCloseTo(0.547, 3);
    const or = oddsRatio(SALK_TABLE);
    expect(or.estimate).toBeCloseTo(0.402, 3);
    expect(or.estimate).toBeLessThan(rr.estimate);
    expect(or.interval.lo).toBeCloseTo(0.296, 3);
    const rd = riskDifference(SALK.vaccine.cases, SALK.vaccine.children, SALK.placebo.cases, SALK.placebo.children);
    expect(rd.estimate * 1e5).toBeCloseTo(-42.2, 1);
    expect(rd.interval.hi).toBeLessThan(0);
    expect((SALK.vaccine.cases / SALK.vaccine.children) * 1e5).toBeCloseTo(28.4, 1);
    expect((SALK.placebo.cases / SALK.placebo.children) * 1e5).toBeCloseTo(70.6, 1);
  });

  it('shrunk fifty-fold, the Salk rates are nowhere near significant', () => {
    const small = shrinkTable(SALK_TABLE, 50);
    expect(small).toEqual([[1, 4014], [3, 4022]]);
    expect(fisherExact(small).pTwoSided).toBeGreaterThan(0.3);
    expect(analyseTable(small).p).toBeGreaterThan(0.3);
    expect(analyseTable(small).smallestExpected).toBeLessThan(5);
    expect(tableIsTestable(small)).toBe(true);
    expect(tableIsTestable(shrinkTable(SALK_TABLE, 500))).toBe(false);
    expect(tableIsTestable([[3, 0], [5, 0]])).toBe(false);
  });

  it('hypergeometric draws follow the hypergeometric distribution', () => {
    const rng = mulberry32(8);
    const [N, K, n] = [30, 12, 10];
    const reps = 40000;
    const tally = new Array(n + 1).fill(0);
    for (let r = 0; r < reps; r++) tally[hypergeometric(rng, N, K, n)]++;
    for (let k = 0; k <= n; k++) {
      const p = hypergeometricPmf(k, N, K, n);
      // 4.5 binomial standard errors (11 cells are checked)
      expect(Math.abs(tally[k] / reps - p)).toBeLessThan(4.5 * Math.sqrt((p * (1 - p)) / reps) + 1e-9);
    }
    expect(hypergeometric(rng, 10, 10, 4)).toBe(4);
    expect(hypergeometric(rng, 10, 0, 4)).toBe(0);
    expect(hypergeometric(rng, 10, 7, 10)).toBe(7);
    // large populations: mean nK/N and the hypergeometric variance
    const draws: number[] = [];
    for (let r = 0; r < 20000; r++) draws.push(hypergeometric(rng, 401974, 199, 200745));
    const m = (200745 * 199) / 401974;
    const v = (m * (1 - 199 / 401974) * (401974 - 200745)) / 401973;
    expect(Math.abs(mean(draws) - m)).toBeLessThan((4 * Math.sqrt(v)) / Math.sqrt(20000));
    expect(variance(draws) / v).toBeGreaterThan(0.94);
    expect(variance(draws) / v).toBeLessThan(1.06);
  });

  it('random tables keep their margins, and their chi-squared follows the null distribution', () => {
    const rng = mulberry32(77);
    const rows = [40, 70, 55];
    const columns = [30, 45, 50, 40];
    const margins = { rows, columns, total: 165 };
    const cell: number[] = [];
    for (let r = 0; r < 3000; r++) {
      const table = sampleTableFixedMargins(rng, rows, columns);
      const m = tableMargins(table);
      expect(m.rows).toEqual(rows);
      expect(m.columns).toEqual(columns);
      table.forEach((row) => row.forEach((v) => expect(v).toBeGreaterThanOrEqual(0)));
      cell.push(table[2][3]);
    }
    // the last cell filled is hypergeometric too: mean 55 × 40 / 165 = 13.33, sd about 2.6
    expect(Math.abs(mean(cell) - (55 * 40) / 165)).toBeLessThan((4 * 2.6) / Math.sqrt(3000));

    const reps = 12000;
    const stats: number[] = [];
    for (let r = 0; r < reps; r++) stats.push(independenceDraw(rng, margins));
    // df = (3 − 1)(4 − 1) = 6: mean 6 (exactly 6 × N/(N − 1) with fixed margins), sd of the mean 0.03
    expect(Math.abs(mean(stats) - 6)).toBeLessThan(0.2);
    const falseAlarms = stats.filter((s) => s > chiSquaredQuantile(0.95, 6)).length / reps;
    // binomial standard error 0.002
    expect(Math.abs(falseAlarms - 0.05)).toBeLessThan(0.01);
  });
});

describe('Mendel and fits that are too good', () => {
  it('reproduces chi-squared 0.263 and 0.015 for the two pea experiments', () => {
    const shape = ratioChiSquared(MENDEL.seedShape.dominant, MENDEL.seedShape.recessive);
    const colour = ratioChiSquared(MENDEL.seedColour.dominant, MENDEL.seedColour.recessive);
    expect(shape).toBeCloseTo(0.263, 3);
    expect(colour).toBeCloseTo(0.015, 3);
    expect(MENDEL.seedShape.dominant / MENDEL.seedShape.recessive).toBeCloseTo(2.96, 2);
    expect(MENDEL.seedColour.dominant / MENDEL.seedColour.recessive).toBeCloseTo(3.01, 2);
    // neither is remarkable alone: p = 0.61 and 0.90
    expect(chiSquaredRightTail(shape, 1)).toBeCloseTo(0.608, 2);
    expect(chiSquaredRightTail(colour, 1)).toBeCloseTo(0.903, 2);
  });

  it('simulated ratios centre on 3 with the spread theory predicts', () => {
    const rng = mulberry32(31);
    const n = MENDEL.seedShape.dominant + MENDEL.seedShape.recessive;
    const ratios: number[] = [];
    let closer = 0;
    const observedGap = ratioChiSquared(MENDEL.seedShape.dominant, MENDEL.seedShape.recessive);
    for (let r = 0; r < 20000; r++) {
      const ratio = ratioDraw(rng, n);
      ratios.push(ratio);
      const dominant = (n * ratio) / (1 + ratio);
      if (ratioChiSquared(dominant, n - dominant) < observedGap) closer++;
    }
    // delta method: sd of the ratio = 16 × √(0.1875 / n) = 0.081
    const sdRatio = 16 * Math.sqrt(0.1875 / n);
    expect(Math.abs(mean(ratios) - 3)).toBeLessThan(0.01);
    expect(Math.sqrt(variance(ratios)) / sdRatio).toBeGreaterThan(0.95);
    expect(Math.sqrt(variance(ratios)) / sdRatio).toBeLessThan(1.05);
    // the share of honest experiments closer to 3 : 1 than Mendel's is the left tail, 0.39 ± 4 × 0.0035
    expect(Math.abs(closer / 20000 - chiSquaredLeftTail(observedGap, 1))).toBeLessThan(0.02);
  });

  it('the sum of 84 honest one-degree-of-freedom statistics has mean 84 and variance 168', () => {
    const rng = mulberry32(1936);
    const reps = 3000;
    const totals: number[] = [];
    for (let r = 0; r < reps; r++) totals.push(totalChiSquared(rng, 84, HONEST_COUNTING));
    // sd of the mean √(168/3000) = 0.24; relative sd of the variance √(2/3000) = 2.6%
    expect(Math.abs(mean(totals) - 84)).toBeLessThan(1);
    expect(variance(totals) / 168).toBeGreaterThan(0.88);
    expect(variance(totals) / 168).toBeLessThan(1.12);
    // and none of 3,000 honest sets fits as well as 41.6 (expected number: 0.2)
    expect(totals.filter((t) => t <= FISHER_ON_MENDEL.chiSquared).length).toBeLessThanOrEqual(2);
  });

  it('tidying lowers the total: discarding every doubtful batch roughly halves it', () => {
    const rng = mulberry32(84);
    const reps = 1500;
    const meanTotal = (tidy: number) => {
      let total = 0;
      for (let r = 0; r < reps; r++) total += totalChiSquared(rng, 84, { ...HONEST_COUNTING, tidy });
      return total / reps;
    };
    const honest = meanTotal(0);
    const mild = meanTotal(0.3);
    const full = meanTotal(1);
    expect(mild).toBeLessThan(honest - 5);
    expect(full).toBeLessThan(mild - 15);
    // For a normal batch, E z² falls from 1 to 1 − 0.48·tidy; the binomial batches of 100 land close to it.
    expect(full).toBeGreaterThan(38);
    expect(full).toBeLessThan(50);
    const stats = countedExperiments(rng, 5000, { ...HONEST_COUNTING, tidy: 0 });
    expect(stats).toHaveLength(5000);
    expect(Math.abs(mean(stats) - 1)).toBeLessThan(0.1);
    expect(countedExperiment(rng, HONEST_COUNTING)).toBeGreaterThanOrEqual(0);
  });
});
