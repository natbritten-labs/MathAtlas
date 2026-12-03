import { describe, expect, it } from 'vitest';
import {
  BAKERY,
  averageProduct,
  diminishingReturnsStart,
  marginalProduct,
  marginalProductRate,
  peakAverageProduct,
  peakTotalProduct,
  productionStage,
  totalProduct,
  withOvens,
} from '@/lib/economics/firms-and-markets/production';

describe('short-run production (TP = 6L² − 0.5L³)', () => {
  it('matches the hand-computed table', () => {
    // L:  1    2   3     4   5     6    7      8
    // TP: 5.5  20  40.5  64  87.5  108  122.5  128
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((L) => totalProduct(BAKERY, L))).toEqual([5.5, 20, 40.5, 64, 87.5, 108, 122.5, 128]);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map((L) => marginalProduct(BAKERY, L))).toEqual([
      5.5, 14.5, 20.5, 23.5, 23.5, 20.5, 14.5, 5.5, -6.5,
    ]);
    expect(averageProduct(BAKERY, 6)).toBe(18);
    expect(averageProduct(BAKERY, 0)).toBe(0);
  });

  it('has marginal product peaking at 4, average product at 6, total product at 8', () => {
    expect(diminishingReturnsStart(BAKERY)).toBe(4);
    expect(peakAverageProduct(BAKERY)).toBe(6);
    expect(peakTotalProduct(BAKERY)).toBe(8);
    expect(marginalProductRate(BAKERY, 8)).toBe(0);
  });

  it('has marginal product crossing average product at its peak', () => {
    const L = peakAverageProduct(BAKERY);
    expect(marginalProductRate(BAKERY, L)).toBeCloseTo(averageProduct(BAKERY, L), 12);
  });

  it('splits hiring into the three stages', () => {
    expect(productionStage(BAKERY, 3)).toBe(1);
    expect(productionStage(BAKERY, 7)).toBe(2);
    expect(productionStage(BAKERY, 9)).toBe(3);
  });

  it('has constant returns to scale when ovens and workers double together', () => {
    const four = withOvens(BAKERY, 4);
    for (const L of [1, 3, 5, 8]) expect(totalProduct(four, 2 * L)).toBeCloseTo(2 * totalProduct(BAKERY, L), 10);
    expect(peakTotalProduct(four)).toBeCloseTo(16, 10);
  });
});
