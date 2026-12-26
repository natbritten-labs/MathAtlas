import { describe, expect, it } from 'vitest';
import { correlation, headPatterns, rankCorrelation } from '@/lib/language-models/heads';

function pattern(T: number, f: (t: number, s: number) => number): number[] {
  const a: number[] = [];
  for (let t = 0; t < T; t++) for (let s = 0; s < T; s++) a.push(s <= t ? f(t, s) : 0);
  return a;
}

describe('attention patterns', () => {
  it('names previous-token, first-token, self and spread-out heads', () => {
    const T = 8;
    const heads = [
      pattern(T, (t, s) => (t === 0 ? 1 : s === t - 1 ? 1 : 0)),
      pattern(T, (t, s) => (s === 0 ? 1 : 0)),
      pattern(T, (t, s) => (s === t ? 1 : 0)),
      pattern(T, (t) => 1 / (t + 1)),
    ].flat();
    const out = headPatterns(heads, 1, 4, T);
    expect(out.map((h) => h.kind)).toEqual(['previous', 'first', 'self', 'broad']);
    expect(out[0].previous).toBeCloseTo(1, 12);
    expect(out[3].spread).toBeCloseTo(1, 12);
  });

  it('computes correlations, including on ranks', () => {
    expect(correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 12);
    expect(correlation([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1, 12);
    expect(correlation([1, 1, 1], [1, 2, 3])).toBe(0);
    expect(rankCorrelation([1, 10, 100, 1000], [1, 2, 3, 4])).toBeCloseTo(1, 12);
    expect(rankCorrelation([1, 2, 2, 3], [1, 2, 2, 3])).toBeCloseTo(1, 12);
  });
});
