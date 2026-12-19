import { describe, expect, it } from 'vitest';
import {
  CURVE_MONTHS, bondPrice, bondYield, convexity, estimatedChange, forwardRate, horizonValue, macaulayDuration, modifiedDuration, parBondReturn, slopeSeries, tenorYield,
} from '@/lib/finance/bonds';

describe('bond arithmetic', () => {
  const bonds = [{ coupon: 0.04, years: 10 }, { coupon: 0, years: 5 }, { coupon: 0.12, years: 30 }, { coupon: 0.02, years: 0.5 }];
  it('is worth par when the yield equals the coupon', () => {
    for (const c of [0.01, 0.04, 0.12]) expect(bondPrice({ coupon: c, years: 17 }, c)).toBeCloseTo(100, 9);
  });
  it('price and yield round-trip', () => {
    for (const b of bonds) for (const y of [-0.01, 0, 0.03, 0.15]) expect(bondYield(b, bondPrice(b, y))).toBeCloseTo(y, 9);
    expect(bondYield(bonds[0], -5)).toBeNull();
    expect(bondYield(bonds[0], 1e9)).toBeNull();
  });
  it('duration and convexity match finite differences', () => {
    const h = 1e-4;
    for (const b of bonds) for (const y of [0.01, 0.05, 0.1]) {
      const [a, p, c] = [bondPrice(b, y - h), bondPrice(b, y), bondPrice(b, y + h)];
      expect(modifiedDuration(b, y)).toBeCloseTo((a - c) / (2 * h * p), 4);
      expect(convexity(b, y) / ((a - 2 * p + c) / (h * h * p))).toBeCloseTo(1, 3);
    }
    expect(macaulayDuration({ coupon: 0, years: 7 }, 0.05)).toBeCloseTo(7, 12);
    expect(macaulayDuration({ coupon: 0.05, years: 10 }, 0.05)).toBeLessThan(10);
  });
  it('convexity improves the estimate', () => {
    const b = { coupon: 0.04, years: 30 };
    const exact = bondPrice(b, 0.06) / bondPrice(b, 0.04) - 1;
    expect(Math.abs(estimatedChange(b, 0.04, 0.02, true) - exact)).toBeLessThan(Math.abs(estimatedChange(b, 0.04, 0.02, false) - exact) / 2);
  });
  it('holding to the duration cancels small moves in yield', () => {
    const b = { coupon: 0.05, years: 10 };
    const D = macaulayDuration(b, 0.05);
    const base = horizonValue(b, 0.05, D);
    expect(horizonValue(b, 0.051, D) / base - 1).toBeGreaterThanOrEqual(0);
    expect(horizonValue(b, 0.051, D) / base - 1).toBeLessThan(1e-5);
    expect(horizonValue(b, 0.049, D) / base - 1).toBeGreaterThanOrEqual(0);
    expect(horizonValue(b, 0.06, 0)).toBeLessThan(horizonValue(b, 0.05, 0));
    expect(horizonValue(b, 0.06, 10)).toBeGreaterThan(horizonValue(b, 0.05, 10));
  });
  it('a par bond returns its yield when nothing changes, and forwards chain', () => {
    expect(parBondReturn(0.05, 0.05, 10)).toBeCloseTo(0.05, 12);
    expect(parBondReturn(0.02, 0.04, 10)).toBeLessThan(-0.1);
    const f = forwardRate(0.03, 1, 0.04, 2);
    expect(1.03 * (1 + f)).toBeCloseTo(1.04 ** 2, 12);
  });
});

describe('Treasury curves', () => {
  it('are complete and in order', () => {
    expect(CURVE_MONTHS).toHaveLength(444);
    for (let i = 1; i < CURVE_MONTHS.length; i++) expect(CURVE_MONTHS[i].t).toBeGreaterThan(CURVE_MONTHS[i - 1].t);
    for (const m of CURVE_MONTHS) {
      expect(m.points.length).toBeGreaterThanOrEqual(8);
      for (const [, y] of m.points) {
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThan(10);
      }
    }
    expect(CURVE_MONTHS.filter((m) => tenorYield(m, 30) === null).every((m) => m.t > 2002 && m.t < 2006.2)).toBe(true);
  });
  it('was inverted before 2001, 2008 and 2020, and from late 2022 to late 2024', () => {
    const inverted = (a: number, b: number) => slopeSeries().filter(([t, v]) => t >= a && t < b && v < 0).length;
    expect(inverted(2000, 2001.2)).toBeGreaterThan(3);
    expect(inverted(2006, 2007.9)).toBeGreaterThan(6);
    expect(inverted(2019, 2020.1)).toBeGreaterThan(2);
    expect(inverted(2022.8, 2025)).toBeGreaterThan(20);
    expect(inverted(1991, 1998)).toBe(0);
    expect(inverted(2009, 2019)).toBe(0);
  });
});
