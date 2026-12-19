import { describe, expect, it } from 'vitest';
import { SURFACES, basinMap, nearestMinimum, runOptimizer, stepsToConverge } from '@/lib/machine-learning/optim';
import {
  crossEntropyOnSigmoid,
  expectedCalibrationError,
  gaussianPair,
  gaussianPairTruth,
  logLossBits,
  logisticGradient,
  logisticLoss,
  logisticStep,
  reliability,
  sigmoid,
  softplusNeg,
  squaredOnSigmoid,
} from '@/lib/machine-learning/logistic';
import { numericalGradient } from '@/lib/machine-learning/autodiff';
import { makeDataset } from '@/lib/machine-learning/datasets';

describe('surfaces', () => {
  it('have gradients that match finite differences', () => {
    for (const s of Object.values(SURFACES)) {
      for (const p of [[0.3, -0.7], [-1.2, 1.1], [0.9, 0.2]] as [number, number][]) {
        const num = numericalGradient((v) => s.f([v[0], v[1]]), p, 1e-6);
        const g = s.grad(p);
        expect(g[0]).toBeCloseTo(num[0], 5);
        expect(g[1]).toBeCloseTo(num[1], 5);
      }
    }
  });

  it('list minima where the gradient vanishes', () => {
    for (const s of Object.values(SURFACES))
      for (const m of s.minima) {
        const g = s.grad(m);
        expect(Math.hypot(g[0], g[1])).toBeLessThan(1e-6);
      }
  });
});

describe('gradient descent', () => {
  const valley = SURFACES.valley;
  it('converges on the valley exactly when η < 2/λmax = 0.4', () => {
    expect(runOptimizer(valley, 'gd', valley.start, { lr: 0.39, beta: 0 }, 2000).diverged).toBe(false);
    const run = runOptimizer(valley, 'gd', valley.start, { lr: 0.39, beta: 0 }, 2000);
    expect(stepsToConverge(run, valley)).not.toBeNull();
    const bad = runOptimizer(valley, 'gd', valley.start, { lr: 0.41, beta: 0 }, 2000);
    expect(bad.diverged).toBe(true);
  });

  it('momentum beats plain descent on the narrow valley at a stable step', () => {
    const gd = stepsToConverge(runOptimizer(valley, 'gd', valley.start, { lr: 0.1, beta: 0 }, 3000), valley)!;
    const mom = stepsToConverge(runOptimizer(valley, 'momentum', valley.start, { lr: 0.1, beta: 0.8 }, 3000), valley)!;
    expect(mom).toBeLessThan(gd);
  });

  it('Adam reaches the banana minimum', () => {
    const r = SURFACES.rosenbrock;
    const run = runOptimizer(r, 'adam', r.start, { lr: 0.05, beta: 0.9 }, 5000);
    expect(stepsToConverge(run, r, 0.05)).not.toBeNull();
  });

  it('stays on a saddle without noise and leaves it with noise', () => {
    const s = SURFACES.saddle;
    const still = runOptimizer(s, 'gd', [-1.8, 0], { lr: 0.1, beta: 0 }, 500);
    const end = still.path[still.path.length - 1];
    expect(Math.hypot(end[0], end[1])).toBeLessThan(1e-6);
    const noisy = runOptimizer(s, 'gd', [-1.8, 0], { lr: 0.1, beta: 0, noise: 0.3, seed: 3 }, 500);
    expect(nearestMinimum(s, noisy.path[noisy.path.length - 1], 0.6)).toBeGreaterThanOrEqual(0);
  });

  it('divides the three-wells plane into basins, every well owning some', () => {
    const map = basinMap(SURFACES.wells, 16, 0.2, 600);
    for (let k = 0; k < 3; k++) expect(map.includes(k)).toBe(true);
  });
});

describe('logistic regression', () => {
  const data = makeDataset('blobs', 80, 0.2, 5);
  it('has the gradient (σ(z) − y)·x, matching finite differences', () => {
    const m = { w1: 0.3, w2: -0.4, b: 0.1 };
    const g = logisticGradient(m, data, 0.1);
    const num = numericalGradient((v) => logisticLoss({ w1: v[0], w2: v[1], b: v[2] }, data, 0.1), [m.w1, m.w2, m.b]);
    expect(g.w1).toBeCloseTo(num[0], 7);
    expect(g.w2).toBeCloseTo(num[1], 7);
    expect(g.b).toBeCloseTo(num[2], 7);
  });

  it('training lowers the loss every step at a small learning rate', () => {
    let m = { w1: 0, w2: 0, b: 0 };
    let prev = logisticLoss(m, data);
    for (let i = 0; i < 100; i++) {
      m = logisticStep(m, data, 0.5);
      const l = logisticLoss(m, data);
      expect(l).toBeLessThanOrEqual(prev + 1e-12);
      prev = l;
    }
  });

  it('weights grow without bound on separable data unless regularised', () => {
    const sep = [{ x: -1, y: 0, label: 0 }, { x: 1, y: 0, label: 1 }];
    let m = { w1: 0, w2: 0, b: 0 };
    let r = { w1: 0, w2: 0, b: 0 };
    for (let i = 0; i < 3000; i++) {
      m = logisticStep(m, sep, 1);
      r = logisticStep(r, sep, 1, 0.1);
    }
    expect(m.w1).toBeGreaterThan(5);
    expect(r.w1).toBeLessThan(3);
  });

  it('computes log(1 + e^−z) stably', () => {
    expect(softplusNeg(1000)).toBeCloseTo(0, 12);
    expect(softplusNeg(-1000)).toBeCloseTo(1000, 9);
    expect(sigmoid(-1000)).toBe(0);
  });

  it('cross-entropy keeps a strong gradient when confidently wrong; squared error loses it', () => {
    const ce = crossEntropyOnSigmoid(-8, 1);
    const sq = squaredOnSigmoid(-8, 1);
    expect(Math.abs(ce.dz)).toBeGreaterThan(0.99);
    expect(Math.abs(sq.dz)).toBeLessThan(0.001);
  });
});

describe('calibration', () => {
  it('the true probabilities are well calibrated; overconfident ones are not', () => {
    const data = gaussianPair(4000, 0.6, 0.8, 2);
    const labels = data.map((p) => p.label);
    const truth = data.map((p) => gaussianPairTruth(0.6, 0.8, p.x));
    const over = data.map((p) => sigmoid(4 * Math.log(gaussianPairTruth(0.6, 0.8, p.x) / (1 - gaussianPairTruth(0.6, 0.8, p.x)))));
    const eTrue = expectedCalibrationError(reliability(truth, labels));
    const eOver = expectedCalibrationError(reliability(over, labels));
    expect(eTrue).toBeLessThan(0.03);
    expect(eOver).toBeGreaterThan(0.1);
    expect(logLossBits(over, labels)).toBeGreaterThan(logLossBits(truth, labels));
  });
});
