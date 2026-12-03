import { describe, expect, it } from 'vitest';
import {
  THUNEN_CROPS as C,
  bidRent,
  freightDistance,
  landRent,
  landUse,
  rentZero,
  thunenRings,
} from '@/lib/economics/economic-geography/von-thunen';

describe('bid rent', () => {
  it('is yield × (price − cost) − yield × freight × distance', () => {
    // gardens: 20 × 40 − 20 × 2 × d
    expect(bidRent(C[0], 0)).toBe(800);
    expect(bidRent(C[0], 10)).toBe(400);
    // grain: 3 × 100 − 3 × 1.5 × d
    expect(bidRent(C[2], 20)).toBe(210);
    // doubling freight rates doubles the slope
    expect(bidRent(C[2], 20, 2)).toBe(120);
  });

  it('reaches zero at margin / freight', () => {
    expect(rentZero(C[0])).toBe(20);
    expect(rentZero(C[1])).toBeCloseTo(100 / 3, 12);
    expect(rentZero(C[3])).toBe(100);
    expect(rentZero(C[3], 2)).toBe(50);
  });
});

describe('the rings', () => {
  it('sort the four crops in von Thünen order, with boundaries where the lines cross', () => {
    const rings = thunenRings(C, 120);
    expect(rings.map((r) => r.crop)).toEqual([0, 1, 2, 3]);
    // 800 − 40d = 600 − 18d at d = 200/22
    expect(rings[0].to).toBeCloseTo(100 / 11, 12);
    // 600 − 18d = 300 − 4.5d at d = 300/13.5
    expect(rings[1].to).toBeCloseTo(200 / 9, 12);
    // 300 − 4.5d = 100 − d at d = 200/3.5
    expect(rings[2].to).toBeCloseTo(400 / 7, 12);
    expect(rings[3].to).toBe(100);
  });

  it('hand the land to the highest bidder and leave wilderness beyond the last ring', () => {
    expect(landUse(C, 5)).toBe(0);
    expect(landUse(C, 30)).toBe(2);
    expect(landUse(C, 110)).toBe(-1);
    expect(landRent(C, 30)).toBeCloseTo(300 - 4.5 * 30, 12);
    expect(landRent(C, 110)).toBe(0);
  });

  it('squeeze out a crop whose price falls', () => {
    // firewood at $30 bids 300 − 18d: always below gardens or grain
    const cheapWood = C.map((c, i) => (i === 1 ? { ...c, price: 30 } : c));
    expect(thunenRings(cheapWood, 120).map((r) => r.crop)).toEqual([0, 2, 3]);
  });

  it('shrink when freight gets dearer', () => {
    const rings = thunenRings(C, 120, 2);
    expect(rings[rings.length - 1].to).toBe(50);
  });
});

describe('freight distance with a river', () => {
  it('is the straight-line distance with no river', () => {
    expect(freightDistance(3, 4, 0, 0, null)).toBe(5);
  });

  it('runs along the river when that is cheaper', () => {
    // a farm on the river 10 km out, river freight at a quarter: 2.5
    expect(freightDistance(10, 0, 0, 0, 0.25)).toBeCloseTo(2.5, 12);
    // r = 0.6: land leg costs |y|·0.8, river 0.6x: 100 km along, 30 off → 0.6·100 + 30·0.8 = 84
    expect(freightDistance(100, 30, 0, 0, 0.6)).toBeCloseTo(84, 12);
  });

  it('goes overland when the farm is close to town but far from the river', () => {
    expect(freightDistance(1, 30, 0, 0, 0.6)).toBeCloseTo(Math.hypot(1, 30), 12);
  });

  it('is continuous where the two routes meet', () => {
    const r = 0.6;
    const y = 30;
    const x = (y * r) / Math.sqrt(1 - r * r);
    expect(freightDistance(x + 1e-7, y, 0, 0, r)).toBeCloseTo(freightDistance(x - 1e-7, y, 0, 0, r), 6);
  });

  it('works for a town away from the river', () => {
    // both 10 km off the river, 100 km apart along it, r = 0.6: 2 × 10 × 0.8 + 0.6 × 100 = 76
    expect(freightDistance(100, 10, 0, -10, 0.6)).toBeCloseTo(76, 12);
  });
});
