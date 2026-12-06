import { describe, expect, it } from 'vitest';
import { factorShareOfVariance, growthAccount, growthStory } from '@/lib/economic-growth/accounting';
import { pwtCodes, type PwtYear } from '@/lib/economic-growth/pwt';
import { balancedGrowth, researchChartRange, researchProductivity, simulateIdeas } from '@/lib/economic-growth/ideas';
import { PRESETS, costRatioRange, machineCostRatio, overtakeYear } from '@/lib/economic-growth/industrial';
import { DEFAULT_REPLACEMENT, eliteValueRange, eliteValues } from '@/lib/economic-growth/institutions';
import { rollingGrowth, seriesPoints, valueAt } from '@/lib/economic-growth/series';

describe('growth-accounting callout', () => {
  it('only says inputs grew in a decline when capital and schooling contributed positively and the residual is negative', () => {
    const starts: PwtYear[] = [1960, 1970, 1980, 1990, 2000, 2010];
    const ends: PwtYear[] = [1970, 1980, 1990, 2000, 2010, 2019, 2023];
    let declines = 0;
    let other = 0;
    for (const c of pwtCodes()) for (const a of starts) for (const b of ends) {
      if (b <= a) continue;
      const g = growthAccount(c, a, b);
      if (!g || g.output > 0) continue;
      declines++;
      const story = growthStory(g);
      if (story === 'decline-residual') {
        expect(g.tfp).toBeLessThan(0);
        expect(g.fromCapital).toBeGreaterThanOrEqual(0);
        expect(g.fromHuman).toBeGreaterThanOrEqual(0);
      } else {
        expect(story).toBe('decline');
        other++;
      }
    }
    // the old callout claimed "capital and schooling still grew" for all of these
    expect(declines).toBeGreaterThan(100);
    expect(other).toBeGreaterThan(50);
  });

  it('Caselli’s success measure passes one half at the top of the α slider, so the callout cannot always say “only”', () => {
    expect(factorShareOfVariance(2019, 1 / 3).success).toBeLessThan(0.5);
    expect(factorShareOfVariance(2019, 0.6).success).toBeGreaterThan(0.5);
  });

  it('TFP’s share of US growth stays short of seven-eighths across the α slider once schooling is subtracted', () => {
    for (let a = 0.1; a <= 0.7001; a += 0.05) {
      const g = growthAccount('USA', 1960, 2019, a)!;
      expect(g.tfp / g.output).toBeLessThan(0.8);
    }
  });
});

describe('ideas demos', () => {
  it('Romer’s φ = 1 at the default settings does not explode, and has no finite balanced growth rate', () => {
    const p = { theta: 0.02 / 0.05, lambda: 1, phi: 1, n: 0.005, researchShare: 0.05, L0: 1 };
    expect(simulateIdeas(p, 300).explodedAt).toBeNull();
    expect(balancedGrowth(p)).toBe(Infinity);
  });

  it('keeps every line of the research-productivity chart inside the axis range', () => {
    for (const m of [1, 18, 50]) for (const g0 of [0.005, 0.35, 0.5]) for (const g1 of [0.005, 0.35, 0.5]) {
      const [lo, hi] = researchChartRange(m, g0, g1);
      const r = researchProductivity(m, 10, g0, g1);
      for (const end of [1, m, g1 / g0, 1 / r.factor]) {
        expect(end).toBeGreaterThanOrEqual(lo);
        expect(end).toBeLessThanOrEqual(hi);
      }
    }
  });
});

describe('industrial revolution demos', () => {
  it('keeps extreme custom prices on the cost-ratio chart', () => {
    const extremes = [
      { wage: 0.1, capital: 1.5, energy: 1.5 },
      { wage: 0.1, capital: 0.2, energy: 1.5 },
      { wage: 1.5, capital: 0.2, energy: 0.05 },
    ];
    for (const learning of [0, 0.05]) {
      const all = [...PRESETS.map((p) => p.prices), ...extremes];
      const [lo, hi] = costRatioRange(all, learning, 130);
      for (const p of all) for (let t = 0; t <= 130; t += 2) {
        const r = machineCostRatio(p, learning, t);
        expect(r).toBeGreaterThanOrEqual(lo);
        expect(r).toBeLessThanOrEqual(hi);
      }
    }
    const [lo, hi] = costRatioRange(PRESETS.map((p) => p.prices), 0.02, 130);
    expect(lo).toBeLessThanOrEqual(0.2);
    expect(lo).toBeGreaterThan(0.15);
    expect(hi).toBe(4);
  });

  it('finds Britain passing the Netherlands only after 1750, so the late callout cannot assume Britain leads', () => {
    const s = (c: string) => seriesPoints(c).filter((p) => p.year >= 1300 && p.year <= 1913);
    const at = (c: string) => (y: number) => valueAt(s(c), y);
    const nl = overtakeYear(at('GBR'), at('NLD'))!;
    expect(nl).toBeGreaterThan(1800);
    expect(nl).toBeLessThan(1830);
    expect(overtakeYear(at('GBR'), at('ITA'))).toBeLessThan(1750);
  });

  it('short rolling windows dip below the old −1.5% floor of the British chart', () => {
    const r = rollingGrowth(seriesPoints('GBR').filter((p) => p.year >= 1250), 10, 5);
    expect(Math.min(...r.map((p) => p.value))).toBeLessThan(-0.015);
    expect(r.every((p) => Number.isFinite(p.value))).toBe(true);
  });
});

describe('institutions demos', () => {
  it('has no North Korean estimate for 1944, so the pre-division callout must not claim similar incomes', () => {
    const north = seriesPoints('PRK');
    expect(north.find((p) => p.year === 1944)).toBeUndefined();
    expect(north.find((p) => p.year === 1943)).toBeDefined();
  });

  it('reports the full range of elite values, below the old 0.8 floor when rents are zero', () => {
    const p = { ...DEFAULT_REPLACEMENT, rent: 0 };
    const [lo, hi] = eliteValueRange(p);
    expect(lo).toBeCloseTo(p.share, 9);
    expect(lo).toBeLessThan(0.8);
    for (let i = 0; i <= 20; i++) {
      const v = eliteValues(p, i / 20);
      expect(Math.min(v.block, v.innovate)).toBeGreaterThanOrEqual(lo - 1e-12);
      expect(Math.max(v.block, v.innovate)).toBeLessThanOrEqual(hi + 1e-12);
    }
  });
});
