import { describe, expect, it } from 'vitest';
import {
  FAMILY_BASES,
  familyMember,
  familyRadical,
  firstKBeating,
  MAX_K,
  treeFactor,
  v2OfFamilyB,
} from '@/lib/abc/construction';
import { ln } from '@/lib/abc/bigint';

const ONE = BigInt(1);
const TWO = BigInt(2);

function v2(n: bigint): number {
  let v = 0;
  while (n % TWO === BigInt(0)) {
    n /= TWO;
    v++;
  }
  return v;
}

describe('the family 1 + (x^(2^k) − 1) = x^(2^k)', () => {
  it('has v₂(3^(2^k) − 1) = k + 2 for every k up to MAX_K, checked on the actual numbers', () => {
    for (let k = 1; k <= MAX_K; k++) {
      const b = BigInt(3) ** (TWO ** BigInt(k)) - ONE;
      expect(v2(b), `k = ${k}`).toBe(k + 2);
      expect(v2OfFamilyB(3, k)).toBe(k + 2);
    }
  });

  it('agrees with the lifting-the-exponent formula for bases 5 and 7', () => {
    for (const x of [5, 7])
      for (let k = 1; k <= 10; k++) expect(v2OfFamilyB(x, k)).toBe(v2(BigInt(x) ** (TWO ** BigInt(k)) - ONE));
  });

  it('is a hit for every k ≥ 1: the bound 3b/2^(k+1) is below c', () => {
    for (let k = 1; k <= 40; k++) {
      const m = familyMember(3, k);
      expect(m.lnRadBound).toBeLessThan(m.lnC);
      expect(m.qualityLowerBound).toBeGreaterThan(1);
      // c / rad ≥ (c/b)·2^(k+1)/3 ≥ 2^(k+1)/3 for x = 3
      expect(m.lnRatioLowerBound).toBeGreaterThanOrEqual((k + 1) * Math.LN2 - Math.log(3) - 1e-9 * m.lnC);
      if (k <= 12) expect(m.lnRatioLowerBound - ((k + 1) * Math.LN2 - Math.log(3))).toBeCloseTo(-Math.log1p(-Math.exp(-m.lnC)), 6);
    }
  });

  it('starts with 1 + 8 = 9 and its quality 1.2263', () => {
    const r = familyRadical(3, 1);
    expect(r.exact).toBe(true);
    expect(r.rad).toBe(BigInt(6));
    expect(r.quality).toBeCloseTo(Math.log(9) / Math.log(6), 12);
  });

  it('computes the exact radical when every factor splits, matching a direct factorisation', () => {
    // k = 5: b = 3^32 − 1 = 2^7 · 5 · 17 · 41 · 193 · 21523361
    const r = familyRadical(3, 5);
    expect(r.exact).toBe(true);
    expect(r.rad).toBe(BigInt(3) * TWO * BigInt(5) * BigInt(17) * BigInt(41) * BigInt(193) * BigInt(21523361));
    expect(r.quality).toBeCloseTo(ln(BigInt(3) ** BigInt(32)) / ln(r.rad!), 12);
  });

  it('gives an upper bound on the radical, never below the truth, when factoring stops', () => {
    for (let k = 1; k <= MAX_K; k++) {
      const r = familyRadical(3, k);
      const m = familyMember(3, k);
      expect(Number.isFinite(r.lnRadUpper)).toBe(true);
      expect(r.lnRadUpper).toBeLessThanOrEqual(m.lnRadBound + 1e-9);
      expect(r.quality).toBeGreaterThan(1);
    }
  });

  it('tends to quality 1 from above', () => {
    const qs = [1, 4, 8, 16, 32, 64].map((k) => familyMember(3, k).qualityLowerBound);
    for (let i = 1; i < qs.length; i++) expect(qs[i]).toBeLessThan(qs[i - 1]);
    expect(qs[qs.length - 1] - 1).toBeLessThan(1e-15);
  });

  it('finds the first k beating any constant K', () => {
    expect(firstKBeating(3, 1)).toBe(1);
    expect(firstKBeating(3, 1000)).toBe(11); // 2^12/3 > 1000 ≥ 2^11/3
    expect(firstKBeating(3, Number.NaN)).toBe(1);
    expect(firstKBeating(3, 1e300)).toBeGreaterThan(900);
  });

  it('stays finite at the extremes', () => {
    for (const x of FAMILY_BASES)
      for (const k of [-5, 0, 1, MAX_K, 1000, 1e9, Number.NaN]) {
        const m = familyMember(x, k);
        expect(Number.isFinite(m.qualityLowerBound) || m.k === 0).toBe(true);
        const r = familyRadical(x, k);
        expect(Number.isFinite(r.quality)).toBe(true);
      }
  });

  it('labels the tree factors x − 1 and x^(2^j) + 1 with their powers of 2', () => {
    expect(treeFactor(3, -1).v2).toBe(1);
    expect(treeFactor(3, 0).v2).toBe(2);
    expect(treeFactor(3, 3).factors?.map((f) => f.p)).toEqual([TWO, BigInt(17), BigInt(193)]);
    expect(treeFactor(3, 12).attempted).toBe(false);
    expect(treeFactor(3, 12).digits).toBe(1955);
  });
});
