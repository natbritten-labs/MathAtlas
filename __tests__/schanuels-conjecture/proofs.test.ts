import { describe, expect, it } from 'vitest';
import { factorial, factorialTimesE, pade, padeErrors, PRIMES, squeeze } from '@/lib/schanuel/hermite';
import { cantorList, combinePolynomials } from '@/lib/schanuel/sums';
import { trawl } from '@/lib/schanuel/coincidences';
import { normalise, isAlgebraic } from '@/lib/schanuel/tower';
import { readNumber } from '@/lib/schanuel/evaluate';

describe('Hermite, step by step', () => {
  it('balances S·J against a whole number and a leftover inside its bound', () => {
    for (const a of [[-3, 1], [2, -5, 1], [-1, 4, 0, -2], [7, 0, 0, 0, -9], [1, 1, 1, 1, 1, 1]]) {
      const S = a.reduce((s, c, k) => s + c * Math.E ** k, 0);
      for (const p of [2, 3, 5, 7, 13]) {
        const r = squeeze(a, p);
        expect(Math.abs(r.leftover)).toBeLessThanOrEqual(r.bound);
        expect(Number(r.whole) / Number(r.factor) + r.leftover / Number(r.factor)).toBeCloseTo(S, 6);
        if (p > Math.abs(a[0]) && p > a.length - 1) expect(r.rest).not.toBe(0);
      }
    }
  });
  it('decides every choice the demo allows by its largest prime', () => {
    for (const a of [[9, 9, 9, 9, 9, 9], [1, -9, 9, -9, 9, -9], [-1, 0, 0, 0, 0, 1]]) expect(squeeze(a, 73).decided).toBe(true);
    expect(PRIMES.every((p) => p === 2 || p % 2)).toBe(true);
  }, 20_000);
  it('knows q! times e', () => {
    expect(factorialTimesE(4).whole).toBe(65n);
    for (let q = 1; q < 14; q++) {
      const { whole, leftover } = factorialTimesE(q);
      expect((Number(whole) + leftover) / Number(factorial(q))).toBeCloseTo(Math.E, 13);
      expect(leftover).toBeGreaterThan(1 / (q + 1));
      expect(leftover).toBeLessThan(1 / q);
    }
  });
  it('finds the classic fractions for e', () => {
    const at = (n: number, x: bigint) => pade(n).reduceRight((s, c) => s * x + c, 0n);
    expect([1, 2, 3, 4].map((n) => `${at(n, 1n)}/${at(n, -1n)}`)).toEqual(['3/1', '19/7', '193/71', '2721/1001']);
    const e = padeErrors(3, 100);
    expect(10 ** e.pade).toBeCloseTo(Math.abs(193 / 71 - Math.E), 8);
    expect(e.pade).toBeLessThan(e.taylor);
  });
});

describe('algebraic numbers', () => {
  it('adds and multiplies roots exactly', () => {
    expect(combinePolynomials([-2n, 0n, 1n], [-3n, 0n, 1n], '+')).toEqual([1n, 0n, -10n, 0n, 1n]);
    expect(combinePolynomials([-2n, 0n, 1n], [-2n, 0n, 0n, 1n], '×')).toEqual([-32n, 0n, 0n, 0n, 0n, 0n, 1n]);
  });
  it('lists different numbers, each a root of its polynomial', () => {
    const l = cantorList(40);
    expect(l).toHaveLength(40);
    expect(new Set(l.map((e) => e.value.toFixed(9))).size).toBe(40);
    for (const { value, poly } of l) expect(Math.abs(poly.reduceRight((s, c) => s * value + c, 0))).toBeLessThan(1e-10);
    expect(l[0].value).toBeCloseTo(0.5, 12);
  });
});

describe('near misses', () => {
  it('never lists an exact hit, by the exact arithmetic', () => {
    const t = trawl(3);
    expect(t.closest[0].source).toBe('e^pi-pi');
    for (const c of t.closest) expect(isAlgebraic(normalise(readNumber(c.source))), c.source).toBe(false);
  });
});
