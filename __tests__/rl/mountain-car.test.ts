import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import { GOAL_X, SarsaMountainCar, V_MAX, X_MIN, mcReset, mcStep, runPolicy } from '@/lib/rl/mountain-car';

describe('mountain car dynamics', () => {
  it('follow vₜ₊₁ = bound(vₜ + 0.001a − 0.0025 cos 3xₜ), xₜ₊₁ = bound(xₜ + vₜ₊₁)', () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 300; i++) {
      const s = { x: -1.1 + 1.5 * rng(), v: -0.06 + 0.12 * rng() };
      const a = [-1, 0, 1][i % 3];
      const r = mcStep(s, a);
      const v = Math.max(-0.07, Math.min(0.07, s.v + 0.001 * a - 0.0025 * Math.cos(3 * s.x)));
      const x = Math.max(-1.2, Math.min(0.5, s.x + v));
      expect(r.state.x).toBeCloseTo(x, 14);
      if (x > -1.2) expect(r.state.v).toBeCloseTo(v, 14);
      expect(r.reward).toBe(-1);
      expect(r.done).toBe(x >= 0.5);
    }
  });

  it('clamps velocity and zeroes it at the left wall', () => {
    expect(mcStep({ x: 0, v: 0.07 }, 1).state.v).toBeLessThanOrEqual(V_MAX);
    const r = mcStep({ x: -1.19, v: -0.05 }, -1);
    expect(r.state.x).toBe(X_MIN);
    expect(r.state.v).toBe(0);
  });

  it('starts at rest in [−0.6, −0.4]', () => {
    const rng = mulberry32(2);
    for (let i = 0; i < 100; i++) {
      const s = mcReset(rng);
      expect(s.v).toBe(0);
      expect(s.x).toBeGreaterThanOrEqual(-0.6);
      expect(s.x).toBeLessThanOrEqual(-0.4);
    }
  });

  it('the engine alone cannot climb: full throttle from the valley never reaches the goal', () => {
    expect(runPolicy({ x: -0.5, v: 0 }, () => 1, 2000)).toBe(2000);
  });

  it('pushing in the direction of the velocity rocks the car to the goal', () => {
    const rng = mulberry32(3);
    for (let i = 0; i < 20; i++) {
      const steps = runPolicy(mcReset(rng), (s) => (s.v < 0 ? -1 : 1));
      expect(steps).toBeLessThan(200);
    }
  });
});

describe('semi-gradient SARSA with tile coding', () => {
  it('starts with optimistic zero values everywhere', () => {
    const agent = new SarsaMountainCar(mulberry32(4));
    expect(agent.costToGo(-0.5, 0)).toBe(0);
  });

  it('with the demo defaults (8 tilings of 8 × 8, α = 0.5/8, ε = 0) it learns to climb within 40 episodes', () => {
    for (const seed of [1, 2, 3]) {
      const agent = new SarsaMountainCar(mulberry32(seed));
      const lengths = agent.runEpisodes(60);
      expect(lengths[0]).toBeGreaterThan(500); // the first episode is long
      const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
      expect(avg(lengths.slice(30, 40))).toBeLessThan(200);
      expect(avg(lengths.slice(50, 60))).toBeLessThan(200);
      // the whole run is cheap enough to fast-forward in the browser
      expect(agent.totalSteps).toBeLessThan(20000);
      // states near the goal are learned to be cheaper than the bottom of the valley
      expect(agent.costToGo(0.4, 0.04)).toBeLessThan(agent.costToGo(-0.5, 0));
    }
  });

  it('records each episode’s trajectory, ending at the goal', () => {
    const agent = new SarsaMountainCar(mulberry32(5));
    agent.runEpisodes(3);
    const traj = agent.lastTrajectory;
    expect(traj.length).toBe(agent.episodeLengths[2] + 1);
    expect(traj[traj.length - 1].x).toBeGreaterThanOrEqual(GOAL_X);
  });
});
