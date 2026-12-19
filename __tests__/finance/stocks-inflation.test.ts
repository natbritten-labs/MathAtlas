import { describe, expect, it } from 'vitest';
import { ASSET_YEARS, CPI_ANNUAL, averageInflation, inDollarsOf, nominalRate, assetGrowth, pathRate, realRate } from '@/lib/finance/inflation';
import { dividendValues, equityYears, gordonValue, impliedGrowth, perfectForesight, payoutChoice, shareHistory, twoStageValue } from '@/lib/finance/stocks';
import { US_EQUITIES } from '@/lib/finance/data/us-equities';
import { breakEvenRate, coinReturns, foresightHistory, luckyManagers, shuffledReturns, someoneIsPerfect } from '@/lib/finance/markets';
import { STOCK_FUND, average, correlation, geometricMean, stdev } from '@/lib/finance/returns';
import { STOCK_FUND_ANNUAL } from '@/lib/finance/data/stock-fund-annual';

describe('inflation', () => {
  it('Fisher round-trips', () => {
    expect(nominalRate(realRate(0.08, 0.03), 0.03)).toBeCloseTo(0.08, 12);
    expect(realRate(0.05, 0.05)).toBe(0);
    expect(realRate(1.1, 1)).toBeCloseTo(0.05, 12);
  });
  it('has CPI for every year, and 1982–84 averages 100', () => {
    expect(CPI_ANNUAL.every(Number.isFinite)).toBe(true);
    expect((CPI_ANNUAL[69] + CPI_ANNUAL[70] + CPI_ANNUAL[71]) / 3).toBeCloseTo(100, 0);
    expect(inDollarsOf(inDollarsOf(50, 1950, 2000), 2000, 1950)).toBeCloseTo(50, 10);
    expect(averageInflation(1929, 1933)).toBeLessThan(-0.05);
  });
  it('has finite asset returns for 1954–2025', () => {
    expect(ASSET_YEARS[0].year).toBe(1954);
    expect(ASSET_YEARS).toHaveLength(72);
    for (const y of ASSET_YEARS) for (const v of [y.inflation, y.bonds, y.bills, y.stocks ?? 0]) expect(Number.isFinite(v)).toBe(true);
    expect(ASSET_YEARS.find((y) => y.year === 2022)!.bonds).toBeLessThan(-0.1);
    expect(ASSET_YEARS.filter((y) => y.stocks === null).every((y) => y.year < 1989)).toBe(true);
    expect(assetGrowth('stocks', 1970)).toEqual([]);
    expect(assetGrowth('cash', 1990, false).at(-1)![1]).toBe(1);
    const real = pathRate(assetGrowth('stocks', 1989));
    const nominal = pathRate(assetGrowth('stocks', 1989, false));
    const prices = 1 / assetGrowth('cash', 1989).at(-1)![1];
    expect((1 + nominal) / (1 + real)).toBeCloseTo(Math.pow(prices, 1 / 37), 10);
    const cash = assetGrowth('cash', 1954);
    expect(cash[cash.length - 1][1]).toBeLessThan(0.12);
    expect(cash).toHaveLength(73);
  });
});

describe('stock values', () => {
  it('growth equal to the return has no finite value, whatever the rounding', () => {
    for (let k = 12; k <= 40; k++) {
      const r = k * 0.0025;
      expect(gordonValue(2, r, r + 1e-17)).toBe(Infinity);
      expect(gordonValue(2, r + 0.01, +(r + 0.01).toFixed(4))).toBe(Infinity);
      expect(gordonValue(2, r, r - 0.0025)).toBeCloseTo(800, 4);
    }
  });
  it('the formula is the limit of the sum', () => {
    expect(dividendValues(3, 0.08, 0.03, 2000).reduce((a, b) => a + b, 0)).toBeCloseTo(gordonValue(3, 0.08, 0.03), 8);
    expect(gordonValue(3, 0.08, 0.08)).toBe(Infinity);
    expect(impliedGrowth(gordonValue(3, 0.08, 0.03), 3, 0.08)).toBeCloseTo(0.03, 12);
  });
  it('two stages reduce to one when the growth rates agree', () => {
    for (const n of [0, 1, 10, 30]) expect(twoStageValue(2, 0.09, 0.04, n, 0.04).total).toBeCloseTo(gordonValue(2, 0.09, 0.04), 9);
    const long = dividendValues(2, 0.09, 0.15, 10);
    expect(twoStageValue(2, 0.09, 0.15, 10, 0.03).early).toBeCloseTo(long.reduce((a, b) => a + b), 10);
  });
});

describe('US equities since 1946', () => {
  it('value change is holding gains plus small net issuance', () => {
    for (let i = 1; i < US_EQUITIES.length; i++) {
      const [, v, g] = US_EQUITIES[i];
      const issued = v - US_EQUITIES[i - 1][1] - g!;
      expect(Math.abs(issued) / US_EQUITIES[i - 1][1]).toBeLessThan(0.08);
    }
  });
  it('records the years everyone remembers', () => {
    const r = Object.fromEntries(equityYears().map((e) => [e.year, e.total]));
    expect(r[1974]).toBeLessThan(-0.25);
    expect(r[2008]).toBeLessThan(-0.28);
    expect(r[1954]).toBeGreaterThan(0.3);
    expect(equityYears()).toHaveLength(80);
  });
  it('moves with the stock fund year by year', () => {
    const broad = Object.fromEntries(equityYears().map((e) => [e.year, e.total]));
    expect(correlation(STOCK_FUND_ANNUAL.map(([, r]) => r), STOCK_FUND_ANNUAL.map(([y]) => broad[y]))).toBeGreaterThan(0.95);
    expect(shareHistory()).toHaveLength(80);
  });
  it('the fund’s annual returns follow from its daily prices', () => {
    const last: Record<string, number> = {};
    STOCK_FUND.dates.forEach((d, i) => (last[d.slice(0, 4)] = STOCK_FUND.prices[i]));
    for (const [y, r] of STOCK_FUND_ANNUAL) if (y >= 2004 && y <= 2022) expect((last[y] / last[y - 1] - 1) * 100).toBeCloseTo(r, 1);
  });
  it('a dividend and a buyback leave a shareholder equally well off', () => {
    const p = payoutChoice(1000, 100, 50);
    expect(p.dividend.price + p.dividend.perShare).toBeCloseTo(p.before, 12);
    expect(p.buyback.price).toBeCloseTo(p.before, 12);
    expect(p.buyback.shares * p.buyback.price).toBeCloseTo(900, 10);
  });
  it('a buyback above fair value moves wealth from those who stay to those who sell', () => {
    const p = payoutChoice(1000, 100, 50, 0.25);
    expect(p.buyback.paid).toBeCloseTo(p.before * 1.25, 12);
    expect(p.buyback.price).toBeLessThan(p.before);
    // what sellers gain is what the rest lose
    expect(p.buyback.bought * (p.buyback.paid - p.before)).toBeCloseTo(p.buyback.shares * (p.before - p.buyback.price), 10);
    expect(payoutChoice(1000, 100, 50, -0.2).buyback.price).toBeGreaterThan(p.before);
  });
  it('foresight equals price when discounting at each stretch’s own return', () => {
    expect(perfectForesight([100, 100, 100], [0, 5, 5], 0.05)).toEqual([100, 100, 100].map((x) => expect.closeTo(x, 10)));
    const r = breakEvenRate();
    expect(r).toBeGreaterThan(0.05);
    expect(r).toBeLessThan(0.1);
    const h = foresightHistory(r);
    // at the record's dollar-weighted break-even rate the first foresight value is near the first price
    expect(h[0].foresight / h[0].price).toBeGreaterThan(0.6);
    expect(h[0].foresight / h[0].price).toBeLessThan(1.6);
    const jump = (xs: number[]) => stdev(xs.slice(1).map((x, i) => Math.log(x / xs[i])));
    expect(jump(h.map((x) => x.price))).toBeGreaterThan(4 * jump(h.map((x) => x.foresight)));
  });
});

describe('luck', () => {
  it('shuffling keeps the returns and coins keep mean and spread', () => {
    const r = equityYears().map((e) => e.total);
    const s = shuffledReturns(r, 3);
    expect([...s].sort()).toEqual([...r].sort());
    expect(geometricMean(s)).toBeCloseTo(geometricMean(r), 12);
    const c = coinReturns(new Array(20000).fill(0).map((_, i) => (i % 2 ? 0.02 : -0.01)), 5);
    expect(average(c)).toBeCloseTo(0.005, 3);
    expect(stdev(c)).toBeCloseTo(0.015, 3);
  });
  it('managers win binomially', () => {
    const { wins, perfect } = luckyManagers(20000, 10, 0.5, 1);
    expect(average([...wins])).toBeCloseTo(5, 1);
    expect(perfect[1] / 20000).toBeCloseTo(0.5, 1);
    expect(perfect[10]).toBeGreaterThan(5);
    expect(perfect[10]).toBeLessThan(40);
    expect(someoneIsPerfect(1024, 10)).toBeCloseTo(1 - Math.exp(-1), 2);
  });
});
