import { describe, expect, it } from 'vitest';
import { analyseWithBudget, MAX_SPLIT_C, parsePositive, powerSum, smoothPowerSums, splitsOf } from '@/lib/abc/statement';
import { findHits } from '@/lib/abc/hits';

describe('sums of powers of 2 and 3', () => {
  it('factors 2^i + 3^j', () => {
    const s = powerSum(3, 2); // 8 + 9 = 17
    expect(s.c).toBe(BigInt(17));
    expect(s.largest).toBe(BigInt(17));
    expect(s.newShare).toBeCloseTo(1, 12);
    expect(powerSum(0, 1).c).toBe(BigInt(4));
  });

  it('finds the 7-smooth sums', () => {
    const smooth = smoothPowerSums(24, 7).map((s) => `${s.i},${s.j}`);
    // 1 + 3 = 4, 8 + 1 = 9, 16 + 9 = 25 are smooth; 32 + 9 = 41 is not
    expect(smooth).toContain('0,1');
    expect(smooth).toContain('3,0');
    expect(smooth).toContain('4,2');
    expect(smooth).not.toContain('5,2');
    // The complete list up to exponent 24: 2, 3, 4, 5 (twice), 7, 9, 10, 25, 28, 35 (twice) and 245 = 2 + 3^5.
    expect(smooth.sort()).toEqual(['0,0', '0,1', '0,2', '0,3', '1,0', '1,1', '1,5', '2,0', '2,1', '3,0', '3,3', '4,2', '5,1'].sort());
    // Smooth sums thin out: none with both exponents above 12 in this range.
    expect(smoothPowerSums(24, 7).some((s) => s.i > 12 && s.j > 12)).toBe(false);
  });

  it('clamps out-of-range exponents', () => {
    expect(powerSum(-3, Number.NaN).c).toBe(BigInt(2));
    expect(powerSum(1e9, 0).i).toBe(24);
  });
});

describe('every split of one c', () => {
  it('lists coprime splits and marks the hits, agreeing with the hit search', () => {
    for (const c of [9, 32, 4375, 2048, 6561]) {
      const hitsHere = splitsOf(c).filter((s) => s.ratio < 1).map((s) => `${s.a}+${s.b}`);
      const fromSearch = findHits(c).filter((h) => h.c === c).map((h) => `${h.a}+${h.b}`);
      expect(hitsHere.sort()).toEqual(fromSearch.sort());
    }
  });

  it('has φ(c)/2 splits', () => {
    expect(splitsOf(4375)).toHaveLength((4375 * (4 / 5) * (6 / 7)) / 2);
  });

  it('clamps c', () => {
    expect(splitsOf(1).length).toBe(1);
    expect(splitsOf(1e9).length).toBeGreaterThan(0);
    expect(splitsOf(Number.NaN)).toHaveLength(1);
    expect(MAX_SPLIT_C).toBeGreaterThan(10_000);
  });
});

describe('reading numbers and analysing triples', () => {
  it('parses plain numbers and factored forms', () => {
    expect(parsePositive('6 436 341')).toBe(BigInt(6436341));
    expect(parsePositive('3^10*109')).toBe(BigInt(6436341));
    expect(parsePositive('3^10·109')).toBe(BigInt(6436341));
    expect(parsePositive('0')).toBeNull();
    expect(parsePositive('-4')).toBeNull();
    expect(parsePositive('abc')).toBeNull();
    expect(parsePositive('9'.repeat(41))).toBeNull();
    expect(parsePositive('2^999')).toBeNull();
  });

  it('analyses Reyssat’s triple within budget', () => {
    const t = analyseWithBudget(BigInt(2), BigInt(6436341));
    expect(t.complete && t.hit && t.coprime).toBe(true);
    expect(t.rad).toBe(BigInt(15042));
    expect(t.quality!).toBeCloseTo(1.6299, 4);
  });

  it('reports an incomplete factorisation honestly', () => {
    const p = BigInt('1000000000000000003');
    const q = BigInt('1000000000000000009');
    const t = analyseWithBudget(BigInt(1), p * q - BigInt(1), 20);
    expect(t.complete).toBe(false);
    expect(t.quality).toBeNull();
    expect(t.hit).toBe(false);
  });
});
