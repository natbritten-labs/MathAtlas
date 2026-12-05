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
  marginalProductWithOvens,
  ovensInUse,
  totalProduct,
  totalProductWithOvens,
} from '@/lib/firms-and-markets/production';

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

});

describe('more ovens (TP = max over oven time k ≤ K and L′ ≤ L of k·g(L′/k), g(x) = 12x² − 2x³)', () => {
  const OVENS = [1, 2, 3, 4];
  const BAKERS = Array.from({ length: 201 }, (_, i) => i / 10); // 0 to 20, the slider range
  const tp = (L: number, K: number) => totalProductWithOvens(BAKERY, L, K);

  it('is the two-oven bakery from 6 bakers up to its peak at 8, and flat after', () => {
    for (const L of [6, 7, 8]) expect(tp(L, 2)).toBeCloseTo(totalProduct(BAKERY, L), 10);
    for (const L of [9, 12, 20]) expect(tp(L, 2)).toBeCloseTo(128, 10);
  });

  it('makes the peak 18 loaves per baker while there is spare oven time', () => {
    for (const K of OVENS) {
      for (const L of BAKERS.filter((x) => x > 0 && x <= 3 * K)) {
        expect(tp(L, K)).toBeCloseTo(18 * L, 9);
        expect(ovensInUse(BAKERY, L, K)).toBeCloseTo(L / 3, 9);
      }
    }
  });

  it('never makes negative output', () => {
    for (const K of OVENS) for (const L of BAKERS) expect(tp(L, K)).toBeGreaterThanOrEqual(0);
  });

  it('never loses output from another baker', () => {
    for (const K of OVENS) for (let i = 1; i < BAKERS.length; i++) expect(tp(BAKERS[i], K)).toBeGreaterThanOrEqual(tp(BAKERS[i - 1], K) - 1e-9);
  });

  it('never loses output from another oven', () => {
    for (const L of BAKERS) for (let k = 1; k < OVENS.length; k++) expect(tp(L, OVENS[k])).toBeGreaterThanOrEqual(tp(L, OVENS[k - 1]) - 1e-9);
    // at six bakers a third and fourth oven add nothing: two ovens are already enough
    expect(OVENS.map((K) => tp(6, K))).toEqual([64, 108, 108, 108]);
    // with every oven busy the curve is higher: 64, 128, 192, 256 at four bakers per oven
    expect(OVENS.map((K) => tp(4 * K, K))).toEqual([64, 128, 192, 256]);
  });

  it('exactly doubles when bakers and ovens double', () => {
    for (const K of [1, 2]) {
      for (const L of BAKERS.filter((x) => 2 * x <= 20)) expect(tp(2 * L, 2 * K)).toBeCloseTo(2 * tp(L, K), 9);
    }
  });

  it('has a continuous marginal product that diminishes once every oven is busy', () => {
    for (const K of OVENS) {
      // 18 per baker until three bakers per oven, then g′(L/K) = 24x − 6x², falling to 0 at four
      expect(marginalProductWithOvens(BAKERY, 3 * K - 0.01, K)).toBeCloseTo(18, 9);
      expect(marginalProductWithOvens(BAKERY, 3 * K, K)).toBeCloseTo(18, 9);
      for (let L = 3 * K; L < 4 * K - 0.1; L += 0.1) {
        expect(marginalProductWithOvens(BAKERY, L + 0.1, K)).toBeLessThan(marginalProductWithOvens(BAKERY, L, K));
      }
      expect(marginalProductWithOvens(BAKERY, 4 * K + 1, K)).toBe(0);
    }
  });
});
