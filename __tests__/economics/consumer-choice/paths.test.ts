import { describe, expect, it } from 'vitest';
import {
  compensatedDemandCurve,
  demandCurve,
  engelCurve,
  incomeConsumptionPath,
  linspace,
  marketDemandCurve,
  marketQuantity,
  priceConsumptionPath,
  priceElasticity,
  type Buyer,
} from '@/lib/economics/consumer-choice/paths';
import { indirectUtility } from '@/lib/economics/consumer-choice/choice';
import type { Preference } from '@/lib/economics/consumer-choice/utility';

const cd: Preference = { kind: 'cobb-douglas', a: 0.5 };

describe('paths and curves', () => {
  it('linspace includes both ends', () => {
    expect(linspace(0, 1, 4)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it('Cobb-Douglas Engel curves are straight lines through the origin', () => {
    const engel = engelCurve(cd, { px: 2, py: 1 }, [0, 10, 20, 40]);
    expect(engel.map(([, x]) => x)).toEqual([0, 2.5, 5, 10]);
    const path = incomeConsumptionPath(cd, { px: 2, py: 1 }, [10, 40]);
    expect(path[0].y / path[0].x).toBeCloseTo(path[1].y / path[1].x, 12);
  });

  it('a Cobb-Douglas buyer spends the same on x at every price, so elasticity is −1', () => {
    const budget = { px: 1, py: 1, income: 100 };
    for (const [px, x] of demandCurve(cd, budget, [1, 2, 5])) expect(px * x).toBeCloseTo(50, 10);
    expect(priceElasticity(cd, { ...budget, px: 3 })).toBeCloseTo(-1, 6);
    // and y stays put along the price-consumption path
    for (const b of priceConsumptionPath(cd, budget, [1, 2, 5])) expect(b.y).toBeCloseTo(50, 10);
  });

  it('perfect complements trace a demand curve x = I / (a px + b py)', () => {
    const pref: Preference = { kind: 'complements', a: 1, b: 1 };
    expect(demandCurve(pref, { px: 1, py: 2, income: 12 }, [1, 4]).map(([, x]) => x)).toEqual([4, 2]);
  });

  it('compensated demand slopes down even for a Giffen good', () => {
    const rice: Preference = { kind: 'subsistence', calories: 10, strength: 2 };
    const budget = { px: 1, py: 3, income: 20 };
    const ordinary = demandCurve(rice, budget, [1, 1.25, 1.5]);
    expect(ordinary[2][1]).toBeGreaterThan(ordinary[0][1]);
    const u = indirectUtility(rice, budget);
    const compensated = compensatedDemandCurve(rice, 3, u, [1, 1.25, 1.5]);
    expect(compensated[1][1]).toBeLessThan(compensated[0][1]);
    expect(compensated[2][1]).toBeLessThan(compensated[1][1]);
  });

  it('market demand is the horizontal sum of individual demands', () => {
    const buyers: Buyer[] = [
      { pref: cd, income: 100, py: 1 },
      { pref: { kind: 'cobb-douglas', a: 0.25 }, income: 40, py: 1 },
      // buys coffee only when it is cheaper than tea at $3
      { pref: { kind: 'substitutes', a: 1, b: 1 }, income: 30, py: 3 },
    ];
    expect(marketQuantity(buyers.slice(0, 2), 2)).toBeCloseTo(25 + 5, 12);
    expect(marketQuantity(buyers, 2)).toBeCloseTo(25 + 5 + 15, 12);
    expect(marketQuantity(buyers, 4)).toBeCloseTo(12.5 + 2.5, 12);
    const curve = marketDemandCurve(buyers, [1, 2, 4]);
    expect(curve[0][1]).toBeGreaterThan(curve[1][1]);
  });
});
