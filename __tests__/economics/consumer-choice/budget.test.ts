import { describe, expect, it } from 'vitest';
import {
  affordability,
  affordableArea,
  areaUnder,
  budgetSlope,
  budgetY,
  cost,
  giftCardFrontier,
  intercepts,
  quantityDiscountFrontier,
} from '@/lib/economics/consumer-choice/budget';

// $60 to spend, coffee $3 a cup, books $5 each
const budget = { px: 3, py: 5, income: 60 };

describe('the budget line', () => {
  it('meets the axes at income over price', () => {
    expect(intercepts(budget)).toEqual({ x: 20, y: 12 });
  });

  it('slopes down at the price ratio', () => {
    expect(budgetSlope(budget)).toBeCloseTo(-0.6, 12);
    expect(budgetY(budget, 10)).toBeCloseTo(6, 12);
  });

  it('prices bundles and sorts them into inside, on and outside', () => {
    expect(cost(budget, 5, 5)).toBe(40);
    expect(affordability(budget, 5, 5)).toBe('inside');
    expect(affordability(budget, 10, 6)).toBe('on');
    expect(affordability(budget, 15, 6)).toBe('outside');
  });

  it('encloses a triangle of area I² / (2 px py)', () => {
    expect(affordableArea(budget)).toBeCloseTo(120, 12);
    expect(areaUnder([[0, 12], [20, 0]])).toBeCloseTo(120, 12);
  });

  it('is unchanged when income and both prices double', () => {
    const doubled = { px: 6, py: 10, income: 120 };
    expect(intercepts(doubled)).toEqual(intercepts(budget));
    expect(budgetSlope(doubled)).toBe(budgetSlope(budget));
  });
});

describe('kinked budgets', () => {
  it('a $20 book gift card shifts only the book end out', () => {
    const f = giftCardFrontier(budget, 20);
    expect(f).toEqual([[0, 16], [20, 4], [20, 0]]);
    expect(areaUnder(f)).toBeCloseTo(200, 12);
  });

  it('half-price coffee after 10 cups bends the line outward', () => {
    const f = quantityDiscountFrontier(budget, 10, 0.5);
    expect(f[1]).toEqual([10, 6]);
    expect(f[2][0]).toBeCloseTo(30, 12);
    expect(areaUnder(f)).toBeCloseTo(150, 12);
  });

  it('a discount out of reach leaves the ordinary line', () => {
    expect(quantityDiscountFrontier(budget, 25, 0.5)).toEqual([[0, 12], [20, 0]]);
  });
});
