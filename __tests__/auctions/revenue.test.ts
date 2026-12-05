import { describe, expect, it } from 'vitest';
import {
  asymmetricMisallocation,
  asymmetricTopBid,
  expectedRevenues,
  riskAverseBid,
  simulateRevenues,
  strongBid,
  strongInverse,
  weakBid,
  weakInverse,
  type ScenarioParams,
  histogram,
  revenueStreams,
} from '@/lib/auctions-and-market-design/revenue';
import { bestBidOnGrid } from '@/lib/auctions-and-market-design/auctions';
import { mean, mulberry32 } from '@/lib/auctions-and-market-design/random';

const base: ScenarioParams = { scenario: 'standard', n: 3, rho: 1, omega: 2 };

describe('revenue equivalence by simulation', () => {
  it('matches the exact expectations in the standard case', () => {
    const t = simulateRevenues(mulberry32(11), base, 60000);
    const exact = expectedRevenues(base);
    expect(exact.first).toBeCloseTo(0.5, 12);
    expect(exact.second).toBeCloseTo(0.5, 12);
    expect(mean(t.first)).toBeCloseTo(0.5, 2);
    expect(mean(t.second)).toBeCloseTo(0.5, 2);
    expect(t.inefficient).toBe(0);
  });

  it('breaks with risk aversion: first price earns more', () => {
    const p = { ...base, scenario: 'risk-averse' as const, rho: 0.5 };
    const exact = expectedRevenues(p);
    expect(exact.first).toBeCloseTo((2 / 2.5) * 0.75, 12);
    expect(exact.first).toBeGreaterThan(exact.second);
    const t = simulateRevenues(mulberry32(5), p, 60000);
    expect(mean(t.first)).toBeCloseTo(exact.first, 2);
    expect(riskAverseBid(0.8, 3, 1)).toBeCloseTo((0.8 * 2) / 3, 12);
  });

  it('stays finite at the slider extremes', () => {
    for (const p of [
      { ...base, n: 2 },
      { ...base, n: 12 },
      { ...base, scenario: 'risk-averse' as const, rho: 0.05 },
      { ...base, scenario: 'asymmetric' as const, omega: 1 },
      { ...base, scenario: 'asymmetric' as const, omega: 4 },
    ]) {
      const e = expectedRevenues(p);
      expect(Number.isFinite(e.first) && Number.isFinite(e.second)).toBe(true);
      const t = simulateRevenues(mulberry32(1), p, 200);
      expect(t.first.every(Number.isFinite)).toBe(true);
    }
  });
});

describe('asymmetric first-price equilibrium', () => {
  const omega = 2;

  it('inverts its bid functions and tops out at ω/(1+ω)', () => {
    for (const v of [0.1, 0.5, 0.9]) {
      expect(weakInverse(weakBid(v, omega), omega)).toBeCloseTo(v, 10);
      expect(strongInverse(strongBid(v * omega, omega), omega)).toBeCloseTo(v * omega, 10);
    }
    expect(strongBid(omega, omega)).toBeCloseTo(asymmetricTopBid(omega), 10);
    expect(weakBid(1, omega)).toBeCloseTo(asymmetricTopBid(omega), 10);
  });

  it('is an equilibrium: each bid is a best response to the other', () => {
    // strong bidder with value v faces the weak bidder's bid distribution P(b_w < b) = φ_w(b)
    for (const v of [0.4, 1.0, 1.7]) {
      const profit = (b: number) => (v - b) * Math.min(1, weakInverse(Math.min(b, asymmetricTopBid(omega)), omega));
      expect(bestBidOnGrid(profit, 0, asymmetricTopBid(omega), 6000)).toBeCloseTo(strongBid(v, omega), 3);
    }
    for (const v of [0.2, 0.6, 0.95]) {
      const profit = (b: number) => (v - b) * Math.min(1, strongInverse(Math.min(b, asymmetricTopBid(omega)), omega) / omega);
      expect(bestBidOnGrid(profit, 0, asymmetricTopBid(omega), 6000)).toBeCloseTo(weakBid(v, omega), 3);
    }
  });

  it('makes the weak bidder bid more aggressively, so first price sometimes misallocates', () => {
    expect(weakBid(0.6, omega)).toBeGreaterThan(strongBid(0.6, omega));
    const p = { ...base, scenario: 'asymmetric' as const, omega };
    const t = simulateRevenues(mulberry32(9), p, 80000);
    const exact = expectedRevenues(p);
    expect(exact.second).toBeCloseTo(0.5 - 1 / 12, 12);
    expect(mean(t.second)).toBeCloseTo(exact.second, 2);
    expect(mean(t.first)).toBeCloseTo(exact.first, 2);
    expect(t.inefficient / 80000).toBeCloseTo(asymmetricMisallocation(omega), 2);
    expect(exact.first).not.toBeCloseTo(exact.second, 2);
  });

  it('reduces to the symmetric case when ω = 1', () => {
    expect(strongBid(0.6, 1)).toBeCloseTo(0.3, 10);
    expect(weakBid(0.6, 1)).toBeCloseTo(0.3, 10);
    expect(asymmetricMisallocation(1)).toBeCloseTo(0, 6);
  });
});


describe('revenue streams', () => {
  it('converges for all four formats on independent bidders', () => {
    const s = revenueStreams(mulberry32(3), 5, 30000);
    for (const xs of Object.values(s)) expect(mean(xs)).toBeCloseTo(4 / 6, 2);
    // first price is less spread out than second price, with the same mean
    const sd = (xs: number[]) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)));
    expect(sd(s['first-price'])).toBeLessThan(sd(s['second-price']));
    const more = revenueStreams(mulberry32(1), 2, 5, s);
    expect(more.english).toHaveLength(30005);
  });

  it('bins values, clamping the ends', () => {
    expect(histogram([0, 0.1, 0.5, 0.99, 2, -1], 0, 1, 4)).toEqual([3, 0, 1, 2]);
    expect(histogram([], 0, 1, 0)).toEqual([0]);
  });
});
