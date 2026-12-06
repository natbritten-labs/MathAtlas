import { describe, expect, it } from 'vitest';
import { ADAS_BASE, adjustmentPath, shortRun, longRun, type PolicyResponse } from '@/lib/macroeconomics/adas';
import { barroGordonOutcomes, sacrificeRatio } from '@/lib/macroeconomics/credibility';
import { debtDeflation, fromPeak, summarise, CRISES, type CrisisId, type CrisisMeasure } from '@/lib/macroeconomics/crises';
import { debtPath, stabilisingPrimary, steadyDebt } from '@/lib/macroeconomics/debt';
import { crowdingOut, multiplierRounds, simulateStabilisers, stimulusEffect } from '@/lib/macroeconomics/fiscal';
import { caganPath, doublingDays, quantityWindow, quantityYears, steadySeigniorage, velocityVsRate } from '@/lib/macroeconomics/inflation';
import { carryTrade, trinity, type Regime } from '@/lib/macroeconomics/open';
import { acceleratorPath, fitAugmented, phillipsPoints } from '@/lib/macroeconomics/phillips';
import { ampleThreshold, compareTaylor, counterfactual, estimateModel, fundsRate, modelData, type InflationMeasure } from '@/lib/macroeconomics/policy';

/**
 * Every slider in the lessons from Central Banks onward, pushed to its ends:
 * the numbers the demos display must stay finite (or be deliberately
 * infinite, as a doubling time with no inflation is).
 */

const finite = (xs: readonly number[]) => xs.every((x) => Number.isFinite(x));

describe('demo slider extremes', () => {
  it('reserve market', () => {
    for (const iorb of [0.15, 6])
      for (const R of [0, 4500]) {
        const s = { iorb, rrp: iorb - 0.15, discount: iorb + 0.1, scale: 450 };
        expect(Number.isFinite(fundsRate(R, s))).toBe(true);
        expect(Number.isFinite(ampleThreshold(s))).toBe(true);
      }
    for (const target of [1, 8]) for (const R of [0, 120]) expect(Number.isFinite(fundsRate(R, { iorb: 0, rrp: 0, discount: target + 1, scale: 18 }))).toBe(true);
  });

  it('Taylor rule explorer and counterfactual', () => {
    const measures: InflationMeasure[] = ['corePce', 'pce', 'cpi', 'deflator'];
    for (const m of measures)
      for (const a of [-0.5, 2])
        for (const inertia of [0, 0.95]) {
          const c = compareTaylor({ rStar: -1, piStar: 0, a, b: 2, inertia, zlb: false }, m, 1960, 2027);
          expect(c.t.length).toBeGreaterThan(100);
          expect(finite([...c.rule, c.rmse, c.meanGap])).toBe(true);
        }
    const data = modelData();
    const coef = estimateModel(data);
    for (const a of [-0.5, 3])
      for (const b of [0, 2])
        for (const [start, end] of [[1963, 1965], [2024, 2044], [1972, 1992]]) {
          const cf = counterfactual(data, coef, { rStar: 4, piStar: 2, a, b, zlb: true }, start, end);
          expect(finite([...cf.rule.i, ...cf.rule.pi4, ...cf.rule.y])).toBe(true);
        }
  });

  it('inflation demos', () => {
    const { first, last } = quantityYears();
    const w = quantityWindow(first, last);
    expect(finite([w.money, w.velocity, w.prices, w.output])).toBe(true);
    expect(finite([velocityVsRate(first, first + 3).fit.r2])).toBe(true);
    for (const mu of [1, 300])
      for (const alpha of [0.5, 8])
        for (const beta of [0.05, 1])
          for (const stopAt of [undefined, 18]) {
            const p = caganPath({ moneyGrowth: mu, alpha, beta, onset: 3, stopAt }, 36);
            expect(finite([...p.inflation, ...p.expected, ...p.seigniorage])).toBe(true);
            expect(doublingDays(Math.min(Math.max(...p.inflation), 1e6))).toBeGreaterThan(0);
          }
    expect(Number.isFinite(steadySeigniorage(Math.log(4), 8))).toBe(true);
  });

  it('Phillips curve demos', () => {
    for (const lambda of [0, 1])
      for (const [uStar, uTarget] of [[3, 9], [8, 2]]) {
        const p = acceleratorPath({ uStar, uTarget, kappa: 1.5, lambda, anchor: 2, pi0: 2, startYear: 3 }, 25);
        expect(finite([...p.pi, ...p.pe])).toBe(true);
      }
    const pts = phillipsPoints();
    for (const lambda of [0, 1]) expect(finite([fitAugmented(pts, pts[1].year, pts[1].year + 4, lambda).r2])).toBe(true);
  });

  it('AD–AS demos', () => {
    for (const demand of [90, 110])
      for (const supplyShock of [-6, 8])
        for (const expectedPrice of [92, 110])
          for (const potential of [94, 106]) {
            const m = { ...ADAS_BASE, demand, supplyShock, expectedPrice, potential };
            const sr = shortRun(m);
            const lr = longRun(m);
            expect(finite([sr.Y, sr.P, lr.Y, lr.P])).toBe(true);
          }
    const policies: PolicyResponse[] = ['none', 'stabiliseOutput', 'stabilisePrices'];
    for (const policy of policies)
      for (const learning of [0.05, 1])
        for (const start of [{ ...ADAS_BASE, demand: 92 }, { ...ADAS_BASE, supplyShock: 8 }]) {
          const path = adjustmentPath(start, 12, learning, 0.6, policy);
          expect(finite(path.flatMap((p) => [p.Y, p.P, p.demand]))).toBe(true);
        }
  });

  it('fiscal demos', () => {
    for (const mpc of [0, 0.95])
      for (const tax of [0, 0.6])
        for (const imports of [0, 0.4])
          for (const offset of [0, 1])
            for (const kind of ['spending', 'transfers', 'balanced'] as const) {
              const s = { mpc, tax, imports, offset };
              const e = stimulusEffect(s, 1000, kind);
              expect(finite([e.multiplier, e.output, e.revenue, e.deficit])).toBe(true);
              expect(finite(multiplierRounds(s, 1000, 15))).toBe(true);
            }
    for (const stabilisers of [0, 0.7]) expect(finite(simulateStabilisers({ mpc: 0.7, imports: 0.1, persistence: 0.85, shockSize: 0.5, seed: 1, stabilisers }, 120).gap)).toBe(true);
    for (const savingSlope of [0, 4])
      for (const foreignSlope of [0, 2, 40]) {
        const c = crowdingOut({ saving0: 14, savingSlope, investment0: 22, investmentSlope: 2, borrowing: 2, foreignSlope, worldRate: 2 }, 2, 14);
        expect(finite([c.rateRise, c.crowdedShare, c.foreignInflow, c.extraSaving])).toBe(true);
      }
  });

  it('credibility demos', () => {
    for (const [from, to] of [[1960, 1961], [1980, 1985], [2025, 2026.5]]) {
      const s = sacrificeRatio(from, to);
      expect(Number.isFinite(s.pointYears)).toBe(true);
    }
    for (const lambda of [0, 2]) for (const ambition of [0, 5]) for (const theta of [0.2, 4]) {
      const o = barroGordonOutcomes({ lambda, ambition, theta });
      expect(finite([o.commitment.loss, o.discretion.pi, o.discretion.loss, o.surprise.pi, o.surprise.loss])).toBe(true);
    }
  });

  it('debt demos', () => {
    for (const r of [0, 10])
      for (const g of [-2, 10])
        for (const primary of [-8, 5])
          for (const volatility of [0, 4])
            for (const riskPremium of [0, 1]) {
              const p = debtPath({ debt0: 98, r, g, primary, years: 50, volatility, riskPremium, seed: 7 });
              expect(finite([...p.debt, ...p.interest])).toBe(true);
              expect(Number.isNaN(stabilisingPrimary(98, r, g))).toBe(false);
              expect(Number.isNaN(steadyDebt(r, g, primary))).toBe(false);
            }
  });

  it('crisis demos', () => {
    const measures: CrisisMeasure[] = ['industry', 'payrolls', 'prices', 'unemployment'];
    for (const id of Object.keys(CRISES) as CrisisId[])
      for (const m of measures) {
        const path = fromPeak(id, m, 180).filter((v): v is number => v !== null);
        expect(finite(path)).toBe(true);
        const s = summarise(id, m);
        if (s) expect(Number.isFinite(s.worst)).toBe(true);
      }
    for (const inflation of [-15, 15])
      for (const nominal of [0, 15])
        for (const realGrowth of [-15, 8])
          for (const repayment of [0, 30]) {
            const d = debtDeflation({ inflation, nominal, realGrowth, repayment, debtToIncome0: 100, years: 6 });
            expect(finite([...d.realDebt, ...d.debtToIncome, ...d.prices])).toBe(true);
          }
  });

  it('open-economy demos', () => {
    for (const fundingRate of [-1, 10])
      for (const targetRate of [-1, 15])
        for (const parity of [0, 1.5])
          for (const crashChance of [0, 5]) {
            const c = carryTrade({ fundingRate, targetRate, volatility: 30, parity, crashChance, crashSize: 15, months: 120, seed: 3 });
            expect(finite(c.path)).toBe(true);
          }
    const regimes: Regime[] = ['float', 'peg', 'controls'];
    for (const regime of regimes)
      for (const foreignRise of [-3, 8])
        for (const homeRateChange of [-3, 8])
          for (const reserves of [0, 30])
            for (const controls of [0, 1]) {
              const o = trinity({ regime, foreignRise, homeRateChange, reserves, controls });
              expect(finite([o.homeRate, o.depreciation, o.reservesLost, o.output])).toBe(true);
            }
  });
});

describe('chart helpers', () => {
  it('labels only whole-number ticks, so no integer is printed twice', async () => {
    const { intLabel } = await import('@/components/Macroeconomics/shared/chart');
    const ticks = [0, 0.5, 1, 1.5, 2, 2.5, 3].map(intLabel).filter((t) => t !== '');
    expect(ticks).toEqual(['0', '1', '2', '3']);
    expect(new Set(ticks).size).toBe(ticks.length);
  });
});
