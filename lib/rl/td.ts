/**
 * Learning from experience: tabular Monte Carlo and temporal-difference methods.
 *
 * Everything here runs one environment step at a time, so the demos can animate
 * a learner step by step and the tests can run thousands of episodes quickly
 * through exactly the same code.
 *
 *  - Prediction on Sutton & Barto's five-state random walk (Example 6.2):
 *    constant-α Monte Carlo and TD(0).
 *  - Control on any small episodic environment: Q-learning, SARSA, Expected
 *    SARSA, and SARSA(λ) with accumulating or replacing eligibility traces,
 *    all behaving ε-greedily with random tie-breaks.
 *  - Environments: the random walk, cliff walking (falling in sends the agent
 *    back to the start with −100, as in S&B Example 6.6), plain gridworlds and
 *    a seeded maze generator.
 */

import { GRID_PRESETS, arrivalReward, moveFrom, parseGrid, type GridSpec } from './gridworld';
import { argmax, mulberry32, randInt, shuffle, type Rng } from './random';

// ---------------------------------------------------------------------------
// The random walk (prediction)

/** Non-terminal states A … E are 1 … 5; 0 (left exit) and 6 (right exit) are terminal. */
export const RW_STATES = 5;
export const RW_START = 3;
export const RW_LABELS = ['', 'A', 'B', 'C', 'D', 'E', ''];
/** True values under the 50/50 policy with γ = 1: the chance of leaving on the right, k / 6. */
export const RW_TRUE: readonly number[] = [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 0];

export interface StepResult {
  next: number;
  reward: number;
  /** The episode ended on this step. */
  done: boolean;
  /** Cliff walking: the agent fell off the cliff and was sent back to the start. */
  fell?: boolean;
}

/** Initial estimates: 0.5 everywhere, 0 at the exits. */
export function randomWalkInitialV(): Float64Array {
  const V = new Float64Array(RW_STATES + 2);
  for (let s = 1; s <= RW_STATES; s++) V[s] = 0.5;
  return V;
}

/** One step of the walk: left or right with probability ½; leaving E pays +1. */
export function randomWalkStep(s: number, rng: Rng): StepResult {
  const next = rng() < 0.5 ? s - 1 : s + 1;
  const done = next === 0 || next === RW_STATES + 1;
  return { next, reward: next === RW_STATES + 1 ? 1 : 0, done };
}

export interface PredictionEpisode {
  /** S₀ … S_T, including the terminal state at the end. */
  states: number[];
  /** R₁ … R_T. */
  rewards: number[];
}

export function randomWalkEpisode(rng: Rng): PredictionEpisode {
  const states = [RW_START];
  const rewards: number[] = [];
  let s = RW_START;
  for (;;) {
    const { next, reward, done } = randomWalkStep(s, rng);
    states.push(next);
    rewards.push(reward);
    s = next;
    if (done) return { states, rewards };
  }
}

/** Root-mean-square error of the estimates over A … E. */
export function randomWalkRms(V: ArrayLike<number>): number {
  let sum = 0;
  for (let s = 1; s <= RW_STATES; s++) sum += (V[s] - RW_TRUE[s]) ** 2;
  return Math.sqrt(sum / RW_STATES);
}

/**
 * TD(0): V(s) ← V(s) + α[r + γV(s′) − V(s)], with V(s′) = 0 when the step ends
 * the episode. Returns the TD error δ.
 */
export function tdZeroUpdate(
  V: Float64Array,
  s: number,
  reward: number,
  next: number,
  done: boolean,
  alpha: number,
  gamma = 1
): number {
  const delta = reward + (done ? 0 : gamma * V[next]) - V[s];
  V[s] += alpha * delta;
  return delta;
}

/**
 * Constant-α Monte Carlo at the end of an episode: every visited state moves
 * toward the return that followed it, V(Sₜ) ← V(Sₜ) + α[Gₜ − V(Sₜ)].
 * Every-visit by default; first-visit updates only the first occurrence.
 * Returns the return Gₜ for each step t (in order).
 */
export function monteCarloUpdate(
  V: Float64Array,
  episode: PredictionEpisode,
  alpha: number,
  gamma = 1,
  firstVisit = false
): number[] {
  const T = episode.rewards.length;
  const G = new Array<number>(T);
  let g = 0;
  for (let t = T - 1; t >= 0; t--) {
    g = episode.rewards[t] + gamma * g;
    G[t] = g;
  }
  // Targets are all computed from the returns, so the order of updates does not matter.
  const seen = new Set<number>();
  for (let t = 0; t < T; t++) {
    const s = episode.states[t];
    if (firstVisit) {
      if (seen.has(s)) continue;
      seen.add(s);
    }
    V[s] += alpha * (G[t] - V[s]);
  }
  return G;
}

export type PredictionMethod = 'td' | 'mc';

/** RMS error after 0, 1, …, `episodes` episodes of one run (length episodes + 1). */
function randomWalkRmsCurve(method: PredictionMethod, alpha: number, episodes: number, rng: Rng): Float64Array {
  const V = randomWalkInitialV();
  const out = new Float64Array(episodes + 1);
  out[0] = randomWalkRms(V);
  for (let e = 1; e <= episodes; e++) {
    if (method === 'mc') {
      monteCarloUpdate(V, randomWalkEpisode(rng), alpha);
    } else {
      let s = RW_START;
      for (;;) {
        const { next, reward, done } = randomWalkStep(s, rng);
        tdZeroUpdate(V, s, reward, next, done, alpha);
        s = next;
        if (done) break;
      }
    }
    out[e] = randomWalkRms(V);
  }
  return out;
}

/**
 * Accumulates RMS curves over many independent runs, a few runs at a time,
 * so a UI can spread the work over animation frames.
 */
export class RmsAverager {
  readonly sum: Float64Array;
  runs = 0;
  private readonly rng: Rng;
  constructor(
    readonly method: PredictionMethod,
    readonly alpha: number,
    readonly episodes: number,
    readonly totalRuns: number,
    seed = 1
  ) {
    this.sum = new Float64Array(episodes + 1);
    this.rng = mulberry32(seed);
  }
  get done(): boolean {
    return this.runs >= this.totalRuns;
  }
  /** Run up to `k` more runs; returns true while more remain. */
  advance(k = 1): boolean {
    for (let i = 0; i < k && !this.done; i++) {
      const c = randomWalkRmsCurve(this.method, this.alpha, this.episodes, this.rng);
      for (let e = 0; e <= this.episodes; e++) this.sum[e] += c[e];
      this.runs++;
    }
    return !this.done;
  }
  /** The average curve so far. */
  mean(): Float64Array {
    const out = new Float64Array(this.episodes + 1);
    if (this.runs) for (let e = 0; e <= this.episodes; e++) out[e] = this.sum[e] / this.runs;
    return out;
  }
}

export function averageRmsCurve(method: PredictionMethod, alpha: number, episodes: number, runs: number, seed = 1): Float64Array {
  const avg = new RmsAverager(method, alpha, episodes, runs, seed);
  while (avg.advance(runs));
  return avg.mean();
}

// ---------------------------------------------------------------------------
// Environments for control

export interface TabularEnv {
  nStates: number;
  nActions: number;
  start: number;
  /** Take action a in state s. */
  step(s: number, a: number, rng: Rng): StepResult;
}

export interface GridEnv extends TabularEnv {
  spec: GridSpec;
}

/**
 * A gridworld as a step-at-a-time environment: goals and pits end the episode,
 * slip is honoured, rewards arrive on entry (as in buildGridMDP).
 */
export function gridEnv(spec: GridSpec): GridEnv {
  let start = spec.cells.indexOf('start');
  if (start < 0) start = spec.cells.indexOf('floor');
  return {
    spec,
    nStates: spec.width * spec.height,
    nActions: 4,
    start,
    step(s, a, rng) {
      let dir = a;
      if (spec.slip > 0) {
        const u = rng();
        if (u < spec.slip / 2) dir = (a + 1) % 4;
        else if (u < spec.slip) dir = (a + 3) % 4;
      }
      const next = moveFrom(spec, s, dir);
      const c = spec.cells[next];
      return { next, reward: arrivalReward(spec, next), done: c === 'goal' || c === 'pit' };
    },
  };
}

/** The 4 × 12 cliff of Sutton & Barto's Example 6.6. */
export const CLIFF_SPEC: GridSpec = parseGrid(GRID_PRESETS.cliff, { stepReward: -1, goalReward: -1, pitReward: -100 });
const CLIFF_FALL_REWARD = -100;

/**
 * Cliff walking: −1 per step (including the step into the goal); stepping into
 * the cliff costs −100 and sends the agent back to the start without ending
 * the episode.
 */
export function cliffEnv(spec: GridSpec = CLIFF_SPEC): GridEnv {
  const start = spec.cells.indexOf('start');
  return {
    spec,
    nStates: spec.width * spec.height,
    nActions: 4,
    start,
    step(s, a) {
      const next = moveFrom(spec, s, a);
      const c = spec.cells[next];
      if (c === 'pit') return { next: start, reward: CLIFF_FALL_REWARD, done: false, fell: true };
      return { next, reward: -1, done: c === 'goal' };
    },
  };
}

/**
 * A seeded maze on a `width` × `height` grid (odd sizes work best): a
 * depth-first "perfect" maze on the even cells, with a few extra walls knocked
 * out to make loops. Start top-left, goal bottom-right, reward +1 at the goal
 * only.
 */
export function generateMaze(seed: number, width = 11, height = 9, loops = 6): GridSpec {
  const rng = mulberry32(seed * 7919 + 13);
  const grid: string[][] = Array.from({ length: height }, () => new Array<string>(width).fill('#'));
  const cw = Math.ceil(width / 2);
  const ch = Math.ceil(height / 2);
  const visited = new Uint8Array(cw * ch);
  const stack: [number, number][] = [[0, 0]];
  visited[0] = 1;
  grid[0][0] = '.';
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options: [number, number][] = [];
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && 2 * nx < width && 2 * ny < height && !visited[ny * cw + nx]) {
        options.push([nx, ny]);
      }
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nx, ny] = options[randInt(rng, options.length)];
    visited[ny * cw + nx] = 1;
    grid[2 * ny][2 * nx] = '.';
    grid[cy + ny][cx + nx] = '.';
    stack.push([nx, ny]);
  }
  // Knock out some walls between two floor cells to add loops.
  const candidates: [number, number][] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y][x] !== '#') continue;
      const horiz = x > 0 && x < width - 1 && grid[y][x - 1] === '.' && grid[y][x + 1] === '.';
      const vert = y > 0 && y < height - 1 && grid[y - 1][x] === '.' && grid[y + 1][x] === '.';
      if (horiz !== vert) candidates.push([x, y]);
    }
  }
  shuffle(rng, candidates);
  for (let i = 0; i < Math.min(loops, candidates.length); i++) {
    const [x, y] = candidates[i];
    grid[y][x] = '.';
  }
  const gx = 2 * (cw - 1) < width ? 2 * (cw - 1) : 2 * (cw - 2);
  const gy = 2 * (ch - 1) < height ? 2 * (ch - 1) : 2 * (ch - 2);
  grid[0][0] = 'S';
  grid[gy][gx] = 'G';
  return parseGrid(
    grid.map((r) => r.join('')),
    { stepReward: 0, goalReward: 1 }
  );
}

/** Length of the shortest path from start to goal (BFS), or −1 if unreachable. */
export function shortestPathLength(spec: GridSpec): number {
  const start = spec.cells.indexOf('start');
  const dist = new Int32Array(spec.cells.length).fill(-1);
  dist[start] = 0;
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const s = queue[i];
    if (spec.cells[s] === 'goal') return dist[s];
    if (spec.cells[s] === 'pit') continue;
    for (let a = 0; a < 4; a++) {
      const n = moveFrom(spec, s, a);
      if (dist[n] < 0) {
        dist[n] = dist[s] + 1;
        queue.push(n);
      }
    }
  }
  return -1;
}

// ---------------------------------------------------------------------------
// Control

export type ControlMethod = 'qlearning' | 'sarsa' | 'expected-sarsa';
export type TraceKind = 'accumulating' | 'replacing';

export interface ControlOptions {
  method: ControlMethod;
  alpha: number;
  gamma: number;
  epsilon: number;
  /** Trace decay for SARSA(λ); ignored by the other methods. 0 is one-step SARSA. */
  lambda?: number;
  trace?: TraceKind;
  seed?: number;
  /** Cut an episode off after this many steps (no terminal update; it simply restarts). */
  maxEpisodeSteps?: number;
}

export interface Transition {
  s: number;
  a: number;
  reward: number;
  next: number;
  done: boolean;
  fell: boolean;
  /** The TD error of this update. */
  delta: number;
  /** The episode ended (terminal or cut off); the learner is back at the start. */
  episodeEnded: boolean;
}

/** ε-greedy choice with random tie-breaks among the greedy actions. */
function epsilonGreedy(q: ArrayLike<number>, epsilon: number, rng: Rng): number {
  if (rng() < epsilon) return randInt(rng, q.length);
  return argmax(q, rng);
}

/** Σₐ π(a | s) Q(s, a) for the ε-greedy policy (greedy mass shared between ties). */
export function expectedValue(q: ArrayLike<number>, epsilon: number): number {
  const n = q.length;
  let best = -Infinity;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += q[i];
    if (q[i] > best) best = q[i];
  }
  // Tied greedy actions share the greedy mass, but all have the value `best`.
  return (epsilon / n) * sum + (1 - epsilon) * best;
}

/**
 * A tabular TD control learner driven one step at a time. Q-learning and
 * Expected SARSA pick each action when it is taken; SARSA picks the next action
 * before updating (it needs A′ for its target) and then takes it.
 */
export class TDControl {
  readonly Q: Float64Array[];
  /** Eligibility traces per state-action pair (SARSA(λ) with λ > 0 only). */
  readonly E: Float64Array[];
  opts: Required<Omit<ControlOptions, 'seed'>>;
  rng: Rng;
  s: number;
  /** SARSA's already-chosen next action. */
  private pending: number;
  episode = 0;
  episodeReturn = 0;
  episodeSteps = 0;
  totalSteps = 0;
  /** Sum of rewards for each finished episode. */
  readonly returns: number[] = [];
  /** Length of each finished episode. */
  readonly lengths: number[] = [];
  /** States visited this episode, in order (for drawing). */
  trail: number[] = [];

  constructor(
    readonly env: TabularEnv,
    options: ControlOptions
  ) {
    this.opts = {
      method: options.method,
      alpha: options.alpha,
      gamma: options.gamma,
      epsilon: options.epsilon,
      lambda: options.lambda ?? 0,
      trace: options.trace ?? 'accumulating',
      maxEpisodeSteps: options.maxEpisodeSteps ?? Infinity,
    };
    this.rng = mulberry32(options.seed ?? 1);
    this.Q = Array.from({ length: env.nStates }, () => new Float64Array(env.nActions));
    this.E = Array.from({ length: env.nStates }, () => new Float64Array(env.nActions));
    this.s = env.start;
    this.trail = [env.start];
    this.pending = this.choose(env.start);
  }

  choose(s: number): number {
    return epsilonGreedy(this.Q[s], this.opts.epsilon, this.rng);
  }

  private usesTraces(): boolean {
    return this.opts.method === 'sarsa' && this.opts.lambda > 0;
  }

  /** The largest trace on each state, for drawing (0 … 1 for replacing traces). */
  stateTraces(): Float64Array {
    const out = new Float64Array(this.env.nStates);
    for (let s = 0; s < this.env.nStates; s++) {
      let m = 0;
      for (const e of this.E[s]) if (e > m) m = e;
      out[s] = m;
    }
    return out;
  }

  /** max_a Q(s, a) for every state. */
  stateValues(): Float64Array {
    const out = new Float64Array(this.env.nStates);
    for (let s = 0; s < this.env.nStates; s++) {
      let m = -Infinity;
      for (const q of this.Q[s]) if (q > m) m = q;
      out[s] = m;
    }
    return out;
  }

  private resetEpisode() {
    this.returns.push(this.episodeReturn);
    this.lengths.push(this.episodeSteps);
    this.episode++;
    this.episodeReturn = 0;
    this.episodeSteps = 0;
    this.s = this.env.start;
    this.trail = [this.env.start];
    if (this.usesTraces()) for (const row of this.E) row.fill(0);
    this.pending = this.choose(this.s);
  }

  /** Take one step, learn from it, and return what happened. */
  step(): Transition {
    const { method, alpha, gamma, epsilon, lambda, trace } = this.opts;
    const s = this.s;
    const a = method === 'sarsa' ? this.pending : this.choose(s);
    const { next, reward, done, fell = false } = this.env.step(s, a, this.rng);
    const q = this.Q[s];
    let target = reward;
    let nextA = -1;
    if (!done) {
      if (method === 'qlearning') {
        let m = -Infinity;
        for (const v of this.Q[next]) if (v > m) m = v;
        target += gamma * m;
      } else if (method === 'expected-sarsa') {
        target += gamma * expectedValue(this.Q[next], epsilon);
      } else {
        nextA = this.choose(next);
        target += gamma * this.Q[next][nextA];
      }
    }
    const delta = target - q[a];
    if (this.usesTraces()) {
      if (trace === 'replacing') {
        this.E[s].fill(0);
        this.E[s][a] = 1;
      } else {
        this.E[s][a] += 1;
      }
      const decay = gamma * lambda;
      for (let i = 0; i < this.env.nStates; i++) {
        const e = this.E[i];
        const Qi = this.Q[i];
        for (let j = 0; j < e.length; j++) {
          if (e[j] === 0) continue;
          Qi[j] += alpha * delta * e[j];
          e[j] *= decay;
          if (e[j] < 1e-6) e[j] = 0;
        }
      }
    } else {
      q[a] += alpha * delta;
    }
    this.episodeReturn += reward;
    this.episodeSteps++;
    this.totalSteps++;
    let episodeEnded = false;
    if (done || this.episodeSteps >= this.opts.maxEpisodeSteps) {
      episodeEnded = true;
      this.resetEpisode();
    } else {
      this.s = next;
      this.trail.push(next);
      if (method === 'sarsa') this.pending = nextA;
    }
    return { s, a, reward, next, done, fell, delta, episodeEnded };
  }

  /** Run to the end of the current episode; returns its sum of rewards and length. */
  runEpisode(): { ret: number; steps: number } {
    for (;;) {
      const t = this.step();
      if (t.episodeEnded) return { ret: this.returns[this.returns.length - 1], steps: this.lengths[this.lengths.length - 1] };
    }
  }
}

export interface GreedyPath {
  /** States from the start, including the last one reached. */
  states: number[];
  reachedGoal: boolean;
  fell: boolean;
}

/**
 * Follow the greedy policy (ties to the lowest action index) from the start of a
 * deterministic environment until it ends, falls, revisits a state, or runs out
 * of steps.
 */
export function greedyPath(env: TabularEnv, Q: ArrayLike<ArrayLike<number>>, maxSteps = 200): GreedyPath {
  const rng = mulberry32(0);
  let s = env.start;
  const states = [s];
  const seen = new Set<number>([s]);
  for (let t = 0; t < maxSteps; t++) {
    const a = argmax(Q[s]);
    const r = env.step(s, a, rng);
    if (r.fell) return { states, reachedGoal: false, fell: true };
    states.push(r.next);
    if (r.done) return { states, reachedGoal: true, fell: false };
    if (seen.has(r.next)) return { states, reachedGoal: false, fell: false };
    seen.add(r.next);
    s = r.next;
  }
  return { states, reachedGoal: false, fell: false };
}

/** Run episodes until the greedy path reaches the goal; returns the episode count (or −1). */
export function episodesUntilSolved(learner: TDControl, maxEpisodes: number): number {
  for (let e = 1; e <= maxEpisodes; e++) {
    learner.runEpisode();
    if (greedyPath(learner.env, learner.Q, 500).reachedGoal) return e;
  }
  return -1;
}
