import { describe, expect, it } from 'vitest';
import { flowEquilibrium, flowPath, gdpThreeWays, spendingShares, valueAddedChain } from '@/lib/macroeconomics/accounts';
import {
  averageAnnualRate,
  basketIndex,
  cesCostOfLiving,
  cesQuantities,
  fisher,
  laspeyres,
  officialCpiIndex,
  paasche,
  substitutionPath,
} from '@/lib/macroeconomics/indices';
import {
  averageTransitions,
  monthsToSettle,
  simulateFlows,
  steadyState,
  stepFlows,
  townMeasures,
  twoStateRate,
  unemploymentRate,
} from '@/lib/macroeconomics/labour';
import {
  inRecession,
  intervalStarts,
  okunFit,
  okunPoints,
  recessionDepths,
  sahmIndicator,
  sahmSignalDates,
  scoreSignals,
  triggers,
  twoQuarterRule,
  twoQuarterSignalDates,
} from '@/lib/macroeconomics/cycles';
import { REAL_GDP_Q } from '@/lib/macroeconomics/data/national-accounts';
import { UNEMPLOYMENT_M, UNEMPLOYMENT_Q } from '@/lib/macroeconomics/data/labour';
import {
  broadMoney,
  centralBankBuys,
  initialSystem,
  lendingOutcome,
  makeLoan,
  multiplierRounds as bankMultiplierRounds,
  observedMultiplier,
  payAcross,
  repayLoan,
  settleInterbank,
  totalAssets,
  totalLiabilitiesAndEquity,
  withdrawCash,
  baseMoney,
} from '@/lib/macroeconomics/banking';
import {
  ampleThreshold,
  compareTaylor,
  counterfactual,
  estimateModel,
  fundsRate,
  modelData,
  policyLoss,
  TAYLOR_1993,
} from '@/lib/macroeconomics/policy';
import { caganPath, quantityWindow, revenueMaximisingGrowth, steadySeigniorage, velocityVsRate } from '@/lib/macroeconomics/inflation';
import { acceleratorLimit, acceleratorPath, fitAugmented, fitPhillips, phillipsPoints } from '@/lib/macroeconomics/phillips';
import { ADAS_BASE, adjustmentPath, classifyShock, longRun, shockYears, shortRun } from '@/lib/macroeconomics/adas';
import {
  balancedBudgetMultiplier,
  crowdingOut,
  loanableFunds,
  simulateStabilisers,
  spendingMultiplier,
  transferMultiplier,
} from '@/lib/macroeconomics/fiscal';
import { barroGordonOutcomes, bestResponse, fedScore, initialFedState, sacrificeRatio, stepFed, type FedGameSettings } from '@/lib/macroeconomics/credibility';
import { debtDecomposition, debtPath, rMinusG, stabilisingPrimary, steadyDebt, yearsTo } from '@/lib/macroeconomics/debt';
import { debtDeflation, fromPeak, hasData, summarise } from '@/lib/macroeconomics/crises';
import { carryTrade, trinity, uipDepreciation, uipSpot } from '@/lib/macroeconomics/open';
import { endYear, valueAt } from '@/lib/macroeconomics/series';
import { inflation4q } from '@/lib/macroeconomics/policy';

describe('national accounts', () => {
  it('measures GDP by spending and by income, with a small statistical discrepancy', () => {
    for (const year of [1929, 1980, 2024]) {
      const t = gdpThreeWays(year);
      const s = t.spending;
      expect(s.consumption + s.investment + s.government + s.netExports).toBeCloseTo(t.gdp, -1);
      expect(t.income.compensation + t.income.operatingSurplus + t.income.other).toBeCloseTo(t.gdi, 6);
      expect(Math.abs(t.discrepancy) / t.gdp).toBeLessThan(0.04);
    }
    const shares = spendingShares(gdpThreeWays(2024));
    expect(shares.consumption).toBeGreaterThan(65);
    expect(shares.netExports).toBeLessThan(0);
  });

  it('clamps years outside the data', () => {
    expect(gdpThreeWays(1800).year).toBe(1929);
    expect(gdpThreeWays(3000).year).toBe(2025);
  });

  it('adds value along a supply chain without double counting', () => {
    const r = valueAddedChain(['farm', 'mill', 'bakery'], [0.5, 1.2, 3]);
    expect(r.totalValueAdded).toBeCloseTo(3);
    expect(r.totalSales).toBeCloseTo(4.7);
    expect(r.stages[1].valueAdded).toBeCloseTo(0.7);
  });

  it('settles the circular flow where leakages equal injections', () => {
    const s = { saving: 0.1, tax: 0.2, imports: 0.15, investment: 20, government: 25, exports: 15 };
    const y = flowEquilibrium(s);
    const path = flowPath(100, s, 200);
    const last = path.at(-1)!;
    expect(last.income).toBeCloseTo(y, 3);
    expect(last.leakages).toBeCloseTo(last.injections, 3);
    expect(flowEquilibrium({ ...s, saving: 0, tax: 0, imports: 0 })).toBe(Infinity);
  });
});

describe('price indexes', () => {
  it('orders Laspeyres ≥ Fisher ≥ Paasche when buyers substitute', () => {
    const p0 = [1, 1];
    const p1 = [2, 1];
    const q0 = cesQuantities(p0, [0.5, 0.5], 2, 1);
    const q1 = cesQuantities(p1, [0.5, 0.5], 2, 1);
    const L = laspeyres(p0, p1, q0);
    const P = paasche(p0, p1, q1);
    expect(L).toBeCloseTo(1.5);
    expect(L).toBeGreaterThan(fisher(p0, p1, q0, q1));
    expect(fisher(p0, p1, q0, q1)).toBeGreaterThan(P);
  });

  it('spends the whole budget at the base shares when prices are 1', () => {
    for (const sigma of [0, 0.5, 1, 3]) {
      const q = cesQuantities([1, 1, 1], [0.2, 0.3, 0.5], sigma, 10);
      expect(q[0]).toBeCloseTo(2);
      expect(q[2]).toBeCloseTo(5);
    }
  });

  it('a chained Fisher index tracks the true cost of living closely while a fixed basket overstates it', () => {
    const path = Array.from({ length: 11 }, (_, t) => [1 + 0.1 * t, 1]);
    const r = substitutionPath(path, [0.5, 0.5], 2);
    expect(r.laspeyres.at(-1)!).toBeGreaterThan(r.trueCost.at(-1)!);
    expect(Math.abs(r.chainedFisher.at(-1)! - r.trueCost.at(-1)!)).toBeLessThan(0.5);
    expect(cesCostOfLiving([1, 1], [0.5, 0.5], 0)).toBeCloseTo(1);
  });

  it('builds a basket index from real CPI items', () => {
    const cpi = officialCpiIndex();
    expect(cpi[0]).toBe(100);
    expect(averageAnnualRate(cpi)).toBeGreaterThan(2);
    expect(averageAnnualRate(cpi)).toBeLessThan(3);
    // medical services rose faster than apparel
    expect(basketIndex({ medical: 1 }).at(-1)!).toBeGreaterThan(basketIndex({ apparel: 1 }).at(-1)!);
    // weights are normalised, and an empty basket is flat
    expect(basketIndex({ rent: 2, groceries: 2 })).toEqual(basketIndex({ rent: 1, groceries: 1 }));
    expect(basketIndex({})).toEqual(cpi.map(() => 100));
  });
});

describe('labour-market flows', () => {
  it('reproduces the 2019 unemployment rate from that year’s flow rates', () => {
    const tr = averageTransitions(2019)!;
    const u = unemploymentRate(steadyState(tr));
    expect(u).toBeGreaterThan(3);
    expect(u).toBeLessThan(4.5);
    // job finding is far faster than job loss
    expect(tr.UE).toBeGreaterThan(10 * tr.EU);
  });

  it('is a fixed point of the monthly step and is reached from anywhere', () => {
    const tr = averageTransitions(2009)!;
    const ss = steadyState(tr);
    const next = stepFlows(ss, tr);
    expect(next.U).toBeCloseTo(ss.U, 10);
    const sim = simulateFlows({ E: 0.3, U: 0.5, N: 0.2 }, tr, 600).at(-1)!;
    expect(sim.U).toBeCloseTo(ss.U, 6);
    expect(sim.E + sim.U + sim.N).toBeCloseTo(1, 10);
    expect(monthsToSettle({ E: 0.6, U: 0.03, N: 0.37 }, tr)).toBeLessThan(60);
  });

  it('gives the two-state rate s/(s + f)', () => {
    expect(twoStateRate(0.02, 0.28)).toBeCloseTo(6.667, 2);
    expect(Number.isNaN(twoStateRate(0, 0))).toBe(true);
  });

  it('computes U-3, U-6 and participation for a town', () => {
    const m = townMeasures({ fullTime: 80, partTimeForEconomicReasons: 5, unemployed: 5, marginallyAttached: 2, notInLabourForce: 58 });
    expect(m.u3).toBeCloseTo((5 / 90) * 100);
    expect(m.u6).toBeCloseTo((12 / 92) * 100);
    expect(m.participation).toBeCloseTo(60);
    // a discouraged worker leaving the labour force lowers U-3 but not U-6
    const d = townMeasures({ fullTime: 80, partTimeForEconomicReasons: 5, unemployed: 4, marginallyAttached: 3, notInLabourForce: 58 });
    expect(d.u3).toBeLessThan(m.u3);
    expect(d.u6).toBeCloseTo(m.u6);
    expect(townMeasures({ fullTime: 0, partTimeForEconomicReasons: 0, unemployed: 0, marginallyAttached: 0, notInLabourForce: 0 }).u3).toBe(0);
  });
});

describe('business cycles', () => {
  it('knows when the US was in recession', () => {
    expect(inRecession(2008.5)).toBe(true);
    expect(inRecession(2015)).toBe(false);
    expect(inRecession(2020.2)).toBe(true);
  });

  it('the Sahm rule catches the recessions since 1970 within months, and fired in 2024', () => {
    const signals = triggers(sahmIndicator(UNEMPLOYMENT_M), 0.5);
    const score = scoreSignals(signals, 1970, 2027);
    // 1981 is not a fresh signal: the indicator was still above 0.5 from the 1980 recession
    expect(score.missed).toBeLessThanOrEqual(1);
    expect(score.meanLagMonths).toBeLessThan(6);
    expect(signals.some((s) => s > 2024 && s < 2025)).toBe(true);
  });

  it('the two-negative-quarters rule misses the 2001 recession', () => {
    const starts = intervalStarts(twoQuarterRule(REAL_GDP_Q));
    expect(starts.some((s) => s >= 2000.75 && s <= 2002)).toBe(false);
    expect(starts.some((s) => s >= 2008 && s <= 2009)).toBe(true);
  });

  it('dates both recession rules by when they could first be seen', () => {
    const sahm = sahmSignalDates(triggers(sahmIndicator(UNEMPLOYMENT_M), 0.5));
    const twoQ = twoQuarterSignalDates(REAL_GDP_Q);
    // the July 2024 Sahm trigger arrives with the jobs report in August 2024
    expect(sahm.some((s) => Math.abs(s - (2024 + 7 / 12)) < 1e-6)).toBe(true);
    // a two-quarter signal is known only after the second falling quarter is published
    const runs = twoQuarterRule(REAL_GDP_Q);
    twoQ.forEach((s, k) => expect(s).toBeCloseTo(runs[k].start + 0.5 + 1 / 12, 6));
    const s = scoreSignals(sahm, 1950, 2027);
    const q = scoreSignals(twoQ, 1950, 2027);
    // the GDP rule misses 1960 and 2001 and, dated fairly, speaks later than the Sahm rule
    expect(q.missed).toBe(2);
    expect(q.falseAlarms).toBe(0);
    expect(q.meanLagMonths).toBeGreaterThan(s.meanLagMonths);
  });

  it('fits Okun’s law with a slope near −0.4', () => {
    const fit = okunFit(okunPoints(UNEMPLOYMENT_M, 1949, 2025));
    expect(fit.slope).toBeLessThan(-0.3);
    expect(fit.slope).toBeGreaterThan(-0.55);
    expect(fit.stableGrowth).toBeGreaterThan(2);
    expect(fit.stableGrowth).toBeLessThan(4);
  });

  it('measures the pandemic recession as the deepest since the war', () => {
    const depths = recessionDepths(REAL_GDP_Q);
    const deepest = depths.reduce((a, b) => (b.change < a.change ? b : a));
    expect(deepest.start).toBeCloseTo(2019.75);
    expect(deepest.change).toBeLessThan(-8);
  });
});

describe('banks and money', () => {
  it('keeps every balance sheet balanced through any sequence of actions', () => {
    let s = initialSystem();
    const check = () => {
      for (const b of s.banks) expect(totalAssets(b)).toBeCloseTo(totalLiabilitiesAndEquity(b), 9);
    };
    check();
    const m0 = broadMoney(s);
    s = makeLoan(s, 0, 50);
    expect(broadMoney(s)).toBe(m0 + 50);
    check();
    s = payAcross(s, 0, 60); // more than its reserves: it borrows overnight
    expect(s.banks[0].interbankBorrowing).toBeGreaterThan(0);
    check();
    s = centralBankBuys(s, 0, 30);
    check();
    s = settleInterbank(s);
    check();
    s = withdrawCash(s, 1, 5);
    check();
    s = repayLoan(s, 0, 1000);
    check();
    for (let k = 0; k < 50; k++) {
      s = payAcross(s, (k % 2) as 0 | 1, 1e6);
      s = makeLoan(s, 1, 7);
      check();
    }
    expect(s.banks.every((b) => b.reserves >= 0 && b.deposits >= 0)).toBe(true);
  });

  it('QE adds reserves but not deposits', () => {
    const s = initialSystem();
    const q = centralBankBuys(s, 1, 15);
    expect(baseMoney(q)).toBe(baseMoney(s) + 15);
    expect(broadMoney(q)).toBe(broadMoney(s));
  });

  it('the textbook multiplier converges to 1/rr, the real one collapsed after 2008', () => {
    const r = bankMultiplierRounds(100, 0.1, 0, 300);
    expect(r.cumulative.at(-1)!).toBeCloseTo(1000, 0);
    expect(r.limit).toBeCloseTo(1000);
    const m = observedMultiplier();
    expect(valueAt(m, 2007)!).toBeGreaterThan(8);
    expect(valueAt(m, 2014)!).toBeLessThan(4);
  });

  it('lending is limited by borrowers or capital, not reserves, when reserves are on demand', () => {
    const base = {
      policyRate: 4,
      spread: 2,
      demandAtZero: 1000,
      demandSlope: 50,
      equity: 60,
      capitalRequirement: 0.08,
      reserves: 1,
      reserveRequirement: 0.1,
      reservesOnDemand: true,
    };
    expect(lendingOutcome(base).binding).toBe('demand');
    expect(lendingOutcome({ ...base, equity: 20 }).binding).toBe('capital');
    expect(lendingOutcome({ ...base, reservesOnDemand: false }).binding).toBe('reserves');
    expect(lendingOutcome({ ...base, policyRate: 100 }).loans).toBe(0);
  });
});

describe('monetary policy', () => {
  const corridor = { iorb: 3.9, rrp: 3.75, discount: 4, scale: 400 };

  it('the funds rate falls from the ceiling toward the floor as reserves grow', () => {
    expect(fundsRate(0, corridor)).toBeCloseTo(4);
    expect(fundsRate(3000, corridor)).toBeCloseTo(3.83, 1);
    expect(fundsRate(1e9, corridor)).toBeGreaterThanOrEqual(3.75);
    expect(ampleThreshold(corridor)).toBeGreaterThan(0);
  });

  it('Taylor’s rule tracks 1987–92 within about a point and a half', () => {
    const c = compareTaylor(TAYLOR_1993, 'deflator', 1987, 1993);
    expect(c.t.length).toBe(24);
    expect(c.rmse).toBeLessThan(1.5);
  });

  it('estimates a stable model: inflation weights sum to 1, positive slope and rate effect', () => {
    const coef = estimateModel(modelData());
    expect(coef.a.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(coef.b).toBeGreaterThan(0);
    expect(coef.d).toBeGreaterThan(0);
    expect(coef.rStar).toBeGreaterThan(0);
    expect(coef.rStar).toBeLessThan(4);
  });

  it('replays history exactly when the rule is history', () => {
    const data = modelData();
    const coef = estimateModel(data);
    // a rule switched on after the data end leaves the last quarters as they were
    const start = data.t.at(-1)! + 1;
    const cf = counterfactual(data, coef, TAYLOR_1993, start, start + 1);
    expect(cf.t.length).toBeGreaterThan(0);
    expect(cf.rule.pi4).toEqual(cf.actual.pi4);
    expect(cf.rule.i).toEqual(cf.actual.i);
  });

  it('a Taylor rule from 1970 lowers inflation by 1985, a passive rule raises it', () => {
    const data = modelData();
    const coef = estimateModel(data);
    const good = counterfactual(data, coef, TAYLOR_1993, 1970, 1985);
    const passive = counterfactual(data, coef, { ...TAYLOR_1993, a: -0.5 }, 1970, 1985);
    expect(good.rule.pi4.at(-1)!).toBeLessThan(good.actual.pi4.at(-1)!);
    expect(passive.rule.pi4.at(-1)!).toBeGreaterThan(good.rule.pi4.at(-1)!);
  });

  it('stays finite at every slider extreme', () => {
    const data = modelData();
    const coef = estimateModel(data);
    for (const a of [-1, 0, 3]) {
      for (const b of [0, 2]) {
        for (const rStar of [-2, 6]) {
          const cf = counterfactual(data, coef, { rStar, piStar: 2, a, b, inertia: 0.9, zlb: true }, 1965, 2027);
          for (const x of [...cf.rule.pi4, ...cf.rule.y, ...cf.rule.i]) expect(Number.isFinite(x)).toBe(true);
          expect(Number.isFinite(policyLoss(cf.rule.pi4, cf.rule.y, 2))).toBe(true);
        }
      }
    }
  });
});

describe('inflation', () => {
  it('MV = PY holds in growth rates', () => {
    const w = quantityWindow(1970, 1980);
    const lhs = (1 + w.money / 100) * (1 + w.velocity / 100);
    const rhs = (1 + w.prices / 100) * (1 + w.output / 100);
    expect(lhs).toBeCloseTo(rhs, 2);
  });

  it('velocity moved with interest rates before 1990', () => {
    const r = velocityVsRate(1959, 1990);
    expect(r.fit.slope).toBeGreaterThan(0);
    expect(r.fit.r2).toBeGreaterThan(0.5);
  });

  it('Cagan’s model converges when αβ < 1 and explodes when αβ > 1', () => {
    const calm = caganPath({ moneyGrowth: 20, alpha: 2, beta: 0.3 }, 120);
    expect(calm.explosive).toBe(false);
    expect(calm.inflation.at(-1)!).toBeCloseTo(20, 0);
    const wild = caganPath({ moneyGrowth: 20, alpha: 6, beta: 0.5 }, 240);
    expect(wild.explosive).toBe(true);
    const stopped = caganPath({ moneyGrowth: 50, alpha: 2, beta: 0.3, stopAt: 24 }, 120);
    expect(Math.abs(stopped.inflation.at(-1)!)).toBeLessThan(1);
    for (const r of [calm, wild, stopped]) for (const v of r.inflation) expect(Number.isFinite(v)).toBe(true);
  });

  it('seigniorage peaks at money growth exp(1/α) − 1 a month', () => {
    const alpha = 4;
    const best = Math.log(1 + revenueMaximisingGrowth(alpha) / 100);
    expect(steadySeigniorage(best, alpha)).toBeGreaterThan(steadySeigniorage(best * 0.8, alpha));
    expect(steadySeigniorage(best, alpha)).toBeGreaterThan(steadySeigniorage(best * 1.2, alpha));
  });
});

describe('the Phillips curve', () => {
  const pts = phillipsPoints();

  it('slopes down in the 1960s and vanishes over the whole sample', () => {
    expect(fitPhillips(pts, 1960, 1969).slope).toBeLessThan(-1);
    expect(fitPhillips(pts, 1960, 1969).r2).toBeGreaterThan(0.6);
    expect(fitPhillips(pts, 1949, 2025).r2).toBeLessThan(0.05);
  });

  it('reappears with adaptive expectations before 2000 and anchored ones after 1990', () => {
    expect(fitAugmented(pts, 1960, 1999, 1).r2).toBeGreaterThan(fitAugmented(pts, 1960, 1999, 0).r2 + 0.2);
    expect(fitAugmented(pts, 1990, 2025, 0).r2).toBeGreaterThan(fitAugmented(pts, 1990, 2025, 1).r2);
  });

  it('accelerates without limit under adaptive expectations', () => {
    const s = { uStar: 5, uTarget: 4, kappa: 0.5, lambda: 1, anchor: 2, pi0: 2, startYear: 2 };
    const p = acceleratorPath(s, 12);
    expect(p.pi[11] - p.pi[10]).toBeCloseTo(0.5);
    expect(acceleratorLimit(s)).toBe(Infinity);
    expect(acceleratorLimit({ ...s, lambda: 0.5 })).toBeCloseTo(3);
    const extreme = acceleratorPath({ ...s, kappa: 3, uTarget: 0 }, 200);
    expect(Math.max(...extreme.pi)).toBeLessThanOrEqual(500);
  });
});

describe('aggregate demand and supply', () => {
  it('starts at potential and returns there after a demand shock', () => {
    expect(shortRun(ADAS_BASE)).toEqual({ Y: 100, P: 100 });
    const shocked = { ...ADAS_BASE, demand: 104 };
    const sr = shortRun(shocked);
    expect(sr.Y).toBeGreaterThan(100);
    expect(sr.P).toBeGreaterThan(100);
    const path = adjustmentPath(shocked, 40);
    expect(path.at(-1)!.Y).toBeCloseTo(100, 2);
    expect(path.at(-1)!.P).toBeCloseTo(longRun(shocked).P, 2);
  });

  it('cannot stabilise both output and prices after a supply shock', () => {
    const shock = { ...ADAS_BASE, supplyShock: 3 };
    const out = adjustmentPath(shock, 3, 0.5, 0.6, 'stabiliseOutput');
    const pri = adjustmentPath(shock, 3, 0.5, 0.6, 'stabilisePrices');
    expect(out[0].Y).toBeCloseTo(100);
    expect(out[0].P).toBeGreaterThan(100);
    expect(pri[0].P).toBeCloseTo(100);
    expect(pri[0].Y).toBeLessThan(100);
  });

  it('reads 1974 as an adverse supply shock and 2009 as a demand shock', () => {
    const years = shockYears();
    expect(years.find((y) => y.year === 1974)?.kind).toBe('supply (adverse)');
    expect(years.find((y) => y.year === 2009)?.kind).toBe('demand down');
    expect(classifyShock(1, -1)).toBe('supply (favourable)');
  });
});

describe('fiscal policy', () => {
  const s = { mpc: 0.8, tax: 0.25, imports: 0.1, offset: 0 };

  it('ranks multipliers: spending > transfers, balanced budget below spending', () => {
    expect(spendingMultiplier(s)).toBeCloseTo(1 / (1 - 0.6 + 0.1));
    expect(transferMultiplier(s)).toBeCloseTo(0.8 * spendingMultiplier(s));
    expect(balancedBudgetMultiplier({ mpc: 0.8, tax: 0, imports: 0, offset: 0 })).toBeCloseTo(1);
    expect(spendingMultiplier({ ...s, offset: 0.5 })).toBeLessThan(spendingMultiplier(s));
    expect(spendingMultiplier({ mpc: 1, tax: 0, imports: 0, offset: 0 })).toBe(Infinity);
  });

  it('stronger stabilisers smooth the same shocks', () => {
    const base = { mpc: 0.8, imports: 0.1, persistence: 0.8, shockSize: 1, seed: 7 };
    const none = simulateStabilisers({ ...base, stabilisers: 0 }, 200);
    const strong = simulateStabilisers({ ...base, stabilisers: 0.4 }, 200);
    expect(strong.sd).toBeLessThan(none.sd);
    expect(strong.deficit.every(Number.isFinite)).toBe(true);
  });

  it('crowds out investment in a closed economy, less in an open one', () => {
    const m = { saving0: 100, savingSlope: 10, investment0: 140, investmentSlope: 20, borrowing: 20, foreignSlope: 0, worldRate: 2 };
    const eq = loanableFunds(m);
    expect(eq.saving).toBeCloseTo(eq.investment + 20);
    const closed = crowdingOut(m, 0, 30);
    const open = crowdingOut({ ...m, foreignSlope: 200 }, 0, 30);
    expect(closed.investmentLost).toBeGreaterThan(open.investmentLost);
    expect(closed.investmentLost + closed.extraSaving).toBeCloseTo(30);
    expect(open.foreignInflow).toBeGreaterThan(0);
  });
});

describe('expectations and credibility', () => {
  it('measures the Volcker disinflation', () => {
    const r = sacrificeRatio(1980, 1985, 'cpi');
    expect(r.inflationStart).toBeGreaterThan(12);
    expect(r.fall).toBeGreaterThan(8);
    expect(r.ratio).toBeGreaterThan(0.5);
    expect(r.ratio).toBeLessThan(3);
  });

  it('discretion produces inflation bias with no output gain', () => {
    const m = { lambda: 1, ambition: 2, theta: 1 };
    const o = barroGordonOutcomes(m);
    expect(o.discretion.pi).toBeCloseTo(2);
    expect(bestResponse(m, o.discretion.pi)).toBeCloseTo(o.discretion.pi);
    expect(o.discretion.loss).toBeGreaterThan(o.commitment.loss);
    expect(o.surprise.loss).toBeLessThan(o.commitment.loss);
  });

  it('the Fed game stays finite under any sequence of rates', () => {
    for (const scenario of ['oil', 'slump', 'overheating', 'calm'] as const) {
      const settings: FedGameSettings = { target: 2, rStar: 1, scenario };
      for (const rate of [0, 25, 4]) {
        let st = initialFedState(settings);
        const hist = [st];
        for (let q = 0; q < 40; q++) {
          st = stepFed(st, settings, q % 3 === 0 ? 25 - rate : rate);
          hist.push(st);
        }
        expect(Number.isFinite(fedScore(hist, 2))).toBe(true);
        expect(hist.every((h) => h.credibility >= 0 && h.credibility <= 1)).toBe(true);
      }
    }
  });
});

describe('debt dynamics', () => {
  it('holds debt steady at the stabilising primary balance', () => {
    const pb = stabilisingPrimary(100, 5, 3);
    const p = debtPath({ debt0: 100, r: 5, g: 3, primary: pb, years: 30 });
    expect(p.debt.at(-1)!).toBeCloseTo(100, 6);
    expect(steadyDebt(2, 4, -2)).toBeCloseTo((2 * 104) / 2);
    const q = debtPath({ debt0: 50, r: 2, g: 4, primary: -2, years: 500 });
    expect(q.debt.at(-1)!).toBeCloseTo(steadyDebt(2, 4, -2), 1);
  });

  it('stops an explosive path and stays finite with shocks and a risk premium', () => {
    const p = debtPath({ debt0: 150, r: 15, g: -5, primary: -10, years: 100, volatility: 5, seed: 3, riskPremium: 2 });
    expect(p.exploded).toBe(true);
    expect(p.debt.every(Number.isFinite)).toBe(true);
    expect(yearsTo(p, 200)).not.toBeNull();
  });

  it('decomposes US debt changes: the 1950s fell through growth, 2020 rose through deficits', () => {
    const d = debtDecomposition();
    const y1955 = d.find((x) => x.year === 1955)!;
    expect(y1955.growth).toBeLessThan(-2);
    const y2020 = d.find((x) => x.year === 2020)!;
    expect(y2020.deficit).toBeGreaterThan(10);
    for (const x of d) expect(x.deficit + x.growth + x.other).toBeCloseTo(x.change, 9);
  });

  it('r − g was positive in the 1980s and negative in the 2010s', () => {
    const rg = rMinusG();
    const avg = (a: number, b: number) => {
      const s = rg.filter((x) => x.year >= a && x.year <= b);
      return s.reduce((t, x) => t + x.r - x.g, 0) / s.length;
    };
    expect(avg(1982, 1990)).toBeGreaterThan(0.5);
    expect(avg(2010, 2019)).toBeLessThan(-1);
  });
});

describe('three crises', () => {
  it('industry fell further and recovered later in the Depression', () => {
    const d = summarise('1929', 'industry')!;
    const g = summarise('2008', 'industry')!;
    const p = summarise('2020', 'industry')!;
    expect(d.worst).toBeLessThan(55);
    expect(g.worst).toBeGreaterThan(80);
    expect(p.monthsToWorst).toBe(2);
    expect(d.monthsToRecover!).toBeGreaterThan(p.monthsToRecover!);
  });

  it('prices fell in the Depression and rose after 2020', () => {
    expect(fromPeak('1929', 'prices', 40)[40]!).toBeLessThan(85);
    expect(fromPeak('2020', 'prices', 36)[36]!).toBeGreaterThan(110);
    expect(hasData('1929', 'payrolls')).toBe(false);
    expect(hasData('2008', 'payrolls')).toBe(true);
  });

  it('deflation raises the real burden of a debt that is being repaid', () => {
    const r = debtDeflation({ inflation: -8, nominal: 5, realGrowth: -3, repayment: 3, debtToIncome0: 100, years: 4 });
    expect(r.realDebt.at(-1)!).toBeGreaterThan(100);
    expect(r.debtToIncome.at(-1)!).toBeGreaterThan(100);
    const mild = debtDeflation({ inflation: 3, nominal: 5, realGrowth: 2, repayment: 8, debtToIncome0: 100, years: 4 });
    expect(mild.realDebt.at(-1)!).toBeLessThan(100);
  });
});

describe('the open economy', () => {
  it('UIP prices in the interest gap', () => {
    expect(uipDepreciation(5, 2)).toBeCloseTo((1.05 / 1.02 - 1) * 100);
    expect(uipSpot(100, 5, 5)).toBeCloseTo(100);
    expect(uipSpot(100, 6, 2)).toBeLessThan(100);
  });

  it('a carry trade earns the gap when parity fails and loses it when parity holds', () => {
    const base = { fundingRate: 0, targetRate: 6, volatility: 0, crashChance: 0, crashSize: 0, months: 120, seed: 1 };
    expect(carryTrade({ ...base, parity: 0 }).finalReturn).toBeGreaterThan(70);
    expect(Math.abs(carryTrade({ ...base, parity: 1 }).finalReturn)).toBeLessThan(1e-6);
    const crashy = carryTrade({ ...base, volatility: 30, parity: 0, crashChance: 50, crashSize: 30, months: 600 });
    expect(crashy.path.every((w) => Number.isFinite(w) && w >= 0)).toBe(true);
  });

  it('gives up one corner of the trinity in each regime', () => {
    expect(trinity({ regime: 'float', foreignRise: 2, homeRateChange: 0, reserves: 6, controls: 0 }).gaveWay).toBe('exchange rate');
    const peg = trinity({ regime: 'peg', foreignRise: 2, homeRateChange: 0, reserves: 6, controls: 0 });
    expect(peg.gaveWay).toBe('monetary independence');
    expect(peg.homeRate).toBe(2);
    expect(trinity({ regime: 'controls', foreignRise: 2, homeRateChange: 0, reserves: 6, controls: 0.9 }).gaveWay).toBe('capital mobility');
    const broken = trinity({ regime: 'controls', foreignRise: 3, homeRateChange: 0, reserves: 2, controls: 0 });
    expect(broken.pegBroken).toBe(true);
    expect(broken.depreciation).toBeGreaterThan(0);
  });
});

describe('review fixes', () => {
  it('a carry trade breaks even on average when parity holds, even with crash risk', () => {
    const base = { fundingRate: 0.5, targetRate: 6.5, volatility: 10, parity: 1, crashChance: 2, crashSize: 15, months: 120 };
    let total = 0;
    const runs = 400;
    for (let k = 0; k < runs; k++) total += Math.log(carryTrade({ ...base, seed: k }).path.at(-1)! / 100);
    // mean monthly log return should be near zero (volatility drag only)
    expect(Math.abs(total / runs / 120)).toBeLessThan(0.0015);
  });

  it('the sacrifice ratio is finite at the last published quarter', () => {
    const END = Math.floor(Math.min(...[UNEMPLOYMENT_Q, inflation4q('cpi'), inflation4q('corePce')].map(endYear)) * 4) / 4 - 0.25;
    for (const m of ['cpi', 'corePce'] as const) expect(Number.isFinite(sacrificeRatio(2022.5, END, m).inflationEnd)).toBe(true);
  });
});
