/**
 * Mountain car (Moore, 1990), with the dynamics of Sutton and Barto,
 * Example 10.1:
 *
 *   vₜ₊₁ = bound(vₜ + 0.001 Aₜ − 0.0025 cos(3xₜ)),   v ∈ [−0.07, 0.07]
 *   xₜ₊₁ = bound(xₜ + vₜ₊₁),                         x ∈ [−1.2, 0.5]
 *
 * with A ∈ {−1, 0, +1} (full reverse, coast, full throttle), reward −1 per
 * step, and the episode ending when x reaches 0.5. Hitting the left wall sets
 * v to 0. Episodes start at a uniform x ∈ [−0.6, −0.4] with v = 0. The hill
 * is y = sin(3x).
 *
 * The learner is episodic semi-gradient SARSA with tile coding: one weight
 * vector per action over 8 tilings of 8 × 8 tiles, q̂(s, a, w) = Σ of the
 * active weights, all weights starting at 0 (optimistic, since every true
 * value is negative), γ = 1 and ε = 0 by default.
 */

import { activeTiles, createTileCoder, type OffsetPattern, type TileCoder } from './tiles';
import { type Rng } from './random';

export const X_MIN = -1.2;
export const X_MAX = 0.5;
export const V_MIN = -0.07;
export const V_MAX = 0.07;
export const GOAL_X = 0.5;

export interface CarState {
  x: number;
  v: number;
}

/** Action index 0, 1, 2 ↔ throttle −1, 0, +1. */
export const THROTTLE = [-1, 0, 1] as const;

export function hillHeight(x: number): number {
  return Math.sin(3 * x);
}

export function mcReset(rng: Rng): CarState {
  return { x: -0.6 + 0.2 * rng(), v: 0 };
}

/** One step of the dynamics. `throttle` is −1, 0 or +1. */
export function mcStep(s: CarState, throttle: number): { state: CarState; reward: number; done: boolean } {
  let v = s.v + 0.001 * throttle - 0.0025 * Math.cos(3 * s.x);
  if (v < V_MIN) v = V_MIN;
  if (v > V_MAX) v = V_MAX;
  let x = s.x + v;
  if (x < X_MIN) {
    x = X_MIN;
    v = 0;
  }
  if (x > X_MAX) x = X_MAX;
  const done = x >= GOAL_X;
  return { state: { x, v }, reward: -1, done };
}

/** Number of steps a fixed policy takes from `start` (capped). */
export function runPolicy(start: CarState, policy: (s: CarState) => number, cap = 10000): number {
  let s = start;
  for (let t = 1; t <= cap; t++) {
    const r = mcStep(s, policy(s));
    if (r.done) return t;
    s = r.state;
  }
  return cap;
}

export interface SarsaOptions {
  nTilings?: number;
  tilesPerDim?: number;
  /** α per tiling is alphaTotal / nTilings (Sutton and Barto use 0.5/8). */
  alphaTotal?: number;
  epsilon?: number;
  offsets?: OffsetPattern;
  /** Episodes longer than this are cut off (the learner keeps its updates). */
  maxSteps?: number;
}

export interface StepInfo {
  state: CarState;
  action: number;
  done: boolean;
  /** True when the episode was cut off at maxSteps rather than reaching the goal. */
  truncated: boolean;
}

/** Episodic semi-gradient SARSA with tile coding, resumable step by step. */
export class SarsaMountainCar {
  readonly coder: TileCoder;
  /** w[a] is the weight vector for action a. */
  readonly w: Float64Array[];
  alphaTotal: number;
  epsilon: number;
  readonly maxSteps: number;
  private readonly rng: Rng;
  private readonly tiles: Int32Array;
  private readonly tilesNext: Int32Array;

  state: CarState;
  action = 1;
  episode = 0;
  stepInEpisode = 0;
  totalSteps = 0;
  /** Steps taken in each completed episode. */
  readonly episodeLengths: number[] = [];
  /** The current episode's trajectory in the phase plane. */
  trajectory: CarState[] = [];
  /** The previous episode's full trajectory. */
  lastTrajectory: CarState[] = [];

  constructor(rng: Rng, opts: SarsaOptions = {}) {
    const nTilings = opts.nTilings ?? 8;
    this.coder = createTileCoder({
      nTilings,
      tilesPerDim: opts.tilesPerDim ?? 8,
      lo: [X_MIN, V_MIN],
      hi: [X_MAX, V_MAX],
      offsets: opts.offsets ?? 'asymmetric',
    });
    this.w = [0, 1, 2].map(() => new Float64Array(this.coder.nFeatures));
    this.alphaTotal = opts.alphaTotal ?? 0.5;
    this.epsilon = opts.epsilon ?? 0;
    this.maxSteps = opts.maxSteps ?? 10000;
    this.rng = rng;
    this.tiles = new Int32Array(nTilings);
    this.tilesNext = new Int32Array(nTilings);
    this.state = mcReset(rng);
    this.beginEpisode();
  }

  private qTiles(tiles: Int32Array, a: number): number {
    const w = this.w[a];
    let s = 0;
    for (let i = 0; i < tiles.length; i++) s += w[tiles[i]];
    return s;
  }

  q(x: number, v: number, a: number): number {
    return this.qTiles(activeTiles(this.coder, [x, v], this.tilesNext), a);
  }

  /** Cost-to-go −maxₐ q̂(x, v, a), the quantity in Sutton and Barto's Figure 10.1. */
  costToGo(x: number, v: number): number {
    const tiles = activeTiles(this.coder, [x, v], this.tilesNext);
    let m = -Infinity;
    for (let a = 0; a < 3; a++) m = Math.max(m, this.qTiles(tiles, a));
    return 0 - m;
  }

  greedy(x: number, v: number): number {
    const tiles = activeTiles(this.coder, [x, v], this.tilesNext);
    return this.chooseFromTiles(tiles, 0);
  }

  private chooseFromTiles(tiles: Int32Array, epsilon: number): number {
    if (epsilon > 0 && this.rng() < epsilon) return Math.floor(this.rng() * 3);
    let best = -Infinity;
    let bestA = 0;
    let ties = 0;
    for (let a = 0; a < 3; a++) {
      const q = this.qTiles(tiles, a);
      if (q > best) {
        best = q;
        bestA = a;
        ties = 1;
      } else if (q === best) {
        ties++;
        if (this.rng() * ties < 1) bestA = a;
      }
    }
    return bestA;
  }

  private beginEpisode() {
    this.stepInEpisode = 0;
    this.trajectory = [{ ...this.state }];
    activeTiles(this.coder, [this.state.x, this.state.v], this.tiles);
    this.action = this.chooseFromTiles(this.tiles, this.epsilon);
  }

  /** Take one environment step and one SARSA update. */
  step(): StepInfo {
    const s = this.state;
    const a = this.action;
    activeTiles(this.coder, [s.x, s.v], this.tiles);
    const qsa = this.qTiles(this.tiles, a);
    const r = mcStep(s, THROTTLE[a]);
    this.stepInEpisode++;
    this.totalSteps++;
    const alpha = this.alphaTotal / this.coder.nTilings;
    const truncated = !r.done && this.stepInEpisode >= this.maxSteps;
    let target = r.reward;
    let nextA = 1;
    if (!r.done) {
      activeTiles(this.coder, [r.state.x, r.state.v], this.tilesNext);
      nextA = this.chooseFromTiles(this.tilesNext, this.epsilon);
      target += this.qTiles(this.tilesNext, nextA);
    }
    const delta = alpha * (target - qsa);
    const w = this.w[a];
    for (let i = 0; i < this.tiles.length; i++) w[this.tiles[i]] += delta;

    this.state = r.state;
    this.trajectory.push({ ...r.state });
    const info: StepInfo = { state: r.state, action: a, done: r.done || truncated, truncated };
    if (r.done || truncated) {
      this.lastTrajectory = this.trajectory;
      this.episodeLengths.push(this.stepInEpisode);
      this.episode++;
      this.state = mcReset(this.rng);
      this.beginEpisode();
    } else {
      this.action = nextA;
    }
    return info;
  }

  /** Run whole episodes (for tests and fast-forward). Returns their lengths. */
  runEpisodes(n: number): number[] {
    const target = this.episode + n;
    while (this.episode < target) this.step();
    return this.episodeLengths.slice(-n);
  }
}
