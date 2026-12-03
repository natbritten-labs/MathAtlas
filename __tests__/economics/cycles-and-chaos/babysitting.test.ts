import { describe, expect, it } from 'vitest';
import {
  COOP_DEFAULTS,
  coopWeek,
  createCoop,
  intentions,
  lean,
  longRun,
  setCouponSupply,
  totalCoupons,
} from '@/lib/economics/cycles-and-chaos/babysitting';

describe('the babysitting co-op', () => {
  it('leans toward sitting below the target reserve and going out above it', () => {
    expect(lean(4, 1, 4)).toBe(0);
    expect(lean(2, 1, 4)).toBe(-0.5);
    expect(lean(0, 1, 4)).toBe(-1);
    expect(lean(12, 1, 4)).toBe(1);
    // a doubled price halves the evenings a wallet buys
    expect(lean(8, 2, 4)).toBe(0);
    expect(intentions(0)).toEqual({ out: 0.4, sit: 0.4 });
    expect(intentions(-0.5).out).toBeCloseTo(0.2, 12);
    expect(intentions(-0.5).sit).toBeCloseTo(0.6, 12);
  });

  it('moves coupons from goers to sitters and never creates or destroys them', () => {
    const coop = createCoop(40, 3, 5);
    for (let t = 0; t < 50; t++) {
      const w = coopWeek(coop, COOP_DEFAULTS);
      expect(w.outings).toBe(Math.min(w.wantOut, w.wantSit));
      expect(w.pairs.length).toBe(w.outings);
      for (const [g, s] of w.pairs) expect(g).not.toBe(s);
    }
    expect(totalCoupons(coop)).toBe(120);
    for (const c of coop.wallets) expect(c).toBeGreaterThanOrEqual(0);
  });

  it('has no evenings out at all when nobody holds a coupon', () => {
    const coop = createCoop(30, 0, 1);
    for (let t = 0; t < 10; t++) expect(coopWeek(coop, COOP_DEFAULTS).outings).toBe(0);
  });

  it('is busiest when the coupon supply matches the reserves people want', () => {
    const scarce = longRun(1, COOP_DEFAULTS).outings;
    const right = longRun(4, COOP_DEFAULTS).outings;
    const glut = longRun(7, COOP_DEFAULTS).outings;
    expect(right).toBeGreaterThan(2 * scarce);
    expect(right).toBeGreaterThan(1.5 * glut);
  });

  it('recovers from scarcity when the price of an evening can fall', () => {
    const fixed = longRun(1, COOP_DEFAULTS);
    const floating = longRun(1, { ...COOP_DEFAULTS, floatPrice: true });
    expect(floating.outings).toBeGreaterThan(2 * fixed.outings);
    expect(fixed.price).toBe(1);
    // the price falls until a coupon buys enough evenings: a quarter of the coupons, a quarter of the price, roughly
    expect(floating.price).toBeGreaterThan(0.15);
    expect(floating.price).toBeLessThan(0.4);
    // money is neutral when the price floats: four times the coupons, four times the price
    expect(longRun(4, { ...COOP_DEFAULTS, floatPrice: true }).price / floating.price).toBeCloseTo(4, 0);
  });

  it('issues and withdraws whole coupons to hit a new supply', () => {
    const coop = createCoop(10, 2, 1);
    setCouponSupply(coop, 5);
    expect(totalCoupons(coop)).toBe(50);
    setCouponSupply(coop, 1.5);
    expect(totalCoupons(coop)).toBe(15);
    for (const c of coop.wallets) expect(c).toBeGreaterThanOrEqual(0);
  });
});
