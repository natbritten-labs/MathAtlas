import { describe, expect, it } from 'vitest';
import {
  indifferenceCurve,
  indifferenceY,
  mapLevels,
  marginalUtilities,
  mrs,
  utility,
  type Preference,
} from '@/lib/economics/consumer-choice/utility';

const cd: Preference = { kind: 'cobb-douglas', a: 0.5 };
const subs: Preference = { kind: 'substitutes', a: 2, b: 1 };
const comps: Preference = { kind: 'complements', a: 1, b: 2 };
const ql: Preference = { kind: 'quasilinear', a: 4 };
const ces: Preference = { kind: 'ces', a: 0.5, sigma: 2 };
const rice: Preference = { kind: 'subsistence', calories: 10, strength: 2 };

describe('utility values', () => {
  it('match hand computations', () => {
    expect(utility(cd, 4, 9)).toBeCloseTo(6, 12);
    expect(utility(subs, 3, 4)).toBe(10);
    expect(utility(comps, 3, 4)).toBe(2);
    expect(utility(ql, 9, 1)).toBe(13);
    // (0.5·√4 + 0.5·√9)² = 2.5²
    expect(utility(ces, 4, 9)).toBeCloseTo(6.25, 12);
    // 5 − e⁰ / 2
    expect(utility(rice, 5, 5)).toBeCloseTo(4.5, 12);
  });

  it('CES with σ = 1 is Cobb-Douglas', () => {
    expect(utility({ kind: 'ces', a: 0.3, sigma: 1 }, 2, 7)).toBeCloseTo(utility({ kind: 'cobb-douglas', a: 0.3 }, 2, 7), 12);
  });
});

describe('marginal rate of substitution', () => {
  it('matches the closed forms', () => {
    expect(mrs(cd, 4, 9)).toBeCloseTo(2.25, 12);
    expect(mrs(subs, 1, 1)).toBe(2);
    expect(mrs(ql, 9, 0)).toBeCloseTo(2 / 3, 12);
    expect(mrs(ces, 4, 9)).toBeCloseTo(1.5, 12);
    expect(mrs(rice, 5, 5)).toBeCloseTo(0.5, 12);
  });

  it('is infinite, zero or undefined on the arms and kink of an L', () => {
    expect(mrs(comps, 1, 4)).toBe(Infinity);
    expect(mrs(comps, 3, 4)).toBe(0);
    expect(mrs(comps, 2, 4)).toBeNaN();
  });

  it('equals the ratio of marginal utilities', () => {
    for (const pref of [cd, ql, ces, rice]) {
      const [mx, my] = marginalUtilities(pref, 3, 5);
      expect(mx / my).toBeCloseTo(mrs(pref, 3, 5), 6);
    }
  });

  it('diminishes along a Cobb-Douglas indifference curve', () => {
    const along = [1, 2, 4, 8].map((x) => mrs(cd, x, indifferenceY(cd, 6, x)));
    for (let i = 1; i < along.length; i++) expect(along[i]).toBeLessThan(along[i - 1]);
  });
});

describe('indifference curves', () => {
  it('pass through the bundle that defines them', () => {
    expect(indifferenceY(cd, 6, 4)).toBeCloseTo(9, 12);
    expect(indifferenceY(subs, 10, 3)).toBe(4);
    expect(indifferenceY(ql, 13, 9)).toBe(1);
    expect(indifferenceY(ces, 6.25, 4)).toBeCloseTo(9, 10);
    expect(indifferenceY(rice, 4.5, 5)).toBeCloseTo(5, 9);
  });

  it('have no point where the level cannot be reached', () => {
    expect(indifferenceY(subs, 10, 6)).toBeNaN();
    expect(indifferenceY(comps, 2, 1)).toBeNaN();
  });

  it('sample to points of equal utility, ending on the axis', () => {
    const pts = indifferenceCurve(subs, 10, 8, 20);
    for (const [x, y] of pts) expect(utility(subs, x, y)).toBeCloseTo(10, 6);
    expect(pts[pts.length - 1][0]).toBeCloseTo(5, 6);
    const l = indifferenceCurve(comps, 2, 10, 10);
    expect(l).toEqual([[2, 10], [2, 4], [10, 4]]);
  });

  it('give map levels that increase outward', () => {
    const levels = mapLevels(cd, 10, 10, 4);
    expect(levels).toHaveLength(4);
    expect(levels[0]).toBeCloseTo(2, 12);
    for (let i = 1; i < 4; i++) expect(levels[i]).toBeGreaterThan(levels[i - 1]);
  });
});
