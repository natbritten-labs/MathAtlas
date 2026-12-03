/**
 * Finite Markov decision processes and dynamic programming.
 *
 * An MDP lists, for every state s and action a, the possible outcomes
 * (probability, next state, reward, done). Terminal states have no outgoing
 * value: V(terminal) = 0. Values satisfy the Bellman equations
 *   Vπ(s) = Σₐ π(a|s) Σ p · (r + γ · Vπ(s′) · [not done])
 *   V*(s) = maxₐ Σ p · (r + γ · V*(s′) · [not done]).
 */

import type { Rng } from './random';

export interface Outcome {
  p: number;
  next: number;
  reward: number;
  /** The episode ends on this transition (no value is bootstrapped from `next`). */
  done: boolean;
}

export interface TabularMDP {
  nStates: number;
  nActions: number;
  /** outcomes[s][a] — the probabilities sum to 1. */
  outcomes: Outcome[][][];
  /** Terminal states: V = 0 and no actions are taken there. */
  terminal: boolean[];
  start: number;
}

/** A deterministic policy (action per state) or a stochastic one (probabilities per state). */
export type Policy = number[] | number[][];

function actionProbs(policy: Policy, s: number, nActions: number): number[] {
  const p = policy[s];
  if (Array.isArray(p)) return p;
  const out = new Array<number>(nActions).fill(0);
  out[p as number] = 1;
  return out;
}

/** Expected one-step return of action a in state s, bootstrapping from V. */
export function actionValue(mdp: TabularMDP, V: ArrayLike<number>, gamma: number, s: number, a: number): number {
  let q = 0;
  for (const o of mdp.outcomes[s][a]) q += o.p * (o.reward + (o.done ? 0 : gamma * V[o.next]));
  return q;
}

/** Q(s, a) for all pairs from a state-value function. Terminal rows are zeros. */
export function qFromV(mdp: TabularMDP, V: ArrayLike<number>, gamma: number): number[][] {
  const Q: number[][] = [];
  for (let s = 0; s < mdp.nStates; s++) {
    const row = new Array<number>(mdp.nActions).fill(0);
    if (!mdp.terminal[s]) for (let a = 0; a < mdp.nActions; a++) row[a] = actionValue(mdp, V, gamma, s, a);
    Q.push(row);
  }
  return Q;
}

/** One synchronous application of the Bellman optimality operator T*. */
export function bellmanOptimality(mdp: TabularMDP, V: ArrayLike<number>, gamma: number): Float64Array {
  const out = new Float64Array(mdp.nStates);
  for (let s = 0; s < mdp.nStates; s++) {
    if (mdp.terminal[s]) continue;
    let best = -Infinity;
    for (let a = 0; a < mdp.nActions; a++) best = Math.max(best, actionValue(mdp, V, gamma, s, a));
    out[s] = best;
  }
  return out;
}

/** One synchronous application of the policy's Bellman expectation operator Tπ. */
export function bellmanExpectation(mdp: TabularMDP, V: ArrayLike<number>, gamma: number, policy: Policy): Float64Array {
  const out = new Float64Array(mdp.nStates);
  for (let s = 0; s < mdp.nStates; s++) {
    if (mdp.terminal[s]) continue;
    const probs = actionProbs(policy, s, mdp.nActions);
    let v = 0;
    for (let a = 0; a < mdp.nActions; a++) if (probs[a]) v += probs[a] * actionValue(mdp, V, gamma, s, a);
    out[s] = v;
  }
  return out;
}

/** Sup-norm distance ‖U − V‖∞. */
export function supDistance(U: ArrayLike<number>, V: ArrayLike<number>): number {
  let d = 0;
  for (let i = 0; i < U.length; i++) d = Math.max(d, Math.abs(U[i] - V[i]));
  return d;
}

export interface ValueIterationResult {
  V: Float64Array;
  iterations: number;
  /** ‖V_{k+1} − V_k‖∞ after each sweep. */
  residuals: number[];
  /** Snapshots of V after each sweep (only when `keepHistory`). */
  history: Float64Array[];
}

export function valueIteration(
  mdp: TabularMDP,
  gamma: number,
  { tol = 1e-8, maxIter = 10_000, V0, keepHistory = false }: { tol?: number; maxIter?: number; V0?: ArrayLike<number>; keepHistory?: boolean } = {}
): ValueIterationResult {
  let V: Float64Array = V0 ? Float64Array.from(V0) : new Float64Array(mdp.nStates);
  const residuals: number[] = [];
  const history: Float64Array[] = [];
  let k = 0;
  while (k < maxIter) {
    const next = bellmanOptimality(mdp, V, gamma);
    const r = supDistance(next, V);
    residuals.push(r);
    V = next;
    k++;
    if (keepHistory) history.push(V);
    if (r < tol) break;
  }
  return { V, iterations: k, residuals, history };
}

/** Greedy deterministic policy with respect to V (ties go to the lowest action index, within 1e-9). */
export function greedyPolicy(mdp: TabularMDP, V: ArrayLike<number>, gamma: number): number[] {
  const pi = new Array<number>(mdp.nStates).fill(0);
  for (let s = 0; s < mdp.nStates; s++) {
    if (mdp.terminal[s]) continue;
    let best = -Infinity;
    for (let a = 0; a < mdp.nActions; a++) {
      const q = actionValue(mdp, V, gamma, s, a);
      if (q > best + 1e-9) {
        best = q;
        pi[s] = a;
      }
    }
  }
  return pi;
}

/**
 * Iterative policy evaluation: apply Tπ until the change is below tol.
 * Converges for γ < 1, or for γ = 1 when the policy reaches a terminal state with probability 1.
 */
export function policyEvaluation(
  mdp: TabularMDP,
  policy: Policy,
  gamma: number,
  { tol = 1e-10, maxIter = 100_000, V0 }: { tol?: number; maxIter?: number; V0?: ArrayLike<number> } = {}
): { V: Float64Array; sweeps: number } {
  let V: Float64Array = V0 ? Float64Array.from(V0) : new Float64Array(mdp.nStates);
  let sweeps = 0;
  while (sweeps < maxIter) {
    const next = bellmanExpectation(mdp, V, gamma, policy);
    const r = supDistance(next, V);
    V = next;
    sweeps++;
    if (r < tol) break;
  }
  return { V, sweeps };
}

export interface PolicyIterationStep {
  policy: number[];
  V: Float64Array;
  /** States whose action changed in the improvement that produced `policy`. */
  changed: number[];
  evaluationSweeps: number;
}

/**
 * Howard's policy iteration. Returns every (evaluate, improve) round; the last
 * entry has no changed states and is optimal. `evalSweeps` truncates evaluation
 * (modified policy iteration) when given.
 */
export function policyIteration(
  mdp: TabularMDP,
  gamma: number,
  { initialPolicy, evalSweeps, maxRounds = 1000 }: { initialPolicy?: number[]; evalSweeps?: number; maxRounds?: number } = {}
): PolicyIterationStep[] {
  let policy = initialPolicy ? [...initialPolicy] : new Array<number>(mdp.nStates).fill(0);
  let V: Float64Array = new Float64Array(mdp.nStates);
  const steps: PolicyIterationStep[] = [];
  for (let round = 0; round < maxRounds; round++) {
    const ev = policyEvaluation(mdp, policy, gamma, evalSweeps ? { maxIter: evalSweeps, V0: V } : { V0: V });
    V = ev.V;
    const improved = greedyPolicy(mdp, V, gamma);
    const changed: number[] = [];
    for (let s = 0; s < mdp.nStates; s++) {
      if (mdp.terminal[s]) continue;
      // Only switch when strictly better, so the loop terminates despite ties.
      if (improved[s] !== policy[s] && actionValue(mdp, V, gamma, s, improved[s]) > actionValue(mdp, V, gamma, s, policy[s]) + 1e-9) {
        changed.push(s);
      } else {
        improved[s] = policy[s];
      }
    }
    steps.push({ policy: improved, V, changed, evaluationSweeps: ev.sweeps });
    policy = improved;
    if (!changed.length) break;
  }
  return steps;
}

/** Sample one transition. */
export function sampleStep(mdp: TabularMDP, s: number, a: number, rng: Rng): Outcome {
  const outs = mdp.outcomes[s][a];
  let r = rng();
  for (const o of outs) {
    r -= o.p;
    if (r < 0) return o;
  }
  return outs[outs.length - 1];
}

/** Sample an action from a policy. */
export function sampleAction(policy: Policy, s: number, nActions: number, rng: Rng): number {
  const p = policy[s];
  if (!Array.isArray(p)) return p as number;
  let r = rng();
  for (let a = 0; a < nActions; a++) {
    r -= p[a];
    if (r < 0) return a;
  }
  return nActions - 1;
}

export interface Episode {
  states: number[];
  actions: number[];
  rewards: number[];
  /** Discounted return from the start. */
  ret: number;
  /** True if the episode ended in a terminal transition (not truncated). */
  finished: boolean;
}

/** Roll out one episode from `start` (default mdp.start) for at most maxSteps. */
export function rollout(
  mdp: TabularMDP,
  policy: Policy,
  gamma: number,
  rng: Rng,
  { start, maxSteps = 500 }: { start?: number; maxSteps?: number } = {}
): Episode {
  let s = start ?? mdp.start;
  const states = [s];
  const actions: number[] = [];
  const rewards: number[] = [];
  let ret = 0;
  let disc = 1;
  let finished = mdp.terminal[s];
  for (let t = 0; t < maxSteps && !finished; t++) {
    const a = sampleAction(policy, s, mdp.nActions, rng);
    const o = sampleStep(mdp, s, a, rng);
    actions.push(a);
    rewards.push(o.reward);
    ret += disc * o.reward;
    disc *= gamma;
    s = o.next;
    states.push(s);
    if (o.done || mdp.terminal[s]) finished = true;
  }
  return { states, actions, rewards, ret, finished };
}

/** The uniformly random policy. */
export function uniformPolicy(mdp: TabularMDP): number[][] {
  return Array.from({ length: mdp.nStates }, () => new Array<number>(mdp.nActions).fill(1 / mdp.nActions));
}
