import { describe, expect, it } from 'vitest';
import {
  constantElasticityQuantity,
  demandPrice,
  demandThrough,
  equilibrium,
  excessDemand,
  quantityDemanded,
  quantitySupplied,
  shiftDemand,
  shiftSupply,
  supplyPrice,
  supplyThrough,
} from '@/lib/economics/supply-and-demand/curves';
import {
  arcElasticity,
  classifyElasticity,
  demandElasticity,
  percentChange,
  revenueMaximizingPrice,
  supplyElasticity,
  totalRevenue,
} from '@/lib/economics/supply-and-demand/elasticity';

// The worked example used throughout: demand P = 10 − Q, supply P = 2 + Q.
const D = { a: 10, b: 1 };
const S = { c: 2, d: 1 };

describe('linear curves', () => {
  it('read prices and quantities both ways', () => {
    expect(demandPrice(D, 3)).toBe(7);
    expect(supplyPrice(S, 3)).toBe(5);
    expect(quantityDemanded(D, 7)).toBe(3);
    expect(quantitySupplied(S, 5)).toBe(3);
  });

  it('never report negative quantities', () => {
    expect(quantityDemanded(D, 12)).toBe(0);
    expect(quantitySupplied(S, 1)).toBe(0);
  });

  it('cross at Q = 4, P = 6', () => {
    expect(equilibrium(D, S)).toEqual({ q: 4, p: 6 });
    expect(excessDemand(D, S, 6)).toBe(0);
    // at $4 buyers want 6 and sellers offer 2: a shortage of 4
    expect(excessDemand(D, S, 4)).toBe(4);
    expect(excessDemand(D, S, 8)).toBe(-4);
  });

  it('report no trade when the keenest buyer values the good below the cheapest cost', () => {
    const eq = equilibrium({ a: 2, b: 1 }, { c: 3, d: 1 });
    expect(eq.q).toBe(0);
    expect(eq.p).toBeNaN();
  });

  it('shift sideways by the same quantity at every price', () => {
    const D2 = shiftDemand(D, 2);
    expect(D2).toEqual({ a: 12, b: 1 });
    for (const p of [1, 4, 9]) expect(quantityDemanded(D2, p)).toBeCloseTo(quantityDemanded(D, p) + 2, 12);
    const S2 = shiftSupply({ c: 2, d: 0.5 }, 4);
    expect(S2).toEqual({ c: 0, d: 0.5 });
    // demand up by 2 with supply fixed: Q = 5, P = 7
    expect(equilibrium(D2, S)).toEqual({ q: 5, p: 7 });
  });

  it('rotate through a point with the requested elasticity', () => {
    const d = demandThrough(4, 6, 1.5);
    expect(d.a).toBeCloseTo(10, 12);
    expect(d.b).toBeCloseTo(1, 12);
    expect(demandElasticity(d, 6)).toBeCloseTo(-1.5, 12);
    const s = supplyThrough(4, 6, 0.5);
    expect(supplyPrice(s, 4)).toBeCloseTo(6, 12);
    expect(supplyElasticity(s, 6)).toBeCloseTo(0.5, 12);
  });

  it('gives constant elasticity demand a 2% drop for a 1% rise when e = 2', () => {
    expect(constantElasticityQuantity(100, 2, 2)).toBe(25);
    const ratio = constantElasticityQuantity(1, 2, 1.0001) / constantElasticityQuantity(1, 2, 1);
    expect(Math.log(ratio) / Math.log(1.0001)).toBeCloseTo(-2, 9);
  });
});

describe('elasticity', () => {
  it('falls in magnitude down a linear demand curve', () => {
    expect(demandElasticity(D, 6)).toBe(-1.5);
    expect(demandElasticity(D, 5)).toBe(-1);
    expect(demandElasticity(D, 2)).toBe(-0.25);
    expect(demandElasticity(D, 10)).toBe(-Infinity);
    expect(supplyElasticity(S, 6)).toBe(1.5);
  });

  it('uses midpoints for arc elasticity, the same in both directions', () => {
    // 4 → 3 units as the price goes 6 → 7: (−1/3.5)/(1/6.5)
    expect(arcElasticity(4, 6, 3, 7)).toBeCloseTo(-6.5 / 3.5, 12);
    expect(arcElasticity(3, 7, 4, 6)).toBeCloseTo(-6.5 / 3.5, 12);
    expect(percentChange(4, 5)).toBe(0.25);
  });

  it('classifies by magnitude', () => {
    expect(classifyElasticity(-1.5)).toBe('elastic');
    expect(classifyElasticity(-0.25)).toBe('inelastic');
    expect(classifyElasticity(-1.01)).toBe('unit elastic');
    expect(classifyElasticity(0)).toBe('perfectly inelastic');
  });

  it('puts the revenue peak at the unit-elastic midpoint', () => {
    expect(totalRevenue(D, 6)).toBe(24);
    expect(totalRevenue(D, 5)).toBe(25);
    expect(totalRevenue(D, 4)).toBe(24);
    expect(revenueMaximizingPrice(D)).toBe(5);
    expect(demandElasticity(D, revenueMaximizingPrice(D))).toBe(-1);
  });
});
