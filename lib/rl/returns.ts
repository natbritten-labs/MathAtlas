/**
 * Returns, discounting and batched rollouts.
 *
 * The return from time t is Gₜ = Rₜ₊₁ + γRₜ₊₂ + γ²Rₜ₊₃ + …, and a state's
 * value under a policy is its expected return, Vπ(s) = Eπ[Gₜ | Sₜ = s]. This
 * file has the bookkeeping the Markov Decision Processes lesson needs: the
 * discounted return of a reward sequence, discount weights and the effective
 * horizon, histograms and running statistics for Monte Carlo estimates, and a
 * swarm of rollouts that advances one synchronous step at a time so a demo can
 * spread the work over animation frames.
 */

import { moveFrom, arrivalReward, isTerminalCell, type GridSpec } from './gridworld';
import { sampleAction, sampleStep, type Policy, type TabularMDP } from './mdp';
import { mulberry32, type Rng } from './random';

/** Discounted return R₁ + γR₂ + γ²R₃ + … of a reward sequence. */
export function discountedReturn(rewards: readonly number[], gamma: number): number {
  let g = 0;
  for (let i = rewards.length - 1; i >= 0; i--) g = rewards[i] + gamma * g;
  return g;
}

/** Returns-to-go Gₜ for every t (Gₜ = Rₜ₊₁ + γGₜ₊₁). */
export function returnsToGo(rewards: readonly number[], gamma: number): number[] {
  const out = new Array<number>(rewards.length);
  let g = 0;
  for (let i = rewards.length - 1; i >= 0; i--) {
    g = rewards[i] + gamma * g;
    out[i] = g;
  }
  return out;
}

/** Discount weights γᵗ for t = 0 … T inclusive. */
export function discountWeights(gamma: number, T: number): number[] {
  const out: number[] = [];
  let w = 1;
  for (let t = 0; t <= T; t++) {
    out.push(w);
    w *= gamma;
  }
  return out;
}

/** Effective horizon 1 / (1 − γ): the total weight Σ γᵗ. Infinite for γ ≥ 1. */
export function effectiveHorizon(gamma: number): number {
  return gamma >= 1 ? Infinity : 1 / (1 - gamma);
}

/** The discount γ whose effective horizon is H (H ≥ 1). H = 1 gives γ = 0. */
export function gammaForHorizon(H: number): number {
  return H <= 1 ? 0 : 1 - 1 / H;
}

/** Number of steps until γᵗ falls below `fraction` (e.g. 0.5 for the half-life). */
export function stepsUntilWeight(gamma: number, fraction: number): number {
  if (gamma <= 0) return 1;
  if (gamma >= 1) return Infinity;
  return Math.ceil(Math.log(fraction) / Math.log(gamma));
}

// ---------------------------------------------------------------------------
// Histograms and running statistics
// ---------------------------------------------------------------------------

export interface Histogram {
  lo: number;
  hi: number;
  counts: number[];
  /** Values below lo / at or above hi (still counted in `total`). */
  under: number;
  over: number;
  total: number;
}

export function makeHistogram(lo: number, hi: number, bins: number): Histogram {
  return { lo, hi, counts: new Array<number>(bins).fill(0), under: 0, over: 0, total: 0 };
}

/** Bin of x, or −1 below the range, `bins` at or above it (hi itself goes in the last bin). */
export function binIndex(h: Histogram, x: number): number {
  const bins = h.counts.length;
  if (x < h.lo) return -1;
  if (x > h.hi) return bins;
  if (x === h.hi) return bins - 1;
  return Math.min(bins - 1, Math.floor(((x - h.lo) / (h.hi - h.lo)) * bins));
}

export function addToHistogram(h: Histogram, x: number): void {
  const i = binIndex(h, x);
  h.total++;
  if (i < 0) h.under++;
  else if (i >= h.counts.length) h.over++;
  else h.counts[i]++;
}

export function histogram(values: readonly number[], lo: number, hi: number, bins: number): Histogram {
  const h = makeHistogram(lo, hi, bins);
  for (const v of values) addToHistogram(h, v);
  return h;
}

/** Welford’s running mean and variance. */
export class RunningStats {
  n = 0;
  mean = 0;
  private m2 = 0;

  push(x: number): void {
    this.n++;
    const d = x - this.mean;
    this.mean += d / this.n;
    this.m2 += d * (x - this.mean);
  }

  /** Sample variance (n − 1 denominator); 0 with fewer than two values. */
  get variance(): number {
    return this.n > 1 ? this.m2 / (this.n - 1) : 0;
  }

  get std(): number {
    return Math.sqrt(this.variance);
  }

  /** Standard error of the mean, σ / √n. */
  get stderr(): number {
    return this.n > 1 ? this.std / Math.sqrt(this.n) : Infinity;
  }
}

// ---------------------------------------------------------------------------
// A swarm of rollouts, advanced one synchronous step at a time
// ---------------------------------------------------------------------------

export interface FinishedFuture {
  /** Which agent of the swarm. */
  index: number;
  /** Discounted return from the start. */
  ret: number;
  /** State the agent ended in. */
  final: number;
  steps: number;
  /** True if it reached a terminal state; false if truncated at maxSteps. */
  terminated: boolean;
}

export interface Swarm {
  mdp: TabularMDP;
  policy: Policy;
  gamma: number;
  rng: Rng;
  maxSteps: number;
  n: number;
  /** Current state of each agent. */
  state: Int32Array;
  /** State before the latest tick (for interpolating motion). */
  prev: Int32Array;
  ret: Float64Array;
  disc: Float64Array;
  steps: Int32Array;
  /** 1 while the agent is still walking. */
  active: Uint8Array;
  /** 1 if the agent finished on the latest tick. */
  justDone: Uint8Array;
  nActive: number;
  ticks: number;
  finished: FinishedFuture[];
}

/** N agents at `start`, all following `policy`. Agents that start in a terminal state finish at once with G = 0. */
export function createSwarm(
  mdp: TabularMDP,
  policy: Policy,
  gamma: number,
  n: number,
  { seed = 1, rng, start, maxSteps = 200 }: { seed?: number; rng?: Rng; start?: number; maxSteps?: number } = {}
): Swarm {
  const s0 = start ?? mdp.start;
  const swarm: Swarm = {
    mdp,
    policy,
    gamma,
    rng: rng ?? mulberry32(seed),
    maxSteps,
    n,
    state: new Int32Array(n).fill(s0),
    prev: new Int32Array(n).fill(s0),
    ret: new Float64Array(n),
    disc: new Float64Array(n).fill(1),
    steps: new Int32Array(n),
    active: new Uint8Array(n).fill(1),
    justDone: new Uint8Array(n),
    nActive: n,
    ticks: 0,
    finished: [],
  };
  if (mdp.terminal[s0]) {
    for (let i = 0; i < n; i++) {
      swarm.active[i] = 0;
      swarm.finished.push({ index: i, ret: 0, final: s0, steps: 0, terminated: true });
    }
    swarm.nActive = 0;
  }
  return swarm;
}

/**
 * Advance every active agent by one step (in index order, so the random stream
 * is the same however the ticks are spread over frames). Returns the futures
 * that finished on this tick; they are also appended to `swarm.finished`.
 */
export function swarmTick(swarm: Swarm): FinishedFuture[] {
  const { mdp, policy, gamma, rng, maxSteps } = swarm;
  const done: FinishedFuture[] = [];
  swarm.justDone.fill(0);
  if (swarm.nActive === 0) return done;
  for (let i = 0; i < swarm.n; i++) {
    const s = swarm.state[i];
    swarm.prev[i] = s;
    if (!swarm.active[i]) continue;
    const a = sampleAction(policy, s, mdp.nActions, rng);
    const o = sampleStep(mdp, s, a, rng);
    swarm.ret[i] += swarm.disc[i] * o.reward;
    swarm.disc[i] *= gamma;
    swarm.steps[i]++;
    swarm.state[i] = o.next;
    const terminated = o.done || mdp.terminal[o.next];
    if (terminated || swarm.steps[i] >= maxSteps) {
      swarm.active[i] = 0;
      swarm.justDone[i] = 1;
      swarm.nActive--;
      const f: FinishedFuture = { index: i, ret: swarm.ret[i], final: o.next, steps: swarm.steps[i], terminated };
      done.push(f);
      swarm.finished.push(f);
    }
  }
  swarm.ticks++;
  return done;
}

/** Run the swarm to completion in one go. */
export function runSwarm(swarm: Swarm): FinishedFuture[] {
  while (swarm.nActive > 0) swarmTick(swarm);
  return swarm.finished;
}

/**
 * Advance the swarm for at most `budgetMs` of wall-clock time (at least one
 * tick). Returns true while agents are still walking.
 */
export function runSwarmFor(swarm: Swarm, budgetMs: number, now: () => number = () => performance.now()): boolean {
  const t0 = now();
  do {
    swarmTick(swarm);
  } while (swarm.nActive > 0 && now() - t0 < budgetMs);
  return swarm.nActive > 0;
}

// ---------------------------------------------------------------------------
// Gridworld helpers
// ---------------------------------------------------------------------------

export interface GridMove {
  /** Direction actually taken (equals the chosen action unless it slipped). */
  dir: number;
  slipped: boolean;
  next: number;
  reward: number;
  done: boolean;
}

/**
 * Sample one gridworld move, reporting which way the agent actually went.
 * Same distribution as `buildGridMDP`: intended direction with probability
 * 1 − slip, each perpendicular direction with probability slip / 2.
 */
export function sampleGridMove(spec: GridSpec, s: number, a: number, rng: Rng): GridMove {
  let dir = a;
  if (spec.slip > 0) {
    const u = rng();
    if (u < spec.slip / 2) dir = (a + 1) % 4;
    else if (u < spec.slip) dir = (a + 3) % 4;
  }
  const next = moveFrom(spec, s, dir);
  return { dir, slipped: dir !== a, next, reward: arrivalReward(spec, next), done: isTerminalCell(spec.cells[next]) };
}

/**
 * The most likely path under a deterministic policy: from `start`, repeatedly
 * take the policy’s action and go to its most probable outcome. Stops at a
 * terminal state, on revisiting a state (a loop), or after maxLen steps.
 */
export function mostLikelyPath(
  mdp: TabularMDP,
  policy: readonly number[],
  start: number,
  maxLen = 200
): { path: number[]; reachesTerminal: boolean; loops: boolean } {
  const path = [start];
  const seen = new Set([start]);
  let s = start;
  for (let t = 0; t < maxLen; t++) {
    if (mdp.terminal[s]) return { path, reachesTerminal: true, loops: false };
    const outs = mdp.outcomes[s][policy[s]];
    let best = outs[0];
    for (const o of outs) if (o.p > best.p + 1e-12) best = o;
    s = best.next;
    if (seen.has(s)) return { path: [...path, s], reachesTerminal: false, loops: true };
    seen.add(s);
    path.push(s);
  }
  return { path, reachesTerminal: mdp.terminal[s], loops: false };
}

