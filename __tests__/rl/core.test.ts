import { describe, expect, it } from 'vitest';
import { argmax, mean, mulberry32, randn, sampleBeta, sampleCategorical, softmax } from '@/lib/rl/random';
import {
  bellmanOptimality,
  greedyPolicy,
  policyEvaluation,
  policyIteration,
  rollout,
  supDistance,
  uniformPolicy,
  valueIteration,
} from '@/lib/rl/mdp';
import { GRID_PRESETS, buildGridMDP, cellIndex, moveFrom, parseGrid } from '@/lib/rl/gridworld';
import { Adam, backward, cloneMLP, createMLP, forward, zeroGrads, zeroGradsInPlace } from '@/lib/rl/nn';

describe('random', () => {
  it('is deterministic per seed', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });

  it('normal samples have mean 0 and variance 1', () => {
    const rng = mulberry32(1);
    const xs = Array.from({ length: 20000 }, () => randn(rng));
    const m = mean(xs);
    const v = mean(xs.map((x) => (x - m) ** 2));
    expect(Math.abs(m)).toBeLessThan(0.03);
    expect(Math.abs(v - 1)).toBeLessThan(0.05);
  });

  it('beta samples have mean a / (a + b)', () => {
    const rng = mulberry32(2);
    for (const [a, b] of [
      [2, 5],
      [0.5, 0.5],
      [30, 10],
    ]) {
      const xs = Array.from({ length: 20000 }, () => sampleBeta(rng, a, b));
      expect(Math.abs(mean(xs) - a / (a + b))).toBeLessThan(0.01);
    }
  });

  it('categorical sampling matches weights', () => {
    const rng = mulberry32(3);
    const counts = [0, 0, 0];
    for (let i = 0; i < 30000; i++) counts[sampleCategorical(rng, [1, 2, 7])]++;
    expect(counts[2] / 30000).toBeCloseTo(0.7, 1);
  });

  it('argmax breaks ties randomly when given an rng', () => {
    const rng = mulberry32(4);
    const seen = new Set<number>();
    for (let i = 0; i < 100; i++) seen.add(argmax([1, 3, 3, 0, 3], rng));
    expect([...seen].sort()).toEqual([1, 2, 4]);
    expect(argmax([1, 3, 3])).toBe(1);
  });

  it('softmax sums to one', () => {
    const p = softmax([1000, 1001, 999]);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(argmax(p)).toBe(1);
  });
});

describe('gridworld + dynamic programming', () => {
  it('parses presets and blocks walls', () => {
    const spec = parseGrid(GRID_PRESETS.classic);
    expect(spec.width).toBe(4);
    expect(spec.height).toBe(3);
    // Moving right from (0,1) into the wall at (1,1) stays put.
    expect(moveFrom(spec, cellIndex(spec, 0, 1), 1)).toBe(cellIndex(spec, 0, 1));
  });

  it('transition probabilities sum to one with slip', () => {
    const mdp = buildGridMDP(parseGrid(GRID_PRESETS.maze, { slip: 0.2 }));
    for (let s = 0; s < mdp.nStates; s++)
      for (let a = 0; a < 4; a++) expect(mdp.outcomes[s][a].reduce((t, o) => t + o.p, 0)).toBeCloseTo(1, 12);
  });

  it('deterministic shortest path: V* = γ^(d−1) for goal reward 1', () => {
    const mdp = buildGridMDP(parseGrid(['S...G']));
    const { V } = valueIteration(mdp, 0.9);
    // From S the goal is 4 moves away: the reward 1 arrives on move 4, discounted by γ³.
    expect(V[0]).toBeCloseTo(0.9 ** 3, 8);
    expect(greedyPolicy(mdp, V, 0.9).slice(0, 4)).toEqual([1, 1, 1, 1]);
  });

  it('Russell–Norvig 4×3 world matches the textbook values', () => {
    // γ = 1, step reward −0.04, slip 0.2: AIMA (Fig. 17.3) gives U(1,1) ≈ 0.705 and U(3,3) ≈ 0.918.
    // AIMA charges R(s) for the state you are in; here rewards arrive on entry, so V = U − R(s) = U + 0.04.
    const spec = parseGrid(GRID_PRESETS.classic, { slip: 0.2, stepReward: -0.04, goalReward: 1, pitReward: -1 });
    const mdp = buildGridMDP(spec);
    const { V } = valueIteration(mdp, 1, { tol: 1e-12 });
    expect(V[cellIndex(spec, 0, 2)]).toBeCloseTo(0.705 + 0.04, 2);
    expect(V[cellIndex(spec, 2, 0)]).toBeCloseTo(0.918 + 0.04, 2);
  });

  it('the Bellman optimality operator is a γ-contraction in sup norm', () => {
    const mdp = buildGridMDP(parseGrid(GRID_PRESETS.maze, { slip: 0.1, stepReward: -0.1 }));
    const rng = mulberry32(5);
    const gamma = 0.8;
    for (let trial = 0; trial < 20; trial++) {
      const U = Array.from({ length: mdp.nStates }, () => randn(rng) * 10);
      const V = Array.from({ length: mdp.nStates }, () => randn(rng) * 10);
      for (let s = 0; s < mdp.nStates; s++) if (mdp.terminal[s]) U[s] = V[s] = 0;
      const d0 = supDistance(U, V);
      const d1 = supDistance(bellmanOptimality(mdp, U, gamma), bellmanOptimality(mdp, V, gamma));
      expect(d1).toBeLessThanOrEqual(gamma * d0 + 1e-9);
    }
  });

  it('policy iteration and value iteration agree', () => {
    const mdp = buildGridMDP(parseGrid(GRID_PRESETS.maze, { slip: 0.15, stepReward: -0.04 }));
    const gamma = 0.95;
    const vi = valueIteration(mdp, gamma, { tol: 1e-12 });
    const pi = policyIteration(mdp, gamma);
    const last = pi[pi.length - 1];
    expect(last.changed).toEqual([]);
    expect(supDistance(last.V, vi.V)).toBeLessThan(1e-6);
    expect(pi.length).toBeLessThan(vi.iterations);
  });

  it('rollout returns average to the evaluated value', () => {
    const spec = parseGrid(GRID_PRESETS.classic, { slip: 0.2, stepReward: -0.04 });
    const mdp = buildGridMDP(spec);
    const policy = uniformPolicy(mdp);
    const gamma = 0.9;
    const { V } = policyEvaluation(mdp, policy, gamma);
    const rng = mulberry32(6);
    const rets = Array.from({ length: 20000 }, () => rollout(mdp, policy, gamma, rng, { maxSteps: 400 }).ret);
    expect(Math.abs(mean(rets) - V[mdp.start])).toBeLessThan(0.01);
  });
});

describe('nn', () => {
  it('gradients match finite differences', () => {
    const rng = mulberry32(8);
    for (const act of ['tanh', 'relu'] as const) {
      const net = createMLP([3, 5, 4, 2], rng, act);
      const x = [0.3, -0.7, 1.1];
      const target = [0.5, -0.2];
      const loss = (n: typeof net) => {
        const o = forward(n, x).out;
        return 0.5 * ((o[0] - target[0]) ** 2 + (o[1] - target[1]) ** 2);
      };
      const grads = zeroGrads(net);
      const { out, cache } = forward(net, x);
      backward(net, cache, [out[0] - target[0], out[1] - target[1]], grads);
      const h = 1e-6;
      for (let l = 0; l < net.W.length; l++) {
        for (const i of [0, 3, net.W[l].length - 1]) {
          const plus = cloneMLP(net);
          plus.W[l][i] += h;
          const minus = cloneMLP(net);
          minus.W[l][i] -= h;
          expect(grads.W[l][i]).toBeCloseTo((loss(plus) - loss(minus)) / (2 * h), 5);
        }
      }
    }
  });

  it('Adam fits XOR', () => {
    const rng = mulberry32(9);
    const net = createMLP([2, 8, 1], rng, 'tanh');
    const adam = new Adam(net);
    const grads = zeroGrads(net);
    const data: [number[], number][] = [
      [[0, 0], 0],
      [[0, 1], 1],
      [[1, 0], 1],
      [[1, 1], 0],
    ];
    for (let epoch = 0; epoch < 1500; epoch++) {
      zeroGradsInPlace(grads);
      for (const [x, y] of data) {
        const { out, cache } = forward(net, x);
        backward(net, cache, [out[0] - y], grads);
      }
      adam.step(net, grads, { lr: 0.02, scale: 1 / 4 });
    }
    for (const [x, y] of data) expect(Math.abs(forward(net, x).out[0] - y)).toBeLessThan(0.1);
  });
});
