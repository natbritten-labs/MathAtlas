import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import { BairdRun, DEFAULT_BAIRD, bairdFeatures, bairdInitialWeights, verdict, type BairdConfig } from '@/lib/rl/baird';

const run = (over: Partial<BairdConfig>, steps: number, seed = 1) => {
  const r = new BairdRun({ ...DEFAULT_BAIRD, ...over }, mulberry32(seed));
  const norms: number[] = [];
  for (let i = 0; i < steps; i++) {
    r.step();
    norms.push(r.weightNorm());
  }
  return { r, norms };
};

describe('Baird’s counterexample', () => {
  it('has the textbook features and initial values', () => {
    const X = bairdFeatures(true);
    expect(X[0]).toEqual([2, 0, 0, 0, 0, 0, 0, 1]);
    expect(X[6]).toEqual([0, 0, 0, 0, 0, 0, 1, 2]);
    const r = new BairdRun(DEFAULT_BAIRD, mulberry32(1));
    expect(r.values()).toEqual([3, 3, 3, 3, 3, 3, 12]);
    const tab = new BairdRun({ ...DEFAULT_BAIRD, approximation: false }, mulberry32(1));
    expect(tab.values()).toEqual(r.values());
    expect(Array.from(bairdInitialWeights(true))).toEqual([1, 1, 1, 1, 1, 1, 10, 1]);
  });

  it('w = 0 is an exact fixed point: zero values, zero Bellman error', () => {
    const r = new BairdRun(DEFAULT_BAIRD, mulberry32(1));
    r.w.fill(0);
    expect(r.valueError()).toBe(0);
    expect(r.bellmanError()).toBe(0);
    for (let i = 0; i < 100; i++) r.step();
    expect(r.weightNorm()).toBe(0);
  });

  it('semi-gradient off-policy TD diverges: ‖w‖ passes 10³ within 3000 sampled steps', () => {
    for (const seed of [1, 2, 3]) {
      const { r, norms } = run({}, 3000, seed);
      expect(r.weightNorm()).toBeGreaterThan(1e3);
      expect(verdict(norms, norms[0], r.blownUp)).toBe('diverging');
    }
  });

  it('even expected, DP-style semi-gradient updates diverge', () => {
    const { r } = run({ updates: 'expected' }, 3000);
    expect(r.weightNorm()).toBeGreaterThan(1e3);
  });

  it('removing any one leg of the triad keeps the weights bounded', () => {
    for (const leg of [{ approximation: false }, { bootstrap: false }, { offPolicy: false }] as Partial<BairdConfig>[]) {
      for (const updates of ['sampled', 'expected'] as const) {
        const { r, norms } = run({ ...leg, updates }, 10000);
        expect(Math.max(...norms)).toBeLessThan(50);
        expect(r.blownUp).toBe(false);
        expect(verdict(norms, norms[0], r.blownUp)).toBe('stable');
      }
    }
  });

  it('on-policy and Monte Carlo variants drive the value error toward zero', () => {
    expect(run({ offPolicy: false }, 10000).r.valueError()).toBeLessThan(1); // from 5.3
    expect(run({ bootstrap: false }, 5000).r.valueError()).toBeLessThan(1e-3);
  });

  it('TDC stays bounded and shrinks the Bellman error, with all three legs on', () => {
    for (const updates of ['sampled', 'expected'] as const) {
      const { r, norms } = run({ learner: 'tdc', updates }, 10000);
      expect(Math.max(...norms)).toBeLessThan(15);
      const start = new BairdRun({ ...DEFAULT_BAIRD, learner: 'tdc' }, mulberry32(1)).bellmanError();
      expect(r.bellmanError()).toBeLessThan(start / 10);
      expect(verdict(norms, norms[0], r.blownUp)).toBe('stable');
    }
  });

  it('stops cleanly once the weights overflow', () => {
    const { r } = run({}, 40000);
    expect(r.blownUp).toBe(true);
    expect(r.step()).toBe(false);
  });
});
