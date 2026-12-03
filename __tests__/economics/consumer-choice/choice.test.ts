import { describe, expect, it } from 'vitest';
import {
  bestBundle,
  bestBundleNumeric,
  cheapestBundle,
  classifyGood,
  decomposePriceChange,
  expenditure,
  indirectUtility,
} from '@/lib/economics/consumer-choice/choice';
import { mrs, utility, type Preference } from '@/lib/economics/consumer-choice/utility';

const rice = (strength: number): Preference => ({ kind: 'subsistence', calories: 10, strength });

describe('best affordable bundle', () => {
  it('Cobb-Douglas spends the share a on x', () => {
    const b = bestBundle({ kind: 'cobb-douglas', a: 0.4 }, { px: 2, py: 4, income: 100 });
    expect(b.x).toBeCloseTo(20, 12);
    expect(b.y).toBeCloseTo(15, 12);
    expect(b.solution).toBe('interior');
  });

  it('perfect substitutes go to the corner with more utility per dollar', () => {
    const subs: Preference = { kind: 'substitutes', a: 2, b: 1 };
    expect(bestBundle(subs, { px: 3, py: 2, income: 12 })).toMatchObject({ x: 4, y: 0, solution: 'x-only' });
    expect(bestBundle(subs, { px: 3, py: 1, income: 12 })).toMatchObject({ x: 0, y: 12, solution: 'y-only' });
    expect(bestBundle(subs, { px: 2, py: 1, income: 12 }).solution).toBe('tie');
  });

  it('perfect complements buy the goods in their fixed ratio', () => {
    const b = bestBundle({ kind: 'complements', a: 1, b: 2 }, { px: 2, py: 4, income: 100 });
    expect(b).toMatchObject({ x: 10, y: 20, solution: 'kink' });
  });

  it('quasilinear buys a fixed amount of x once income allows', () => {
    const ql: Preference = { kind: 'quasilinear', a: 4 };
    expect(bestBundle(ql, { px: 1, py: 1, income: 10 })).toMatchObject({ x: 4, y: 6 });
    expect(bestBundle(ql, { px: 1, py: 1, income: 30 }).x).toBe(4);
    expect(bestBundle(ql, { px: 1, py: 1, income: 3 })).toMatchObject({ x: 3, y: 0, solution: 'x-only' });
  });

  it('CES with σ = 2 at px/py = 1/4 spends 80% on x', () => {
    const b = bestBundle({ kind: 'ces', a: 0.5, sigma: 2 }, { px: 1, py: 4, income: 100 });
    expect(b.x).toBeCloseTo(80, 10);
    expect(b.y).toBeCloseTo(5, 10);
  });

  it('subsistence fixes calories by the price ratio, then splits them by the budget', () => {
    const b = bestBundle(rice(2), { px: 1.5, py: 3, income: 20 });
    expect(b.x).toBeCloseTo(20 / 3, 10);
    expect(b.y).toBeCloseTo(10 / 3, 10);
    // T = 10 + ln 2 / 2 at px/py = 1/3
    const c = bestBundle(rice(2), { px: 1, py: 3, income: 20 });
    expect(c.x + c.y).toBeCloseTo(10 + Math.log(2) / 2, 10);
  });

  it('interior optima have MRS equal to the price ratio and spend the whole budget', () => {
    const cases: [Preference, number, number, number][] = [
      [{ kind: 'cobb-douglas', a: 0.3 }, 2, 5, 70],
      [{ kind: 'ces', a: 0.6, sigma: 0.5 }, 3, 2, 50],
      [{ kind: 'quasilinear', a: 6 }, 1, 2, 40],
      [rice(1), 1.2, 3, 20],
    ];
    for (const [pref, px, py, income] of cases) {
      const b = bestBundle(pref, { px, py, income });
      expect(b.solution).toBe('interior');
      expect(mrs(pref, b.x, b.y)).toBeCloseTo(px / py, 8);
      expect(px * b.x + py * b.y).toBeCloseTo(income, 8);
    }
  });

  it('agrees with a brute-force search along the budget line', () => {
    const prefs: Preference[] = [
      { kind: 'cobb-douglas', a: 0.7 },
      { kind: 'complements', a: 2, b: 1 },
      { kind: 'quasilinear', a: 3 },
      { kind: 'ces', a: 0.4, sigma: 3 },
      rice(2),
      rice(0.3),
    ];
    for (const pref of prefs) {
      for (const budget of [{ px: 1, py: 3, income: 20 }, { px: 2, py: 2.5, income: 15 }]) {
        const exact = bestBundle(pref, budget);
        const numeric = bestBundleNumeric(pref, budget);
        expect(numeric.x).toBeCloseTo(exact.x, 4);
        expect(numeric.utility).toBeCloseTo(exact.utility, 8);
      }
    }
  });
});

describe('cheapest bundle and duality', () => {
  it('Cobb-Douglas reaches u = 10 for $40 at px = 1, py = 4', () => {
    const pref: Preference = { kind: 'cobb-douglas', a: 0.5 };
    const h = cheapestBundle(pref, { px: 1, py: 4 }, 10);
    expect(h.x).toBeCloseTo(20, 10);
    expect(h.y).toBeCloseTo(5, 10);
    expect(expenditure(pref, { px: 1, py: 4 }, 10)).toBeCloseTo(40, 10);
  });

  it('perfect complements need a·u and b·u', () => {
    expect(cheapestBundle({ kind: 'complements', a: 1, b: 2 }, { px: 1, py: 1 }, 3)).toMatchObject({ x: 3, y: 6 });
  });

  it('spending e(p, u) buys a best bundle worth exactly u, and h(p, V) = x', () => {
    const prefs: Preference[] = [
      { kind: 'cobb-douglas', a: 0.35 },
      { kind: 'quasilinear', a: 4 },
      { kind: 'ces', a: 0.5, sigma: 0.4 },
      rice(2),
    ];
    const prices = { px: 1.25, py: 3 };
    for (const pref of prefs) {
      const income = 20;
      const u = indirectUtility(pref, { ...prices, income });
      expect(expenditure(pref, prices, u)).toBeCloseTo(income, 6);
      const h = cheapestBundle(pref, prices, u);
      const x = bestBundle(pref, { ...prices, income });
      expect(h.x).toBeCloseTo(x.x, 5);
      expect(utility(pref, h.x, h.y)).toBeCloseTo(u, 6);
    }
  });
});

describe('decomposing a price change', () => {
  const cd: Preference = { kind: 'cobb-douglas', a: 0.5 };
  const budget = { px: 2, py: 1, income: 100 };

  it('halving the price of a Cobb-Douglas good: Hicks split', () => {
    const d = decomposePriceChange(cd, budget, 1, 'hicks');
    expect(d.before.x).toBeCloseTo(25, 10);
    expect(d.after.x).toBeCloseTo(50, 10);
    // compensated bundle sits on U = √(25·50) with y / x = 1
    expect(d.compensated.x).toBeCloseTo(Math.sqrt(1250), 8);
    expect(d.substitution).toBeCloseTo(Math.sqrt(1250) - 25, 8);
    expect(d.substitution + d.income).toBeCloseTo(d.total, 12);
    expect(d.compensatingIncome).toBeCloseTo(2 * Math.sqrt(1250), 8);
  });

  it('halving the price of a Cobb-Douglas good: Slutsky split', () => {
    const d = decomposePriceChange(cd, budget, 1, 'slutsky');
    expect(d.compensatingIncome).toBeCloseTo(75, 10);
    expect(d.substitution).toBeCloseTo(12.5, 10);
    expect(d.income).toBeCloseTo(12.5, 10);
  });

  it('the substitution effect always opposes the price change', () => {
    for (const strength of [0.3, 2]) {
      const d = decomposePriceChange(rice(strength), { px: 1, py: 3, income: 20 }, 1.5);
      expect(d.substitution).toBeLessThan(0);
      expect(d.income).toBeGreaterThan(0);
    }
  });

  it('rice is inferior at low strength and Giffen at high strength', () => {
    const budget = { px: 1.25, py: 3, income: 20 };
    expect(classifyGood(cd, budget)).toBe('normal');
    expect(classifyGood(rice(0.3), budget)).toBe('inferior');
    expect(classifyGood(rice(2), budget)).toBe('giffen');
    const giffen = decomposePriceChange(rice(2), { px: 1, py: 3, income: 20 }, 1.5);
    expect(giffen.total).toBeGreaterThan(0);
    expect(giffen.income).toBeGreaterThan(-giffen.substitution);
  });
});
