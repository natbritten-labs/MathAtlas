import { describe, expect, it } from 'vitest';
import {
  FAIR_YARD_SALE,
  createEconomy,
  fortunePaths,
  runTrades,
  totalWealth,
  trade,
  typicalFortune,
} from '@/lib/economics/emergent-economies/yard-sale';
import { gini, logHistogram, lorenz, topShare } from '@/lib/economics/emergent-economies/stats';

describe('inequality measures', () => {
  it('gives the Gini coefficient of simple distributions', () => {
    expect(gini([5, 5, 5, 5])).toBe(0);
    expect(gini([0, 0, 0, 10])).toBeCloseTo(0.75, 12);
    // Σ(2i − n − 1)xᵢ = −3 − 2 + 3 + 12 = 10, over n·Σx = 40
    expect(gini([4, 1, 3, 2])).toBeCloseTo(0.25, 12);
  });

  it('draws the Lorenz curve from (0, 0) to (1, 1), on the diagonal for equal shares', () => {
    const l = lorenz([2, 2, 2, 2], 4, 8);
    expect(l[0]).toEqual([0, 0]);
    expect(l[8]).toEqual([1, 1]);
    for (const [x, y] of l) expect(y).toBeCloseTo(x, 12);
    const skewed = lorenz([1, 1, 1, 7], 4, 4);
    expect(skewed[3][1]).toBeCloseTo(0.3, 12);
  });

  it('reports top shares and keeps everyone in the log histogram', () => {
    expect(topShare([1, 1, 1, 1, 1, 1, 1, 1, 1, 11], 0.1)).toBeCloseTo(0.55, 12);
    const h = logHistogram([0, 0.5, 1, 10, 100, 1e9], 1, 100, 4);
    expect(h.reduce((a, b) => a + b, 0)).toBe(6);
    expect(h[0]).toBe(3);
    expect(h[3]).toBe(2);
  });
});

describe('the yard-sale trade', () => {
  it('stakes a fraction of the poorer agent’s wealth and conserves money', () => {
    const e = createEconomy(2);
    e.wealth.set([100, 40]);
    const t = trade(e, FAIR_YARD_SALE, 0, 1);
    expect(t.amount).toBeCloseTo(8, 12);
    expect(totalWealth(e)).toBeCloseTo(140, 10);
    expect([[108, 32], [92, 48]]).toContainEqual(Array.from(e.wealth));
  });

  it('condenses wealth toward oligarchy from perfect equality', () => {
    const e = createEconomy(500, 1);
    runTrades(e, FAIR_YARD_SALE, 100_000);
    const early = gini(e.wealth);
    runTrades(e, FAIR_YARD_SALE, 400_000);
    const late = gini(e.wealth);
    expect(early).toBeGreaterThan(0.6);
    expect(late).toBeGreaterThan(early);
    expect(late).toBeGreaterThan(0.93);
    expect(totalWealth(e)).toBeCloseTo(50_000, 6);
  });

  it('settles at a stable inequality when a little is redistributed', () => {
    const rules = { ...FAIR_YARD_SALE, tax: 0.05 };
    const e = createEconomy(500, 1);
    runTrades(e, rules, 200_000);
    const a = gini(e.wealth);
    runTrades(e, rules, 200_000);
    const b = gini(e.wealth);
    expect(a).toBeLessThan(0.45);
    expect(Math.abs(a - b)).toBeLessThan(0.04);
    expect(totalWealth(e)).toBeCloseTo(50_000, 6);
  });

  it('gives an exponential distribution (Gini about ½) under random reshuffling', () => {
    const e = createEconomy(1000, 2);
    runTrades(e, { ...FAIR_YARD_SALE, rule: 'reshuffle' }, 300_000);
    expect(gini(e.wealth)).toBeGreaterThan(0.45);
    expect(gini(e.wealth)).toBeLessThan(0.55);
  });

  it('condenses faster when the richer agent has an edge', () => {
    const fair = createEconomy(300, 3);
    const tilted = createEconomy(300, 3);
    runTrades(fair, FAIR_YARD_SALE, 30_000);
    runTrades(tilted, { ...FAIR_YARD_SALE, advantage: 0.5 }, 30_000);
    expect(gini(tilted.wealth)).toBeGreaterThan(gini(fair.wealth));
  });
});

describe('fair multiplicative bets', () => {
  it('keep the average fortune but shrink the typical one', () => {
    const f = 0.2;
    const steps = 200;
    const count = 4000;
    const paths = fortunePaths(count, steps, f, 1);
    const finals = Array.from({ length: count }, (_, p) => paths[p * (steps + 1) + steps]).sort((a, b) => a - b);
    const median = finals[count / 2];
    expect(typicalFortune(f, steps)).toBeCloseTo(Math.pow(0.96, 100), 12);
    // the median sits on the typical path to within a step or two of luck
    expect(median).toBeGreaterThan(typicalFortune(f, steps) * 0.4);
    expect(median).toBeLessThan(typicalFortune(f, steps) * 2.5);
    expect(finals.filter((w) => w < 1).length / count).toBeGreaterThan(0.85);
    // the expectation after one flip is exactly 1
    expect(0.5 * (1 + f) + 0.5 * (1 - f)).toBe(1);
  });
});
