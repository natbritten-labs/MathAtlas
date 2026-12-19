import { describe, expect, it } from 'vitest';
import { binomialTree, blackScholes, hedgeCall, hedgeErrors, impliedVolatility, legPayoff, oneStep, parityGap, payoff } from '@/lib/finance/options';
import {
  betOutcomes, betSpread, binomialLogs, breakEvenFraction, continuousGrowth, continuousKelly, edge, bestGuessShare, expectedGuessGrowth, growthRate, kellyFraction, kellyWithGuesses, logWealth,
  utilityFraction, wealthAfter,
} from '@/lib/finance/kelly';
import { LTCM, dailyLeverage, equityAfter, marginAccount, normalTail, normalTwin, rescueResidual, sigmaHistogram, tailTable } from '@/lib/finance/tails';
import { STOCK_FUND, average, kurtosis, simpleReturns, stdev } from '@/lib/finance/returns';

const M = { spot: 100, rate: 0.05, vol: 0.2, years: 1 };

describe('options', () => {
  it('known Black–Scholes values', () => {
    expect(blackScholes('call', M, 100).price).toBeCloseTo(10.4506, 4);
    expect(blackScholes('put', M, 100).price).toBeCloseTo(5.5735, 4);
  });
  it('parity holds in payoffs, Black–Scholes and the tree', () => {
    for (const s of [0, 60, 100, 180]) expect(payoff('call', s, 100) + 100).toBe(payoff('put', s, 100) + s);
    for (const K of [50, 100, 160]) for (const vol of [0.05, 0.4, 1]) {
      const m = { ...M, vol };
      expect(parityGap(blackScholes('call', m, K).price, blackScholes('put', m, K).price, 100, K, 0.05, 1).gap).toBeCloseTo(0, 9);
      expect(parityGap(binomialTree('call', m, K, 50).price, binomialTree('put', m, K, 50).price, 100, K, 0.05, 1).gap).toBeCloseTo(0, 9);
    }
  });
  it('the tree converges to the formula', () => {
    for (const kind of ['call', 'put'] as const) {
      const exact = blackScholes(kind, M, 105).price;
      const err = (n: number) => Math.abs((binomialTree(kind, M, 105, n).price + binomialTree(kind, M, 105, n + 1).price) / 2 - exact);
      expect(err(1000)).toBeLessThan(0.005);
      expect(err(1000)).toBeLessThan(err(20));
    }
  });
  it('American puts are worth more, American calls on a non-payer are not', () => {
    expect(binomialTree('put', M, 100, 200, { american: true }).price).toBeGreaterThan(binomialTree('put', M, 100, 200).price + 0.3);
    expect(binomialTree('call', M, 100, 200, { american: true }).price).toBeCloseTo(binomialTree('call', M, 100, 200).price, 9);
    const { layers } = binomialTree('put', M, 100, 4, { american: true, keep: true });
    expect(layers.map((l) => l.length)).toEqual([1, 2, 3, 4, 5]);
  });
  it('one step replicates both outcomes exactly', () => {
    const s = oneStep(100, 1.3, 0.8, 1.05, 30, 0);
    expect(s.shares * 130 + s.cash * 1.05).toBeCloseTo(30, 10);
    expect(s.shares * 80 + s.cash * 1.05).toBeCloseTo(0, 10);
    expect(s.price).toBeCloseTo((s.q * 30) / 1.05, 10);
    expect((s.q * 130 + (1 - s.q) * 80) / 1.05).toBeCloseTo(100, 10);
  });
  it('greeks match finite differences', () => {
    for (const kind of ['call', 'put'] as const) {
      const g = blackScholes(kind, M, 110);
      const f = (d: Partial<typeof M>) => blackScholes(kind, { ...M, ...d }, 110).price;
      expect(g.delta).toBeCloseTo((f({ spot: 100.01 }) - f({ spot: 99.99 })) / 0.02, 6);
      expect(g.gamma).toBeCloseTo((f({ spot: 100.1 }) - 2 * f({}) + f({ spot: 99.9 })) / 0.01, 5);
      expect(g.vega).toBeCloseTo((f({ vol: 0.2001 }) - f({ vol: 0.1999 })) / 0.0002, 4);
      expect(g.theta).toBeCloseTo(-(f({ years: 1.0001 }) - f({ years: 0.9999 })) / 0.0002, 4);
    }
  });
  it('implied volatility round-trips and refuses impossible prices', () => {
    for (const vol of [0.05, 0.3, 1.5]) expect(impliedVolatility('call', M, 120, blackScholes('call', { ...M, vol }, 120).price)).toBeCloseTo(vol, 6);
    expect(impliedVolatility('call', M, 100, 4)).toBeNull();
    expect(impliedVolatility('call', M, 100, 101)).toBeNull();
    // A call worth nearly the share needs an enormous volatility, but not an impossible one.
    const dear = impliedVolatility('call', { ...M, years: 1 / 12 }, 100, 90);
    expect(dear).toBeGreaterThan(5);
    expect(blackScholes('call', { ...M, years: 1 / 12, vol: dear! }, 100).price).toBeCloseTo(90, 6);
  });
  it('degenerate inputs stay finite', () => {
    for (const m of [{ ...M, vol: 0 }, { ...M, years: 0 }, { ...M, spot: 0 }]) for (const v of Object.values(blackScholes('call', m, 100))) expect(Number.isFinite(v)).toBe(true);
  });
  it('hedging error shrinks like one over the square root of the rebalances, whatever the drift', () => {
    const coarse = hedgeErrors(M, 100, 10, 800).sd;
    const fine = hedgeErrors(M, 100, 160, 800).sd;
    expect(coarse / fine).toBeGreaterThan(3);
    expect(coarse / fine).toBeLessThan(5);
    for (const drift of [-0.2, 0.3]) expect(Math.abs(hedgeErrors(M, 100, 160, 800, { drift }).mean)).toBeLessThan(0.15);
    expect(hedgeErrors(M, 100, 100, 400, { realised: 0.3 }).mean).toBeLessThan(-2);
    expect(hedgeErrors(M, 100, 100, 400, { cost: 0.001 }).mean).toBeLessThan(hedgeErrors(M, 100, 100, 400).mean);
    const run = hedgeCall(M, 100, 5, { seed: 2 });
    expect(run.steps).toHaveLength(6);
    expect(run.steps[0].hedge).toBeCloseTo(run.steps[0].option, 10);
  });
  it('pieces add up: a butterfly is never negative', () => {
    const legs = [{ kind: 'call' as const, quantity: 1, strike: 90 }, { kind: 'call' as const, quantity: -2, strike: 100 }, { kind: 'call' as const, quantity: 1, strike: 110 }];
    for (let s = 0; s <= 200; s += 5) expect(legs.reduce((t, l) => t + legPayoff(l, s), 0)).toBe(Math.max(0, 10 - Math.abs(s - 100)));
    expect(legPayoff({ kind: 'share', quantity: -1, strike: 0 }, 70)).toBe(-70);
    expect(legPayoff({ kind: 'cash', quantity: 1, strike: 5 }, 70)).toBe(5);
  });
});

describe('Kelly', () => {
  const bet = { p: 0.55, odds: 1 };
  it('maximises growth', () => {
    const k = kellyFraction(bet);
    expect(k).toBeCloseTo(0.1, 12);
    for (let f = 0; f < 0.95; f += 0.01) expect(growthRate(bet, f)).toBeLessThanOrEqual(growthRate(bet, k) + 1e-15);
    const b = breakEvenFraction(bet);
    expect(growthRate(bet, b)).toBeCloseTo(0, 12);
    expect(b / k).toBeCloseTo(2, 1);
    expect(kellyFraction({ p: 0.4, odds: 1 })).toBe(0);
    expect(breakEvenFraction({ p: 0.4, odds: 1 })).toBe(0);
    expect(edge({ p: 0.5, odds: 2 })).toBeCloseTo(0.5);
  });
  it('simulated growth approaches the formula', () => {
    const out = betOutcomes(0.55, 200000, 3);
    expect(logWealth(out, 1, 0.1).at(-1)! / 200000).toBeCloseTo(growthRate(bet, 0.1), 3);
    expect(logWealth([true, false], 1, 1).at(-1)).toBe(-Infinity);
  });
  it('the exact spread sums over the binomial', () => {
    const probs = binomialLogs(100, 0.55).map(Math.exp);
    expect(probs.reduce((a, b) => a + b)).toBeCloseTo(1, 10);
    const s = betSpread(bet, 0.1, 100);
    expect(probs.reduce((t, p, w) => t + p * wealthAfter(bet, 0.1, 100, w), 0)).toBeCloseTo(s.mean, 8);
    expect(s.median).toBeLessThan(s.mean);
    expect(s.p5).toBeLessThan(s.median);
    expect(betSpread(bet, 0.4, 500).median).toBeLessThan(0.01);
    expect(betSpread(bet, 0, 100).loss).toBe(0);
  });
  it('log utility gives Kelly, and more caution gives less', () => {
    for (const b of [bet, { p: 0.3, odds: 4 }]) expect(utilityFraction(b, 1)).toBeCloseTo(kellyFraction(b), 12);
    const f3 = utilityFraction(bet, 3);
    const u = (f: number) => 0.55 * (1 + f) ** -2 / -2 + (0.45 * (1 - f) ** -2) / -2;
    for (const d of [-0.005, 0.005]) expect(u(f3)).toBeGreaterThan(u(f3 + d));
    expect(utilityFraction(bet, 0)).toBe(1);
  });
  it('continuous version', () => {
    const k = continuousKelly(0.05, 0.2);
    expect(k).toBeCloseTo(1.25);
    expect(continuousGrowth(0.05, 0.2, 2 * k)).toBeCloseTo(0, 12);
    const g = average(kellyWithGuesses(0.1, 0.2, 400, 0.5, 20000, 1).map((x) => x.growth));
    expect(g).toBeCloseTo(expectedGuessGrowth(0.1, 0.2, 400, 0.5), 3);
    const best = bestGuessShare(0.05, 0.17, 20);
    expect(best).toBeCloseTo(0.6337, 4);
    for (const other of [best - 0.05, best + 0.05]) expect(expectedGuessGrowth(0.05, 0.17, 20, best)).toBeGreaterThan(expectedGuessGrowth(0.05, 0.17, 20, other));
  });
});

describe('tails and leverage', () => {
  const r = simpleReturns(STOCK_FUND.prices);
  it('real returns have far more extreme days than their normal twin', () => {
    const t = tailTable(r);
    expect(t[0].observed).toBeLessThan(t[0].expected);
    expect(t[4].observed).toBeGreaterThan(20);
    expect(t[4].expected).toBeLessThan(0.01);
    const twin = normalTwin(r, 1);
    expect(stdev(twin) / stdev(r)).toBeCloseTo(1, 1);
    expect(kurtosis(twin)).toBeLessThan(3.5);
    const h = sigmaHistogram(r);
    expect(h.reduce((s, b) => s + b.count, 0)).toBe(r.length);
    expect(h.reduce((s, b) => s + b.expected, 0)).toBeCloseTo(r.length, 6);
    expect(h.at(-1)!.expected).toBeGreaterThan(0);
  });
  it('the normal tail is accurate far out', () => {
    for (const [z, p] of [[0, 0.5], [1, 0.158655253931457], [5, 2.866515718791939e-7], [10, 7.61985302416e-24], [20, 2.75362411860623e-89]]) expect(normalTail(z) / p).toBeCloseTo(1, 7);
    expect(normalTail(7.0699) / normalTail(7.0701)).toBeCloseTo(1, 2);
  });
  it('margin accounts', () => {
    expect(marginAccount([0.1], 1).path[1].equity).toBeCloseTo(1.1, 12);
    expect(marginAccount([0.1], 3).path[1].equity).toBeCloseTo(1.3, 12);
    expect(marginAccount([-0.5], 2).wiped).toBe(1);
    expect(marginAccount([-0.5, 0.5], 2).path[2].equity).toBe(0);
    const c = marginAccount([-0.35], 2);
    expect(c.calls).toEqual([1]);
    expect(c.path[1].equity).toBeCloseTo(0.3, 12);
    expect(c.path[1].leverage).toBeCloseTo(2, 12);
    expect(dailyLeverage([-0.5], 3)[0]).toBe(-1);
  });
  it('LTCM arithmetic', () => {
    expect(LTCM.assets / LTCM.equity[0].equity).toBeGreaterThan(25);
    expect(equityAfter(125, 4.8, 0.02)).toBeCloseTo(2.3, 10);
    expect(rescueResidual()).toBeCloseTo(0.4, 10);
  });
});
