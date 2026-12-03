import { describe, expect, it } from 'vitest';
import {
  equilibriumPrice,
  expectedQualityOffered,
  fullInformationGains,
  gainsUpTo,
  inspectionEquilibrium,
  lotRound,
  nextPrice,
  tradedShare,
  unravelingPath,
  type CarFate,
} from '@/lib/economics/lemons-and-signals/lemons';

const collapse = { lo: 0, hi: 10, premium: 1.5 };
const partial = { lo: 2, hi: 10, premium: 1.5 };

describe('unraveling', () => {
  it('prices the average car on offer', () => {
    expect(expectedQualityOffered(collapse, 6)).toBe(3);
    expect(expectedQualityOffered(collapse, 20)).toBe(5);
    expect(nextPrice(partial, 6)).toBe(6);
  });

  it('shrinks the price by premium / 2 each round when the worst car is worthless', () => {
    const path = unravelingPath(collapse, 3);
    expect(path[0]).toBe(7.5);
    expect(path[1]).toBeCloseTo(5.625, 12);
    expect(path[2]).toBeCloseTo(4.21875, 12);
    expect(path[3]).toBeCloseTo(3.1640625, 12);
    expect(unravelingPath(collapse, 200).at(-1)).toBeLessThan(1e-20);
    expect(equilibriumPrice(collapse)).toBe(0);
  });

  it('settles on a partial market when the worst car still has value', () => {
    // p = 1.5 (2 + p)/2 gives p = 6; cars from 2 to 6 trade
    expect(equilibriumPrice(partial)).toBeCloseTo(6, 12);
    expect(unravelingPath(partial, 200).at(-1)).toBeCloseTo(6, 9);
    expect(tradedShare(partial, 6)).toBe(0.5);
    // gains: ∫ from 2 to 6 of 0.5θ dθ / 8 = 1
    expect(gainsUpTo(partial, 6)).toBeCloseTo(1, 12);
    expect(fullInformationGains(partial)).toBe(3);
  });

  it('keeps every car when buyers value cars enough', () => {
    const keen = { lo: 2, hi: 10, premium: 1.8 };
    expect(equilibriumPrice(keen)).toBeCloseTo(10.8, 12);
    expect(tradedShare(keen, equilibriumPrice(keen))).toBe(1);
  });
});

describe('inspection', () => {
  it('certifies the good cars even when the uncertified market collapses', () => {
    const r = inspectionEquilibrium(collapse, 1);
    expect(r.price).toBeLessThan(1e-9);
    // certify when 1.5θ − 1 ≥ θ, i.e. θ ≥ 2
    expect(r.certifiedFrom).toBeCloseTo(2, 9);
    expect(r.shareCertified).toBeCloseTo(0.8, 9);
    expect(r.shareKept).toBeCloseTo(0.2, 9);
    // ∫ from 2 to 10 of (0.5θ − 1) dθ / 10 = 1.6
    expect(r.gains).toBeCloseTo(1.6, 9);
  });

  it('lowers the uncertified price as the good cars leave for certificates', () => {
    const r = inspectionEquilibrium(partial, 1);
    // p = 1.5 · 2 + 1 = 4, and uncertified cars run up to (4 + 1)/1.5 = 10/3
    expect(r.price).toBeCloseTo(4, 9);
    expect(r.uncertifiedTop).toBeCloseTo(10 / 3, 9);
    expect(r.certifiedFrom).toBeCloseTo(10 / 3, 9);
    expect(r.shareKept).toBeCloseTo(0, 9);
    expect(r.gains).toBeCloseTo(2 / 9 + 35 / 18, 9);
  });

  it('restores full information when inspection is free', () => {
    const r = inspectionEquilibrium(collapse, 0);
    expect(r.shareKept).toBeCloseTo(0, 9);
    expect(r.gains).toBeCloseTo(fullInformationGains(collapse), 9);
  });
});

describe('a lot of cars', () => {
  const q = [1, 2, 3, 4, 10];
  it('drives off the cars worth more than the price', () => {
    const start: CarFate[] = q.map(() => 'lot');
    const r1 = lotRound(q, start, 1.5, null);
    expect(r1.price).toBe(6);
    expect(r1.fates).toEqual(['lot', 'lot', 'lot', 'lot', 'withdrawn']);
    const r2 = lotRound(q, r1.fates, 1.5, null);
    expect(r2.price).toBe(3.75);
    expect(r2.fates).toEqual(['lot', 'lot', 'lot', 'withdrawn', 'withdrawn']);
  });

  it('lets good cars certify instead of leaving', () => {
    const r = lotRound(q, q.map(() => 'lot'), 1.5, 1);
    // 1.5 · 10 − 1 = 14 beats the price of 6; 1.5 · 4 − 1 = 5 does not
    expect(r.fates).toEqual(['lot', 'lot', 'lot', 'lot', 'certified']);
  });
});
