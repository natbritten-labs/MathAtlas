import { describe, expect, it } from 'vitest';
import { countSolutions, mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import {
  PhaseSampler,
  alphaGrid,
  hardestRatio,
  instanceSeed,
  median,
  sampleRatio,
  solveInstance,
} from '@/lib/complexity/phase';

describe('alphaGrid', () => {
  it('runs from 2 to 7 in quarter steps with exact values', () => {
    const g = alphaGrid();
    expect(g).toHaveLength(21);
    expect(g[0]).toBe(2);
    expect(g[9]).toBe(4.25);
    expect(g[20]).toBe(7);
  });
});

describe('median', () => {
  it('handles odd and even lengths without mutating the input', () => {
    const v = [5, 1, 3];
    expect(median(v)).toBe(3);
    expect(v).toEqual([5, 1, 3]);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNaN();
  });
});

describe('solveInstance', () => {
  it('agrees with brute-force model counting on small instances', () => {
    for (let i = 0; i < 150; i++) {
      const n = 6 + (i % 7);
      const alpha = 2 + (i % 21) * 0.25;
      const seed = 99;
      const out = solveInstance(n, alpha, seed, i);
      const f = randomKCnf(n, Math.round(alpha * n), 3, mulberry32(instanceSeed(seed, n, alpha, i)));
      expect(out.aborted).toBe(false);
      expect(out.satisfiable).toBe(countSolutions(f) > 0);
    }
  });

  it('reports aborted runs when the node budget is tiny', () => {
    let aborted = 0;
    for (let i = 0; i < 20; i++) if (solveInstance(60, 4.25, 1, i, { maxNodes: 3 }).aborted) aborted++;
    expect(aborted).toBeGreaterThan(0);
  });
});

describe('sampleRatio', () => {
  it('n = 20: nearly all satisfiable at α = 2, nearly none at α = 7', () => {
    expect(sampleRatio(20, 2, 60, 7).satFraction).toBeGreaterThan(0.9);
    expect(sampleRatio(20, 7, 60, 7).satFraction).toBeLessThan(0.1);
  });

  it('is deterministic for a fixed seed and changes with the seed', () => {
    const a = sampleRatio(30, 4.25, 30, 123);
    const b = sampleRatio(30, 4.25, 30, 123);
    const c = sampleRatio(30, 4.25, 30, 124);
    expect(b).toEqual(a);
    expect(c.nodes).not.toEqual(a.nodes);
  });

  it('keeps its bookkeeping consistent', () => {
    const s = sampleRatio(25, 4.5, 40, 5);
    expect(s.count).toBe(40);
    expect(s.nodes).toHaveLength(40);
    expect(s.satFraction).toBeCloseTo(s.satCount / (s.count - s.aborted));
    expect(s.medianNodes).toBe(median(s.nodes));
  });
});

describe('PhaseSampler', () => {
  it('gives the same answer however the work is sliced', () => {
    const alphas = [3, 4.25, 5.5];
    const whole = alphas.map((a) => sampleRatio(24, a, 12, 42));
    const sliced = new PhaseSampler(24, alphas, 12, 42);
    // a fake clock that advances 1 ms per reading, so each step() does a few instances
    let t = 0;
    const clock = () => t++;
    let slices = 0;
    while (!sliced.step(3, clock)) slices++;
    expect(slices).toBeGreaterThan(3);
    expect(sliced.done).toBe(sliced.total);
    expect(sliced.results).toEqual(whole);
    expect(sliced.stepOne()).toBe(false);
  });

  it('visits ratios round-robin so a partial sweep covers every α', () => {
    const s = new PhaseSampler(20, alphaGrid(), 10, 1);
    for (let i = 0; i < 21; i++) s.stepOne();
    expect(s.results.every((r) => r.count === 1)).toBe(true);
  });

  it('n = 40: the hardness peak (median DPLL nodes) sits between 3.5 and 5.5', () => {
    const s = new PhaseSampler(40, alphaGrid(), 30, 2026);
    while (!s.step(1000));
    const peak = hardestRatio(s.results);
    expect(peak).toBeGreaterThanOrEqual(3.5);
    expect(peak).toBeLessThanOrEqual(5.5);
    // and the satisfiable fraction falls through one half in the same window
    const crossing = s.results.find((r) => r.satFraction < 0.5)!.alpha;
    expect(crossing).toBeGreaterThanOrEqual(3.75);
    expect(crossing).toBeLessThanOrEqual(5);
  });
});
