/**
 * Baird's counterexample (Baird, 1995; Sutton and Barto, 2nd ed., Example 11.1).
 *
 * Seven states. The "dashed" action moves to one of states 1–6 uniformly at
 * random; the "solid" action moves to state 7. The behaviour policy b takes
 * dashed with probability 6/7 and solid with 1/7, so the states it visits are
 * uniformly distributed. The target policy π always takes solid. Every reward
 * is 0 and γ = 0.99, so every true value is 0.
 *
 * Linear features: v̂(i) = 2wᵢ + w₈ for states i = 1…6 and v̂(7) = w₇ + 2w₈,
 * starting from w = (1, 1, 1, 1, 1, 1, 10, 1). w = 0 represents the true
 * values exactly, and the eight features span every value function on seven
 * states — yet semi-gradient off-policy TD drives the weights to infinity.
 *
 * Each leg of the "deadly triad" can be switched off:
 *  - function approximation → tabular one-hot features
 *  - bootstrapping          → a Monte Carlo target (every return here is 0)
 *  - off-policy training    → learn about the behaviour policy itself
 * and TDC (gradient-TD; Sutton, Maei et al., 2009) is offered as a fix.
 */

import { type Rng } from './random';

export const N_STATES = 7;
export const SOLID_STATE = 6; // "state 7" in the 1-based numbering of the diagram
const DASHED = 0;
const SOLID = 1;
const P_SOLID_BEHAVIOUR = 1 / 7;

export interface BairdConfig {
  /** true: Baird's 8 linear features; false: tabular one-hot (7 weights). */
  approximation: boolean;
  /** true: TD target r + γv̂(s′); false: Monte Carlo target (the return, always 0 here). */
  bootstrap: boolean;
  /** true: learn about π (always solid) from b; false: learn about b from b (on-policy). */
  offPolicy: boolean;
  /** 'sampled' transitions, or 'expected' DP-style sweeps over all states. */
  updates: 'sampled' | 'expected';
  /** semi-gradient TD, or TDC (gradient correction); TDC only matters when bootstrapping. */
  learner: 'semi-gradient' | 'tdc';
  alpha: number;
  /** TDC's second step size, for the auxiliary weights v. */
  beta: number;
  gamma: number;
}

export const DEFAULT_BAIRD: BairdConfig = {
  approximation: true,
  bootstrap: true,
  offPolicy: true,
  updates: 'sampled',
  learner: 'semi-gradient',
  alpha: 0.01,
  beta: 0.05,
  gamma: 0.99,
};

/** Feature matrix: rows are states, columns weights. */
export function bairdFeatures(approximation: boolean): number[][] {
  if (!approximation) return Array.from({ length: N_STATES }, (_, s) => Array.from({ length: N_STATES }, (_, j) => (j === s ? 1 : 0)));
  const X: number[][] = [];
  for (let s = 0; s < N_STATES; s++) {
    const row = new Array(8).fill(0);
    if (s < 6) {
      row[s] = 2;
      row[7] = 1;
    } else {
      row[6] = 1;
      row[7] = 2;
    }
    X.push(row);
  }
  return X;
}

/** Baird's initial weights; the tabular start represents the same initial values (3, …, 3, 12). */
export function bairdInitialWeights(approximation: boolean): Float64Array {
  return approximation ? Float64Array.from([1, 1, 1, 1, 1, 1, 10, 1]) : Float64Array.from([3, 3, 3, 3, 3, 3, 12]);
}

export interface Transition {
  s: number;
  action: number;
  next: number;
  rho: number;
}

/** Probability that the target policy takes the solid action. */
function targetSolid(cfg: BairdConfig): number {
  return cfg.offPolicy ? 1 : P_SOLID_BEHAVIOUR;
}

/** A resumable run of one learner on Baird's counterexample. */
export class BairdRun {
  readonly cfg: BairdConfig;
  readonly X: number[][];
  readonly w: Float64Array;
  /** TDC's auxiliary weights (an estimate of the expected TD error in feature space). */
  readonly v: Float64Array;
  state: number;
  steps = 0;
  last: Transition | null = null;
  /** True once a weight has overflowed past 1e30; the run stops there. */
  blownUp = false;
  private readonly rng: Rng;

  constructor(cfg: BairdConfig, rng: Rng) {
    this.cfg = cfg;
    this.X = bairdFeatures(cfg.approximation);
    this.w = bairdInitialWeights(cfg.approximation);
    this.v = new Float64Array(this.w.length);
    this.rng = rng;
    this.state = Math.floor(rng() * N_STATES);
  }

  value(s: number): number {
    const x = this.X[s];
    let r = 0;
    for (let j = 0; j < x.length; j++) r += x[j] * this.w[j];
    return r;
  }

  values(): number[] {
    return Array.from({ length: N_STATES }, (_, s) => this.value(s));
  }

  /** E_π[v̂(S′)] — the same from every state, since transitions do not depend on the state. */
  private expectedNextValue(): number {
    const pS = targetSolid(this.cfg);
    let avg = 0;
    for (let s = 0; s < 6; s++) avg += this.value(s);
    return pS * this.value(SOLID_STATE) + (1 - pS) * (avg / 6);
  }

  /** Expected next feature vector under π. */
  private expectedNextFeatures(): number[] {
    const pS = targetSolid(this.cfg);
    const n = this.w.length;
    const out = new Array(n).fill(0);
    for (let s = 0; s < N_STATES; s++) {
      const p = s === SOLID_STATE ? pS : (1 - pS) / 6;
      for (let j = 0; j < n; j++) out[j] += p * this.X[s][j];
    }
    return out;
  }

  /** One update: a sampled transition, or one expected sweep. Returns false once blown up. */
  step(): boolean {
    if (this.blownUp) return false;
    if (this.cfg.updates === 'sampled') this.sampledStep();
    else this.expectedStep();
    this.steps++;
    for (let j = 0; j < this.w.length; j++) {
      if (!Number.isFinite(this.w[j]) || Math.abs(this.w[j]) > 1e30) {
        this.blownUp = true;
        return false;
      }
    }
    return true;
  }

  private sampledStep() {
    const { cfg, rng, w, v } = this;
    const s = this.state;
    const action = rng() < P_SOLID_BEHAVIOUR ? SOLID : DASHED;
    const next = action === SOLID ? SOLID_STATE : Math.floor(rng() * 6);
    const piA = action === SOLID ? targetSolid(cfg) : 1 - targetSolid(cfg);
    const bA = action === SOLID ? P_SOLID_BEHAVIOUR : 1 - P_SOLID_BEHAVIOUR;
    const rho = piA / bA;
    const x = this.X[s];
    const xn = this.X[next];
    const n = w.length;
    if (!cfg.bootstrap) {
      // Gradient Monte Carlo: the return from every state is exactly 0.
      const err = 0 - this.value(s);
      for (let j = 0; j < n; j++) w[j] += cfg.alpha * err * x[j];
    } else {
      const delta = 0 + cfg.gamma * this.value(next) - this.value(s);
      if (cfg.learner === 'semi-gradient') {
        for (let j = 0; j < n; j++) w[j] += cfg.alpha * rho * delta * x[j];
      } else {
        let xv = 0;
        for (let j = 0; j < n; j++) xv += x[j] * v[j];
        for (let j = 0; j < n; j++) w[j] += cfg.alpha * rho * (delta * x[j] - cfg.gamma * xn[j] * xv);
        for (let j = 0; j < n; j++) v[j] += cfg.beta * rho * (delta - xv) * x[j];
      }
    }
    this.last = { s, action, next, rho };
    this.state = next;
  }

  private expectedStep() {
    const { cfg, w, v } = this;
    const n = w.length;
    const vals = this.values();
    const dw = new Array(n).fill(0);
    const dv = new Array(n).fill(0);
    const mu = 1 / N_STATES; // b's stationary distribution is uniform
    if (!cfg.bootstrap) {
      for (let s = 0; s < N_STATES; s++) for (let j = 0; j < n; j++) dw[j] += mu * (0 - vals[s]) * this.X[s][j];
    } else {
      const ev = this.expectedNextValue();
      const exn = this.expectedNextFeatures();
      for (let s = 0; s < N_STATES; s++) {
        const x = this.X[s];
        const delta = cfg.gamma * ev - vals[s];
        if (cfg.learner === 'semi-gradient') {
          for (let j = 0; j < n; j++) dw[j] += mu * delta * x[j];
        } else {
          let xv = 0;
          for (let j = 0; j < n; j++) xv += x[j] * v[j];
          for (let j = 0; j < n; j++) {
            dw[j] += mu * (delta * x[j] - cfg.gamma * exn[j] * xv);
            dv[j] += mu * (delta - xv) * x[j];
          }
        }
      }
    }
    for (let j = 0; j < n; j++) {
      w[j] += cfg.alpha * dw[j];
      v[j] += cfg.beta * dv[j];
    }
    this.last = null;
  }

  weightNorm(): number {
    let s = 0;
    for (let j = 0; j < this.w.length; j++) s += this.w[j] * this.w[j];
    return Math.sqrt(s);
  }

  /** √(Σ μ(s) v̂(s)²): the error against the true values, which are all 0. */
  valueError(): number {
    let s = 0;
    for (let i = 0; i < N_STATES; i++) s += this.value(i) ** 2 / N_STATES;
    return Math.sqrt(s);
  }

  /**
   * √(Σ μ(s) δ̄π(s)²), the Bellman error of v̂ for the target policy. Both
   * feature sets span every value function on seven states, so the projection
   * is the identity and this is also the projected Bellman error TDC minimises.
   */
  bellmanError(): number {
    const ev = this.expectedNextValue();
    let s = 0;
    for (let i = 0; i < N_STATES; i++) s += (this.cfg.gamma * ev - this.value(i)) ** 2 / N_STATES;
    return Math.sqrt(s);
  }
}

export type Verdict = 'diverging' | 'stable' | 'settling';

/**
 * Classify a run from its recent weight norms: diverging if the norm has grown
 * well past its start and is still climbing, stable if it is shrinking or flat.
 */
export function verdict(norms: readonly number[], initial: number, blownUp: boolean): Verdict {
  if (blownUp) return 'diverging';
  if (norms.length < 10) return 'settling';
  const last = norms[norms.length - 1];
  const earlier = norms[Math.floor(norms.length * 0.75)];
  if (last > 3 * initial && last > earlier * 1.02) return 'diverging';
  if (last <= earlier * 1.001 || last < initial) return 'stable';
  return 'settling';
}
