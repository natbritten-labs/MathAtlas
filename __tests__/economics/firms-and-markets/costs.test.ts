import { describe, expect, it } from 'vitest';
import {
  BAKERY_COST,
  averageFixedCost,
  averageTotalCost,
  averageVariableCost,
  costsFromProduction,
  marginalCost,
  minAverageTotalCost,
  minAverageVariableCost,
  minMarginalCost,
  outputWhereMarginalCostIs,
  totalCost,
  variableCost,
} from '@/lib/economics/firms-and-markets/costs';
import { BAKERY } from '@/lib/economics/firms-and-markets/production';

describe('cubic cost curves (TC = 256 + 60q − 12q² + q³)', () => {
  it('splits total cost into fixed and variable parts', () => {
    expect(totalCost(BAKERY_COST, 0)).toBe(256);
    // VC(4) = 240 − 192 + 64 = 112
    expect(variableCost(BAKERY_COST, 4)).toBe(112);
    expect(totalCost(BAKERY_COST, 4)).toBe(368);
    expect(averageFixedCost(BAKERY_COST, 4)).toBe(64);
    expect(averageVariableCost(BAKERY_COST, 4)).toBe(28);
    expect(averageTotalCost(BAKERY_COST, 4)).toBe(92);
    expect(marginalCost(BAKERY_COST, 4)).toBe(12);
  });

  it('puts the landmarks at whole numbers', () => {
    expect(minMarginalCost(BAKERY_COST)).toEqual({ q: 4, cost: 12 });
    expect(minAverageVariableCost(BAKERY_COST)).toEqual({ q: 6, cost: 24 });
    const atc = minAverageTotalCost(BAKERY_COST);
    expect(atc.q).toBeCloseTo(8, 10);
    expect(atc.cost).toBeCloseTo(60, 10);
  });

  it('puts the lowest average total cost at the lowest AVC when there is no fixed cost', () => {
    const noRent = { ...BAKERY_COST, fixed: 0 };
    const atc = minAverageTotalCost(noRent);
    expect(atc.q).toBeCloseTo(6, 10);
    expect(atc.cost).toBeCloseTo(24, 10);
    for (const q of [1, 3, 5, 7, 9, 12]) expect(averageTotalCost(noRent, q)).toBeGreaterThanOrEqual(atc.cost);
  });

  it('has MC crossing AVC and ATC at their minimums', () => {
    expect(marginalCost(BAKERY_COST, 6)).toBe(averageVariableCost(BAKERY_COST, 6));
    expect(marginalCost(BAKERY_COST, 8)).toBe(averageTotalCost(BAKERY_COST, 8));
  });

  it('inverts marginal cost on its rising branch', () => {
    // 3q² − 24q + 60 = 60 → q = 8
    expect(outputWhereMarginalCostIs(BAKERY_COST, 60)).toBeCloseTo(8, 12);
    expect(outputWhereMarginalCostIs(BAKERY_COST, 24)).toBeCloseTo(6, 12);
    expect(outputWhereMarginalCostIs(BAKERY_COST, 11)).toBeNull();
  });
});

describe('costs from the production function', () => {
  it('makes marginal cost the wage over marginal product', () => {
    const rows = costsFromProduction(BAKERY, 47, 100, 8);
    // worker 4 adds 23.5 loaves for $47 → $2 per loaf
    expect(rows[3].marginalCost).toBe(2);
    expect(rows[3].output).toBe(64);
    expect(rows[3].totalCost).toBe(100 + 4 * 47);
    // worker 6: average product 18 → AVC = 47/18
    expect(rows[5].averageVariableCost).toBeCloseTo(47 / 18, 12);
    // marginal cost falls while marginal product rises, then climbs
    expect(rows[0].marginalCost).toBeGreaterThan(rows[3].marginalCost);
    expect(rows[7].marginalCost).toBeGreaterThan(rows[5].marginalCost);
  });
});
