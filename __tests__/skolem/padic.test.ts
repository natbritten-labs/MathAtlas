import { describe, expect, it } from 'vitest';
import { backwardScaled, makeRecurrence, negativeZeros, terms } from '@/lib/skolem/recurrence';
import {
  classSeries,
  padicAnalysis,
  padicZeros,
  periodModP,
  periodModQ,
  rationalFromDigits,
  skolemCertificate,
  strassmann,
  termsMod,
} from '@/lib/skolem/padic';
import { exampleById } from '@/lib/skolem/data';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};

describe('periods', () => {
  it('finds the period of the companion matrix mod p', () => {
    // Fibonacci: the Pisano period mod 11 is 10, and Mᵀ ≡ I there too.
    expect(periodModP(rec('fibonacci'), 11)).toBe(10);
    expect(periodModQ(rec('fibonacci'), 10)).toBe(60);
    expect(periodModP(rec('berstel'), 3)).toBe(13);
    // p dividing a_k is refused.
    expect(periodModP(rec('berstel'), 2)).toBeNull();
  });

  it('reduces terms mod m consistently with the exact run', () => {
    const exact = terms(rec('berstel'), 200).values;
    const m = BigInt(3) ** BigInt(20);
    const red = termsMod(rec('berstel'), 200, m);
    expect(red.every((v, i) => ((exact[i] % m) + m) % m === v)).toBe(true);
  });
});

describe('Strassmann’s theorem on Berstel’s sequence', () => {
  it('proves the six zeros are all of them, with p = 3 (classes mod 13)', () => {
    const a = padicAnalysis(rec('berstel'), 3, { searchTo: 400 })!;
    expect(a.T).toBe(13);
    expect(a.certified).toBe(true);
    expect(a.totalBound).toBe(6);
    const c0 = a.classes.find((c) => c.r === 0)!;
    expect(c0.bound).toBe(3);
    expect(c0.zeros).toEqual([0, 13, 52]);
  });

  it('with p = 5 the bounds exceed the zeros: the extra p-adic zeros are not natural numbers', () => {
    const a = padicAnalysis(rec('berstel'), 5, { searchTo: 400 })!;
    expect(a.certified).toBe(false);
    expect(a.totalBound).toBeGreaterThan(6);
  });

  it('reads off p-adic zeros digit by digit and recognises rational ones', () => {
    const b = rec('berstel');
    const T = periodModP(b, 5)!;
    const vals = terms(b, T * 62, 1e6).values;
    const s = classSeries(vals, 5, T, 21, 60);
    expect(strassmann(s).bound).toBe(1);
    const z = padicZeros(s, 16, [0, 1, 4, 6, 13, 52])!;
    expect(z).toHaveLength(1);
    expect(z[0].natural).toBeNull();
    // Digits 3, 2, 2, 2, … in base 5 spell 1/2: the zero sits at n = 21 + 62·½ = 52, a true zero seen from the wrong class.
    expect(rationalFromDigits(z[0].digits, 5)).toEqual({ num: BigInt(1), den: BigInt(2) });
    const s3 = classSeries(terms(b, 13 * 62, 1e6).values, 3, 13, 0, 60);
    const z3 = padicZeros(s3, 12, [0, 1, 4, 6, 13, 52])!;
    expect(z3.map((x) => x.natural)).toEqual([0, 13, 52]);
  });
});

describe('running backwards', () => {
  it('finds the negative zeros, which the p-adic functions see too', () => {
    // Tribonacci with 0, 0, 1 has u(−3) = u(−16) = 0.
    expect(negativeZeros(rec('tribonacci'), 50)).toEqual([-3, -16]);
    // Berstel backwards: V(m) = 4ᵐ·u(−m) stays integral.
    const V = backwardScaled(rec('berstel'), 10)!;
    expect(V[0]).toBe(BigInt(0));
    expect(V.every((v) => typeof v === 'bigint')).toBe(true);
    expect(negativeZeros(rec('interleaved'), 50)).toContain(-1);
  });
});

describe('certificates', () => {
  it('certifies the complete zero sets of several sequences', () => {
    for (const [id, p] of [
      ['fibonacci', 11],
      ['berstel', 3],
      ['tribonacci', 3],
      ['interleaved', 3],
      ['alternating', 3],
      ['order-five-wall', 3],
    ] as const) {
      const c = skolemCertificate(rec(id), p)!;
      expect(c.certified, id).toBe(true);
    }
  });

  it('certifies the order-4 and order-5 examples with more effort', () => {
    const wide = Array.from({ length: 300 }, (_, i) => i + 2);
    const c5 = skolemCertificate(rec('bavencoffe-5'), 3, { maxDepth: 7, moduli: wide.slice(0, 199), maxLeaves: 2000 })!;
    expect(c5.certified).toBe(true);
    expect(c5.zerosFound).toEqual([1, 2, 3, 4, 7, 8, 9, 11, 13, 14, 19, 22, 33, 44]);
    const c4 = skolemCertificate(rec('bavencoffe-4'), 11, { maxDepth: 6, moduli: wide, maxLeaves: 3000, negativeDepth: 3000, maxD: 200000 })!;
    expect(c4.certified).toBe(true);
    expect(c4.zerosFound.filter((n) => n >= 0)).toEqual([1, 2, 3, 6, 7, 9, 11, 18, 27]);
  }, 60_000);

  it('never certifies a class that still holds an unexplained p-adic zero', () => {
    const c = skolemCertificate(rec('berstel'), 5, { maxDepth: 0, moduli: [] })!;
    expect(c.certified).toBe(false);
    expect(c.leaves.some((l) => l.status === 'open' && l.zeros.length === 0)).toBe(true);
  });
});
