import { describe, expect, it } from 'vitest';
import {
  amortise, annuityFactor, balanceAfter, crossoverMonth, discountFactor, doublingTime, effectiveRate, exactNumerator, growthFactor, internalRates,
  monthlyPayment, npv, perpetuityFactor, rateWithFee, ruleOfThumb, savingsPath, simpleFactor, totalInterest,
} from '@/lib/finance/time-value';

describe('compounding', () => {
  it('rises with frequency towards e', () => {
    const f = [1, 2, 12, 365, 1e6].map((m) => growthFactor(1, 1, m));
    for (let i = 1; i < f.length; i++) expect(f[i]).toBeGreaterThan(f[i - 1]);
    expect(f[0]).toBe(2);
    expect(f[1]).toBe(2.25);
    expect(f[4]).toBeCloseTo(Math.E, 5);
    expect(growthFactor(1, 1, Infinity)).toBe(Math.E);
    expect(effectiveRate(0.12, 12)).toBeCloseTo(0.126825, 6);
    expect(simpleFactor(0.05, 20)).toBe(2);
  });
  it('savings match the annuity formula', () => {
    const path = savingsPath(1000, 0.05, 30, 200);
    expect(path[30]).toBeCloseTo(1000 * 1.05 ** 30 + 200 * annuityFactor(0.05, 30) * 1.05 ** 30, 6);
    expect(savingsPath(10, 0, 3, 5)).toEqual([10, 15, 20, 25]);
  });
  it('the rule of 72 is exact near 7.85% and worse elsewhere', () => {
    expect(exactNumerator(0.0785)).toBeCloseTo(72, 1);
    expect(exactNumerator(1e-9)).toBeCloseTo(69.3147, 3);
    for (const r of [0.04, 0.06, 0.08, 0.1, 0.12]) expect(Math.abs(ruleOfThumb(r) / doublingTime(r) - 1)).toBeLessThan(0.025);
    expect(growthFactor(0.06, doublingTime(0.06))).toBeCloseTo(2, 10);
    expect(doublingTime(0.06)).toBeCloseTo(11.8957, 4);
  });
});

describe('present value', () => {
  it('undoes growth', () => {
    expect(discountFactor(0.07, 12) * growthFactor(0.07, 12)).toBeCloseTo(1, 12);
    expect(npv(0.1, [-100, 110])).toBeCloseTo(0, 12);
    expect(npv(0.05, [0, ...new Array(40).fill(1)])).toBeCloseTo(annuityFactor(0.05, 40), 10);
    expect(annuityFactor(0.04, 2000)).toBeCloseTo(perpetuityFactor(0.04), 10);
    expect(annuityFactor(0, 12)).toBe(12);
    expect(perpetuityFactor(0)).toBe(Infinity);
  });
  it('finds every internal rate of return', () => {
    expect(internalRates([-100, 60, 60])[0]).toBeCloseTo(0.130662, 5);
    // −(x − 1.1)(x − 1.25)·1000 in x = 1 + r: two rates, 10% and 25%
    const two = internalRates([-1000, 2350, -1375]);
    expect(two).toHaveLength(2);
    expect(two[0]).toBeCloseTo(0.1, 8);
    expect(two[1]).toBeCloseTo(0.25, 8);
    expect(internalRates([100, 50, 50])).toEqual([]);
    expect(internalRates([0, 0])).toEqual([]);
  });
});

describe('loans', () => {
  it('the schedule agrees with the formulas month by month', () => {
    for (const [P, r, n] of [[200000, 0.06, 360], [10000, 0.2, 24], [300000, 0.001, 180], [5000, 0, 60]] as const) {
      const s = amortise(P, r, n);
      expect(s).toHaveLength(n);
      expect(s[n - 1].balance).toBe(0);
      expect(s.reduce((t, m) => t + m.principal, 0)).toBeCloseTo(P, 4);
      expect(totalInterest(s)).toBeCloseTo(monthlyPayment(P, r, n) * n - P, 3);
      for (const k of [1, Math.floor(n / 2), n - 1]) expect(s[k - 1].balance).toBeCloseTo(balanceAfter(P, r, n, k), 3);
    }
    expect(monthlyPayment(200000, 0.06, 360)).toBeCloseTo(1199.1, 1);
  });
  it('extra payments shorten the loan and save interest', () => {
    const base = amortise(200000, 0.06, 360);
    const extra = amortise(200000, 0.06, 360, { extra: 200 });
    expect(extra.length).toBeLessThan(300);
    expect(extra[extra.length - 1].balance).toBe(0);
    expect(totalInterest(extra)).toBeLessThan(totalInterest(base));
    const early = amortise(200000, 0.06, 360, { lump: 10000, lumpMonth: 12 });
    const late = amortise(200000, 0.06, 360, { lump: 10000, lumpMonth: 240 });
    expect(totalInterest(early)).toBeLessThan(totalInterest(late));
    expect(crossoverMonth(base)).toBeGreaterThan(180);
    expect(crossoverMonth(amortise(1000, 0, 12))).toBe(1);
  });
  it('a fee raises the true rate', () => {
    expect(rateWithFee(100000, 0.05, 360, 0)).toBeCloseTo(0.05, 8);
    expect(rateWithFee(100000, 0.05, 360, 2000)).toBeGreaterThan(0.051);
    expect(rateWithFee(100000, 0.05, 12, 2000)).toBeGreaterThan(0.08);
  });
});
