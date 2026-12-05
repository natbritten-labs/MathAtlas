import { describe, expect, it } from 'vitest';
import { DEFAULT_IDEAS, balancedGrowth, costLadder, inventionsMade, replicate, simulateIdeas, surplusPerPerson } from '@/lib/economic-growth/ideas';
import { expectedGrowth, simulateLadder } from '@/lib/economic-growth/schumpeter';
import { MACHINE, PRESETS, adoptionYear, improvedMachine, saving } from '@/lib/economic-growth/industrial';
import { rectangleContinent, spreadTimes, timeToCover } from '@/lib/economic-growth/geography';
import { DEFAULT_QQ, DEFAULT_TRANSITION, fertilityElasticity, fertilitySnapshot, quantityQuality, simulateTransition } from '@/lib/economic-growth/demography';
import { DEFAULT_AUTOMATION, DICE_A2, climatePath, simulateAutomation, trendFit } from '@/lib/economic-growth/future';
import { seriesPoints } from '@/lib/economic-growth/series';

describe('ideas', () => {
  it('reaches Jones’s balanced growth rate λn / (1 − φ)', () => {
    const p = { ...DEFAULT_IDEAS, phi: 0.5, n: 0.01 };
    const run = simulateIdeas(p, 1500);
    expect(run.explodedAt).toBeNull();
    expect(run.rows.at(-1)!.growth).toBeCloseTo(balancedGrowth(p), 3);
  });

  it('explodes in finite time when φ > 1, and with Romer’s φ = 1 growth tracks population', () => {
    expect(simulateIdeas({ ...DEFAULT_IDEAS, phi: 1.2 }, 2000).explodedAt).not.toBeNull();
    const romer = simulateIdeas({ ...DEFAULT_IDEAS, phi: 1, n: 0 }, 100);
    expect(romer.rows.at(-1)!.growth).toBeCloseTo(DEFAULT_IDEAS.theta * DEFAULT_IDEAS.researchShare * DEFAULT_IDEAS.L0, 9);
    expect(balancedGrowth({ ...DEFAULT_IDEAS, phi: 1 })).toBe(Infinity);
  });

  it('stays finite at slider extremes', () => {
    for (const phi of [-1, 0.95, 1.3]) for (const n of [0, 0.03]) for (const researchShare of [0.001, 0.2]) {
      const run = simulateIdeas({ ...DEFAULT_IDEAS, phi, n, researchShare }, 300);
      for (const r of run.rows) expect(Number.isFinite(r.logA)).toBe(true);
    }
  });

  it('gives increasing returns once ideas are counted', () => {
    expect(replicate(2, 0.5, false)).toBe(2);
    expect(replicate(2, 0.5, true)).toBeCloseTo(2 ** 1.5, 12);
  });

  it('makes more inventions worthwhile in bigger markets', () => {
    const costs = costLadder(50, 1, 1000);
    expect(inventionsMade(10, 0.2, costs)).toBeLessThan(inventionsMade(1000, 0.2, costs));
    expect(inventionsMade(1e9, 0.2, costs)).toBe(50);
    expect(surplusPerPerson(10, 0.2, true)).toBeGreaterThan(surplusPerPerson(10, 0.2, false));
  });
});

describe('creative destruction', () => {
  it('grows on average at μ ln γ', () => {
    const run = simulateLadder({ sectors: 400, rate: 0.1, step: 1.2, years: 200, seed: 3 });
    const growth = run.mean.at(-1)! / 200;
    const expected = (1 - Math.exp(-0.1)) * Math.log(1.2);
    expect(growth).toBeCloseTo(expected, 2);
    expect(expectedGrowth(0.1, 1.2)).toBeCloseTo(0.1 * Math.log(1.2), 12);
  });
});

describe('the Industrial Revolution', () => {
  it('pays in Britain first and India last', () => {
    const [britain, france, india] = PRESETS;
    expect(saving(britain.prices)).toBeGreaterThan(0);
    expect(saving(france.prices)).toBeLessThan(0);
    expect(saving(india.prices)).toBeLessThan(0);
    const yb = adoptionYear(britain.prices, 0.02, 1770, 300)!;
    const yf = adoptionYear(france.prices, 0.02, 1770, 300)!;
    const yi = adoptionYear(india.prices, 0.02, 1770, 300)!;
    expect(yb).toBeLessThan(yf);
    expect(yf).toBeLessThan(yi);
    expect(adoptionYear(india.prices, 0, 1770, 300)).toBeNull();
    expect(improvedMachine(MACHINE, 0, 50)).toEqual(MACHINE);
  });
});

describe('Diamond’s axes', () => {
  it('spreads faster along an east–west continent than a north–south one of the same area', () => {
    const ew = rectangleContinent(40, 10, 35, 3);
    const ns = rectangleContinent(10, 40, 0, 3);
    const tEW = timeToCover(spreadTimes(ew, [5, 20], 1), 0.9);
    const tNS = timeToCover(spreadTimes(ns, [20, 5], 1), 0.9);
    expect(tEW).toBeLessThan(tNS);
    // with no penalty for latitude the two shapes take the same time
    expect(timeToCover(spreadTimes(ew, [5, 20], 0), 1)).toBe(timeToCover(spreadTimes(ns, [20, 5], 0), 1));
  });
});

describe('demography', () => {
  it('produces the population boom of a transition', () => {
    const rows = simulateTransition(DEFAULT_TRANSITION, 1750, 2100);
    const gap = rows.map((r) => r.births - r.deaths);
    expect(Math.max(...gap)).toBeGreaterThan(15);
    expect(rows.at(-1)!.pop).toBeGreaterThan(5);
  });

  it('trades quantity for quality as returns to education rise', () => {
    const low = quantityQuality({ ...DEFAULT_QQ, eta: 0.1 });
    const high = quantityQuality({ ...DEFAULT_QQ, eta: 0.6 });
    expect(low.education).toBe(0);
    expect(high.education).toBeGreaterThan(0);
    expect(high.children).toBeLessThan(low.children);
    // below the subsistence threshold, fertility rises with income
    expect(quantityQuality({ ...DEFAULT_QQ, wage: 1.5 }).children).toBeLessThan(quantityQuality({ ...DEFAULT_QQ, wage: 2 }).children);
    expect(Number.isFinite(quantityQuality({ ...DEFAULT_QQ, eta: 0.99, wage: 0 }).children)).toBe(true);
  });

  it('finds richer countries have fewer children', () => {
    for (const y of [1990, 2023] as const) expect(fertilityElasticity(fertilitySnapshot(y))!.slope).toBeLessThan(-0.2);
  });
});

describe('the future', () => {
  it('fits US growth near 2% a year since 1870', () => {
    const fit = trendFit(seriesPoints('USA'), 1870, 2022)!;
    expect(fit.rate).toBeGreaterThan(0.015);
    expect(fit.rate).toBeLessThan(0.022);
  });

  it('uses the DICE-2016R damage function: about 2.1% of output at 3 °C', () => {
    expect(1 - 1 / (1 + DICE_A2 * 9)).toBeCloseTo(0.0208, 4);
    const rows = climatePath({ baseGrowth: 0.015, warming: 0, warming2025: 1.3, damage: 'level', growthHit: 0 });
    expect(rows.at(-1)!.withDamage).toBeCloseTo(rows.at(-1)!.noDamage, 12);
    const growth = climatePath({ baseGrowth: 0.015, warming: 3, warming2025: 1.3, damage: 'growth', growthHit: 0.5 });
    const level = climatePath({ baseGrowth: 0.015, warming: 3, warming2025: 1.3, damage: 'level', growthHit: 0.5 });
    expect(growth.at(-1)!.withDamage).toBeLessThan(level.at(-1)!.withDamage);
  });

  it('accelerates when research is automated, and stays semi-endogenous without it', () => {
    const none = simulateAutomation(DEFAULT_AUTOMATION, 200);
    expect(none.explodedAt).toBeNull();
    expect(none.rows.at(-1)!.growth).toBeLessThan(0.01);
    const lots = simulateAutomation({ ...DEFAULT_AUTOMATION, beta: 0.9 }, 200);
    expect(lots.explodedAt).not.toBeNull();
    for (const beta of [0, 0.5, 1]) for (const phi of [-0.5, 0.9]) {
      const run = simulateAutomation({ ...DEFAULT_AUTOMATION, beta, phi }, 200);
      for (const r of run.rows) expect(Number.isFinite(r.logY)).toBe(true);
    }
  });
});
