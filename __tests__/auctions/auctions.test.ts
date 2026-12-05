import { describe, expect, it } from 'vitest';
import {
  bestBidOnGrid,
  drawValues,
  dutchClock,
  englishClock,
  firstPriceBid,
  firstPriceBidNumeric,
  firstPriceExpectedProfit,
  firstPriceOutcome,
  runFormat,
  secondPriceExpectedProfit,
  secondPriceOutcome,
  uniformExpectedRevenue,
  FORMATS,
} from '@/lib/auctions-and-market-design/auctions';
import { mean, mulberry32, permutations, runningMean, shuffled, stdev } from '@/lib/auctions-and-market-design/random';

describe('auction rules', () => {
  it('awards first and second price correctly, with reserves', () => {
    expect(firstPriceOutcome([0.3, 0.8, 0.5])).toEqual({ winner: 1, price: 0.8 });
    expect(secondPriceOutcome([0.3, 0.8, 0.5])).toEqual({ winner: 1, price: 0.5 });
    expect(secondPriceOutcome([0.3, 0.8, 0.5], 0.6)).toEqual({ winner: 1, price: 0.6 });
    expect(secondPriceOutcome([0.3, 0.4], 0.6)).toEqual({ winner: -1, price: 0 });
    expect(secondPriceOutcome([0.7])).toEqual({ winner: 0, price: 0 });
    expect(firstPriceOutcome([])).toEqual({ winner: -1, price: 0 });
  });

  it('runs an English clock to the second-highest limit', () => {
    const { dropouts, outcome } = englishClock([0.42, 0.9, 0.61, 0.15], 0.01);
    expect(outcome.winner).toBe(1);
    expect(outcome.price).toBeCloseTo(0.62, 10);
    expect(dropouts.map((d) => d.bidder)).toEqual([3, 0, 2]);
    expect(englishClock([], 0.01).outcome.winner).toBe(-1);
    expect(englishClock([0.5], 0.01).outcome).toEqual({ winner: 0, price: 0 });
  });

  it('runs a Dutch clock to the highest stopping price', () => {
    const r = dutchClock([0.2, 0.55, 0.4], 1, 0.01);
    expect(r.winner).toBe(1);
    expect(r.price).toBeLessThanOrEqual(0.55);
    expect(r.price).toBeGreaterThan(0.53);
    expect(dutchClock([], 1, 0.01).winner).toBe(-1);
  });
});

describe('first-price equilibrium', () => {
  it('shades to (n−1)/n of value for uniform bidders', () => {
    expect(firstPriceBid(0.9, 2)).toBeCloseTo(0.45, 12);
    expect(firstPriceBid(0.9, 10)).toBeCloseTo(0.81, 12);
    expect(firstPriceBid(0.9, 1)).toBe(0);
  });

  it('matches the general integral formula for F(v) = v^a', () => {
    for (const a of [1, 2, 0.5]) {
      for (const n of [2, 3, 6]) {
        expect(firstPriceBidNumeric(0.7, n, (x) => x ** a)).toBeCloseTo(firstPriceBid(0.7, n, a), 4);
      }
    }
  });

  it('makes the equilibrium bid a best response', () => {
    for (const n of [2, 4, 8]) {
      for (const v of [0.3, 0.6, 0.95]) {
        const best = bestBidOnGrid((b) => firstPriceExpectedProfit(v, b, n), 0, 1, 4000);
        expect(best).toBeCloseTo(firstPriceBid(v, n), 3);
      }
    }
  });

  it('makes bidding your value optimal in a second-price auction', () => {
    for (const n of [2, 5]) {
      for (const v of [0.2, 0.5, 0.9]) {
        expect(bestBidOnGrid((b) => secondPriceExpectedProfit(v, b, n), 0, 1, 4000)).toBeCloseTo(v, 3);
      }
    }
    // at v=1 with one uniform rival, expected profit of truth is 1/2
    expect(secondPriceExpectedProfit(1, 1, 2)).toBeCloseTo(0.5, 12);
  });
});

describe('revenue of the four formats', () => {
  it('equals (n−1)/(n+1) on average for every format', () => {
    const rand = mulberry32(7);
    const n = 4;
    const trials = 40000;
    const sums = Object.fromEntries(FORMATS.map((f) => [f, 0])) as Record<string, number>;
    for (let t = 0; t < trials; t++) {
      const values = drawValues(rand, n);
      for (const f of FORMATS) sums[f] += runFormat(f, values).price;
    }
    for (const f of FORMATS) expect(sums[f] / trials).toBeCloseTo(uniformExpectedRevenue(n), 2);
    expect(uniformExpectedRevenue(1)).toBe(0);
  });

  it('gives the item to the highest value in every format', () => {
    const rand = mulberry32(3);
    for (let t = 0; t < 200; t++) {
      const values = drawValues(rand, 5);
      const top = values.indexOf(Math.max(...values));
      for (const f of FORMATS) expect(runFormat(f, values).winner).toBe(top);
    }
  });
});

describe('random helpers', () => {
  it('is reproducible and summarises correctly', () => {
    const a = mulberry32(1);
    const b = mulberry32(1);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(mean([1, 2, 3])).toBe(2);
    expect(mean([])).toBe(0);
    expect(stdev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3);
    expect(stdev([1])).toBe(0);
    expect(runningMean([2, 4, 6])).toEqual([2, 3, 4]);
    expect(permutations([1, 2, 3])).toHaveLength(6);
    expect(shuffled([1, 2, 3, 4], mulberry32(2)).sort()).toEqual([1, 2, 3, 4]);
  });
});
