import { describe, expect, it } from 'vitest';
import {
  BETA_PORTFOLIOS, FUND_RETURNS, activeArithmetic, afterFees, beta, equalWeightRisk, frontierWeights, fundMoments, fundTime, impliedMarketPremium, leastRiskShare, longOnlyFrontier,
  longOnlyWeights, marketRegression, mixTwo, portfolioPoint, rollingCorrelation, solve, tangency,
} from '@/lib/finance/portfolio';
import {
  STOCK_FUND, SWISS_FRANC, autocorrelation, average, correlation, geometricMean, kurtosis, lognormalHorizon, lognormalReturns, maxDrawdown, simpleReturns, stdev, wealthPath, withdrawalPath,
} from '@/lib/finance/returns';
import { mulberry32, randn } from '@/lib/rl/random';

describe('returns', () => {
  it('the geometric mean is below the arithmetic by about half the variance', () => {
    const r = lognormalReturns(0.08, 0.2, 4000, 2);
    const gap = average(r) - geometricMean(r);
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeCloseTo(stdev(r) ** 2 / 2, 2);
    expect(geometricMean([0.5, -0.5])).toBeCloseTo(Math.sqrt(0.75) - 1, 12);
    expect(geometricMean([0.5, -1])).toBe(-1);
  });
  it('the lognormal horizon agrees with simulation', () => {
    const h = lognormalHorizon(0.06, 0.2, 10);
    const ends = Array.from({ length: 4000 }, (_, i) => wealthPath(lognormalReturns(0.06, 0.2, 10, i + 1)).at(-1)!).sort((a, b) => a - b);
    expect(ends[2000] / h.quantiles[2]).toBeCloseTo(1, 1);
    expect(ends[200] / h.quantiles[0]).toBeCloseTo(1, 1);
    expect(average(ends) / h.mean).toBeCloseTo(1, 1);
    expect(ends.filter((x) => x < 1).length / 4000).toBeCloseTo(h.loss, 1);
    expect(lognormalHorizon(0.05, 0, 5).loss).toBe(0);
  });
  it('order matters only when money moves in or out', () => {
    const r = [0.2, -0.3, 0.1, 0.25];
    const back = [...r].reverse();
    expect(wealthPath(r).at(-1)).toBeCloseTo(wealthPath(back).at(-1)!, 12);
    expect(withdrawalPath(100, 10, r).at(-1)).not.toBeCloseTo(withdrawalPath(100, 10, back).at(-1)!, 1);
    expect(withdrawalPath(100, 60, r).at(-1)).toBe(0);
  });
  it('drawdown finds the deepest fall', () => {
    expect(maxDrawdown([1, 2, 1, 3, 1.2, 4])).toEqual({ depth: expect.closeTo(0.6, 12), from: 3, to: 4 });
    expect(maxDrawdown([1, 2, 3]).depth).toBe(0);
  });
});

describe('daily data', () => {
  it('decodes the dates', () => {
    expect(STOCK_FUND.dates).toHaveLength(STOCK_FUND.prices.length);
    expect(STOCK_FUND.dates.at(-1)).toBe('2023-04-14');
    expect(SWISS_FRANC.dates).toHaveLength(SWISS_FRANC.prices.length);
    expect(SWISS_FRANC.dates.at(-1)).toBe('2026-12-11');
  });
  it('has its extremes on the days they happened', () => {
    const r = simpleReturns(STOCK_FUND.prices);
    const worst = r.indexOf(Math.min(...r));
    expect(STOCK_FUND.dates[worst + 1]).toBe('2020-03-16');
    expect(r[worst]).toBeCloseTo(-0.1197, 4);
    const f = simpleReturns(SWISS_FRANC.prices);
    expect(SWISS_FRANC.dates[f.indexOf(Math.max(...f)) + 1]).toBe('2015-01-15');
    expect(kurtosis(r)).toBeGreaterThan(10);
    expect(kurtosis(f)).toBeGreaterThan(20);
    // the size of moves is predictable, their direction barely
    expect(Math.abs(autocorrelation(r, 5))).toBeLessThan(0.08);
    expect(autocorrelation(r.map(Math.abs), 5)).toBeGreaterThan(0.25);
  });
  it('kurtosis of normal draws is 3', () => {
    const rng = mulberry32(4);
    expect(kurtosis(Array.from({ length: 40000 }, () => randn(rng)))).toBeCloseTo(3, 0);
  });
});

describe('portfolios', () => {
  it('with equal expected returns the target is met by the least risky mix', () => {
    const cov = [[0.04, 0, 0], [0, 0.01, 0], [0, 0, 0.01]];
    const w = longOnlyWeights(0.05, [0.05, 0.05, 0.05], cov)!;
    [1 / 9, 4 / 9, 4 / 9].forEach((x, i) => expect(w[i]).toBeCloseTo(x, 9));
    expect(longOnlyWeights(0.06, [0.05, 0.05, 0.05], cov)).toBeNull();
    // Two assets share the target mean and the third does not: the pair is still considered.
    const pair = longOnlyWeights(0.05, [0.05, 0.05, 0.08], cov)!;
    expect(pair[0]).toBeCloseTo(0.2, 9);
    expect(pair[1]).toBeCloseTo(0.8, 9);
  });
  const a = { mean: 0.08, sd: 0.2 };
  const b = { mean: 0.04, sd: 0.1 };
  it('two assets: straight line at correlation 1, zero risk at −1', () => {
    expect(mixTwo(a, b, 1, 0.3).sd).toBeCloseTo(0.3 * 0.2 + 0.7 * 0.1, 12);
    const w = leastRiskShare(a, b, -1);
    expect(w).toBeCloseTo(1 / 3, 12);
    expect(mixTwo(a, b, -1, w).sd).toBeCloseTo(0, 8);
    const v = leastRiskShare(a, b, 0.1);
    for (let x = 0; x <= 1; x += 0.01) expect(mixTwo(a, b, 0.1, x).sd).toBeGreaterThanOrEqual(mixTwo(a, b, 0.1, v).sd - 1e-12);
    expect(leastRiskShare(a, a, 1)).toBe(1);
  });
  it('n shares: the simulated risk of an equal mix matches the formula', () => {
    const rng = mulberry32(9);
    const n = 25;
    const rho = 0.25;
    const draws = Array.from({ length: 20000 }, () => {
      const common = randn(rng);
      let s = 0;
      for (let i = 0; i < n; i++) s += 0.3 * (Math.sqrt(rho) * common + Math.sqrt(1 - rho) * randn(rng));
      return s / n;
    });
    expect(stdev(draws)).toBeCloseTo(equalWeightRisk(0.3, rho, n), 2);
    expect(equalWeightRisk(0.3, rho, 1)).toBeCloseTo(0.3, 12);
    expect(equalWeightRisk(0.3, rho, 1e9)).toBeCloseTo(0.15, 6);
  });
  const { means, cov } = fundMoments(['stocks', 'small', 'international', 'bonds']);
  it('closed-form frontier hits its targets and cannot be improved', () => {
    const w = frontierWeights(0.07, means, cov)!;
    expect(w.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 9);
    const p = portfolioPoint(w, means, cov);
    expect(p.mean).toBeCloseTo(0.07, 9);
    // any feasible direction (sum zero, mean zero) raises the risk
    const rng = mulberry32(3);
    for (let k = 0; k < 200; k++) {
      const d = means.map(() => randn(rng) * 0.1);
      const fix = solve([[1, 1], [means[0], means[1]]], [-(d[2] + d[3]), -(d[2] * means[2] + d[3] * means[3])])!;
      const q = portfolioPoint([w[0] + fix[0], w[1] + fix[1], w[2] + d[2], w[3] + d[3]], means, cov);
      expect(q.mean).toBeCloseTo(0.07, 8);
      expect(q.sd).toBeGreaterThanOrEqual(p.sd - 1e-12);
    }
  });
  it('long-only frontier beats random mixes and never beats the unrestricted one', () => {
    const front = longOnlyFrontier(means, cov, 30);
    expect(front).toHaveLength(31);
    const rng = mulberry32(8);
    for (let k = 0; k < 300; k++) {
      const g = means.map(() => -Math.log(rng()));
      const t = g.reduce((s, x) => s + x, 0);
      const p = portfolioPoint(g.map((x) => x / t), means, cov);
      const best = portfolioPoint(longOnlyWeights(p.mean, means, cov)!, means, cov);
      expect(best.sd).toBeLessThanOrEqual(p.sd + 1e-9);
    }
    for (const f of front) expect(portfolioPoint(frontierWeights(f.mean, means, cov)!, means, cov).sd).toBeLessThanOrEqual(f.sd + 1e-9);
    const t = tangency(front, 0.02);
    for (const f of front) expect((f.mean - 0.02) / f.sd).toBeLessThanOrEqual((t.mean - 0.02) / t.sd);
    expect(solve([[1, 1], [1, 1]], [1, 2])).toBeNull();
  });
  it('betas are weighted averages, and the market’s is 1', () => {
    const { stocks, small, bonds, cash } = FUND_RETURNS;
    expect(stocks).toHaveLength(238);
    expect(fundTime(237)).toBeCloseTo(2023.25, 6);
    expect(beta(stocks, stocks)).toBeCloseTo(1, 12);
    const mix = small.map((x, i) => 0.3 * x + 0.7 * bonds[i]);
    expect(beta(mix, stocks)).toBeCloseTo(0.3 * beta(small, stocks) + 0.7 * beta(bonds, stocks), 10);
    const r = marketRegression(small, stocks, cash);
    expect(r.beta).toBeGreaterThan(1);
    expect(r.r2).toBeGreaterThan(0.8);
    for (const [, c] of rollingCorrelation(stocks, bonds, 36)) expect(Math.abs(c)).toBeLessThanOrEqual(1);
    expect(rollingCorrelation(stocks, bonds, 238)[0][1]).toBeCloseTo(correlation(stocks, bonds), 12);
  });
  it('the published beta portfolios: alpha and excess return agree on the market premium', () => {
    const m = impliedMarketPremium();
    for (const p of BETA_PORTFOLIOS) expect(Math.abs(p.excess - p.alpha - p.beta * m)).toBeLessThan(0.06);
    expect(m).toBeCloseTo(0.58, 1);
  });
  it('fees and the arithmetic of active management', () => {
    expect(afterFees(0.07, 0, 30)).toBeCloseTo(1.07 ** 30, 10);
    expect(afterFees(0.07, 0.01, 30) / afterFees(0.07, 0, 30)).toBeCloseTo(0.99 ** 30, 10);
    const s = activeArithmetic(0.08, 0.5, 0.0005, 0.007);
    expect(s.activeGross).toBeCloseTo(0.08, 12);
    expect(s.active).toBeCloseTo(0.073, 12);
    expect(0.5 * (s.passive + 0.0005) + 0.5 * (s.active + 0.007)).toBeCloseTo(0.08, 12);
  });
});
