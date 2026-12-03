import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import {
  MAXBIAS_DEFAULTS,
  MaxBiasExperiment,
  OPTIMAL_LEFT_FRACTION,
  drawEstimators,
  expectedMaxStdNormal,
  normalCdf,
} from '@/lib/rl/maximization-bias';

describe('the maximum of noisy estimates', () => {
  it('E[max of n standard normals] matches known values', () => {
    expect(expectedMaxStdNormal(1)).toBe(0);
    expect(expectedMaxStdNormal(2)).toBeCloseTo(1 / Math.sqrt(Math.PI), 4);
    expect(expectedMaxStdNormal(3)).toBeCloseTo(3 / (2 * Math.sqrt(Math.PI)), 4);
    expect(expectedMaxStdNormal(10)).toBeCloseTo(1.5388, 3);
    expect(normalCdf(0)).toBeCloseTo(0.5, 7);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 6);
  });

  it('the single estimator is biased upwards by σ/√k · E[max]; the double estimator is unbiased', () => {
    const rng = mulberry32(2);
    for (const [n, sigma, k] of [
      [10, 1, 1],
      [4, 2, 4],
      [20, 1, 9],
    ]) {
      const M = 20000;
      let single = 0;
      let double = 0;
      for (let i = 0; i < M; i++) {
        const d = drawEstimators(n, sigma, k, rng);
        single += d.single / M;
        double += d.double / M;
      }
      const sd = sigma / Math.sqrt(k);
      expect(single).toBeCloseTo(sd * expectedMaxStdNormal(n), 1);
      expect(Math.abs(double)).toBeLessThan((4 * sd) / Math.sqrt(M));
    }
  });

  it('with unequal true values the double estimator underestimates the best value', () => {
    const rng = mulberry32(3);
    const truth = [0, -0.2, -0.4, -0.6];
    let double = 0;
    const M = 20000;
    for (let i = 0; i < M; i++) double += drawEstimators(4, 1, 1, rng, truth).double / M;
    expect(double).toBeLessThan(0);
  });
});

describe('the maximisation-bias MDP', () => {
  it('Q-learning goes left far more than 5% early on; Double Q-learning does not', () => {
    const ex = new MaxBiasExperiment({ seed: 1 });
    ex.advance(1000);
    const q = ex.meanLeft('q', 40, 60);
    const dq = ex.meanLeft('double', 40, 60);
    expect(MAXBIAS_DEFAULTS.actionsAtB).toBe(10);
    expect(q).toBeGreaterThan(0.2);
    expect(dq).toBeLessThan(0.15);
    // Both settle near the ε-greedy floor of 5% eventually.
    expect(ex.meanLeft('double', 250, 300)).toBeLessThan(OPTIMAL_LEFT_FRACTION + 0.04);
    expect(ex.meanLeft('q', 250, 300)).toBeLessThan(q);
    // Episode 1 is a coin flip for both.
    expect(ex.leftFraction('q')[0]).toBeCloseTo(0.5, 1);
    // Q-learning’s estimate of Q(A, left) climbs above zero although its true value is −0.1.
    expect(Math.max(...ex.meanQLeft('q').slice(0, 100))).toBeGreaterThan(0.05);
    expect(Math.max(...ex.meanQLeft('double').slice(0, 100))).toBeLessThan(0.02);
  });
});
