import { describe, expect, it } from 'vitest';
import { R3_BOUNDS, bestR3HausdorffBound } from '@/lib/kakeya/history';

describe('dimension bounds in R³', () => {
  it('is in chronological order with a source for every entry', () => {
    for (let i = 1; i < R3_BOUNDS.length; i++) expect(R3_BOUNDS[i].year).toBeGreaterThanOrEqual(R3_BOUNDS[i - 1].year);
    for (const b of R3_BOUNDS) expect(b.source.length).toBeGreaterThan(10);
  });

  it('recomputes each ℝ³ value from its formula in n', () => {
    for (const b of R3_BOUNDS) if (b.formula) expect(b.formula(3), b.who).toBeCloseTo(b.value, 12);
    const wolff = R3_BOUNDS.find((b) => b.who === 'Wolff')!;
    expect(wolff.formula!(3)).toBe(2.5);
  });

  it('tracks the best Hausdorff bound over time', () => {
    expect(bestR3HausdorffBound(1990).value).toBe(2);
    expect(bestR3HausdorffBound(1996).value).toBe(2.5);
    expect(bestR3HausdorffBound(2019)).toEqual({ value: 2.5, plusEpsilon: true });
    // The 2022 result covers sticky sets only, so the general bound stays put until 2025.
    expect(bestR3HausdorffBound(2023)).toEqual({ value: 2.5, plusEpsilon: true });
    expect(bestR3HausdorffBound(2025).value).toBe(3);
  });
});
