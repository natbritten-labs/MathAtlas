import { describe, expect, it } from 'vitest';
import { GRID_PRESETS, buildGridMDP, cellIndex, parseGrid } from '@/lib/rl/gridworld';
import { qFromV, valueIteration } from '@/lib/rl/mdp';
import { mulberry32 } from '@/lib/rl/random';
import {
  CLIFF_SPEC,
  RW_TRUE,
  TDControl,
  averageRmsCurve,
  cliffEnv,
  episodesUntilSolved,
  expectedValue,
  generateMaze,
  greedyPath,
  gridEnv,
  monteCarloUpdate,
  randomWalkEpisode,
  randomWalkInitialV,
  randomWalkRms,
  shortestPathLength,
  tdZeroUpdate,
} from '@/lib/rl/td';
import { DEMO_MAZE_SEED, TRACE_DEFAULTS } from '@/components/ReinforcementLearning/TD/settings';

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

describe('the random walk', () => {
  it('true values are k/6 and episodes start at C and leave at an end', () => {
    expect(RW_TRUE.slice(1, 6)).toEqual([1, 2, 3, 4, 5].map((k) => k / 6));
    const rng = mulberry32(3);
    let rightExits = 0;
    for (let i = 0; i < 4000; i++) {
      const ep = randomWalkEpisode(rng);
      expect(ep.states[0]).toBe(3);
      expect(ep.states.length).toBe(ep.rewards.length + 1);
      const last = ep.states[ep.states.length - 1];
      expect([0, 6]).toContain(last);
      if (last === 6) rightExits++;
      expect(ep.rewards.reduce((a, b) => a + b, 0)).toBe(last === 6 ? 1 : 0);
    }
    // From C the chance of leaving on the right is V(C) = 1/2.
    expect(rightExits / 4000).toBeCloseTo(0.5, 1);
  });

  it('TD(0) and Monte Carlo updates move toward their targets', () => {
    const V = randomWalkInitialV();
    const delta = tdZeroUpdate(V, 5, 1, 6, true, 0.1);
    expect(delta).toBeCloseTo(0.5);
    expect(V[5]).toBeCloseTo(0.55);
    const W = randomWalkInitialV();
    const G = monteCarloUpdate(W, { states: [3, 4, 3, 4, 5, 6], rewards: [0, 0, 0, 0, 1] }, 0.5);
    expect(G).toEqual([1, 1, 1, 1, 1]);
    // every-visit: C visited twice → 0.5 → 0.75 → 0.875
    expect(W[3]).toBeCloseTo(0.875);
    const F = randomWalkInitialV();
    monteCarloUpdate(F, { states: [3, 4, 3, 4, 5, 6], rewards: [0, 0, 0, 0, 1] }, 0.5, 1, true);
    expect(F[3]).toBeCloseTo(0.75);
  });

  it('with Sutton & Barto’s step sizes, TD beats constant-α MC after 100 episodes (100 runs)', () => {
    const td = [0.05, 0.1, 0.15].map((a) => averageRmsCurve('td', a, 100, 100, 1)[100]);
    const mc = [0.01, 0.02, 0.03, 0.04].map((a) => averageRmsCurve('mc', a, 100, 100, 1)[100]);
    // measured: TD 0.036, 0.054, 0.068; MC 0.098, 0.080, 0.091, 0.104
    for (const e of td) expect(e).toBeLessThan(0.075);
    for (const e of mc) expect(e).toBeGreaterThan(0.075);
    expect(Math.min(...td)).toBeLessThan(0.05);
    expect(Math.min(...mc)).toBeLessThan(0.09);
    // both start from the same error: all estimates 0.5
    expect(averageRmsCurve('td', 0.1, 1, 1)[0]).toBeCloseTo(randomWalkRms(randomWalkInitialV()));
  });
});

describe('cliff walking', () => {
  it('falling costs −100 and returns the agent to the start without ending the episode', () => {
    const env = cliffEnv();
    const start = env.start;
    expect(start).toBe(cellIndex(CLIFF_SPEC, 0, 3));
    const r = env.step(start, 1, mulberry32(1));
    expect(r).toEqual({ next: start, reward: -100, done: false, fell: true });
    const up = env.step(start, 0, mulberry32(1));
    expect(up).toEqual({ next: cellIndex(CLIFF_SPEC, 0, 2), reward: -1, done: false });
    const g = env.step(cellIndex(CLIFF_SPEC, 11, 2), 2, mulberry32(1));
    expect(g.done).toBe(true);
    expect(g.reward).toBe(-1);
  });

  const edgeInterior = (s: number) => s >= cellIndex(CLIFF_SPEC, 1, 2) && s <= cellIndex(CLIFF_SPEC, 10, 2);

  it('Q-learning (ε = 0.1, α = 0.5) learns the optimal 13-step path along the edge', () => {
    for (const seed of [1, 2, 3]) {
      const L = new TDControl(cliffEnv(), { method: 'qlearning', alpha: 0.5, gamma: 1, epsilon: 0.1, seed });
      for (let e = 0; e < 500; e++) L.runEpisode();
      const p = greedyPath(L.env, L.Q);
      expect(p.reachedGoal).toBe(true);
      expect(p.states.length - 1).toBe(13);
      expect(p.states.filter(edgeInterior).length).toBe(10);
    }
  });

  it('SARSA (ε fixed at 0.1) learns a path that keeps off the edge row, and earns more online', () => {
    let reached = 0;
    let safe = 0;
    let checks = 0;
    for (const seed of [1, 2, 3, 4]) {
      const S = new TDControl(cliffEnv(), { method: 'sarsa', alpha: 0.5, gamma: 1, epsilon: 0.1, seed });
      const Q = new TDControl(cliffEnv(), { method: 'qlearning', alpha: 0.5, gamma: 1, epsilon: 0.1, seed });
      for (let e = 1; e <= 800; e++) {
        S.runEpisode();
        Q.runEpisode();
        if (e >= 300 && e % 50 === 0) {
          checks++;
          const p = greedyPath(S.env, S.Q);
          if (p.reachedGoal) {
            reached++;
            if (p.states.filter(edgeInterior).length <= 2) safe++;
          }
        }
      }
      const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      // measured ≈ −24 for SARSA and ≈ −55 for Q-learning
      expect(avg(S.returns.slice(-200))).toBeGreaterThan(avg(Q.returns.slice(-200)) + 15);
    }
    expect(reached / checks).toBeGreaterThan(0.7);
    expect(safe / reached).toBeGreaterThan(0.8);
  });

  it('with ε = 0 both become the same greedy learner and find the edge path', () => {
    for (const method of ['qlearning', 'sarsa'] as const) {
      const L = new TDControl(cliffEnv(), { method, alpha: 0.5, gamma: 1, epsilon: 0, seed: 1 });
      for (let e = 0; e < 300; e++) L.runEpisode();
      expect(greedyPath(L.env, L.Q).states.length - 1).toBe(13);
    }
  });

  it('Expected SARSA lands between them, and its target is the ε-greedy average', () => {
    expect(expectedValue([1, 3, 3, 0], 0.2)).toBeCloseTo(0.05 * 7 + 0.8 * 3);
    const L = new TDControl(cliffEnv(), { method: 'expected-sarsa', alpha: 0.5, gamma: 1, epsilon: 0.1, seed: 1 });
    for (let e = 0; e < 500; e++) L.runEpisode();
    const len = greedyPath(L.env, L.Q).states.length - 1;
    expect(len).toBeGreaterThanOrEqual(13);
    expect(len).toBeLessThanOrEqual(17);
  });
});

describe('control converges to dynamic programming', () => {
  it('Q-learning on a small deterministic gridworld reaches valueIteration’s Q*', () => {
    const spec = parseGrid(GRID_PRESETS.classic, { slip: 0, stepReward: -0.04 });
    const mdp = buildGridMDP(spec);
    const gamma = 0.9;
    const Qstar = qFromV(mdp, valueIteration(mdp, gamma, { tol: 1e-12 }).V, gamma);
    const L = new TDControl(gridEnv(spec), { method: 'qlearning', alpha: 0.5, gamma, epsilon: 0.5, seed: 4 });
    for (let e = 0; e < 3000; e++) L.runEpisode();
    let worst = 0;
    for (let s = 0; s < mdp.nStates; s++) {
      if (mdp.terminal[s] || spec.cells[s] === 'wall') continue;
      for (let a = 0; a < 4; a++) worst = Math.max(worst, Math.abs(L.Q[s][a] - Qstar[s][a]));
    }
    expect(worst).toBeLessThan(1e-4);
  });

  it('SARSA(λ) with λ = 0 is exactly one-step SARSA', () => {
    const spec = generateMaze(DEMO_MAZE_SEED);
    const a = new TDControl(gridEnv(spec), { method: 'sarsa', alpha: 0.2, gamma: 0.95, epsilon: 0.1, lambda: 0, seed: 9 });
    const b = new TDControl(gridEnv(spec), { method: 'sarsa', alpha: 0.2, gamma: 0.95, epsilon: 0.1, lambda: 1e-12, seed: 9 });
    for (let e = 0; e < 5; e++) {
      a.runEpisode();
      b.runEpisode();
    }
    expect(a.totalSteps).toBe(b.totalSteps);
    for (let s = 0; s < a.Q.length; s++) for (let k = 0; k < 4; k++) expect(a.Q[s][k]).toBeCloseTo(b.Q[s][k], 9);
  });
});

describe('eligibility traces on the demo maze', () => {
  it('the generated maze is connected and its goal is far from the start', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) expect(shortestPathLength(generateMaze(seed))).toBeGreaterThanOrEqual(14);
    expect(generateMaze(DEMO_MAZE_SEED)).toEqual(generateMaze(DEMO_MAZE_SEED));
  });

  it('λ = 0.9 (replacing traces) finds a goal-reaching greedy path in far fewer episodes than λ = 0', () => {
    const spec = generateMaze(DEMO_MAZE_SEED);
    const run = (lambda: number) =>
      [1, 2, 3, 4, 5].map((seed) =>
        episodesUntilSolved(new TDControl(gridEnv(spec), { ...TRACE_DEFAULTS, lambda, trace: 'replacing', seed }), 300)
      );
    const zero = run(0);
    const high = run(0.9);
    // measured medians: 23 episodes for λ = 0, 2 for λ = 0.9
    for (const k of [...zero, ...high]) expect(k).toBeGreaterThan(0);
    expect(median(high) * 4).toBeLessThan(median(zero));
  });

  it('at the demo’s default settings the live learner solves the maze within a few thousand steps', () => {
    const spec = generateMaze(DEMO_MAZE_SEED);
    const L = new TDControl(gridEnv(spec), { ...TRACE_DEFAULTS, seed: 1 });
    const k = episodesUntilSolved(L, 50);
    expect(k).toBeGreaterThan(0);
    expect(L.totalSteps).toBeLessThan(3000);
  });
});
