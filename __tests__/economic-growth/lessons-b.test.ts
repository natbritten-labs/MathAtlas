import { describe, expect, it } from 'vitest';
import { researchProductivity } from '@/lib/economic-growth/ideas';
import { allLevelAccounts, growthAccount, periodLabourShare } from '@/lib/economic-growth/accounting';

describe('research productivity (Bloom, Jones, Van Reenen and Webb 2020)', () => {
  it('falls 18-fold for Moore’s law, about 6.7% a year over 1971–2014', () => {
    const r = researchProductivity(18, 43, 0.35, 0.35);
    expect(r.factor).toBeCloseTo(18, 9);
    expect(r.annual).toBeCloseTo(Math.log(18) / 43, 9);
    expect(r.impliedPhi).toBeGreaterThan(0.7);
    expect(r.impliedPhi).toBeLessThan(0.9);
  });

  it('is unchanged when effort and output keep pace, and finite at the slider extremes', () => {
    expect(researchProductivity(1, 10, 0.02, 0.02).factor).toBe(1);
    expect(researchProductivity(1, 10, 0.02, 0.02).impliedPhi).toBe(1);
    for (const m of [1, 50]) for (const y of [5, 100]) for (const g of [0.005, 0.5]) {
      const r = researchProductivity(m, y, g, 0.5 - g + 0.005);
      expect(Number.isFinite(r.factor) && Number.isFinite(r.annual) && Number.isFinite(r.impliedPhi)).toBe(true);
    }
  });
});

describe('accounting helpers', () => {
  it('reports the labour share used for α', () => {
    const s = periodLabourShare('USA', 1960, 2019)!;
    expect(s).toBeGreaterThan(0.5);
    expect(1 - s).toBeCloseTo(growthAccount('USA', 1960, 2019)!.alpha, 12);
  });

  it('lists level accounts that multiply out exactly', () => {
    const rows = allLevelAccounts(2019, 0.4);
    expect(rows.length).toBeGreaterThan(100);
    for (const r of rows) expect(r.capitalTerm * r.humanTerm * r.tfpTerm).toBeCloseTo(r.output, 9);
  });

  it('keeps every α on the slider finite for the featured countries', () => {
    for (const c of ['USA', 'GBR', 'JPN', 'KOR']) for (const a of [0.1, 0.7]) {
      const g = growthAccount(c, 1960, 2019, a);
      expect(g, c).not.toBeNull();
      expect(Number.isFinite(g!.tfp)).toBe(true);
    }
  });
});
