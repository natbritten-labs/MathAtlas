/**
 * Dyna-Q and Dyna-Q+ (Sutton, 1990; Sutton & Barto, chapter 8).
 *
 * After every real step the agent (a) applies the ordinary Q-learning update,
 * (b) records the transition in a deterministic table model, and (c) replays n
 * imagined transitions drawn at random from the model, applying exactly the
 * same update to each. With n = 0 this is plain one-step Q-learning.
 *
 * Dyna-Q+ adds an exploration bonus κ√τ to the reward of imagined transitions,
 * where τ is the number of real steps since that state–action pair was last
 * tried. It also lets planning consider actions never tried from a visited
 * state, modelled as leading back to the same state with reward 0.
 */

import { moveFrom, parseGrid, type GridSpec } from './gridworld';
import { argmax, mulberry32, randInt, type Rng } from './random';

// ---------------------------------------------------------------------------
// Mazes

/**
 * Sutton & Barto’s Dyna maze (Example 8.1, Figure 8.2): 6 × 9, start on the
 * left, goal top right, reward 1 at the goal and 0 elsewhere. The shortest path
 * is 14 steps.
 */
export const DYNA_MAZE: GridSpec = parseGrid(
  ['.......#G', '..#....#.', 'S.#....#.', '..#......', '.....#...', '.........'],
  { stepReward: 0, goalReward: 1 }
);

const OPEN = '.........';
const GOAL_ROW = '........G';
const START_ROW = '...S.....';

/** Blocking maze (Example 8.2): the gap in the long wall moves from the right end to the left end. */
const BLOCKING_BEFORE: GridSpec = parseGrid([GOAL_ROW, OPEN, OPEN, '########.', OPEN, START_ROW], {
  goalReward: 1,
});
const BLOCKING_AFTER: GridSpec = parseGrid([GOAL_ROW, OPEN, OPEN, '.########', OPEN, START_ROW], {
  goalReward: 1,
});

/** Shortcut maze (Example 8.3): starts as the blocked maze; a second, shorter gap opens at the right end. */
const SHORTCUT_AFTER: GridSpec = parseGrid([GOAL_ROW, OPEN, OPEN, '.#######.', OPEN, START_ROW], {
  goalReward: 1,
});

export type WorldKind = 'static' | 'blocking' | 'shortcut';

export interface World {
  kind: WorldKind;
  before: GridSpec;
  after: GridSpec;
  /** Real step at which `after` replaces `before` (Infinity for a static world). */
  changeAt: number;
  /** Total real steps the demo runs for. */
  horizon: number;
}

/** The three worlds, with Sutton & Barto’s change times (1000 and 3000 steps). */
export const WORLDS: Record<WorldKind, World> = {
  static: { kind: 'static', before: DYNA_MAZE, after: DYNA_MAZE, changeAt: Infinity, horizon: Infinity },
  blocking: { kind: 'blocking', before: BLOCKING_BEFORE, after: BLOCKING_AFTER, changeAt: 1000, horizon: 3000 },
  shortcut: { kind: 'shortcut', before: BLOCKING_AFTER, after: SHORTCUT_AFTER, changeAt: 3000, horizon: 6000 },
};

export function worldSpecAt(world: World, t: number): GridSpec {
  return t >= world.changeAt ? world.after : world.before;
}

export function startOf(spec: GridSpec): number {
  return spec.cells.indexOf('start');
}

/** Deterministic grid move: reward on reaching the goal, which ends the episode. */
export function mazeStep(spec: GridSpec, s: number, a: number): { next: number; reward: number; done: boolean } {
  const next = moveFrom(spec, s, a);
  const done = spec.cells[next] === 'goal';
  return { next, reward: done ? spec.goalReward : spec.stepReward, done };
}

// ---------------------------------------------------------------------------
// The agent

export interface DynaOptions {
  alpha: number;
  gamma: number;
  epsilon: number;
  /** Planning updates per real step. */
  n: number;
  /** Dyna-Q+ bonus weight κ; 0 gives plain Dyna-Q. */
  kappa: number;
  seed?: number;
}

/** Sutton & Barto’s Example 8.1 settings. */
export const DYNA_DEFAULTS = { alpha: 0.1, gamma: 0.95, epsilon: 0.1 };

/**
 * Settings for the changing worlds. A larger step size lets the agents track
 * the change within the demo’s horizon; κ is the Dyna-Q+ bonus weight.
 */
export const CHANGING_DEFAULTS = { alpha: 1, gamma: 0.95, epsilon: 0.1, n: 10, kappa: 0.001 };

export interface DynaStep {
  s: number;
  a: number;
  next: number;
  reward: number;
  episodeEnded: boolean;
}

export class DynaQ {
  readonly nStates: number;
  readonly Q: Float64Array[];
  /** Model: next state per (s, a), −1 if unknown. Index s · 4 + a. */
  readonly modelNext: Int32Array;
  readonly modelReward: Float64Array;
  /** Real time step at which (s, a) was last tried. */
  readonly lastTried: Float64Array;
  /** Pairs observed for real (Dyna-Q samples from these). */
  private readonly observed: number[] = [];
  /** States visited for real (Dyna-Q+ samples a state, then any action). */
  private readonly visitedStates: number[] = [];
  private readonly visitedFlag: Uint8Array;
  /** Planning updates per state since the last `drainHeat` (for drawing sparks). */
  readonly planHeat: Float32Array;
  opts: DynaOptions;
  rng: Rng;
  spec: GridSpec;
  s: number;
  time = 0;
  episode = 0;
  episodeSteps = 0;
  cumulativeReward = 0;
  planningUpdates = 0;
  /** Length of each finished episode. */
  readonly lengths: number[] = [];
  /** Cumulative reward after each real step, sampled every `rewardEvery` steps. */
  readonly rewardTrace: number[] = [0];
  readonly rewardEvery: number;
  trail: number[] = [];

  constructor(spec: GridSpec, opts: DynaOptions, rewardEvery = 10) {
    this.spec = spec;
    this.opts = { ...opts };
    this.rng = mulberry32(opts.seed ?? 1);
    this.nStates = spec.width * spec.height;
    this.Q = Array.from({ length: this.nStates }, () => new Float64Array(4));
    this.modelNext = new Int32Array(this.nStates * 4).fill(-1);
    this.modelReward = new Float64Array(this.nStates * 4);
    this.lastTried = new Float64Array(this.nStates * 4);
    this.visitedFlag = new Uint8Array(this.nStates);
    this.planHeat = new Float32Array(this.nStates);
    this.rewardEvery = rewardEvery;
    this.s = startOf(spec);
    this.trail = [this.s];
  }

  /** Replace the world (e.g. when a wall moves). The model is not told. */
  setSpec(spec: GridSpec) {
    this.spec = spec;
    if (spec.cells[this.s] === 'wall') {
      this.s = startOf(spec);
      this.trail = [this.s];
    }
  }

  private choose(s: number): number {
    if (this.rng() < this.opts.epsilon) return randInt(this.rng, 4);
    return argmax(this.Q[s], this.rng);
  }

  private update(s: number, a: number, r: number, next: number, terminal: boolean) {
    const { alpha, gamma } = this.opts;
    const qn = this.Q[next];
    const target = terminal ? r : r + gamma * Math.max(qn[0], qn[1], qn[2], qn[3]);
    this.Q[s][a] += alpha * (target - this.Q[s][a]);
  }

  /** One imagined transition from the model. Returns the state updated, or −1. */
  private planOnce(): number {
    const { kappa } = this.opts;
    let s: number;
    let a: number;
    if (kappa > 0) {
      if (!this.visitedStates.length) return -1;
      s = this.visitedStates[randInt(this.rng, this.visitedStates.length)];
      a = randInt(this.rng, 4);
    } else {
      if (!this.observed.length) return -1;
      const k = this.observed[randInt(this.rng, this.observed.length)];
      s = k >> 2;
      a = k & 3;
    }
    const k = s * 4 + a;
    let next = this.modelNext[k];
    let r = this.modelReward[k];
    if (next < 0) {
      // Dyna-Q+: an untried action is imagined to lead back to s with reward 0.
      next = s;
      r = 0;
    }
    if (kappa > 0) r += kappa * Math.sqrt(this.time - this.lastTried[k]);
    const terminal = this.spec.cells[next] === 'goal';
    this.update(s, a, r, next, terminal);
    this.planningUpdates++;
    return s;
  }

  /** Take one real step, learn from it, then plan n times. */
  step(): DynaStep {
    const s = this.s;
    const a = this.choose(s);
    const { next, reward, done } = mazeStep(this.spec, s, a);
    this.update(s, a, reward, next, done);
    const k = s * 4 + a;
    if (this.modelNext[k] < 0) this.observed.push(k);
    this.modelNext[k] = next;
    this.modelReward[k] = reward;
    this.time++;
    this.lastTried[k] = this.time;
    if (!this.visitedFlag[s]) {
      this.visitedFlag[s] = 1;
      this.visitedStates.push(s);
    }
    for (let i = 0; i < this.opts.n; i++) {
      const p = this.planOnce();
      if (p >= 0) this.planHeat[p] += 1;
    }
    this.cumulativeReward += reward;
    if (this.time % this.rewardEvery === 0) this.rewardTrace.push(this.cumulativeReward);
    this.episodeSteps++;
    let episodeEnded = false;
    if (done) {
      this.lengths.push(this.episodeSteps);
      this.episode++;
      this.episodeSteps = 0;
      this.s = startOf(this.spec);
      this.trail = [this.s];
      episodeEnded = true;
    } else {
      this.s = next;
      this.trail.push(next);
      if (this.trail.length > 40) this.trail.shift();
    }
    return { s, a, next, reward, episodeEnded };
  }

  /** max_a Q(s, a) for every state. */
  stateValues(): Float64Array {
    const out = new Float64Array(this.nStates);
    for (let s = 0; s < this.nStates; s++) {
      const q = this.Q[s];
      out[s] = Math.max(q[0], q[1], q[2], q[3]);
    }
    return out;
  }

  /** Greedy action per state (−1 where Q is still all zero). */
  greedyActions(): number[] {
    return this.Q.map((q) => (q[0] === 0 && q[1] === 0 && q[2] === 0 && q[3] === 0 ? -1 : argmax(q)));
  }
}

/**
 * Length of the greedy path from the start to the goal in `spec` (ties to the
 * lowest action), or −1 if it loops or runs out of steps.
 */
export function greedyPathLength(Q: ArrayLike<ArrayLike<number>>, spec: GridSpec, maxSteps = 200): number {
  let s = startOf(spec);
  const seen = new Set<number>([s]);
  for (let t = 1; t <= maxSteps; t++) {
    const { next, done } = mazeStep(spec, s, argmax(Q[s]));
    if (done) return t;
    if (seen.has(next)) return -1;
    seen.add(next);
    s = next;
  }
  return -1;
}

/** States along the greedy path (for drawing), stopping at a loop or the goal. */
export function greedyPathStates(Q: ArrayLike<ArrayLike<number>>, spec: GridSpec, maxSteps = 200): number[] {
  let s = startOf(spec);
  const out = [s];
  const seen = new Set<number>([s]);
  for (let t = 1; t <= maxSteps; t++) {
    const { next, done } = mazeStep(spec, s, argmax(Q[s]));
    out.push(next);
    if (done || seen.has(next)) break;
    seen.add(next);
    s = next;
  }
  return out;
}

