import { describe, expect, it } from 'vitest';
import {
  advanceCatalanSearch,
  checkCatalan,
  createCatalanSearch,
  FERMAT_CATALAN,
  fermatQualityFloor,
  perfectPowerTable,
  powerSum,
  smallestExcludedExponent,
} from '@/lib/abc/fermat';

describe('Fermat and abc', () => {
  it('turns a quality bound into excluded exponents', () => {
    expect(fermatQualityFloor(6)).toBe(2);
    expect(smallestExcludedExponent(2)).toBe(6); // c < rad² rules out n ≥ 6
    expect(smallestExcludedExponent(1.6299)).toBe(5);
    expect(smallestExcludedExponent(1)).toBe(3);
  });

  it('factors xⁿ + yⁿ and measures the triple', () => {
    const s = powerSum(BigInt(2), BigInt(3), 5); // 32 + 243 = 275 = 5²·11
    expect(s.c).toBe(BigInt(275));
    expect(s.rad).toBe(BigInt(2 * 3 * 5 * 11));
    expect(s.power).toBeNull();
    const t = powerSum(BigInt(3), BigInt(4), 2); // 9 + 16 = 25
    expect(t.power).toEqual({ base: BigInt(5), exponent: 2 });
    expect(t.quality).toBeCloseTo(Math.log(25) / Math.log(30), 12);
  });

  it('stays finite for large inputs, reporting an unsplit cofactor rather than hanging', () => {
    const s = powerSum(BigInt(97), BigInt(89), 15, 2000);
    expect(s.c > BigInt(0)).toBe(true);
    if (!s.complete) expect(s.quality).toBeNull();
  });
});

describe('the ten known Fermat–Catalan solutions', () => {
  it('are all true identities in coprime numbers with 1/p + 1/q + 1/r < 1', () => {
    expect(FERMAT_CATALAN).toHaveLength(10);
    for (const s of FERMAT_CATALAN) {
      const c = checkCatalan(s);
      expect(c.holds, `${s.x}^${s.p} + ${s.y}^${s.q}`).toBe(true);
      expect(c.coprime).toBe(true);
      expect(c.exponentSum).toBeLessThan(1);
      expect(c.quality).toBeGreaterThanOrEqual(1 / c.exponentSum - 1e-12); // rad(xyz) ≤ (z^r)^(1/p+1/q+1/r)
      expect(c.quality).toBeGreaterThan(42 / 41 - 1e-12);
    }
  });

  it('gives 1 + 8 = 9 quality log 9 / log 6', () => {
    expect(checkCatalan(FERMAT_CATALAN[0]).quality).toBeCloseTo(Math.log(9) / Math.log(6), 12);
  });
});

describe('searching for x^p + y^q = z^r', () => {
  it('lists perfect powers with their largest exponent', () => {
    const t = perfectPowerTable(100).map((p) => `${p.value}=${p.base}^${p.exponent}`);
    expect(t.slice(1)).toEqual(['4=2^2', '8=2^3', '9=3^2', '16=2^4', '25=5^2', '27=3^3', '32=2^5', '36=6^2', '49=7^2', '64=2^6', '81=3^4', '100=10^2']);
  });

  it('rediscovers the five solutions below 10^5', () => {
    const s = createCatalanSearch(100_000);
    while (!s.done) advanceCatalanSearch(s, 5000);
    const found = s.hits.map((h) => `${h.x.value}+${h.y.value}=${h.z.value}`);
    expect(found.sort()).toEqual(['1+8=9', '128+4913=5041', '243+14641=14884', '32+49=81', '169+343=512'].sort());
  });

  it('copes with tiny and absurd limits', () => {
    const s = createCatalanSearch(1);
    advanceCatalanSearch(s);
    expect(s.hits).toEqual([]);
    expect(createCatalanSearch(Number.MAX_SAFE_INTEGER).N).toBeLessThanOrEqual(4e9);
  });
});
