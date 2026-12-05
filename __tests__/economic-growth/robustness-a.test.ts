import { describe, expect, it } from 'vitest';
import { counterfactual, nearestIncome2022, richest2022 } from '@/lib/economic-growth/compound';
import { seriesPoints } from '@/lib/economic-growth/series';
import {
  DEFAULT_MALTHUS,
  equilibriumIncome,
  equilibriumState,
  incomeAt,
  movingEquilibriumIncome,
  PLAGUE_SURVIVORS,
  POPULATION_CAP,
  step,
} from '@/lib/economic-growth/malthus';
import { convergenceSample } from '@/lib/economic-growth/convergence';
import type { PwtYear } from '@/lib/economic-growth/pwt';
import { consumptionFallCause, DEFAULT_SOLOW, goldenRuleSaving } from '@/lib/economic-growth/solow';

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

describe('Malthusian simulation guards', () => {
  it('the plague kills a third, as its button says', () => {
    expect(1 - PLAGUE_SURVIVORS).toBeCloseTo(1 / 3, 12);
  });

  it('reaches the population cap under the fastest progress while every number is still finite', () => {
    const p = { ...DEFAULT_MALTHUS, landShare: 0.2, techGrowth: 0.01 };
    let s = equilibriumState({ ...p, tech: 1 }, 0);
    let years = 0;
    while (s.pop <= POPULATION_CAP && years < 10000) {
      s = step(p, s);
      years++;
    }
    expect(years).toBeLessThan(2000);
    expect(Number.isFinite(s.tech) && Number.isFinite(incomeAt(p, s.tech, s.pop))).toBe(true);
  });

  it('income under fast progress is well above subsistence, so the callout must not call it slight', () => {
    const fast = movingEquilibriumIncome({ ...DEFAULT_MALTHUS, landShare: 0.2, techGrowth: 0.01 });
    const slow = movingEquilibriumIncome({ ...DEFAULT_MALTHUS, techGrowth: 0.001 });
    const base = equilibriumIncome(DEFAULT_MALTHUS);
    expect(fast / base).toBeGreaterThan(1.25);
    expect(slow / base).toBeLessThan(1.25);
  });
});

describe('Solow time paths: why consumption falls', () => {
  it('names the right cause for each slider direction', () => {
    expect(consumptionFallCause(DEFAULT_SOLOW, 0.35, 0.01)).toBeNull();
    expect(consumptionFallCause(DEFAULT_SOLOW, 0.6, 0.01)).toBe('oversaving');
    expect(consumptionFallCause(DEFAULT_SOLOW, 0.1, 0.01)).toBe('undersaving');
    expect(consumptionFallCause(DEFAULT_SOLOW, 0.25, 0.03)).toBe('population');
    expect(consumptionFallCause(DEFAULT_SOLOW, 0.25, -0.01)).toBeNull();
  });

  it('never blames saving past the golden rule when saving fell', () => {
    for (let s = 0.05; s <= 0.6; s += 0.01) for (let n = -0.01; n <= 0.04; n += 0.005) {
      const cause = consumptionFallCause(DEFAULT_SOLOW, s, n);
      if (cause === 'oversaving') expect(s).toBeGreaterThan(goldenRuleSaving(DEFAULT_SOLOW));
      if (cause === 'undersaving') expect(s).toBeLessThan(DEFAULT_SOLOW.s);
    }
  });
});

describe('world convergence scatter range', () => {
  it('has starting incomes beyond the $400–$150,000 axis, which the chart pins to its edges', () => {
    const outside = (['1960', '1980', '2000'] as const).flatMap((y) =>
      convergenceSample(Number(y) as PwtYear, 2019).filter((o) => Math.exp(o.logY0) > 150000 || Math.exp(o.logY0) < 400),
    );
    expect(outside.length).toBeGreaterThan(0);
    for (const o of outside) expect(Number.isFinite(o.logY0) && Number.isFinite(o.growth)).toBe(true);
  });
});
