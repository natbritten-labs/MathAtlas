import { describe, expect, it } from 'vitest';
import { misses, unfold, type Unfolded } from '@/lib/number-theory/unfold';
import { convergents } from '@/lib/diophantine/cf';
import { HERD, CATTLE, chakravala, pell } from '@/lib/number-theory/pell';
import { isSquareB } from '@/lib/number-theory/big';

const terms = (s: string, n = 6) => (unfold(s) as Unfolded).terms.slice(0, n).map(Number);

describe('unfolding typed numbers', () => {
  it('knows the classical expansions', () => {
    expect(terms('pi')).toEqual([3, 7, 15, 1, 292, 1]);
    expect(terms('e')).toEqual([2, 1, 2, 1, 1, 4]);
    expect(terms('phi')).toEqual([1, 1, 1, 1, 1, 1]);
    expect(terms('√2')).toEqual([1, 2, 2, 2, 2, 2]);
    expect(terms('415/93')).toEqual([4, 2, 6, 7]);
    expect(terms('3.14159')).toEqual([3, 7, 15, 1, 25, 1]);
    expect(terms('sqrt(49)')).toEqual([7]);
  });
  it('explains what it cannot read', () => {
    for (const s of ['', 'x', '1/0', '1e5', '-3', 'sqrt(-2)', '1/2/3']) expect('error' in unfold(s), s).toBe(true);
  });
  it('shows decimals', () => {
    expect((unfold('pi') as Unfolded).text).toBe('3.14159265358979323846');
    expect((unfold('0.5') as Unfolded).text).toBe('0.5');
    expect((unfold('100') as Unfolded).text).toBe('100');
  });
});

describe('cycles that keep two rhythms in step', () => {
  it('has its records at the convergents', () => {
    for (const rate of [0.24219, Math.log2(1.5), 365.24219 / 29.530589 - 12]) {
      const records = misses(rate, 400).filter((m) => m.record && m.c > 1).map((m) => m.c);
      const digits = BigInt(Math.round(rate * 1e12));
      const t: bigint[] = [];
      for (let [a, b] = [digits, BigInt(1e12)]; b && t.length < 12; [a, b] = [b, a % b]) t.push(a / b);
      const bottoms = convergents(t).map((f) => Number(f.q)).filter((q) => q > 1 && q <= 400);
      expect(records).toEqual(bottoms);
    }
  });
});

describe('Pell and the cattle', () => {
  it('the cyclic method and the continued fraction agree up to 500', () => {
    for (let d = 2; d <= 500; d++) {
      const s = chakravala(BigInt(d));
      const p = pell(BigInt(d));
      if (!s) { expect(p).toBeNull(); continue; }
      const last = s[s.length - 1];
      expect([last.a, last.b, last.k], String(d)).toEqual([p![0], p![1], BigInt(1)]);
    }
  });
  it('the smaller herd meets the square but not the triangle', () => {
    const m = BigInt(CATTLE.squareFree);
    expect(isSquareB(m * BigInt(HERD.whiteBulls + HERD.blackBulls))).toBe(true);
    expect(isSquareB(BigInt(8) * m * BigInt(HERD.dappledBulls + HERD.yellowBulls) + BigInt(1))).toBe(false);
  });
});
