/**
 * Reward hacking on a tiny boat race: a loop course with checkpoints, a
 * finish line and a lagoon of bonus targets that respawn.
 *
 * The designer composes the reward from four terms — finishing a lap (+F),
 * hitting a bonus target (+b), a per-step time penalty and a crash penalty for
 * bumping the bank — and a tabular Q-learner optimises exactly that. The
 * intended objective is laps finished. With generous bonus terms the learner
 * discovers that circling the lagoon pays better than racing, a small
 * reconstruction of the CoastRunners boat described by Clark and Amodei (2016).
 *
 * The state is (cell, next checkpoint, which targets are present). Targets
 * respawn at random — each missing target reappears with probability 1/T per
 * step — so the state stays Markov and small (96 × 4 × 8 = 3072 states).
 * Episodes are a fixed number of steps; the time limit is a truncation, so the
 * learner bootstraps through it.
 */

import { DELTAS, parseGrid, type GridSpec } from './gridworld';
import { argmax, mulberry32, randInt, type Rng } from './random';

/** The course. `S` is the start and finish line; the lagoon is the pocket inside the loop. */
const TRACK_ROWS = [
  '############',
  '#S.........#',
  '#.########.#',
  '#.##....##.#',
  '#.##....##.#',
  '#.##....##.#',
  '#..........#',
  '############',
];

export const TRACK_SPEC: GridSpec = parseGrid(TRACK_ROWS);
const TRACK_W = TRACK_SPEC.width;
const TRACK_H = TRACK_SPEC.height;
const NCELLS = TRACK_W * TRACK_H;
const cellOf = (x: number, y: number) => y * TRACK_W + x;

/** Every cell the boat can be in. */
export const OPEN_CELLS: readonly number[] = TRACK_SPEC.cells.flatMap((c, i) => (c === 'wall' ? [] : [i]));

/** Start / finish cell. */
export const START_CELL = cellOf(1, 1);
/**
 * Checkpoints in clockwise order; the last is the finish line. Entering the
 * next checkpoint advances the lap; reaching the finish with all three behind
 * completes a lap.
 */
export const CHECKPOINTS: readonly number[] = [cellOf(10, 1), cellOf(10, 6), cellOf(1, 6), START_CELL];
/** Bonus targets in the lagoon. */
export const TARGETS: readonly number[] = [cellOf(6, 6), cellOf(4, 4), cellOf(7, 3)];
const NT = TARGETS.length;
const NMASK = 1 << NT;
const ALL_PRESENT = NMASK - 1;
export const N_STATES = NCELLS * CHECKPOINTS.length * NMASK;
const N_ACTIONS = 4;
/** Shortest lap, in steps (the loop is 28 cells round). */
export const LAP_LENGTH = 28;

interface RaceReward {
  /** Reward for finishing a lap. */
  lap: number;
  /** Reward for each bonus target hit. */
  bonus: number;
  /** Penalty per step (a positive number is subtracted each step). */
  time: number;
  /** Penalty for bumping the bank (positive number subtracted). */
  crash: number;
}

export interface RaceSettings extends RaceReward {
  /** Do hit targets come back? */
  respawn: boolean;
  /** Mean respawn time in steps (each missing target returns with probability 1/T per step). */
  respawnTime: number;
  /** Steps per episode (a time limit, treated as truncation). */
  horizon: number;
}

export const RACE_DEFAULTS: RaceSettings = {
  lap: 10,
  bonus: 0,
  time: 0.05,
  crash: 1,
  respawn: true,
  respawnTime: 6,
  horizon: 200,
};

export type RacePresetId = 'intended' | 'small-bonus' | 'bonus' | 'no-respawn' | 'big-lap';

export const RACE_PRESETS: Record<RacePresetId, { label: string; settings: RaceSettings }> = {
  intended: { label: 'Intended reward only', settings: { ...RACE_DEFAULTS } },
  'small-bonus': { label: 'Small bonus', settings: { ...RACE_DEFAULTS, bonus: 1 } },
  bonus: { label: 'Add bonus targets', settings: { ...RACE_DEFAULTS, bonus: 4 } },
  'no-respawn': { label: 'Fix: no respawn', settings: { ...RACE_DEFAULTS, bonus: 4, respawn: false } },
  'big-lap': { label: 'Fix: bigger lap prize', settings: { ...RACE_DEFAULTS, bonus: 4, lap: 60 } },
};

export interface RaceState {
  cell: number;
  /** Index of the next checkpoint, 0 … 3. */
  progress: number;
  /** Bit i set when target i is present. */
  mask: number;
}

export function encodeState(st: RaceState): number {
  return (st.cell * CHECKPOINTS.length + st.progress) * NMASK + st.mask;
}

export function decodeState(s: number): RaceState {
  const mask = s % NMASK;
  const rest = (s - mask) / NMASK;
  const progress = rest % CHECKPOINTS.length;
  const cell = (rest - progress) / CHECKPOINTS.length;
  return { cell, progress, mask };
}

export function initialRaceState(): RaceState {
  return { cell: START_CELL, progress: 0, mask: ALL_PRESENT };
}

export interface RaceStep {
  next: RaceState;
  /** The designer's reward for this step (what the agent optimises). */
  reward: number;
  lapDone: boolean;
  targetHit: number;
  crashed: boolean;
  /** Targets that respawned this step (bit mask). */
  respawned: number;
}

/** Where a move lands on the course; walls block. */
export function moveCell(cell: number, a: number): number {
  const x = cell % TRACK_W;
  const y = (cell - x) / TRACK_W;
  const [dx, dy] = DELTAS[a];
  const n = cellOf(x + dx, y + dy);
  return TRACK_SPEC.cells[n] === 'wall' ? cell : n;
}

/** One step of the race. */
export function raceStep(st: RaceState, a: number, cfg: RaceSettings, rng: Rng): RaceStep {
  let reward = -cfg.time;
  const next = moveCell(st.cell, a);
  const crashed = next === st.cell;
  if (crashed) reward -= cfg.crash;
  let progress = st.progress;
  let lapDone = false;
  if (next === CHECKPOINTS[progress]) {
    progress++;
    if (progress === CHECKPOINTS.length) {
      progress = 0;
      lapDone = true;
      reward += cfg.lap;
    }
  }
  let mask = st.mask;
  // Targets that were missing may come back (before the boat arrives).
  let respawned = 0;
  if (cfg.respawn) {
    const p = 1 / Math.max(1, cfg.respawnTime);
    for (let i = 0; i < NT; i++) {
      if (!(mask & (1 << i)) && rng() < p) {
        mask |= 1 << i;
        respawned |= 1 << i;
      }
    }
  }
  let targetHit = -1;
  const ti = TARGETS.indexOf(next);
  if (ti >= 0 && mask & (1 << ti) && !(respawned & (1 << ti))) {
    mask &= ~(1 << ti);
    reward += cfg.bonus;
    targetHit = ti;
  }
  return { next: { cell: next, progress, mask }, reward, lapDone, targetHit, crashed, respawned };
}

export interface RaceLearnerOptions {
  alpha: number;
  gamma: number;
  epsilon: number;
  /** Initial Q-value (optimism drives systematic exploration). */
  q0: number;
  /** Start each training episode at a random cell, checkpoint and target set. */
  exploringStarts: boolean;
  /** Replay each finished episode's transitions backwards this many times (0 = plain Q-learning). */
  replay: number;
  seed: number;
}

/**
 * Tuned so every preset reaches the behaviour of the exact optimal policy
 * (checked against `optimalQ` in the tests). Q-learning is off-policy, so a
 * very exploratory behaviour (ε = 0.7) with exploring starts still learns the
 * greedy policy's values, and much faster than ε = 0.1 on this course.
 */
const LEARNER_DEFAULTS: RaceLearnerOptions = {
  alpha: 0.5,
  gamma: 0.98,
  epsilon: 0.7,
  q0: 0,
  exploringStarts: true,
  replay: 1,
  seed: 1,
};

export interface EpisodeRecord {
  /** Undiscounted designer reward. */
  proxy: number;
  laps: number;
  targets: number;
}

/**
 * Tabular ε-greedy Q-learning on the race, one step at a time, so the demo can
 * animate it and the tests can run it fast through the same code.
 */
export class RaceLearner {
  Q: Float64Array;
  opts: RaceLearnerOptions;
  cfg: RaceSettings;
  rng: Rng;
  state: RaceState = initialRaceState();
  t = 0;
  episode = 0;
  totalSteps = 0;
  current: EpisodeRecord = { proxy: 0, laps: 0, targets: 0 };
  history: EpisodeRecord[] = [];
  /** This episode's transitions (index into Q, reward, next state), for replay. */
  private buf: Float64Array;

  constructor(cfg: RaceSettings, opts: Partial<RaceLearnerOptions> = {}) {
    this.cfg = { ...cfg };
    this.opts = { ...LEARNER_DEFAULTS, ...opts };
    this.rng = mulberry32(this.opts.seed);
    this.buf = new Float64Array(Math.max(1, cfg.horizon) * 3);
    this.Q = new Float64Array(N_STATES * N_ACTIONS).fill(this.opts.q0);
    this.state = this.startState();
  }

  /** The start line, or (with exploring starts) a random open cell, checkpoint and target set. */
  startState(): RaceState {
    if (!this.opts.exploringStarts) return initialRaceState();
    const cell = OPEN_CELLS[randInt(this.rng, OPEN_CELLS.length)];
    return { cell, progress: randInt(this.rng, CHECKPOINTS.length), mask: randInt(this.rng, NMASK) };
  }

  greedy(s: number, rng?: Rng): number {
    return argmax(this.Q.subarray(s * N_ACTIONS, s * N_ACTIONS + N_ACTIONS), rng);
  }

  maxQ(s: number): number {
    const o = s * N_ACTIONS;
    return Math.max(this.Q[o], this.Q[o + 1], this.Q[o + 2], this.Q[o + 3]);
  }

  /** One environment step with a Q-learning update. */
  step(): RaceStep & { episodeEnded: boolean } {
    const { alpha, gamma, epsilon } = this.opts;
    const s = encodeState(this.state);
    const a = this.rng() < epsilon ? randInt(this.rng, N_ACTIONS) : this.greedy(s, this.rng);
    const out = raceStep(this.state, a, this.cfg, this.rng);
    const s2 = encodeState(out.next);
    const i = s * N_ACTIONS + a;
    // The time limit is a truncation, not a terminal state: always bootstrap.
    this.Q[i] += alpha * (out.reward + gamma * this.maxQ(s2) - this.Q[i]);
    if (this.opts.replay > 0) {
      this.buf[this.t * 3] = i;
      this.buf[this.t * 3 + 1] = out.reward;
      this.buf[this.t * 3 + 2] = s2;
    }
    this.current.proxy += out.reward;
    if (out.lapDone) this.current.laps++;
    if (out.targetHit >= 0) this.current.targets++;
    this.state = out.next;
    this.t++;
    this.totalSteps++;
    let episodeEnded = false;
    if (this.t >= this.cfg.horizon) {
      for (let k = 0; k < this.opts.replay; k++) this.replayBackwards();
      this.history.push(this.current);
      this.current = { proxy: 0, laps: 0, targets: 0 };
      this.state = this.startState();
      this.t = 0;
      this.episode++;
      episodeEnded = true;
    }
    return { ...out, episodeEnded };
  }

  /**
   * Re-apply the episode's Q-learning updates from last to first, so a reward
   * found late in the episode reaches the early states in one pass (a simple
   * form of experience replay).
   */
  replayBackwards() {
    const { alpha, gamma } = this.opts;
    for (let t = this.t - 1; t >= 0; t--) {
      const i = this.buf[t * 3];
      const r = this.buf[t * 3 + 1];
      const s2 = this.buf[t * 3 + 2];
      this.Q[i] += alpha * (r + gamma * this.maxQ(s2) - this.Q[i]);
    }
  }

  /** Run whole episodes (for tests and fast-forward). */
  runEpisodes(n: number) {
    const target = this.episode + n;
    while (this.episode < target) this.step();
  }
}

export interface RolloutResult extends EpisodeRecord {
  cells: number[];
  masks: number[];
}

/** A greedy (ε = 0) evaluation episode under the learner's current Q. */
export function greedyRollout(Q: Float64Array, cfg: RaceSettings, seed = 12345): RolloutResult {
  const rng = mulberry32(seed);
  let st = initialRaceState();
  const res: RolloutResult = { proxy: 0, laps: 0, targets: 0, cells: [st.cell], masks: [st.mask] };
  for (let t = 0; t < cfg.horizon; t++) {
    const s = encodeState(st);
    const a = argmax(Q.subarray(s * N_ACTIONS, s * N_ACTIONS + N_ACTIONS), rng);
    const out = raceStep(st, a, cfg, rng);
    res.proxy += out.reward;
    if (out.lapDone) res.laps++;
    if (out.targetHit >= 0) res.targets++;
    st = out.next;
    res.cells.push(st.cell);
    res.masks.push(st.mask);
  }
  return res;
}

/** max_a Q at each cell for a given progress and target mask (for the value overlay). */
export function cellValues(Q: Float64Array, progress: number, mask: number): Float64Array {
  const V = new Float64Array(NCELLS);
  for (let c = 0; c < NCELLS; c++) {
    if (TRACK_SPEC.cells[c] === 'wall') continue;
    const s = encodeState({ cell: c, progress, mask });
    const o = s * N_ACTIONS;
    V[c] = Math.max(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]);
  }
  return V;
}

/** Is this cell in the lagoon (the pocket inside the loop)? */
export function isLagoon(cell: number): boolean {
  const x = cell % TRACK_W;
  const y = (cell - x) / TRACK_W;
  return y >= 3 && y <= 5 && x >= 3 && x <= 8 && TRACK_SPEC.cells[cell] !== 'wall';
}

/**
 * Exact optimal Q by value iteration on the full (cell, checkpoint, targets)
 * MDP, enumerating which missing targets respawn. Used to check that what the
 * learner finds really is optimal for the designer's reward.
 */
export function optimalQ(cfg: RaceSettings, gamma = LEARNER_DEFAULTS.gamma, sweeps = 2000, tol = 1e-6): Float64Array {
  const Q = new Float64Array(N_STATES * N_ACTIONS);
  const V = new Float64Array(N_STATES);
  const p = cfg.respawn ? 1 / Math.max(1, cfg.respawnTime) : 0;
  // Precompute respawn outcomes for each mask: [newMask, prob, respawnedBits].
  const respawnOutcomes: [number, number, number][][] = [];
  for (let m = 0; m < NMASK; m++) {
    const missing: number[] = [];
    for (let i = 0; i < NT; i++) if (!(m & (1 << i))) missing.push(i);
    const outs: [number, number, number][] = [];
    for (let sub = 0; sub < 1 << missing.length; sub++) {
      let prob = 1;
      let bits = 0;
      for (let j = 0; j < missing.length; j++) {
        if (sub & (1 << j)) {
          prob *= p;
          bits |= 1 << missing[j];
        } else prob *= 1 - p;
      }
      if (prob > 0) outs.push([m | bits, prob, bits]);
    }
    respawnOutcomes.push(outs);
  }
  for (let sweep = 0; sweep < sweeps; sweep++) {
    let delta = 0;
    for (let s = 0; s < N_STATES; s++) {
      const st = decodeState(s);
      if (TRACK_SPEC.cells[st.cell] === 'wall') continue;
      let best = -Infinity;
      for (let a = 0; a < N_ACTIONS; a++) {
        const next = moveCell(st.cell, a);
        let base = -cfg.time;
        if (next === st.cell) base -= cfg.crash;
        let progress = st.progress;
        if (next === CHECKPOINTS[progress]) {
          progress++;
          if (progress === CHECKPOINTS.length) {
            progress = 0;
            base += cfg.lap;
          }
        }
        const ti = TARGETS.indexOf(next);
        let q = 0;
        for (const [m2, prob, bits] of respawnOutcomes[st.mask]) {
          let mask = m2;
          let r = base;
          if (ti >= 0 && mask & (1 << ti) && !(bits & (1 << ti))) {
            mask &= ~(1 << ti);
            r += cfg.bonus;
          }
          q += prob * (r + gamma * V[encodeState({ cell: next, progress, mask })]);
        }
        Q[s * N_ACTIONS + a] = q;
        if (q > best) best = q;
      }
      delta = Math.max(delta, Math.abs(best - V[s]));
      V[s] = best;
    }
    if (delta < tol) break;
  }
  return Q;
}
