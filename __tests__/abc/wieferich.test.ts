import { describe, expect, it } from 'vitest';
import {
  advanceWieferich,
  confirmsNonWieferich,
  createWieferichSearch,
  cyclotomicAt2,
  expectedWieferichCount,
  fermatQuotient,
  isWieferich,
  MAX_WIEFERICH_LIMIT,
  splitMersenne,
} from '@/lib/abc/wieferich';

describe('Wieferich primes', () => {
  it('finds exactly 1093 and 3511 in base 2 below 100,000', () => {
    const s = createWieferichSearch(2, 100_000);
    while (!s.done) advanceWieferich(s, 5000);
    expect(s.found).toEqual([1093, 3511]);
    expect(s.histogram.reduce((a, b) => a + b, 0)).toBe(s.primes.length - 1); // 2 itself is skipped
  });

  it('finds 11 and 1006003 in base 3', () => {
    expect(isWieferich(3, 11)).toBe(true);
    expect(isWieferich(3, 1006003)).toBe(true);
    const s = createWieferichSearch(3, 1_010_000);
    while (!s.done) advanceWieferich(s, 20000);
    expect(s.found).toEqual([11, 1006003]);
  });

  it('computes Fermat quotients', () => {
    expect(fermatQuotient(2, 3)).toBe(1); // (4 − 1)/3 = 1
    expect(fermatQuotient(2, 5)).toBe(3); // (16 − 1)/5 = 3
    expect(fermatQuotient(2, 1093)).toBe(0);
  });

  it('caps the search and survives bad input', () => {
    expect(createWieferichSearch(2, 1e12).limit).toBe(MAX_WIEFERICH_LIMIT);
    const s = createWieferichSearch(Number.NaN, Number.NaN);
    advanceWieferich(s, 10);
    expect(s.done).toBe(true);
    expect(expectedWieferichCount(10, 5)).toBe(0);
    expect(expectedWieferichCount(2, 1e6)).toBeGreaterThan(2);
  });
});

describe('Silverman’s lemma on 2^n − 1', () => {
  it('builds 2^n − 1 from cyclotomic pieces', () => {
    expect(cyclotomicAt2(6)).toBe(BigInt(3));
    expect(cyclotomicAt2(12)).toBe(BigInt(13));
    for (let n = 1; n <= 90; n++) {
      const s = splitMersenne(n);
      expect(s.complete, `n = ${n}`).toBe(true);
      expect(s.squarefreePart * s.powerfulPart).toBe(s.value);
    }
  });

  it('splits 2^6 − 1 = 3²·7 and 2^364 contains 1093²', () => {
    const s = splitMersenne(6);
    expect(s.squarefreePart).toBe(BigInt(7));
    expect(s.powerfulPart).toBe(BigInt(9));
    // ord of 2 mod 1093 is 364, and 1093 is Wieferich, so 1093² | 2^364 − 1.
    const v = BigInt(2) ** BigInt(364) - BigInt(1);
    expect(v % BigInt(1093 * 1093)).toBe(BigInt(0));
  });

  it('confirms that every prime dividing 2^n − 1 exactly once is not a Wieferich prime', () => {
    for (let n = 2; n <= 80; n++) for (const p of splitMersenne(n).exactPrimes) expect(confirmsNonWieferich(p)).toBe(true);
  });
});
