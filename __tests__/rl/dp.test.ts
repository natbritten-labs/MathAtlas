import { describe, expect, it } from 'vitest';
import { GRID_PRESETS, buildGridMDP, parseGrid } from '@/lib/rl/gridworld';
import { greedyPolicy, policyEvaluation, supDistance, valueIteration } from '@/lib/rl/mdp';
import { mulberry32 } from '@/lib/rl/random';
import {
  DEFAULT_TWO_STATE,
  PolicyIterationRun,
  applyOperator,
  contractionRatio,
  contractionRoom,
  countOptimalGreedy,
  distanceSeries,
  fixedPoint,
  policyIterationCurve,
  solveOptimal,
  sweepsToConverge,
  twoStateMDP,
  valueIterationCurve,
  valueIterationSteps,
  valueWorld,
  type Operator,
} from '@/lib/rl/dp';

const OPTIMAL: Operator = { kind: 'optimal' };

describe('value iteration, sweep by sweep', () => {
  it('the synchronous generator reproduces valueIteration exactly', () => {
    const mdp = buildGridMDP(parseGrid(GRID_PRESETS.classic, { slip: 0.2, stepReward: -0.04 }));
    const ref = valueIteration(mdp, 0.95, { tol: 1e-9, keepHistory: true });
    const gen = valueIterationSteps(mdp, 0.95);
    for (let i = 0; i < ref.iterations; i++) {
      const step = gen.next().value;
      expect(step.k).toBe(i + 1);
      expect(step.residual).toBe(ref.residuals[i]);
      expect(Array.from(step.V)).toEqual(Array.from(ref.history[i]));
    }
  });

  it('in-place sweeps reach the same V* as synchronous sweeps, in no more sweeps, on the maze', () => {
    for (const [slip, stepReward, gamma] of [
      [0, 0, 0.95],
      [0.2, -0.04, 0.95],
      [0, -0.04, 0.9],
      [0.1, 0, 0.99],
    ]) {
      const mdp = buildGridMDP(valueWorld('maze', { slip, stepReward }));
      const sync = sweepsToConverge(mdp, gamma, false, 1e-8);
      const inPlace = sweepsToConverge(mdp, gamma, true, 1e-8);
      expect(inPlace).toBeLessThanOrEqual(sync);
      const Vstar = solveOptimal(mdp, gamma);
      const gen = valueIterationSteps(mdp, gamma, { inPlace: true });
      let V: Float64Array = new Float64Array(mdp.nStates);
      for (let i = 0; i < inPlace + 200; i++) V = gen.next().value.V;
      expect(supDistance(V, Vstar)).toBeLessThan(1e-8);
    }
  });

  it('in-place sweeps are far faster on the deterministic maze (the demo default)', () => {
    const mdp = buildGridMDP(valueWorld('maze', { slip: 0, stepReward: 0 }));
    expect(sweepsToConverge(mdp, 0.95, false)).toBe(28);
    expect(sweepsToConverge(mdp, 0.95, true)).toBeLessThanOrEqual(8);
  });

  it('every preset world converges within the sweeps the demo plays in about 20 seconds', () => {
    for (const w of ['maze', 'classic', 'room', 'big'] as const) {
      const mdp = buildGridMDP(valueWorld(w, { slip: 0, stepReward: 0 }));
      const Vstar = solveOptimal(mdp, 0.95);
      expect(Vstar[mdp.start]).toBeGreaterThan(0); // the goal is reachable from the start
      expect(sweepsToConverge(mdp, 0.95, false)).toBeLessThanOrEqual(80); // ≤ 20 s at 4 sweeps per second
    }
  });

  it('the greedy policy becomes optimal before the values converge', () => {
    const mdp = buildGridMDP(valueWorld('room', { slip: 0.2, stepReward: -0.04 }));
    const gamma = 0.95;
    const Vstar = solveOptimal(mdp, gamma);
    const gen = valueIterationSteps(mdp, gamma);
    let optimalAt = -1;
    let convergedAt = -1;
    for (let i = 0; i < 1000 && convergedAt < 0; i++) {
      const { k, V, residual } = gen.next().value;
      const c = countOptimalGreedy(mdp, V, Vstar, gamma);
      if (optimalAt < 0 && c.optimal === c.total) optimalAt = k;
      if (residual < 1e-6) convergedAt = k;
    }
    expect(optimalAt).toBeGreaterThan(0);
    expect(optimalAt).toBeLessThan(convergedAt / 2);
  });
});

describe('policy iteration', () => {
  const spec = valueWorld('room', { slip: 0.2, stepReward: -0.04 });
  const mdp = buildGridMDP(spec);
  const gamma = 0.95;
  const Vstar = solveOptimal(mdp, gamma);
  const allLeft = new Array(mdp.nStates).fill(3);

  it('the step-wise run ends at an optimal policy, in a handful of rounds', () => {
    const run = new PolicyIterationRun(mdp, gamma, allLeft, { evalTol: 1e-4 }).runToEnd();
    expect(run.phase).toBe('stable');
    expect(run.history.length).toBeLessThanOrEqual(8);
    // The final policy's exact value is V*.
    const { V } = policyEvaluation(mdp, run.policy, gamma);
    expect(supDistance(V, Vstar)).toBeLessThan(1e-6);
    // The demo animation plays ~40 sweeps per second: the whole run fits in well under 30 s.
    expect(run.work).toBeLessThan(400);
  });

  it('policies improve monotonically: each round’s value is at least the last everywhere', () => {
    const run = new PolicyIterationRun(mdp, gamma, allLeft, { evalTol: 1e-4 });
    let prev = policyEvaluation(mdp, run.policy, gamma).V;
    while (run.phase !== 'stable') {
      if (run.step() === 'improved') {
        const V = policyEvaluation(mdp, run.policy, gamma).V;
        for (let s = 0; s < mdp.nStates; s++) expect(V[s]).toBeGreaterThanOrEqual(prev[s] - 1e-9);
        prev = V;
      }
    }
  });

  it('modified policy iteration (m = 3) converges to V*', () => {
    const curve = policyIterationCurve(mdp, gamma, Vstar, allLeft, { evalSweeps: 3, target: 1e-8 });
    expect(curve.points.at(-1)![1]).toBeLessThan(1e-8);
    expect(curve.optimalAt).not.toBeNull();
  });

  it('policy iteration takes few rounds but more sweeps than value iteration', () => {
    const vi = valueIterationCurve(mdp, gamma, Vstar);
    const pi = policyIterationCurve(mdp, gamma, Vstar, allLeft);
    expect(pi.rounds).toBeLessThan(10);
    expect(pi.points.at(-1)![0]).toBeGreaterThan(vi.points.at(-1)![0]);
    expect(vi.optimalAt).not.toBeNull();
  });
});

describe('the contraction', () => {
  it('the two-state Bellman operators are γ-contractions in the sup norm', () => {
    const rng = mulberry32(3);
    for (const gamma of [0.5, 0.8, 0.9, 0.97]) {
      for (const params of [DEFAULT_TWO_STATE, { stayReward1: -1, stayReward2: 3, moveReward: 0.5, fail: 0.3 }]) {
        const mdp = twoStateMDP(params);
        for (const op of [OPTIMAL, { kind: 'policy', policy: [1, 0] } as Operator, { kind: 'policy', policy: [1, 1] } as Operator]) {
          expect(contractionRatio(mdp, gamma, op, rng)).toBeLessThanOrEqual(gamma + 1e-12);
          // Every guess moves at least a factor γ closer to the fixed point.
          const Vf = fixedPoint(mdp, gamma, op);
          for (let i = 0; i < 50; i++) {
            const V = [Vf[0] + (rng() - 0.5) * 40, Vf[1] + (rng() - 0.5) * 40];
            expect(supDistance(applyOperator(mdp, V, gamma, op), Vf)).toBeLessThanOrEqual(gamma * supDistance(V, Vf) + 1e-9);
          }
        }
      }
    }
  });

  it('T* and Tπ have different fixed points, and T*’s is the best policy’s value', () => {
    const mdp = twoStateMDP(DEFAULT_TWO_STATE);
    const Vstar = fixedPoint(mdp, 0.9, OPTIMAL);
    const Vstay = fixedPoint(mdp, 0.9, { kind: 'policy', policy: [0, 0] });
    expect(supDistance(Vstar, Vstay)).toBeGreaterThan(0.5);
    const best = greedyPolicy(mdp, Vstar, 0.9);
    const Vbest = fixedPoint(mdp, 0.9, { kind: 'policy', policy: best });
    expect(supDistance(Vstar, Vbest)).toBeLessThan(1e-9);
  });

  it('in the room with no exits, ‖Tᵏ U − Tᵏ V‖∞ stays below γᵏ‖U − V‖∞ and decays at rate γ', () => {
    const mdp = contractionRoom();
    const rng = mulberry32(11);
    for (const gamma of [0.8, 0.9]) {
      for (const op of [OPTIMAL, { kind: 'policy', policy: Array.from({ length: mdp.nStates }, () => [0.25, 0.25, 0.25, 0.25]) } as Operator]) {
        const U = Float64Array.from({ length: mdp.nStates }, () => (rng() - 0.5) * 20);
        const V = Float64Array.from({ length: mdp.nStates }, () => (rng() - 0.5) * 20);
        const d = distanceSeries(mdp, gamma, op, U, V, 120);
        for (let k = 0; k < d.length; k++) expect(d[k]).toBeLessThanOrEqual(gamma ** k * d[0] * (1 + 1e-9));
        // asymptotic rate: d_{k+1} / d_k → γ
        expect(d[101] / d[100]).toBeGreaterThan(gamma * 0.99);
      }
    }
  });
});
