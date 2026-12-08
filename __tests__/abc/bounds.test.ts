import { describe, expect, it } from 'vitest';
import {
  createSUnitSearch,
  findSUnitSolutions,
  logLogBound,
  logLogConjecture,
  lowerBoundShape,
  MAX_SMOOTH,
  S_CHOICES,
  smoothNumbers,
} from '@/lib/abc/bounds';
import { factorNumber } from '@/lib/abc/factor';

describe('proved bounds', () => {
  it('orders the three upper bounds as published, for large radicals', () => {
    const L = 100;
    expect(logLogBound('SY2001', L)).toBeLessThan(logLogBound('SY1991', L));
    expect(logLogBound('SY1991', L)).toBeLessThan(logLogBound('ST1986', L));
    expect(logLogConjecture(L, 0.1)).toBeLessThan(logLogBound('SY2001', L));
  });

  it('returns NaN rather than nonsense outside the domain', () => {
    expect(logLogBound('SY2001', 0)).toBeNaN();
    expect(lowerBoundShape(1)).toBeNaN();
    expect(lowerBoundShape(100)).toBeCloseTo(10 / Math.log(100), 12);
  });
});

describe('S-unit equations', () => {
  it('finds the three solutions for S = {2, 3} (Levi ben Gershon, 1343)', () => {
    const sols = findSUnitSolutions([2, 3], 1e12).map((s) => `${s.a}+${s.b}=${s.c}`);
    expect(sols.sort()).toEqual(['1+2=3', '1+3=4', '1+8=9']);
  });

  it('finds only solutions made of primes in S, coprime, and the same set for a bigger cap', () => {
    const S = [2, 3, 5, 7];
    const small = findSUnitSolutions(S, 1e8);
    const big = findSUnitSolutions(S, 1e12);
    expect(big.map((s) => s.c)).toEqual(small.map((s) => s.c));
    for (const { a, b, c } of big) {
      expect(a + b).toBe(c);
      for (const n of [a, b, c]) for (const [p] of factorNumber(n)) expect(S).toContain(p);
    }
    expect(big.some((s) => s.a === 1 && s.b === 4374 && s.c === 4375)).toBe(true);
    expect(big.some((s) => s.a === 2 && s.b === 2401 && s.c === 2403)).toBe(false); // 2403 = 3^3 · 89
  });

  it('keeps the list of smooth numbers complete up to its last element', () => {
    const L = smoothNumbers(S_CHOICES[4], 1e15);
    expect(L.length).toBeLessThanOrEqual(MAX_SMOOTH);
    const last = L[L.length - 1];
    let count = 0;
    for (let n = 1; n <= Math.min(last, 200_000); n++) if (factorNumber(n).every(([p]) => S_CHOICES[4].includes(p))) count++;
    expect(L.filter((x) => x <= 200_000).length).toBe(count);
    expect(createSUnitSearch([2, 3], Number.NaN).smooth).toEqual([1]);
  });
});
