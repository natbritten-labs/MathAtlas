import { describe, expect, it } from 'vitest';
import {
  collatzStep,
  flightOf,
  log10Big,
  logBig,
  orbit,
  shortcutStep,
  stoppingTime,
  totalStoppingTime,
  totalStoppingTimes,
} from '@/lib/collatz/core';
import { groupDigits, parseInteger, parseStart, shortNumber } from '@/lib/collatz/input';

// OEIS A006577, number of 3x + 1 steps to reach 1, n = 1..72 (CC BY-SA 4.0, retrieved December 2026).
const A006577 = [
  0, 1, 7, 2, 5, 8, 16, 3, 19, 6, 14, 9, 9, 17, 17, 4, 12, 20, 20, 7, 7, 15, 15, 10, 23, 10, 111, 18, 18, 18, 106, 5, 26, 13, 13, 21, 21, 21, 34, 8,
  109, 8, 29, 16, 16, 16, 104, 11, 24, 24, 24, 11, 11, 112, 112, 19, 32, 19, 32, 19, 19, 107, 107, 6, 27, 27, 27, 14, 14, 14, 102, 22,
];

describe('the Collatz map', () => {
  it('halves evens and sends odds to 3n + 1, for any integer', () => {
    expect(collatzStep(BigInt(6))).toBe(BigInt(3));
    expect(collatzStep(BigInt(7))).toBe(BigInt(22));
    expect(collatzStep(BigInt(-5))).toBe(BigInt(-14));
    expect(collatzStep(BigInt(0))).toBe(BigInt(0));
    expect(shortcutStep(BigInt(7))).toBe(BigInt(11));
    expect(shortcutStep(BigInt(-1))).toBe(BigInt(-1));
    expect(shortcutStep(BigInt(-5))).toBe(BigInt(-7));
  });

  it('matches OEIS A006577 for n = 1..72', () => {
    expect(A006577.map((_, i) => totalStoppingTime(BigInt(i + 1)))).toEqual(A006577);
    expect(A006577.map((_, i) => flightOf(i + 1).steps)).toEqual(A006577);
    expect(Array.from(totalStoppingTimes(72)).slice(1)).toEqual(A006577);
  });

  it('flies 27 for 111 steps up to 9232, as in OEIS A008884', () => {
    const o = orbit(BigInt(27));
    expect(o.steps).toBe(111);
    expect(o.peak).toBe(BigInt(9232));
    expect(o.peakStep).toBe(77);
    expect(o.oddSteps).toBe(41);
    expect(o.values.slice(0, 5).map(Number)).toEqual([27, 82, 41, 124, 62]);
    expect(o.stoppingTime).toBe(96);
    expect(stoppingTime(BigInt(27))).toBe(96);
    expect(flightOf(27)).toEqual({ steps: 111, peak: 9232 });
    const t = orbit(BigInt(27), { shortcut: true });
    expect(t.steps).toBe(111 - 41);
  });

  it('caps long orbits and rejects non-positive starts', () => {
    const o = orbit(BigInt(27), { maxSteps: 10 });
    expect(o.reachedOne).toBe(false);
    expect(o.values).toHaveLength(11);
    expect(totalStoppingTime(BigInt(27), 50)).toBeNull();
    expect(() => orbit(BigInt(0))).toThrow();
    expect(() => flightOf(0)).toThrow();
  });

  it('handles huge starts exactly', () => {
    const n = BigInt(2) ** BigInt(1000);
    expect(totalStoppingTime(n)).toBe(1000);
    const m = BigInt('9'.repeat(300));
    expect(orbit(m).reachedOne).toBe(true);
    // 2⁵³ − 1 overflows Number arithmetic at its first odd step; flightOf must finish in BigInt.
    const big = Number.MAX_SAFE_INTEGER;
    expect(flightOf(big).steps).toBe(totalStoppingTime(BigInt(big)));
  });

  it('agrees between the memoised table and direct counting', () => {
    const t = totalStoppingTimes(20000);
    for (const n of [1, 2, 97, 871, 6171, 10971, 13255, 17647]) expect(t[n]).toBe(flightOf(n).steps);
    expect(t[871]).toBe(178);
  });

  it('takes logarithms of huge numbers', () => {
    expect(logBig(BigInt(1000))).toBeCloseTo(Math.log(1000), 12);
    expect(log10Big(BigInt(10) ** BigInt(400))).toBeCloseTo(400, 9);
  });
});

describe('reading numbers', () => {
  it('accepts digits, separators and powers', () => {
    expect(parseStart('1,000,000')).toEqual({ ok: true, value: BigInt(1000000) });
    expect(parseStart('2^10')).toEqual({ ok: true, value: BigInt(1024) });
    expect(parseStart('2**10 - 1')).toEqual({ ok: true, value: BigInt(1023) });
    expect(parseInteger('−17')).toEqual({ ok: true, value: BigInt(-17) });
  });

  it('rejects the rest with a message', () => {
    for (const text of ['', ' ', '0', '-1', 'abc', '1/0', '3.5', '√2', '()', '9'.repeat(301), '2^5000']) {
      expect(parseStart(text).ok, text).toBe(false);
    }
    expect(parseInteger('5', { max: 4 }).ok).toBe(false);
  });

  it('prints large numbers compactly', () => {
    expect(groupDigits(BigInt(9232))).toBe('9,232');
    expect(groupDigits(-1234567)).toBe('−1,234,567');
    expect(shortNumber(BigInt('9'.repeat(50)))).toBe('999999…9999 (50 digits)');
  });
});
