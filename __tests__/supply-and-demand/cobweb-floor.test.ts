import { describe, expect, it } from 'vitest';
import { demandThrough, equilibrium, supplyThrough } from '@/lib/supply-and-demand/curves';
import {
  cobweb,
  cobwebChartBounds,
  cobwebFloorCycle,
  cobwebRegime,
  observedGapRatio,
} from '@/lib/supply-and-demand/markets';

// the Supply and Demand cobweb demo: demand of elasticity 1 and supply of
// elasticity e, both through 6 million bushels at $6
const D = demandThrough(6, 6, 1);
const supply = (e: number) => supplyThrough(6, 6, e);

describe('cobweb price floor', () => {
  it('locks the reported run (e = 1.15, $9) into a $0/$12 cycle from year 5', () => {
    const path = cobweb(D, supply(1.15), 9, 14);
    expect(path.slice(0, 4).every((s) => !s.floored)).toBe(true);
    const prices = path.slice(4, 10).map((s) => s.p);
    prices.forEach((p, i) => expect(p).toBeCloseTo(i % 2 === 0 ? 0 : 12, 12));
    expect(path.slice(4, 14).map((s) => s.floored)).toEqual([true, false, true, false, true, false, true, false, true, false]);
    // years 7 and 9 plant for $12 and harvest 6 + 6·1.15
    expect(path[6].q).toBeCloseTo(12.9, 12);
    expect(path[8].q).toBeCloseTo(12.9, 12);
    expect(cobwebFloorCycle(D, supply(1.15))).toEqual({ plantedAtZero: 0, high: 12, locked: true });
  });

  it('multiplies unfloored gaps by exactly −b/d each year, inwards and outwards', () => {
    for (const [e, p0, n] of [
      [0.6, 9, 14],
      [1.15, 7, 6],
      [1.6, 6.5, 3],
    ] as const) {
      const S = supply(e);
      const pStar = equilibrium(D, S).p;
      const path = cobweb(D, S, p0, n);
      expect(path.every((s) => !s.floored)).toBe(true);
      let gap = p0 - pStar;
      for (const s of path) {
        expect(s.p - pStar).toBeCloseTo((-D.b / S.d) * gap, 9);
        gap = s.p - pStar;
      }
      expect(observedGapRatio(path, n - 1, pStar)).toBeCloseTo(D.b / S.d, 9);
    }
  });

  it('picks the explanation from what the shown years did', () => {
    const inward = supply(0.6);
    const outward = supply(1.15);
    expect(cobwebRegime(D, inward, cobweb(D, inward, 9, 14))).toBe('inward');
    expect(cobwebRegime(D, supply(1), cobweb(D, supply(1), 9, 14))).toBe('box');
    const path = cobweb(D, outward, 9, 14);
    expect(cobwebRegime(D, outward, [])).toBe('outward');
    expect(cobwebRegime(D, outward, path.slice(0, 4))).toBe('outward');
    expect(cobwebRegime(D, outward, path.slice(0, 5))).toBe('floored');
    expect(cobwebRegime(D, outward, path)).toBe('floored');
    // once the cycle is set the gaps stop growing
    expect(observedGapRatio(path, 7, 6)).toBeCloseTo(1, 12);
  });

  it('sizes the axes to hold every reachable point, and keeps the default at 12 × 12', () => {
    expect(cobwebChartBounds(D, supply(0.6), 9)).toEqual({ qMax: 12, pMax: 12 });
    for (let e = 0.3; e <= 1.6 + 1e-9; e += 0.05) {
      const S = supply(e);
      const { qMax, pMax } = cobwebChartBounds(D, S, 9);
      for (let p0 = 3; p0 <= 9; p0 += 0.25) {
        for (const s of cobweb(D, S, p0, 14)) {
          expect(s.q).toBeGreaterThanOrEqual(0);
          expect(s.q).toBeLessThanOrEqual(qMax);
          expect(s.p).toBeGreaterThanOrEqual(0);
          expect(s.p).toBeLessThanOrEqual(pMax);
          expect(s.expectedPrice).toBeLessThanOrEqual(pMax);
        }
      }
    }
    expect(cobwebChartBounds(D, supply(1.15), 9).qMax).toBe(14);
    expect(cobwebChartBounds(D, supply(1.6), 9).qMax).toBe(16);
  });
});
