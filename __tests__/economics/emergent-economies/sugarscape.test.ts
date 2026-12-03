import { describe, expect, it } from 'vitest';
import {
  createSugarscape,
  mountainCapacity,
  mrs,
  summarize,
  sugarscapeStep,
  tradePair,
  wealths,
  welfare,
  type SugarAgent,
} from '@/lib/economics/emergent-economies/sugarscape';
import { gini } from '@/lib/economics/emergent-economies/stats';

const agent = (sugar: number, spice: number, m1: number, m2: number): SugarAgent => ({
  id: 0, x: 0, y: 0, px: 0, py: 0, sugar, spice, sugarMetabolism: m1, spiceMetabolism: m2, vision: 1, age: 0, maxAge: 100,
});

describe('the landscape', () => {
  it('has two terraced mountains from 0 to 4', () => {
    const cap = mountainCapacity(50, [[35, 15], [15, 35]]);
    expect(cap[15 * 50 + 35]).toBe(4);
    expect(cap[35 * 50 + 15]).toBe(4);
    expect(cap[0]).toBe(0);
    expect(Math.max(...cap)).toBe(4);
    expect(new Set(cap).size).toBe(5);
  });
});

describe('foraging', () => {
  it('never puts two agents on one cell', () => {
    const s = createSugarscape({ seed: 2 });
    for (let k = 0; k < 30; k++) sugarscapeStep(s);
    const cells = new Set(s.agents.map((a) => a.y * 50 + a.x));
    expect(cells.size).toBe(s.agents.length);
    for (const a of s.agents) expect(s.occupant[a.y * 50 + a.x]).toBe(a.id + 1);
  });

  it('falls to a carrying capacity, selecting for low metabolism and long sight', () => {
    const s = createSugarscape({ seed: 1 });
    const start = summarize(s);
    for (let k = 0; k < 200; k++) sugarscapeStep(s);
    const end = summarize(s);
    expect(end.population).toBeLessThan(300);
    expect(end.population).toBeGreaterThan(150);
    expect(end.meanMetabolism).toBeLessThan(start.meanMetabolism - 0.5);
    expect(end.meanVision).toBeGreaterThan(start.meanVision);
  });

  it('grows a skewed wealth distribution when agents age and are replaced', () => {
    const s = createSugarscape({ seed: 1, replacement: true });
    const before = gini(wealths(s));
    for (let k = 0; k < 300; k++) sugarscapeStep(s);
    expect(s.agents.length).toBe(400);
    expect(before).toBeLessThan(0.3);
    expect(gini(wealths(s))).toBeGreaterThan(0.4);
  });
});

describe('sugar and spice', () => {
  it('uses Epstein and Axtell’s welfare and marginal rate of substitution', () => {
    const a = agent(16, 4, 1, 1);
    expect(welfare(a)).toBeCloseTo(8, 12);
    // 4 steps of spice left against 16 of sugar: a quarter of a unit of spice per sugar
    expect(mrs(a)).toBeCloseTo(0.25, 12);
  });

  it('trades until neither side can gain, conserving goods and raising both welfares', () => {
    const a = agent(30, 2, 1, 1);
    const b = agent(2, 30, 1, 1);
    const wa = welfare(a);
    const wb = welfare(b);
    const prices: number[] = [];
    const n = tradePair(a, b, (p) => prices.push(p));
    expect(n).toBeGreaterThan(5);
    expect(a.sugar + b.sugar).toBeCloseTo(32, 9);
    expect(a.spice + b.spice).toBeCloseTo(32, 9);
    expect(welfare(a)).toBeGreaterThan(wa);
    expect(welfare(b)).toBeGreaterThan(wb);
    expect(prices.length).toBe(n);
    // symmetric agents end near an even split, at a price near 1
    expect(Math.abs(mrs(a) - mrs(b))).toBeLessThan(1);
  });

  it('supports more people when neighbours can trade', () => {
    const run = (trade: boolean) => {
      const s = createSugarscape({ seed: 1, spice: true, trade });
      let total = 0;
      for (let k = 0; k < 300; k++) {
        sugarscapeStep(s);
        if (k >= 200) total += s.agents.length;
      }
      return total / 100;
    };
    expect(run(true)).toBeGreaterThan(run(false) + 5);
  });
});
