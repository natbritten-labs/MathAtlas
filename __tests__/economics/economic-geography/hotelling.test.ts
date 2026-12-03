import { describe, expect, it } from 'vitest';
import {
  averageWalk,
  bestResponse,
  deliveredPrice,
  marketShares,
  optimalPositions,
  priceEquilibrium,
} from '@/lib/economics/economic-geography/hotelling';

describe('market shares on the beach', () => {
  it('split the beach at the midpoints', () => {
    const s = marketShares([0.2, 0.6]);
    expect(s[0]).toBeCloseTo(0.4, 12);
    expect(s[1]).toBeCloseTo(0.6, 12);
  });

  it('share equally between vendors on the same spot', () => {
    expect(marketShares([0.5, 0.5])).toEqual([0.5, 0.5]);
    const s = marketShares([0.5, 0.5, 0.9]);
    expect(s[0]).toBeCloseTo(0.35, 12);
    expect(s[2]).toBeCloseTo(0.3, 12);
  });

  it('do not depend on the order vendors are listed', () => {
    const s = marketShares([0.8, 0.1, 0.4]);
    expect(s[1]).toBeCloseTo(0.25, 12);
    expect(s[2]).toBeCloseTo(0.35, 12);
    expect(s[0]).toBeCloseTo(0.4, 12);
  });
});

describe('the average walk', () => {
  it('is ¼ with both vendors in the middle and ⅛ at the quartiles', () => {
    expect(averageWalk([0.5, 0.5])).toBeCloseTo(0.25, 12);
    expect(averageWalk([0.25, 0.75])).toBeCloseTo(0.125, 12);
  });

  it('is 1/(4n) for n evenly spaced vendors', () => {
    for (const n of [1, 3, 5]) expect(averageWalk(optimalPositions(n))).toBeCloseTo(1 / (4 * n), 12);
  });
});

describe('best responses', () => {
  it('step just past the rival onto the bigger side', () => {
    expect(bestResponse([0.1, 0.3], 0)).toBeCloseTo(0.31, 12);
    expect(bestResponse([0.9, 0.7], 0)).toBeCloseTo(0.69, 12);
  });

  it('leave both vendors in the middle once they are there', () => {
    expect(bestResponse([0.5, 0.5], 0)).toBe(0.5);
    expect(bestResponse([0.5, 0.5], 1)).toBe(0.5);
  });

  it('drive two vendors to the middle', () => {
    const p = [0.05, 0.9];
    for (let k = 0; k < 200; k++) p[k % 2] = bestResponse(p, k % 2);
    expect(p[0]).toBeCloseTo(0.5, 12);
    expect(p[1]).toBeCloseTo(0.5, 12);
  });

  it('never settle with three vendors', () => {
    const p = [0.2, 0.5, 0.8];
    let moves = 0;
    for (let k = 0; k < 300; k++) {
      const i = k % 3;
      const next = bestResponse(p, i);
      if (next !== p[i]) moves++;
      p[i] = next;
    }
    // someone always has a profitable move, so the last hundred rounds still see movement
    expect(moves).toBeGreaterThan(100);
  });
});

describe('price competition with quadratic walking costs', () => {
  it('gives prices t at maximal differentiation', () => {
    const e = priceEquilibrium(0, 1, 1, 0);
    expect(e.p1).toBeCloseTo(1, 12);
    expect(e.p2).toBeCloseTo(1, 12);
    expect(e.profit1).toBeCloseTo(0.5, 12);
  });

  it('matches the closed form for an asymmetric layout', () => {
    // x1 = 0.2, x2 = 0.6: Δ = 0.4, m = 0.4, p1 = ⅔·0.4·1.4, p2 = ⅔·0.4·1.6, share1 = 1.4/3
    const e = priceEquilibrium(0.2, 0.6, 1, 2);
    expect(e.p1).toBeCloseTo(2 + (2 / 3) * 0.4 * 1.4, 12);
    expect(e.p2).toBeCloseTo(2 + (2 / 3) * 0.4 * 1.6, 12);
    expect(e.share1).toBeCloseTo(1.4 / 3, 12);
    // and the customer at the boundary is indifferent
    const xb = e.share1;
    expect(deliveredPrice(e.p1, 0.2, xb, 1)).toBeCloseTo(deliveredPrice(e.p2, 0.6, xb, 1), 12);
  });

  it('makes each price a best response to the other', () => {
    const [x1, x2, t] = [0.1, 0.7, 1];
    const e = priceEquilibrium(x1, x2, t);
    const profit1 = (p1: number) => {
      const xb = (e.p2 - p1) / (2 * t * (x2 - x1)) + (x1 + x2) / 2;
      return p1 * Math.min(1, Math.max(0, xb));
    };
    expect(profit1(e.p1)).toBeGreaterThan(profit1(e.p1 + 0.01));
    expect(profit1(e.p1)).toBeGreaterThan(profit1(e.p1 - 0.01));
  });

  it('falls to marginal cost when the shops stand together', () => {
    const e = priceEquilibrium(0.5, 0.5, 1, 3);
    expect(e.p1).toBe(3);
    expect(e.profit1).toBe(0);
  });

  it('rewards moving away from the rival', () => {
    expect(priceEquilibrium(0.1, 0.8, 1).profit1).toBeGreaterThan(priceEquilibrium(0.3, 0.8, 1).profit1);
    expect(priceEquilibrium(0.1, 0.9, 1).profit2).toBeGreaterThan(priceEquilibrium(0.1, 0.7, 1).profit2);
  });

  it('labels the shops correctly when listed right to left', () => {
    const a = priceEquilibrium(0.2, 0.6, 1);
    const b = priceEquilibrium(0.6, 0.2, 1);
    expect(b.p1).toBeCloseTo(a.p2, 12);
    expect(b.share2).toBeCloseTo(a.share1, 12);
  });
});
