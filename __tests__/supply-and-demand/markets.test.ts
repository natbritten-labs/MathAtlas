import { describe, expect, it } from 'vitest';
import {
  DoubleAuction,
  cobweb,
  countDemanded,
  countSupplied,
  discreteEquilibrium,
  discreteMaxSurplus,
  discreteSurplus,
  mulberry32,
  priceAdjustmentPath,
  sampleValues,
} from '@/lib/supply-and-demand/markets';

const values = [10, 8, 6, 4, 2];
const costs = [1, 3, 5, 7, 9];

describe('markets of individual buyers and sellers', () => {
  it('count who buys and who sells at a price', () => {
    expect(countDemanded(values, 6)).toBe(3);
    expect(countDemanded(values, 6.01)).toBe(2);
    expect(countSupplied(costs, 6)).toBe(3);
  });

  it('clear with three trades at any price from 5 to 6', () => {
    expect(discreteEquilibrium(values, costs)).toEqual({ q: 3, pLow: 5, pHigh: 6 });
    expect(discreteEquilibrium([2, 10, 6, 4, 8], [9, 1, 7, 3, 5])).toEqual({ q: 3, pLow: 5, pHigh: 6 });
  });

  it('share 15 of surplus at a clearing price, and less elsewhere', () => {
    expect(discreteMaxSurplus(values, costs)).toBe(15);
    expect(discreteSurplus(values, costs, 5.5)).toEqual({ q: 3, consumerSurplus: 7.5, producerSurplus: 7.5 });
    // at $3 only two sellers come forward: 7 + 5 for buyers, 2 + 0 for sellers
    expect(discreteSurplus(values, costs, 3)).toEqual({ q: 2, consumerSurplus: 12, producerSurplus: 2 });
  });

  it('sample repeatably within bounds', () => {
    const a = sampleValues(50, mulberry32(7), 1, 9);
    const b = sampleValues(50, mulberry32(7), 1, 9, 'clustered');
    expect(sampleValues(50, mulberry32(7), 1, 9)).toEqual(a);
    expect(Math.min(...a, ...b)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...a, ...b)).toBeLessThanOrEqual(9);
  });
});

describe('price dynamics', () => {
  const D = { a: 10, b: 1 };
  const S = { c: 2, d: 1 };

  it('raises the price in proportion to the shortage', () => {
    const path = priceAdjustmentPath(D, S, 4, 0.25, 40);
    // shortage 4 at $4 → $5; shortage 2 at $5 → $5.50
    expect(path.slice(0, 3)).toEqual([4, 5, 5.5]);
    expect(path[40]).toBeCloseTo(6, 9);
  });

  it('cobweb deviations shrink by b/d each season when supply is steeper', () => {
    const steep = { c: 2, d: 2 };
    const seasons = cobweb(D, steep, 4, 30);
    expect(seasons[0]).toEqual({ expectedPrice: 4, q: 1, p: 9, floored: false });
    expect(seasons[1]).toEqual({ expectedPrice: 9, q: 3.5, p: 6.5, floored: false });
    const pStar = 22 / 3;
    expect((seasons[1].p - pStar) / (seasons[0].p - pStar)).toBeCloseTo(-0.5, 12);
    expect(seasons[29].p).toBeCloseTo(pStar, 6);
  });

  it('cobweb deviations grow when supply is flatter than demand', () => {
    const seasons = cobweb({ a: 10, b: 1 }, { c: 2, d: 0.8 }, 5.5, 6);
    const pStar = 10 - 8 / 1.8;
    const gaps = seasons.map((s) => Math.abs(s.p - pStar));
    expect(gaps[3]).toBeGreaterThan(gaps[0]);
  });
});

describe('double auction', () => {
  it('never makes anyone trade at a loss and stops when no gains are left', () => {
    const rng = mulberry32(42);
    const v = sampleValues(20, rng, 1, 10);
    const c = sampleValues(20, rng, 1, 10);
    for (let day = 0; day < 20; day++) {
      const auction = new DoubleAuction(v, c, 11);
      const trades = auction.run(mulberry32(day + 1));
      for (const t of trades) {
        expect(t.price).toBeLessThanOrEqual(v[t.buyer] + 1e-12);
        expect(t.price).toBeGreaterThanOrEqual(c[t.seller] - 1e-12);
      }
      expect(auction.finished).toBe(true);
      expect(auction.efficiency()).toBeLessThanOrEqual(1 + 1e-12);
      expect(trades.length).toBeLessThanOrEqual(discreteEquilibrium(v, c).q + 5);
    }
  });

  it('reaches high efficiency on average', () => {
    const rng = mulberry32(3);
    const v = sampleValues(30, rng, 1, 10);
    const c = sampleValues(30, rng, 1, 10);
    let total = 0;
    for (let day = 0; day < 40; day++) {
      const auction = new DoubleAuction(v, c, 11);
      auction.run(mulberry32(100 + day));
      total += auction.efficiency();
    }
    expect(total / 40).toBeGreaterThan(0.85);
  });
});
