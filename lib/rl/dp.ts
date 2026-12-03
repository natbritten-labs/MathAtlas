/**
 * Dynamic programming, step by step, for the Bellman equations lesson.
 *
 * `lib/rl/mdp.ts` solves MDPs in one call. The demos here need to *watch* the
 * solvers work, one sweep at a time, and to compare how much work each method
 * spends. Everything in this file is built on the operators in mdp.ts:
 *
 *  - value iteration as a generator of sweeps, synchronous (Jacobi: every state
 *    reads the old values) or in place (Gauss–Seidel: a state reads values
 *    already updated earlier in the same sweep);
 *  - a resumable policy-iteration run (evaluate one sweep at a time, then improve);
 *  - error-against-work curves for value, policy and modified policy iteration;
 *  - a two-state MDP whose value functions are points in the plane, and a
 *    room with no exits for watching ‖Tᵏ U − Tᵏ V‖∞ fall like γᵏ.
 */

import {
  type Policy,
  type TabularMDP,
  actionValue,
  bellmanExpectation,
  bellmanOptimality,
  greedyPolicy,
  supDistance,
  valueIteration,
} from './mdp';
import { type GridSpec, GRID_PRESETS, buildGridMDP, cellIndex, parseGrid, type GridMDP } from './gridworld';
import type { Rng } from './random';

// ---------------------------------------------------------------------------
// Value iteration, one sweep at a time
// ---------------------------------------------------------------------------

/** max over actions of the one-step backup at s. */
function bestBackup(mdp: TabularMDP, V: ArrayLike<number>, gamma: number, s: number): number {
  let best = -Infinity;
  for (let a = 0; a < mdp.nActions; a++) best = Math.max(best, actionValue(mdp, V, gamma, s, a));
  return best;
}

/**
 * One in-place (Gauss–Seidel) Bellman optimality sweep. States are visited in
 * index order (or reverse order when `reverse`), and each update immediately
 * overwrites V, so later states in the sweep already see it. Returns the
 * largest change, the in-place analogue of ‖V_{k+1} − V_k‖∞.
 */
function inPlaceSweep(mdp: TabularMDP, V: Float64Array, gamma: number, reverse = false): number {
  let residual = 0;
  const n = mdp.nStates;
  for (let i = 0; i < n; i++) {
    const s = reverse ? n - 1 - i : i;
    if (mdp.terminal[s]) {
      V[s] = 0;
      continue;
    }
    const v = bestBackup(mdp, V, gamma, s);
    residual = Math.max(residual, Math.abs(v - V[s]));
    V[s] = v;
  }
  return residual;
}

export interface SweepResult {
  /** Sweep number, starting at 1. */
  k: number;
  /** A fresh copy of V after this sweep. */
  V: Float64Array;
  /** ‖V_k − V_{k−1}‖∞. */
  residual: number;
}

/**
 * Value iteration as an endless generator of sweeps. Synchronous sweeps are
 * exactly `bellmanOptimality`; in-place sweeps alternate direction (forward,
 * then backward), so values flow both ways across the grid — symmetric
 * Gauss–Seidel. The consumer decides when to stop.
 */
export function* valueIterationSteps(
  mdp: TabularMDP,
  gamma: number,
  { inPlace = false, V0 }: { inPlace?: boolean; V0?: ArrayLike<number> } = {}
): Generator<SweepResult, never, void> {
  let V: Float64Array = V0 ? Float64Array.from(V0) : new Float64Array(mdp.nStates);
  let k = 0;
  while (true) {
    k++;
    if (inPlace) {
      const residual = inPlaceSweep(mdp, V, gamma, k % 2 === 0);
      yield { k, V: Float64Array.from(V), residual };
    } else {
      const next = bellmanOptimality(mdp, V, gamma);
      const residual = supDistance(next, V);
      V = next;
      yield { k, V: Float64Array.from(V), residual };
    }
  }
}

/** Number of sweeps until the residual drops below tol (capped at maxSweeps). */
export function sweepsToConverge(mdp: TabularMDP, gamma: number, inPlace: boolean, tol = 1e-6, maxSweeps = 5000): number {
  const gen = valueIterationSteps(mdp, gamma, { inPlace });
  for (let i = 0; i < maxSweeps; i++) {
    const { k, residual } = gen.next().value;
    if (residual < tol) return k;
  }
  return maxSweeps;
}

/** V* to high precision. */
export function solveOptimal(mdp: TabularMDP, gamma: number): Float64Array {
  return valueIteration(mdp, gamma, { tol: 1e-12, maxIter: 200_000 }).V;
}

/** Is action a optimal at s (within tol) given V*? */
function isOptimalAction(mdp: TabularMDP, Vstar: ArrayLike<number>, gamma: number, s: number, a: number, tol = 1e-7): boolean {
  return actionValue(mdp, Vstar, gamma, s, a) >= bestBackup(mdp, Vstar, gamma, s) - tol;
}

/**
 * Count the states whose greedy action with respect to V
 * is optimal. `active[s]` marks the states to count (defaults to non-terminal).
 */
export function countOptimalGreedy(
  mdp: TabularMDP,
  V: ArrayLike<number>,
  Vstar: ArrayLike<number>,
  gamma: number,
  active?: ArrayLike<boolean>
): { optimal: number; total: number; policy: number[]; nonOptimal: number[] } {
  const policy = greedyPolicy(mdp, V, gamma);
  let optimal = 0;
  let total = 0;
  const nonOptimal: number[] = [];
  for (let s = 0; s < mdp.nStates; s++) {
    if (active ? !active[s] : mdp.terminal[s]) continue;
    total++;
    if (isOptimalAction(mdp, Vstar, gamma, s, policy[s])) optimal++;
    else nonOptimal.push(s);
  }
  return { optimal, total, policy, nonOptimal };
}

// ---------------------------------------------------------------------------
// Policy iteration, one sweep at a time
// ---------------------------------------------------------------------------

export type PIPhase = 'evaluate' | 'improve' | 'stable';

/**
 * A resumable run of Howard’s policy iteration. Each `step()` either performs
 * one sweep of iterative policy evaluation (V ← Tπ V, warm-started from the
 * previous round’s values) or, once evaluation has settled, one improvement:
 * every state switches to its greedy action — but only when that is strictly
 * better, so ties cannot make the run cycle. It is stable when no state
 * switches; the policy is then optimal.
 */
export class PolicyIterationRun {
  readonly mdp: TabularMDP;
  readonly gamma: number;
  readonly evalTol: number;
  readonly maxEvalSweeps: number;
  /** The improvement computes every action value anyway; keep the greedy ones as the new V. */
  readonly backupOnImprove: boolean;
  policy: number[];
  V: Float64Array;
  phase: PIPhase = 'evaluate';
  /** Round number, starting at 1. */
  round = 1;
  /** Evaluation sweeps in the current round. */
  evalSweeps = 0;
  /** Total work: evaluation sweeps plus one sweep per improvement. */
  work = 0;
  /** Residual of the last evaluation sweep. */
  residual = Infinity;
  /** States that switched action in the last improvement. */
  changed: number[] = [];
  /** Evaluation sweeps used by each finished round. */
  history: { round: number; evalSweeps: number; changed: number }[] = [];

  constructor(
    mdp: TabularMDP,
    gamma: number,
    initialPolicy: number[],
    {
      evalTol = 1e-4,
      maxEvalSweeps = 10_000,
      backupOnImprove = true,
    }: { evalTol?: number; maxEvalSweeps?: number; backupOnImprove?: boolean } = {}
  ) {
    this.backupOnImprove = backupOnImprove;
    this.mdp = mdp;
    this.gamma = gamma;
    this.evalTol = evalTol;
    this.maxEvalSweeps = maxEvalSweeps;
    this.policy = [...initialPolicy];
    this.V = new Float64Array(mdp.nStates);
  }

  /** Advance by one sweep or one improvement. Returns what happened. */
  step(): 'evaluated' | 'improved' | 'stable' {
    if (this.phase === 'stable') return 'stable';
    if (this.phase === 'evaluate') {
      const next = bellmanExpectation(this.mdp, this.V, this.gamma, this.policy);
      this.residual = supDistance(next, this.V);
      this.V = next;
      this.evalSweeps++;
      this.work++;
      if (this.residual < this.evalTol || this.evalSweeps >= this.maxEvalSweeps) this.phase = 'improve';
      return 'evaluated';
    }
    // Improve.
    const { mdp, V, gamma } = this;
    const greedy = greedyPolicy(mdp, V, gamma);
    const changed: number[] = [];
    for (let s = 0; s < mdp.nStates; s++) {
      if (mdp.terminal[s]) continue;
      const g = greedy[s];
      if (g !== this.policy[s] && actionValue(mdp, V, gamma, s, g) > actionValue(mdp, V, gamma, s, this.policy[s]) + 1e-9) {
        changed.push(s);
        this.policy[s] = g;
      }
    }
    if (this.backupOnImprove) this.V = bellmanExpectation(mdp, V, gamma, this.policy);
    this.work++;
    this.changed = changed;
    this.history.push({ round: this.round, evalSweeps: this.evalSweeps, changed: changed.length });
    if (!changed.length) {
      this.phase = 'stable';
      return 'stable';
    }
    this.round++;
    this.evalSweeps = 0;
    this.phase = 'evaluate';
    return 'improved';
  }

  /** Run to completion (for tests and precomputation). */
  runToEnd(maxSteps = 1_000_000): this {
    for (let i = 0; i < maxSteps && this.phase !== 'stable'; i++) this.step();
    return this;
  }
}

// ---------------------------------------------------------------------------
// Error against work: value, policy and modified policy iteration
// ---------------------------------------------------------------------------

export interface WorkCurve {
  /** [total sweeps of work, ‖V − V*‖∞] after every sweep. */
  points: [number, number][];
  /** Work at which the greedy policy (or the current policy) first became optimal everywhere, or null. */
  optimalAt: number | null;
  /** Improvement rounds (policy and modified policy iteration). */
  rounds: number;
}

function policyIsOptimal(mdp: TabularMDP, policy: number[], Vstar: ArrayLike<number>, gamma: number): boolean {
  for (let s = 0; s < mdp.nStates; s++) {
    if (mdp.terminal[s]) continue;
    if (!isOptimalAction(mdp, Vstar, gamma, s, policy[s])) return false;
  }
  return true;
}

/** Value iteration from V = 0: one unit of work per sweep. */
export function valueIterationCurve(mdp: TabularMDP, gamma: number, Vstar: ArrayLike<number>, { maxWork = 2000, target = 1e-6 } = {}): WorkCurve {
  const points: [number, number][] = [[0, supDistance(new Float64Array(mdp.nStates), Vstar)]];
  let optimalAt: number | null = null;
  let V: Float64Array = new Float64Array(mdp.nStates);
  for (let w = 1; w <= maxWork; w++) {
    V = bellmanOptimality(mdp, V, gamma);
    const err = supDistance(V, Vstar);
    points.push([w, err]);
    if (optimalAt === null && policyIsOptimal(mdp, greedyPolicy(mdp, V, gamma), Vstar, gamma)) optimalAt = w;
    if (err < target) break;
  }
  return { points, optimalAt, rounds: 0 };
}

/**
 * Policy iteration (evalSweeps = Infinity, evaluating until the residual is
 * below evalTol) or modified policy iteration (evalSweeps = m). Each evaluation
 * sweep costs one unit of work, and each improvement one more (it computes
 * every action value, like a sweep of value iteration). Starts from V = 0.
 * After the policy is stable, policy iteration stops; modified policy iteration
 * keeps going until the error reaches `target`.
 */
export function policyIterationCurve(
  mdp: TabularMDP,
  gamma: number,
  Vstar: ArrayLike<number>,
  initialPolicy: number[],
  { evalSweeps = Infinity, evalTol = 1e-4, maxWork = 2000, target = 1e-6 }: { evalSweeps?: number; evalTol?: number; maxWork?: number; target?: number } = {}
): WorkCurve {
  const run = new PolicyIterationRun(mdp, gamma, initialPolicy, {
    evalTol: Number.isFinite(evalSweeps) ? 0 : evalTol,
    maxEvalSweeps: Number.isFinite(evalSweeps) ? evalSweeps : 100_000,
  });
  const points: [number, number][] = [[0, supDistance(run.V, Vstar)]];
  let optimalAt: number | null = policyIsOptimal(mdp, run.policy, Vstar, gamma) ? 0 : null;
  const modified = Number.isFinite(evalSweeps);
  while (run.work < maxWork) {
    const what = run.step();
    if (what === 'stable' && modified) {
      // MPI: a stable policy with unconverged values — keep evaluating it.
      run.phase = 'evaluate';
      run.evalSweeps = 0;
      run.round++;
    }
    const err = supDistance(run.V, Vstar);
    points.push([run.work, err]);
    if (optimalAt === null && what !== 'evaluated' && policyIsOptimal(mdp, run.policy, Vstar, gamma)) optimalAt = run.work;
    if (!modified && run.phase === 'stable') break;
    if (modified && err < target) break;
  }
  return { points, optimalAt, rounds: run.history.length };
}

// ---------------------------------------------------------------------------
// Worlds for the demos
// ---------------------------------------------------------------------------

/** A 15 × 15 maze with one goal in the far corner and two pits in tempting corridors. */
const BIG_MAZE = [
  'S.....#........',
  '.####.#.#####.#',
  '.#....#.#...#..',
  '.#.####.#.#.##.',
  '.#......#.#....',
  '.######.#.####.',
  '......#.#....#.',
  '.####.#.####.#.',
  '.#..#.#....#.#.',
  '.#.##.####.#.#.',
  '.#.....P...#...',
  '.#########.###.',
  '...#.....#...#.',
  '.#.#.###.###...',
  '.#...#...P...#G',
];

/** An open room with two goals of different worth and several pits. */
export const OPEN_ROOM = ['.........', '..P...G..', '.........', '...##....', '.G...P...', '.......P.', 'S........'];

export type ValueWorld = 'maze' | 'classic' | 'room' | 'big';

/** Grid specs for the value-iteration landscape. */
export function valueWorld(name: ValueWorld, { slip, stepReward }: { slip: number; stepReward: number }): GridSpec {
  switch (name) {
    case 'classic':
      return parseGrid(GRID_PRESETS.classic, { slip, stepReward });
    case 'room': {
      const spec = parseGrid(OPEN_ROOM, { slip, stepReward });
      // The goal on the left is worth less than the one at the top.
      return { ...spec, cellRewards: { [cellIndex(spec, 1, 4)]: 0.5 } };
    }
    case 'big':
      return parseGrid(BIG_MAZE, { slip, stepReward });
    default:
      return parseGrid(GRID_PRESETS.maze, { slip, stepReward });
  }
}

// ---------------------------------------------------------------------------
// The contraction: a two-state MDP and a room with no exits
// ---------------------------------------------------------------------------

export interface TwoStateParams {
  /** Reward for staying in s₁. */
  stayReward1: number;
  /** Reward for staying in s₂. */
  stayReward2: number;
  /** Reward for moving to the other state (usually a cost). */
  moveReward: number;
  /** Probability that an action does the opposite of what was chosen. */
  fail: number;
}

export const DEFAULT_TWO_STATE: TwoStateParams = { stayReward1: 1, stayReward2: 2, moveReward: -1, fail: 0.1 };

/**
 * Two states, two actions: 0 = stay, 1 = move. An action does the opposite with
 * probability `fail`. Rewards depend on what actually happens (staying in a
 * state earns that state’s reward; switching earns `moveReward`). No terminals.
 */
export function twoStateMDP({ stayReward1, stayReward2, moveReward, fail }: TwoStateParams): TabularMDP {
  const stay = [stayReward1, stayReward2];
  const outcomes = [0, 1].map((s) =>
    [0, 1].map((a) => {
      const pStay = a === 0 ? 1 - fail : fail;
      const outs = [];
      if (pStay > 0) outs.push({ p: pStay, next: s, reward: stay[s], done: false });
      if (pStay < 1) outs.push({ p: 1 - pStay, next: 1 - s, reward: moveReward, done: false });
      return outs;
    })
  );
  return { nStates: 2, nActions: 2, outcomes, terminal: [false, false], start: 0 };
}

/** The Bellman operator to apply: T* (optimality) or Tπ for a policy. */
export type Operator = { kind: 'optimal' } | { kind: 'policy'; policy: Policy };

export function applyOperator(mdp: TabularMDP, V: ArrayLike<number>, gamma: number, op: Operator): Float64Array {
  return op.kind === 'optimal' ? bellmanOptimality(mdp, V, gamma) : bellmanExpectation(mdp, V, gamma, op.policy);
}

/** Fixed point of the operator (to high precision). */
export function fixedPoint(mdp: TabularMDP, gamma: number, op: Operator): Float64Array {
  let V: Float64Array = new Float64Array(mdp.nStates);
  for (let i = 0; i < 200_000; i++) {
    const next = applyOperator(mdp, V, gamma, op);
    const r = supDistance(next, V);
    V = next;
    if (r < 1e-12) break;
  }
  return V;
}

/** Largest observed ratio ‖TU − TV‖∞ / ‖U − V‖∞ over random pairs. */
export function contractionRatio(mdp: TabularMDP, gamma: number, op: Operator, rng: Rng, { pairs = 200, spread = 20 } = {}): number {
  let worst = 0;
  for (let i = 0; i < pairs; i++) {
    const U = Float64Array.from({ length: mdp.nStates }, () => (rng() - 0.5) * spread);
    const V = Float64Array.from({ length: mdp.nStates }, () => (rng() - 0.5) * spread);
    const d = supDistance(U, V);
    if (d === 0) continue;
    worst = Math.max(worst, supDistance(applyOperator(mdp, U, gamma, op), applyOperator(mdp, V, gamma, op)) / d);
  }
  return worst;
}

/** ‖Tᵏ U − Tᵏ V‖∞ for k = 0..K. */
export function distanceSeries(mdp: TabularMDP, gamma: number, op: Operator, U0: ArrayLike<number>, V0: ArrayLike<number>, K: number): number[] {
  let U: Float64Array = Float64Array.from(U0);
  let V: Float64Array = Float64Array.from(V0);
  const out = [supDistance(U, V)];
  for (let k = 1; k <= K; k++) {
    U = applyOperator(mdp, U, gamma, op);
    V = applyOperator(mdp, V, gamma, op);
    out.push(supDistance(U, V));
  }
  return out;
}

/**
 * A 10 × 10 room with no exits: a few rewarding and costly tiles, slippery
 * floor, nothing terminal. Without terminals no information is ever absorbed,
 * so ‖Tᵏ U − Tᵏ V‖∞ falls at exactly the rate γᵏ in the long run.
 */
export function contractionRoom(): GridMDP {
  const rows = ['..........', '..........', '..##......', '..#.......', '......##..', '..........', '....#.....', '....#.....', '..........', '..........'];
  const spec = parseGrid(rows, { slip: 0.2, stepReward: 0 });
  const cellRewards: Record<number, number> = {
    [cellIndex(spec, 8, 1)]: 1,
    [cellIndex(spec, 1, 8)]: 0.6,
    [cellIndex(spec, 6, 6)]: -1,
    [cellIndex(spec, 3, 5)]: -0.5,
  };
  return buildGridMDP({ ...spec, cellRewards });
}
