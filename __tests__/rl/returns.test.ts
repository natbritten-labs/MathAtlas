import { describe, expect, it } from 'vitest';
import { GRID_PRESETS, buildGridMDP, cellIndex, parseGrid } from '@/lib/rl/gridworld';
import { greedyPolicy, policyEvaluation, uniformPolicy, valueIteration } from '@/lib/rl/mdp';
import { mulberry32 } from '@/lib/rl/random';
import {
  RunningStats,
  addToHistogram,
  binIndex,
  createSwarm,
  discountWeights,
  discountedReturn,
  effectiveHorizon,
  gammaForHorizon,
  histogram,
  makeHistogram,
  mostLikelyPath,
  returnsToGo,
  runSwarm,
  runSwarmFor,
  sampleGridMove,
  stepsUntilWeight,
  swarmTick,
} from '@/lib/rl/returns';
import { FUTURES_GRID, FUTURES_SETTINGS, BRIDGE_DEFAULTS, bridgeRoute, gammaFromSlider, sliderFromGamma } from '@/components/ReinforcementLearning/MDP/worlds';

describe('discounting', () => {
  it('computes the discounted return of a reward sequence', () => {
    expect(discountedReturn([1, 1, 1], 0.5)).toBeCloseTo(1 + 0.5 + 0.25, 12);
    expect(discountedReturn([0, 0, 10], 0.9)).toBeCloseTo(10 * 0.81, 12);
    expect(discountedReturn([], 0.9)).toBe(0);
    expect(discountedReturn([3, -2], 0)).toBe(3);
    const rewards = [0.5, -1, 2, 0, 4];
    let direct = 0;
    rewards.forEach((r, t) => (direct += 0.7 ** t * r));
    expect(discountedReturn(rewards, 0.7)).toBeCloseTo(direct, 12);
  });

  it('returns-to-go satisfy Gₜ = Rₜ₊₁ + γGₜ₊₁', () => {
    const rewards = [1, -2, 3, 0.5];
    const g = returnsToGo(rewards, 0.8);
    expect(g[0]).toBeCloseTo(discountedReturn(rewards, 0.8), 12);
    for (let t = 0; t < rewards.length - 1; t++) expect(g[t]).toBeCloseTo(rewards[t] + 0.8 * g[t + 1], 12);
  });

  it('discount weights are γᵗ and sum to the effective horizon', () => {
    const w = discountWeights(0.9, 2000);
    expect(w[0]).toBe(1);
    expect(w[20]).toBeCloseTo(0.9 ** 20, 12);
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(effectiveHorizon(0.9), 6);
    expect(discountWeights(0, 3)).toEqual([1, 0, 0, 0]);
  });

  it('effective horizon and its inverse', () => {
    expect(effectiveHorizon(0.95)).toBeCloseTo(20, 10);
    expect(effectiveHorizon(0)).toBe(1);
    expect(effectiveHorizon(1)).toBe(Infinity);
    for (const g of [0, 0.5, 0.9, 0.999]) expect(gammaForHorizon(effectiveHorizon(g))).toBeCloseTo(g, 10);
    expect(0.95 ** 20).toBeCloseTo(0.358, 3); // the lesson's “worth 0.36 now”
    expect(stepsUntilWeight(0.5, 0.5)).toBe(1);
    expect(stepsUntilWeight(0.9, 0.5)).toBe(7);
  });
});

describe('histograms and running statistics', () => {
  it('conserves mass and bins edges consistently', () => {
    const rng = mulberry32(5);
    const xs = Array.from({ length: 5000 }, () => rng() * 3 - 1.5);
    const h = histogram(xs, -1, 1, 20);
    const inRange = h.counts.reduce((a, b) => a + b, 0);
    expect(inRange + h.under + h.over).toBe(5000);
    expect(h.total).toBe(5000);
    expect(h.under).toBe(xs.filter((x) => x < -1).length);
    expect(h.over).toBe(xs.filter((x) => x > 1).length);
    const e = makeHistogram(0, 1, 4);
    expect(binIndex(e, 0)).toBe(0);
    expect(binIndex(e, 0.25)).toBe(1);
    expect(binIndex(e, 1)).toBe(3);
    expect(binIndex(e, 1.01)).toBe(4);
    expect(binIndex(e, -0.01)).toBe(-1);
    addToHistogram(e, 0.6);
    expect(e.counts).toEqual([0, 0, 1, 0]);
  });

  it('running mean and variance match the batch formulas', () => {
    const xs = [2, 4, 4, 4, 5, 5, 7, 9];
    const st = new RunningStats();
    xs.forEach((x) => st.push(x));
    expect(st.mean).toBeCloseTo(5, 12);
    expect(st.variance).toBeCloseTo(32 / 7, 12);
    expect(st.stderr).toBeCloseTo(Math.sqrt(32 / 7 / 8), 12);
  });
});

describe('gridworld sampling', () => {
  it('sampleGridMove has the same distribution as the MDP', () => {
    const spec = parseGrid(GRID_PRESETS.classic, { slip: 0.2, stepReward: -0.04 });
    const mdp = buildGridMDP(spec);
    const rng = mulberry32(9);
    const s = cellIndex(spec, 2, 1); // beside the pit and below the goal
    for (let a = 0; a < 4; a++) {
      const counts = new Map<number, number>();
      let slips = 0;
      const N = 40000;
      for (let i = 0; i < N; i++) {
        const m = sampleGridMove(spec, s, a, rng);
        counts.set(m.next, (counts.get(m.next) ?? 0) + 1);
        if (m.slipped) slips++;
      }
      expect(slips / N).toBeCloseTo(0.2, 1);
      for (const o of mdp.outcomes[s][a]) expect((counts.get(o.next) ?? 0) / N).toBeCloseTo(o.p, 1);
    }
  });

  it('the most likely path follows the policy to a terminal state or reports a loop', () => {
    const spec = parseGrid(GRID_PRESETS.classic, { slip: 0.2, stepReward: -0.04 });
    const mdp = buildGridMDP(spec);
    const vi = valueIteration(mdp, 1, { tol: 1e-10 });
    const pi = greedyPolicy(mdp, vi.V, 1);
    const p = mostLikelyPath(mdp, pi, mdp.start);
    expect(p.reachesTerminal).toBe(true);
    expect(spec.cells[p.path[p.path.length - 1]]).toBe('goal');
    const allUp = new Array(mdp.nStates).fill(0);
    expect(mostLikelyPath(mdp, allUp, mdp.start).loops).toBe(true);
  });
});

describe('batched rollouts', () => {
  const spec = parseGrid(FUTURES_GRID, FUTURES_SETTINGS);
  const mdp = buildGridMDP(spec);
  const gamma = FUTURES_SETTINGS.gamma;

  it('the mean return of a swarm matches policy evaluation (uniform and optimal policies)', () => {
    const vi = valueIteration(mdp, gamma);
    const optimal = greedyPolicy(mdp, vi.V, gamma);
    for (const policy of [uniformPolicy(mdp), optimal]) {
      const exact = policyEvaluation(mdp, policy, gamma).V[mdp.start];
      const swarm = createSwarm(mdp, policy, gamma, 4000, { seed: 11, maxSteps: 200 });
      runSwarm(swarm);
      const st = new RunningStats();
      swarm.finished.forEach((f) => st.push(f.ret));
      expect(swarm.finished.length).toBe(4000);
      expect(Math.abs(st.mean - exact)).toBeLessThan(4 * st.stderr + 0.002);
    }
  });

  it('the demo’s default 1000 futures land within a few hundredths of the exact value', () => {
    const vi = valueIteration(mdp, gamma);
    const optimal = greedyPolicy(mdp, vi.V, gamma);
    const exact = policyEvaluation(mdp, optimal, gamma).V[mdp.start];
    const swarm = createSwarm(mdp, optimal, gamma, 1000, { seed: 1 });
    runSwarm(swarm);
    const st = new RunningStats();
    swarm.finished.forEach((f) => st.push(f.ret));
    expect(Math.abs(st.mean - exact)).toBeLessThan(0.05);
    // Optimal play is still bimodal on the slippery grid: most futures reach the goal, some fall in a pit.
    const goals = swarm.finished.filter((f) => spec.cells[f.final] === 'goal').length;
    expect(goals).toBeGreaterThan(700);
    expect(goals).toBeLessThan(990);
  });

  it('a chunked runner is deterministic and equivalent to running in one go', () => {
    const policy = uniformPolicy(mdp);
    const a = createSwarm(mdp, policy, gamma, 500, { seed: 4 });
    runSwarm(a);
    const b = createSwarm(mdp, policy, gamma, 500, { seed: 4 });
    const rng = mulberry32(99);
    while (b.nActive > 0) {
      const k = 1 + Math.floor(rng() * 7);
      for (let i = 0; i < k && b.nActive > 0; i++) swarmTick(b);
    }
    const c = createSwarm(mdp, policy, gamma, 500, { seed: 4 });
    let fakeClock = 0;
    while (runSwarmFor(c, 3, () => (fakeClock += 1))) {
      /* chunks of three ticks */
    }
    for (const other of [b, c]) {
      expect(other.ticks).toBe(a.ticks);
      expect(other.finished).toEqual(a.finished);
      expect(Array.from(other.state)).toEqual(Array.from(a.state));
    }
  });

  it('agents that start in a terminal state finish at once with G = 0', () => {
    const goal = spec.cells.indexOf('goal');
    const s = createSwarm(mdp, uniformPolicy(mdp), gamma, 10, { start: goal });
    expect(s.nActive).toBe(0);
    expect(s.finished.every((f) => f.ret === 0 && f.steps === 0)).toBe(true);
  });
});

describe('the bridge world', () => {
  it('takes the bridge when slip is low and goes around when slip is high', () => {
    expect(bridgeRoute(BRIDGE_DEFAULTS.gamma, BRIDGE_DEFAULTS.slip, BRIDGE_DEFAULTS.stepReward).route).toBe('bridge');
    expect(bridgeRoute(BRIDGE_DEFAULTS.gamma, 0.3, BRIDGE_DEFAULTS.stepReward).route).toBe('around');
    expect(bridgeRoute(0, 0.1, BRIDGE_DEFAULTS.stepReward).route).toBe('nowhere');
  });

  it('the choice is not monotone in γ at moderate slip (the bulge the page mentions)', () => {
    const step = BRIDGE_DEFAULTS.stepReward;
    expect(bridgeRoute(0.7, 0.15, step).route).toBe('around');
    expect(bridgeRoute(0.85, 0.15, step).route).toBe('bridge');
    expect(bridgeRoute(0.95, 0.15, step).route).toBe('around');
    // a harsher step reward keeps the agent on the bridge at higher slips
    expect(bridgeRoute(0.95, 0.25, -0.2).route).toBe('bridge');
    expect(bridgeRoute(0.95, 0.25, -0.04).route).toBe('around');
  });

  it('the γ slider maps log horizon to γ and back', () => {
    expect(gammaFromSlider(0)).toBe(0);
    expect(gammaFromSlider(1)).toBeCloseTo(0.9, 12);
    expect(gammaFromSlider(3)).toBeCloseTo(0.999, 12);
    expect(sliderFromGamma(0.99)).toBeCloseTo(2, 10);
  });

  it('the whole 41 × 31 phase map finds all three routes', () => {
    const t0 = performance.now();
    const seen = new Set<string>();
    for (let row = 0; row < 31; row++)
      for (let col = 0; col < 41; col++) seen.add(bridgeRoute(gammaFromSlider((row / 30) * 3), (col / 40) * 0.4, BRIDGE_DEFAULTS.stepReward).route);
    const ms = performance.now() - t0;
    expect(seen).toEqual(new Set(['bridge', 'around', 'nowhere']));
    console.log(`phase map: ${ms.toFixed(0)} ms for 1271 solves`);
  }, 20_000);
});
