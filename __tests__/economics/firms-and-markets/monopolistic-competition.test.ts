import { describe, expect, it } from 'vitest';
import { BAKERY_COST, averageTotalCost, marginalCost, minAverageTotalCost } from '@/lib/economics/firms-and-markets/costs';
import {
  ARTISAN_BAKERIES,
  LAKESIDE,
  demandWithFirms,
  differentiatedChoice,
  differentiatedEntryStep,
  firmMarginalRevenue,
  longRunTangency,
  salopFreeEntry,
  salopOptimum,
  salopPrice,
  salopProfit,
  salopTravelCost,
} from '@/lib/economics/firms-and-markets/monopolistic-competition';

describe('a firm with its own demand curve', () => {
  it('sets marginal revenue equal to marginal cost and marks up price', () => {
    // A = 140, B = 4: 3q² − 16q − 80 = 0 → q = (16 + √1216)/6
    const c = differentiatedChoice(BAKERY_COST, { intercept: 140, slope: 4 });
    const q = (16 + Math.sqrt(1216)) / 6;
    expect(c.quantity).toBeCloseTo(q, 12);
    expect(firmMarginalRevenue({ intercept: 140, slope: 4 }, q)).toBeCloseTo(marginalCost(BAKERY_COST, q), 10);
    expect(c.price).toBeCloseTo(140 - 4 * q, 12);
    expect(c.markup).toBeGreaterThan(0);
    expect(c.profit).toBeGreaterThan(0);
  });

  it('shuts down when demand cannot cover average variable cost', () => {
    expect(differentiatedChoice(BAKERY_COST, { intercept: 30, slope: 4 }).shutDown).toBe(true);
  });
});

describe('the long-run tangency', () => {
  const t = longRunTangency(BAKERY_COST, 4);

  it('touches average total cost with slope −4, leaving zero profit', () => {
    // ATC′(q) = −256/q² − 12 + 2q = −4 at q ≈ 6.7825
    expect(t.quantity).toBeCloseTo(6.78248, 4);
    expect(t.price).toBeCloseTo(averageTotalCost(BAKERY_COST, t.quantity), 10);
    const c = differentiatedChoice(BAKERY_COST, { intercept: t.intercept, slope: 4 });
    expect(c.quantity).toBeCloseTo(t.quantity, 6);
    expect(c.profit).toBeCloseTo(0, 6);
  });

  it('leaves excess capacity and a markup over marginal cost', () => {
    const efficient = minAverageTotalCost(BAKERY_COST);
    expect(t.quantity).toBeLessThan(efficient.q);
    expect(t.price).toBeGreaterThan(efficient.cost);
    expect(t.price).toBeGreaterThan(marginalCost(BAKERY_COST, t.quantity));
  });

  it('is reached by entry: eight bakeries', () => {
    let n = 3;
    for (let i = 0; i < 50; i++) n = differentiatedEntryStep(BAKERY_COST, ARTISAN_BAKERIES, n);
    expect(n).toBe(8);
    expect(differentiatedChoice(BAKERY_COST, demandWithFirms(ARTISAN_BAKERIES, 8)).profit).toBeGreaterThan(0);
    expect(differentiatedChoice(BAKERY_COST, demandWithFirms(ARTISAN_BAKERIES, 9)).profit).toBeLessThan(0);
  });
});

describe('Salop’s circular city', () => {
  it('prices at cost plus t/n', () => {
    expect(salopPrice(LAKESIDE, 10)).toBe(3.5);
    expect(salopProfit(LAKESIDE, 10)).toBe(0);
    expect(salopProfit(LAKESIDE, 5)).toBe(600);
    expect(salopTravelCost(LAKESIDE, 5)).toBe(1);
  });

  it('attracts twice the efficient number of shops', () => {
    expect(salopFreeEntry(LAKESIDE)).toBe(10);
    expect(salopOptimum(LAKESIDE)).toBe(5);
    // total fixed + travel cost is lowest at the optimum
    const social = (n: number) => n * LAKESIDE.fixedCost + LAKESIDE.customers * salopTravelCost(LAKESIDE, n);
    expect(social(5)).toBeLessThan(social(4));
    expect(social(5)).toBeLessThan(social(6));
    expect(social(5)).toBeLessThan(social(10));
  });
});
