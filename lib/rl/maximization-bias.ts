/**
 * Maximisation bias, for the Deep Q-Learning lesson.
 *
 *  1. The maximum of noisy estimates. N actions all have true value 0; each
 *     estimate is the mean of k samples with noise σ. The single estimator
 *     maxᵢ Q̂ᵢ is biased upwards (E[max] ≥ max E = 0); the double estimator
 *     picks i* = argmax of one independent set of estimates and reports the
 *     other set’s estimate of i*, which is unbiased here.
 *  2. The maximisation-bias MDP of Sutton and Barto (Example 6.7): from A,
 *     "right" ends the episode with reward 0, "left" leads to B with reward 0,
 *     and each of B’s actions ends the episode with reward drawn from
 *     N(−0.1, 1). Going left is worse, yet Q-learning initially prefers it;
 *     Double Q-learning (van Hasselt, 2010) does not.
 */

import { argmax, mulberry32, randn, type Rng } from './random';

/* ------------------------------------------------------------------------ */
/* 1. Single and double estimators                                           */
/* ------------------------------------------------------------------------ */

export interface EstimatorDraw {
  /** One set of N estimates (each a mean of k samples). */
  a: number[];
  /** An independent second set. */
  b: number[];
  /** maxᵢ aᵢ. */
  single: number;
  /** b at argmaxᵢ aᵢ. */
  double: number;
  /** argmaxᵢ aᵢ. */
  chosen: number;
}

/** Draw the estimates for N actions with true values `trueValues` (default all 0). */
export function drawEstimators(n: number, sigma: number, k: number, rng: Rng, trueValues?: readonly number[]): EstimatorDraw {
  const sd = sigma / Math.sqrt(k);
  const a: number[] = [];
  const b: number[] = [];
  for (let i = 0; i < n; i++) {
    const mu = trueValues ? trueValues[i] : 0;
    a.push(mu + sd * randn(rng));
    b.push(mu + sd * randn(rng));
  }
  const chosen = argmax(a);
  return { a, b, single: a[chosen], double: b[chosen], chosen };
}

/** Standard normal density and CDF (Abramowitz–Stegun 7.1.26 erf, |error| < 1.5 × 10⁻⁷). */
export function normalPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

export function normalCdf(x: number): number {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

/**
 * E[max of n independent N(0, 1)] by quadrature: ∫ x · n φ(x) Φ(x)ⁿ⁻¹ dx.
 * Multiply by σ/√k for the bias of the single estimator.
 */
export function expectedMaxStdNormal(n: number): number {
  if (n <= 1) return 0;
  const h = 0.002;
  let s = 0;
  for (let x = -9; x <= 9; x += h) s += x * n * normalPdf(x) * Math.pow(normalCdf(x), n - 1);
  return s * h;
}

/* ------------------------------------------------------------------------ */
/* 2. The maximisation-bias MDP                                              */
/* ------------------------------------------------------------------------ */

export const MAXBIAS_DEFAULTS = {
  alpha: 0.1,
  epsilon: 0.1,
  gamma: 1,
  episodes: 300,
  runs: 2000,
  actionsAtB: 10,
  meanB: -0.1,
  sdB: 1,
};

/** Fraction of "left" at A for an ε-greedy agent that has learned to go right: ε/2. */
export const OPTIMAL_LEFT_FRACTION = MAXBIAS_DEFAULTS.epsilon / 2;

export type MaxBiasMethod = 'q' | 'double';

const LEFT = 0;
const RIGHT = 1;

function epsGreedy(q: readonly number[], eps: number, rng: Rng): number {
  if (rng() < eps) return Math.floor(rng() * q.length);
  return argmax(q, rng);
}

interface MaxBiasRun {
  /** Per episode: 1 if the agent went left from A, 0 if right. */
  left: Uint8Array;
  /** Per episode, after its updates: the estimate of Q(A, left) (the mean of the two tables for Double Q). */
  qLeft: Float64Array;
}

/** One run of `episodes` episodes of Q-learning or Double Q-learning. */
function maxBiasRun(
  method: MaxBiasMethod,
  rng: Rng,
  { episodes = MAXBIAS_DEFAULTS.episodes, actionsAtB = MAXBIAS_DEFAULTS.actionsAtB, alpha = MAXBIAS_DEFAULTS.alpha, epsilon = MAXBIAS_DEFAULTS.epsilon, gamma = MAXBIAS_DEFAULTS.gamma } = {}
): MaxBiasRun {
  const left = new Uint8Array(episodes);
  const qLeft = new Float64Array(episodes);
  const { meanB, sdB } = MAXBIAS_DEFAULTS;
  // Tables: Q[A] has 2 actions, Q[B] has `actionsAtB`.
  const qA1 = [0, 0];
  const qA2 = [0, 0];
  const qB1 = new Array<number>(actionsAtB).fill(0);
  const qB2 = new Array<number>(actionsAtB).fill(0);
  const sumA = [0, 0];
  const sumB = new Array<number>(actionsAtB).fill(0);
  for (let e = 0; e < episodes; e++) {
    // State A.
    let aA: number;
    if (method === 'q') aA = epsGreedy(qA1, epsilon, rng);
    else {
      sumA[0] = qA1[0] + qA2[0];
      sumA[1] = qA1[1] + qA2[1];
      aA = epsGreedy(sumA, epsilon, rng);
    }
    left[e] = aA === LEFT ? 1 : 0;
    if (aA === RIGHT) {
      // Terminal, reward 0.
      if (method === 'q' || rng() < 0.5) qA1[RIGHT] += alpha * (0 - qA1[RIGHT]);
      else qA2[RIGHT] += alpha * (0 - qA2[RIGHT]);
      qLeft[e] = method === 'q' ? qA1[LEFT] : (qA1[LEFT] + qA2[LEFT]) / 2;
      continue;
    }
    // A --left--> B, reward 0.
    if (method === 'q') {
      let m = -Infinity;
      for (let i = 0; i < actionsAtB; i++) m = Math.max(m, qB1[i]);
      qA1[LEFT] += alpha * (gamma * m - qA1[LEFT]);
    } else if (rng() < 0.5) {
      const i = argmax(qB1, rng);
      qA1[LEFT] += alpha * (gamma * qB2[i] - qA1[LEFT]);
    } else {
      const i = argmax(qB2, rng);
      qA2[LEFT] += alpha * (gamma * qB1[i] - qA2[LEFT]);
    }
    // State B: every action ends the episode with reward ~ N(−0.1, 1).
    let aB: number;
    if (method === 'q') aB = epsGreedy(qB1, epsilon, rng);
    else {
      for (let i = 0; i < actionsAtB; i++) sumB[i] = qB1[i] + qB2[i];
      aB = epsGreedy(sumB, epsilon, rng);
    }
    const r = meanB + sdB * randn(rng);
    if (method === 'q' || rng() < 0.5) qB1[aB] += alpha * (r - qB1[aB]);
    else qB2[aB] += alpha * (r - qB2[aB]);
    qLeft[e] = method === 'q' ? qA1[LEFT] : (qA1[LEFT] + qA2[LEFT]) / 2;
  }
  return { left, qLeft };
}

/**
 * Averages `maxBiasRun` over many runs, resumably, so a demo can run it in
 * slices: call `advance(n)` to add n more runs of each method.
 */
export class MaxBiasExperiment {
  readonly episodes: number;
  readonly actionsAtB: number;
  /** Count of runs that went left at each episode, per method. */
  readonly leftCounts: Record<MaxBiasMethod, Float64Array>;
  /** Sum over runs of the Q(A, left) estimate at each episode, per method. */
  readonly qLeftSums: Record<MaxBiasMethod, Float64Array>;
  runs = 0;
  private rng: Rng;

  constructor({ seed = 1, episodes = MAXBIAS_DEFAULTS.episodes, actionsAtB = MAXBIAS_DEFAULTS.actionsAtB } = {}) {
    this.episodes = episodes;
    this.actionsAtB = actionsAtB;
    this.rng = mulberry32(seed);
    this.leftCounts = { q: new Float64Array(episodes), double: new Float64Array(episodes) };
    this.qLeftSums = { q: new Float64Array(episodes), double: new Float64Array(episodes) };
  }

  advance(n: number): void {
    for (let r = 0; r < n; r++) {
      for (const m of ['q', 'double'] as const) {
        const { left, qLeft } = maxBiasRun(m, this.rng, { episodes: this.episodes, actionsAtB: this.actionsAtB });
        const c = this.leftCounts[m];
        const qs = this.qLeftSums[m];
        for (let e = 0; e < this.episodes; e++) {
          c[e] += left[e];
          qs[e] += qLeft[e];
        }
      }
      this.runs++;
    }
  }

  /** Fraction of runs that went left at each episode. */
  leftFraction(method: MaxBiasMethod): number[] {
    const c = this.leftCounts[method];
    const out: number[] = [];
    for (let e = 0; e < this.episodes; e++) out.push(this.runs ? c[e] / this.runs : 0);
    return out;
  }

  /** Mean over runs of the Q(A, left) estimate at each episode. */
  meanQLeft(method: MaxBiasMethod): number[] {
    const q = this.qLeftSums[method];
    return Array.from(q, (v) => (this.runs ? v / this.runs : 0));
  }

  /** Mean left fraction over episodes [from, to). */
  meanLeft(method: MaxBiasMethod, from: number, to: number): number {
    const f = this.leftFraction(method);
    let s = 0;
    for (let e = from; e < to; e++) s += f[e];
    return s / Math.max(1, to - from);
  }
}
