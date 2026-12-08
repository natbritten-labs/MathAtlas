import { describe, expect, it } from 'vitest';
import { CBRT2_MEASURES, cbrt2SearchRange, cbrt2SolutionsUpTo, startCertifiedSearch, stepCertifiedSearch } from '@/lib/diophantine/thue';

describe('the sieved search for x³ − 2y³ = m', () => {
  it('finds exactly what the exact search finds', () => {
    for (const m of [-2000, -1999, -10, -6, -1, 1, 2, 3, 5, 6, 11, 17, 250, 1000, 1999, 2000]) {
      expect(cbrt2SearchRange(m, 0, 3000)).toEqual(cbrt2SolutionsUpTo(m, 0, 3000));
    }
  });

  it('keeps the known solutions of x³ − 2y³ = 1 and −1', () => {
    expect(cbrt2SearchRange(-1, 0, 100)).toEqual([
      [-1, 0],
      [1, 1],
    ]);
    expect(cbrt2SearchRange(1, 0, 100)).toEqual([[1, 0]]);
  });

  it('completes the largest certified search quickly', () => {
    const s = startCertifiedSearch(2000, CBRT2_MEASURES[CBRT2_MEASURES.length - 1]);
    const t = performance.now();
    while (stepCertifiedSearch(s, 20_000));
    expect(performance.now() - t).toBeLessThan(5000);
    expect(s.solutions).toEqual([[0, -10]]);
  });
});
