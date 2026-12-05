import { describe, expect, it } from 'vitest';
import { counterfactual, nearestIncome2022, richest2022 } from '@/lib/economic-growth/compound';
import { seriesPoints } from '@/lib/economic-growth/series';

describe('one percentage point: matching the counterfactual to a country', () => {
  const us = seriesPoints('USA').filter((p) => p.year >= 1870);
  const v0 = us[0].value;
  const v1 = us[us.length - 1].value;

  it('finds a real country for every slider value and never matches the US itself', () => {
    for (let d = -2; d <= 2.001; d += 0.1) {
      const { value } = counterfactual(v0, v1, 2022 - 1870, d / 100);
      expect(Number.isFinite(value)).toBe(true);
      const twin = nearestIncome2022(value);
      expect(twin.code).not.toBe('');
      expect(twin.code).not.toBe('USA');
    }
  });

  it('a few tenths of a point faster is still not beyond the richest country', () => {
    const richest = richest2022();
    expect(richest.value).toBeGreaterThan(v1);
    expect(counterfactual(v0, v1, 152, 0.003).value).toBeLessThan(richest.value);
    expect(counterfactual(v0, v1, 152, 0.02).value).toBeGreaterThan(richest.value);
  });

  it('a point slower lands on a middle-income country, a tenth slower on a rich one', () => {
    expect(counterfactual(v0, v1, 152, -0.01).value).toBeLessThan(v1 / 4);
    expect(counterfactual(v0, v1, 152, -0.001).value).toBeGreaterThan(v1 / 4);
  });
});
