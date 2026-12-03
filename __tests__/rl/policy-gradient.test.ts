import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import { paramCount } from '@/lib/rl/nn';
import {
  CARTPOLE_DEFAULTS,
  CartPoleLearner,
  NORMAL_STEPS_PER_SECOND,
  DEFAULT_REWARD_POINTS,
  RewardCurve,
  clippedObjective,
  estimatorCovTrace,
  exactGradient,
  expectedReturn,
  gaussStats,
  klGauss,
  naturalStep,
  optimalBaseline,
  ppoStep,
  reinforceBatch,
  softmaxPolicy,
  vanillaStep,
  type GaussParams,
  type Vec2,
} from '@/lib/rl/policy-gradient';

/** The Gradient Cloud defaults. */
const REWARDS = [0.2, 1.0, 0.5];
const THETA: Vec2 = [0.5, -1];

describe('the two-parameter softmax problem', () => {
  it('has a normalised policy and an exact gradient that matches finite differences', () => {
    const rng = mulberry32(1);
    for (let k = 0; k < 20; k++) {
      const th: Vec2 = [rng() * 8 - 4, rng() * 8 - 4];
      const p = softmaxPolicy(th);
      expect(p[0] + p[1] + p[2]).toBeCloseTo(1, 12);
      const g = exactGradient(th, REWARDS);
      const h = 1e-5;
      const d0 = (expectedReturn([th[0] + h, th[1]], REWARDS) - expectedReturn([th[0] - h, th[1]], REWARDS)) / (2 * h);
      const d1 = (expectedReturn([th[0], th[1] + h], REWARDS) - expectedReturn([th[0], th[1] - h], REWARDS)) / (2 * h);
      expect(g[0]).toBeCloseTo(d0, 7);
      expect(g[1]).toBeCloseTo(d1, 7);
    }
  });

  it('REINFORCE is unbiased with and without a baseline', () => {
    const rng = mulberry32(7);
    const rewards = REWARDS.map((r) => r + 5);
    const g = exactGradient(THETA, rewards);
    const b = expectedReturn(THETA, rewards);
    const M = 4000;
    const N = 10;
    const sum = [0, 0];
    const sumNo = [0, 0];
    for (let i = 0; i < M; i++) {
      const s = reinforceBatch(THETA, rewards, N, b, rng);
      sum[0] += s.g[0];
      sum[1] += s.g[1];
      sumNo[0] += s.gNoBaseline[0];
      sumNo[1] += s.gNoBaseline[1];
    }
    // standard error of the no-baseline mean: √(tr / (N M)) ≈ 0.04 here
    const se = Math.sqrt(estimatorCovTrace(THETA, rewards, 0) / (N * M));
    for (let j = 0; j < 2; j++) {
      expect(Math.abs(sum[j] / M - g[j])).toBeLessThan(0.01);
      expect(Math.abs(sumNo[j] / M - g[j])).toBeLessThan(4 * se);
    }
  });

  it('the empirical covariance of batch estimates matches the exact trace / N', () => {
    const rng = mulberry32(3);
    const N = 20;
    const M = 4000;
    const est: Vec2[] = [];
    for (let i = 0; i < M; i++) est.push(reinforceBatch(THETA, REWARDS, N, 0, rng).gNoBaseline);
    const m = [0, 1].map((j) => est.reduce((a, e) => a + e[j], 0) / M);
    const tr = est.reduce((a, e) => a + (e[0] - m[0]) ** 2 + (e[1] - m[1]) ** 2, 0) / (M - 1);
    const exact = estimatorCovTrace(THETA, REWARDS, 0) / N;
    expect(Math.abs(tr / exact - 1)).toBeLessThan(0.08);
  });

  it('a baseline cuts the variance by a large factor, enormously so after a reward offset', () => {
    const b = expectedReturn(THETA, REWARDS);
    const ratio = estimatorCovTrace(THETA, REWARDS, 0) / estimatorCovTrace(THETA, REWARDS, b);
    expect(ratio).toBeGreaterThan(3);
    const shifted = REWARDS.map((r) => r + 10);
    const ratio10 = estimatorCovTrace(THETA, shifted, 0) / estimatorCovTrace(THETA, shifted, b + 10);
    expect(ratio10).toBeGreaterThan(1000);
    // an offset changes neither the true gradient nor the baselined variance
    expect(exactGradient(THETA, shifted)[0]).toBeCloseTo(exactGradient(THETA, REWARDS)[0], 12);
    expect(estimatorCovTrace(THETA, shifted, b + 10)).toBeCloseTo(estimatorCovTrace(THETA, REWARDS, b), 10);
  });

  it('the optimal constant baseline minimises the trace', () => {
    const bStar = optimalBaseline(THETA, REWARDS);
    const best = estimatorCovTrace(THETA, REWARDS, bStar);
    for (const d of [-0.2, -0.05, 0.05, 0.2]) {
      expect(estimatorCovTrace(THETA, REWARDS, bStar + d)).toBeGreaterThan(best);
    }
  });
});

describe('REINFORCE on CartPole', () => {
  it('the policy network has 226 parameters', () => {
    const L = new CartPoleLearner();
    expect(L.policy.sizes).toEqual([4, CARTPOLE_DEFAULTS.hidden, 2]);
    expect(paramCount(L.policy)).toBe(226);
  });

  it('with the demo defaults reaches a mean of ≥ 400 steps over 20 episodes within the default budget', () => {
    // The demo trains at 1500 environment steps per second at Normal speed, so
    // 30 seconds of training is 45,000 steps.
    const BUDGET_STEPS = 30 * NORMAL_STEPS_PER_SECOND;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const L = new CartPoleLearner({ seed });
      const t0 = performance.now();
      while (L.steps < BUDGET_STEPS && !(L.lengths.length >= 20 && L.recentMean(20) >= 400)) L.trainEpisode();
      const ms = performance.now() - t0;
      expect(L.recentMean(20)).toBeGreaterThanOrEqual(400);
      expect(L.steps).toBeLessThan(BUDGET_STEPS);
      // log for the report: episodes, steps, compute time
      console.log(`seed ${seed}: ${L.lengths.length} episodes, ${L.steps} steps (${(L.steps / NORMAL_STEPS_PER_SECOND).toFixed(1)} s at Normal speed), ${ms.toFixed(0)} ms compute`);
    }
  }, 60_000);

  it('learns more slowly and less stably without the baseline', () => {
    let withB = 0;
    let without = 0;
    for (const seed of [1, 2, 3]) {
      for (const baseline of [true, false]) {
        const L = new CartPoleLearner({ seed, baseline });
        for (let i = 0; i < 300; i++) L.trainEpisode();
        const total = L.lengths.reduce((a, b) => a + b, 0);
        if (baseline) withB += total;
        else without += total;
      }
    }
    expect(withB).toBeGreaterThan(1.2 * without);
  }, 60_000);
});

describe('trust regions on a Gaussian policy', () => {
  const curve = new RewardCurve(DEFAULT_REWARD_POINTS);
  const start: GaussParams = { mu: 0.3, logSigma: 0 };

  it('the reward curve passes through its control points', () => {
    curve.xs.forEach((x, i) => expect(curve.at(x)).toBeCloseTo(DEFAULT_REWARD_POINTS[i], 10));
  });

  it('quadrature gradients match finite differences', () => {
    const p: GaussParams = { mu: 0.7, logSigma: Math.log(0.6) };
    const g = gaussStats(curve, p);
    const h = 1e-5;
    const dMu = (gaussStats(curve, { ...p, mu: p.mu + h }).J - gaussStats(curve, { ...p, mu: p.mu - h }).J) / (2 * h);
    const dS = (gaussStats(curve, { ...p, logSigma: p.logSigma + h }).J - gaussStats(curve, { ...p, logSigma: p.logSigma - h }).J) / (2 * h);
    expect(g.gMu).toBeCloseTo(dMu, 3);
    expect(g.gS).toBeCloseTo(dS, 3);
  });

  it('KL between Gaussians is zero for equal ones and matches a known value', () => {
    expect(klGauss(start, start)).toBeCloseTo(0, 12);
    // KL(N(0,1) ‖ N(1,1)) = 1/2
    expect(klGauss({ mu: 0, logSigma: 0 }, { mu: 1, logSigma: 0 })).toBeCloseTo(0.5, 12);
  });

  it('the natural gradient takes a roughly constant KL per step, the vanilla gradient does not', () => {
    const delta = 0.02;
    let p = start;
    const kls: number[] = [];
    for (let k = 0; k < 25; k++) {
      const q = naturalStep(curve, p, delta);
      kls.push(klGauss(p, q));
      p = q;
    }
    for (const kl of kls) expect(Math.abs(kl / delta - 1)).toBeLessThan(0.25);
    expect(gaussStats(curve, p).J).toBeGreaterThan(0.95);

    let v = start;
    let maxVanilla = 0;
    for (let k = 0; k < 60; k++) {
      const q = vanillaStep(curve, v, 1.5);
      maxVanilla = Math.max(maxVanilla, klGauss(v, q));
      v = q;
    }
    expect(maxVanilla).toBeGreaterThan(5);
  });

  it('PPO keeps each update small and climbs the tall peak', () => {
    let p = start;
    let maxKl = 0;
    for (let k = 0; k < 60; k++) {
      const q = ppoStep(curve, p, 0.2);
      maxKl = Math.max(maxKl, klGauss(p, q));
      p = q;
    }
    expect(maxKl).toBeLessThan(0.1);
    expect(gaussStats(curve, p).J).toBeGreaterThan(0.95);
  });

  it('the clipped objective is flat beyond the clip on the side the advantage favours', () => {
    const e = 0.2;
    expect(clippedObjective(1.5, 1, e)).toBeCloseTo(1.2);
    expect(clippedObjective(0.5, 1, e)).toBeCloseTo(0.5);
    expect(clippedObjective(0.5, -1, e)).toBeCloseTo(-0.8);
    expect(clippedObjective(1.5, -1, e)).toBeCloseTo(-1.5);
  });
});
