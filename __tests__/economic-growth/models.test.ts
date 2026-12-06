import { describe, expect, it } from 'vitest';
import { catchUpYears, compound, counterfactual, doublingTime, ruleOf } from '@/lib/economic-growth/compound';
import {
  DEFAULT_MALTHUS,
  equilibriumIncome,
  equilibriumPopulation,
  equilibriumState,
  movingEquilibriumIncome,
  simulate,
} from '@/lib/economic-growth/malthus';
import {
  DEFAULT_SOLOW,
  convergenceSpeed,
  goldenRuleSaving,
  halfLife,
  mrwRelative,
  simulateSolow,
  steadyStateC,
  steadyStateK,
} from '@/lib/economic-growth/solow';
import { iv, ols, partialOut, correlation } from '@/lib/economic-growth/regression';

describe('compound growth', () => {
  it('doubles in about 70 / rate years', () => {
    expect(doublingTime(0.02)).toBeCloseTo(35.0, 1);
    expect(ruleOf(70, 0.02)).toBe(35);
    expect(doublingTime(0.07)).toBeCloseTo(10.24, 2);
    expect(doublingTime(0)).toBe(Infinity);
    expect(doublingTime(-0.01)).toBe(Infinity);
    expect(compound(100, 0.1, 2)).toBeCloseTo(121, 9);
  });

  it('computes catch-up times', () => {
    expect(catchUpYears(1, 0.05, 2, 0.02)).toBeCloseTo(Math.log(2) / Math.log(1.05 / 1.02), 9);
    expect(catchUpYears(1, 0.02, 2, 0.02)).toBe(Infinity);
    expect(catchUpYears(3, 0, 2, 0.02)).toBe(0);
  });

  it('builds the counterfactual a growth rate apart', () => {
    const { rate, value } = counterfactual(100, 400, 70, 0);
    expect(value).toBeCloseTo(400, 6);
    expect(Math.pow(1 + rate, 70)).toBeCloseTo(4, 9);
    expect(counterfactual(100, 400, 70, -0.01).value).toBeLessThan(400 / 1.9);
  });
});

describe('the Malthusian model', () => {
  it('rests where births equal deaths, whatever the technology', () => {
    const p = DEFAULT_MALTHUS;
    const rows = simulate({ ...p, tech: 1.5 }, { year: 0, tech: 1.5, pop: 1 }, 2000);
    const last = rows.at(-1)!;
    expect(last.income).toBeCloseTo(equilibriumIncome(p), 0);
    expect(last.pop).toBeCloseTo(equilibriumPopulation(p, 1.5), 2);
  });

  it('turns a plague into a temporary rise in income', () => {
    const p = DEFAULT_MALTHUS;
    const rows = simulate(p, equilibriumState(p, 1300), 400, [{ year: 1348, kill: 0.4 }]);
    const before = rows.find((r) => r.year === 1347)!.income;
    const after = rows.find((r) => r.year === 1349)!.income;
    expect(after / before).toBeCloseTo(Math.pow(1 / 0.6, p.landShare), 2);
    expect(rows.at(-1)!.income).toBeCloseTo(before, -1);
  });

  it('makes a deadlier world richer, and earlier marriage poorer', () => {
    const base = equilibriumIncome(DEFAULT_MALTHUS);
    expect(equilibriumIncome({ ...DEFAULT_MALTHUS, deathScale: 1.3 })).toBeGreaterThan(base);
    expect(equilibriumIncome({ ...DEFAULT_MALTHUS, birthScale: 1.3 })).toBeLessThan(base);
  });

  it('turns technological progress into population growth at g / β', () => {
    const p = { ...DEFAULT_MALTHUS, techGrowth: 0.004 };
    const rows = simulate(p, equilibriumState(p, 0), 3000);
    const a = rows[2000];
    const b = rows[3000];
    expect(Math.log(b.pop / a.pop) / 1000).toBeCloseTo(Math.log(1.004) / p.landShare, 3);
    expect(b.income).toBeCloseTo(movingEquilibriumIncome(p), -1);
  });

  it('stays finite at the extremes of every slider', () => {
    for (const landShare of [0.2, 0.6])
      for (const techGrowth of [0, 0.02])
        for (const kill of [0, 0.95]) {
          const p = { ...DEFAULT_MALTHUS, landShare, techGrowth, birthElasticity: 2, deathElasticity: 0.1, deathScale: 2, birthScale: 0.5 };
          const rows = simulate(p, equilibriumState(p, 0), 1000, [{ year: 10, kill, techJump: 3 }]);
          for (const r of rows) {
            expect(Number.isFinite(r.income) && Number.isFinite(r.pop) && r.pop > 0).toBe(true);
          }
        }
  });
});

describe('the Solow model', () => {
  it('converges to k* = (s / (n + g + δ))^(1/(1−α))', () => {
    const rows = simulateSolow(DEFAULT_SOLOW, 0.5, 400);
    expect(rows.at(-1)!.k).toBeCloseTo(steadyStateK(DEFAULT_SOLOW), 4);
    expect(rows.at(-1)!.growth).toBeCloseTo(DEFAULT_SOLOW.g, 5);
  });

  it('maximises steady-state consumption at the golden rule s = α', () => {
    const p = DEFAULT_SOLOW;
    const best = steadyStateC({ ...p, s: goldenRuleSaving(p) });
    for (const s of [0.1, 0.2, 0.3, 0.4, 0.5]) expect(steadyStateC({ ...p, s })).toBeLessThanOrEqual(best + 1e-12);
  });

  it('closes half the gap in ln 2 / λ years', () => {
    const p = DEFAULT_SOLOW;
    const kStar = steadyStateK(p);
    const rows = simulateSolow(p, kStar * 0.9, 200, () => ({}), 0.05);
    const target = Math.log(kStar) + Math.log(0.9) / 2;
    const half = rows.find((r) => Math.log(r.k) >= target)!.t;
    expect(Math.abs(half - halfLife(convergenceSpeed(p)))).toBeLessThan(1);
  });

  it('gives a temporary growth spurt when saving rises', () => {
    const rows = simulateSolow(DEFAULT_SOLOW, steadyStateK(DEFAULT_SOLOW), 300, (t) => (t >= 20 ? { s: 0.35 } : {}));
    const peak = Math.max(...rows.map((r) => r.growth));
    expect(peak).toBeGreaterThan(DEFAULT_SOLOW.g + 0.005);
    expect(rows.at(-1)!.growth).toBeCloseTo(DEFAULT_SOLOW.g, 4);
  });

  it('stays finite at the extremes', () => {
    for (const s of [0.01, 0.6])
      for (const alpha of [0.1, 0.8])
        for (const delta of [0, 0.15])
          for (const n of [-0.01, 0.04]) {
            const p = { ...DEFAULT_SOLOW, s, alpha, delta, n, g: 0 };
            for (const r of simulateSolow(p, 0.01, 300)) expect(Number.isFinite(r.k) && Number.isFinite(r.y)).toBe(true);
          }
  });

  it('predicts relative incomes as Mankiw, Romer and Weil did', () => {
    expect(mrwRelative(1 / 3, 0.2, 0.01, 0.2, 0.01)).toBe(0);
    // doubling the saving rate raises steady-state income by 2^(α/(1−α))
    expect(Math.exp(mrwRelative(1 / 3, 0.4, 0.01, 0.2, 0.01))).toBeCloseTo(Math.SQRT2, 9);
  });
});

describe('least squares', () => {
  it('recovers known coefficients', () => {
    const x1 = Array.from({ length: 50 }, (_, i) => i);
    const x2 = x1.map((v) => Math.sin(v));
    const y = x1.map((v, i) => 2 + 0.5 * v - 3 * x2[i]);
    const fit = ols(y, [x1, x2])!;
    expect(fit.coef[0]).toBeCloseTo(2, 9);
    expect(fit.coef[1]).toBeCloseTo(0.5, 9);
    expect(fit.coef[2]).toBeCloseTo(-3, 9);
    expect(fit.r2).toBeCloseTo(1, 9);
    expect(ols([1, 2], [[1, 2]])).toBeNull();
    expect(ols([1, 2, 3, 4], [[1, 1, 1, 1]])).toBeNull();
  });

  it('gives the full-regression slope from partialled-out residuals', () => {
    const x = [1, 3, 2, 5, 4, 6, 8, 7];
    const z = [2, 1, 4, 3, 6, 5, 7, 9];
    const y = x.map((v, i) => 1 + 2 * v + z[i] + ((i * 7) % 3) - 1);
    const full = ols(y, [x, z])!;
    const p = partialOut(x, y, [z])!;
    expect(ols(p.y, [p.x])!.coef[1]).toBeCloseTo(full.coef[1], 9);
    expect(correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 12);
  });

  it('returns null rather than raw values when the controls are collinear', () => {
    expect(partialOut([1, 2, 3, 4], [2, 1, 4, 3], [[1, 2, 3, 4], [2, 4, 6, 8]])).toBeNull();
  });

  it('matches OLS when the instrument is the regressor itself', () => {
    const x = [1, 2, 3, 4, 5, 6];
    const y = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2];
    expect(iv(y, x, x)!.coef[1]).toBeCloseTo(ols(y, [x])!.coef[1], 9);
  });
});

describe('Mankiw, Romer and Weil on the Penn World Table', () => {
  it('finds a capital share well above one third without schooling, and lower with it', async () => {
    const { mrwSample, fitMrwAlpha } = await import('@/lib/economic-growth/solow');
    const sample = mrwSample(1960, 2019);
    expect(sample.length).toBeGreaterThan(80);
    const plain = fitMrwAlpha(sample, false)!;
    const school = fitMrwAlpha(sample, true)!;
    // MRW (1992) found an implied α of about 0.6 in the textbook model
    expect(plain.alpha).toBeGreaterThan(0.45);
    expect(school.alpha).toBeLessThan(plain.alpha);
    for (const o of sample) expect(Number.isFinite(o.logY) && o.s > 0 && o.n + 0.05 > 0).toBe(true);
  });
});
