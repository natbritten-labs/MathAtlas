/**
 * Policy-gradient methods for the Policy Gradients lesson.
 *
 *  1. A one-step softmax policy over three actions with two parameters, so the
 *     exact expected return J(θ), its exact gradient and the exact covariance
 *     of the REINFORCE estimator can all be computed and compared with samples.
 *  2. REINFORCE with an optional learned value baseline for CartPole, using the
 *     small MLP from `nn.ts` and Adam.
 *  3. A Gaussian policy N(μ, σ²) on a one-dimensional continuous bandit, with
 *     three update rules: vanilla gradient ascent, the natural gradient scaled
 *     to a fixed KL per step (as in TRPO), and PPO’s clipped surrogate. All
 *     expectations are computed by quadrature, so the comparisons are exact.
 */

import { Adam, backward, createMLP, forward, zeroGrads, zeroGradsInPlace, type Grads, type MLP } from './nn';
import { mulberry32, randn, sampleCategorical, type Rng } from './random';
import { CARTPOLE, actionForce, cartPoleFailed, cartPoleStep, normaliseObs, resetCartPole, type CartPoleState } from './cartpole';

/* ------------------------------------------------------------------------ */
/* 1. The two-parameter softmax problem                                      */
/* ------------------------------------------------------------------------ */

export type Vec2 = [number, number];

/** π(θ) = softmax(θ₁, θ₂, 0) over three actions. */
export function softmaxPolicy(theta: Vec2): [number, number, number] {
  const m = Math.max(theta[0], theta[1], 0);
  const e0 = Math.exp(theta[0] - m);
  const e1 = Math.exp(theta[1] - m);
  const e2 = Math.exp(-m);
  const z = e0 + e1 + e2;
  return [e0 / z, e1 / z, e2 / z];
}

/** J(θ) = Σₐ π(a | θ) r(a). */
export function expectedReturn(theta: Vec2, rewards: readonly number[]): number {
  const p = softmaxPolicy(theta);
  return p[0] * rewards[0] + p[1] * rewards[1] + p[2] * rewards[2];
}

/** ∂J/∂θᵢ = πᵢ (rᵢ − J) for the two free logits. */
export function exactGradient(theta: Vec2, rewards: readonly number[]): Vec2 {
  const p = softmaxPolicy(theta);
  const J = p[0] * rewards[0] + p[1] * rewards[1] + p[2] * rewards[2];
  return [p[0] * (rewards[0] - J), p[1] * (rewards[1] - J)];
}

/** ∇θ log π(a | θ) = (1[a = 0] − π₀, 1[a = 1] − π₁). */
function scoreFunction(theta: Vec2, a: number): Vec2 {
  const p = softmaxPolicy(theta);
  return [(a === 0 ? 1 : 0) - p[0], (a === 1 ? 1 : 0) - p[1]];
}

export interface ReinforceSample {
  /** The gradient estimate ĝ = (1/N) Σ (Gᵢ − b) ∇log π(aᵢ). */
  g: Vec2;
  /** The same batch with no baseline (b = 0). */
  gNoBaseline: Vec2;
  /** Mean return of the batch. */
  meanReturn: number;
  actions: number[];
}

/**
 * Draw a batch of one-step episodes and form the REINFORCE estimate both with
 * the given baseline b and without one, from the same samples. `noise` adds
 * Gaussian noise of that standard deviation to each reward.
 */
export function reinforceBatch(
  theta: Vec2,
  rewards: readonly number[],
  batch: number,
  baseline: number,
  rng: Rng,
  noise = 0
): ReinforceSample {
  const p = softmaxPolicy(theta);
  let g0 = 0;
  let g1 = 0;
  let n0 = 0;
  let n1 = 0;
  let sum = 0;
  const actions: number[] = [];
  for (let i = 0; i < batch; i++) {
    const a = sampleCategorical(rng, p);
    actions.push(a);
    const G = rewards[a] + (noise > 0 ? noise * randn(rng) : 0);
    sum += G;
    const s0 = (a === 0 ? 1 : 0) - p[0];
    const s1 = (a === 1 ? 1 : 0) - p[1];
    g0 += (G - baseline) * s0;
    g1 += (G - baseline) * s1;
    n0 += G * s0;
    n1 += G * s1;
  }
  return { g: [g0 / batch, g1 / batch], gNoBaseline: [n0 / batch, n1 / batch], meanReturn: sum / batch, actions };
}

/**
 * Exact trace of the covariance of a single-sample estimate (G − b)∇log π(a)
 * (divide by N for a batch of N). With reward noise σ the trace gains
 * σ² E‖∇log π‖².
 */
export function estimatorCovTrace(theta: Vec2, rewards: readonly number[], b: number, noise = 0): number {
  const p = softmaxPolicy(theta);
  const g = exactGradient(theta, rewards);
  let second = 0;
  for (let a = 0; a < 3; a++) {
    const s = scoreFunction(theta, a);
    const sq = s[0] * s[0] + s[1] * s[1];
    second += p[a] * ((rewards[a] - b) ** 2 + noise * noise) * sq;
  }
  return second - (g[0] * g[0] + g[1] * g[1]);
}

/** The constant baseline that minimises the trace: b* = E[G ‖∇log π‖²] / E[‖∇log π‖²]. */
export function optimalBaseline(theta: Vec2, rewards: readonly number[]): number {
  const p = softmaxPolicy(theta);
  let num = 0;
  let den = 0;
  for (let a = 0; a < 3; a++) {
    const s = scoreFunction(theta, a);
    const sq = s[0] * s[0] + s[1] * s[1];
    num += p[a] * rewards[a] * sq;
    den += p[a] * sq;
  }
  return den > 0 ? num / den : 0;
}

/* ------------------------------------------------------------------------ */
/* 2. REINFORCE on CartPole                                                  */
/* ------------------------------------------------------------------------ */

export interface CartPoleLearnerOptions {
  seed?: number;
  hidden?: number;
  /** Policy learning rate (Adam). */
  lr?: number;
  /** Value-baseline learning rate (Adam). */
  valueLr?: number;
  /** Subtract a learned state-value baseline V(s) from the reward-to-go. */
  baseline?: boolean;
  gamma?: number;
  /** Episodes collected per policy update. */
  batchEpisodes?: number;
}

export interface Episode {
  states: CartPoleState[];
  actions: number[];
  /** P(push right) at each step. */
  pRight: number[];
  length: number;
}

/** The demo’s defaults, shared with the tests that check them. */
export const CARTPOLE_DEFAULTS = {
  hidden: 32,
  lr: 0.01,
  valueLr: 0.01,
  baseline: true,
  gamma: 0.99,
  batchEpisodes: 2,
} as const;

/** Environment steps per second the CartPole demo trains at on its Normal speed. */
export const NORMAL_STEPS_PER_SECOND = 1500;

/**
 * REINFORCE (Williams, 1992) with reward-to-go, optionally with a learned value
 * baseline: the policy network 4 → hidden → 2 (tanh) outputs logits, the value
 * network 4 → hidden → 1 is regressed onto the discounted reward-to-go. Returns
 * are divided by a fixed scale (the discounted return of a full 500-step
 * episode is about 99) so gradients stay O(1) with or without the baseline.
 */
export class CartPoleLearner {
  readonly policy: MLP;
  readonly value: MLP;
  readonly opts: Required<CartPoleLearnerOptions>;
  readonly lengths: number[] = [];
  private rng: Rng;
  private pAdam: Adam;
  private vAdam: Adam;
  private pGrads: Grads;
  private vGrads: Grads;
  private pending: Episode[] = [];
  updates = 0;
  steps = 0;
  /** The most recently completed training episode. */
  lastEpisode: Episode | null = null;

  constructor(options: CartPoleLearnerOptions = {}) {
    this.opts = {
      seed: options.seed ?? 1,
      hidden: options.hidden ?? CARTPOLE_DEFAULTS.hidden,
      lr: options.lr ?? CARTPOLE_DEFAULTS.lr,
      valueLr: options.valueLr ?? CARTPOLE_DEFAULTS.valueLr,
      baseline: options.baseline ?? CARTPOLE_DEFAULTS.baseline,
      gamma: options.gamma ?? CARTPOLE_DEFAULTS.gamma,
      batchEpisodes: options.batchEpisodes ?? CARTPOLE_DEFAULTS.batchEpisodes,
    };
    this.rng = mulberry32(this.opts.seed);
    this.policy = createMLP([4, this.opts.hidden, 2], this.rng, 'tanh', { outputScale: 0.1 });
    this.value = createMLP([4, this.opts.hidden, 1], this.rng, 'tanh', { outputScale: 0.1 });
    this.pAdam = new Adam(this.policy);
    this.vAdam = new Adam(this.value);
    this.pGrads = zeroGrads(this.policy);
    this.vGrads = zeroGrads(this.value);
  }

  /** P(push right | s) under the current policy. */
  pRight(s: CartPoleState): number {
    const out = forward(this.policy, normaliseObs(s)).out;
    return 1 / (1 + Math.exp(out[0] - out[1]));
  }

  /** Sample an action (0 left, 1 right) from the current policy. */
  act(s: CartPoleState, rng: Rng = this.rng): { action: number; pRight: number } {
    const p = this.pRight(s);
    return { action: rng() < p ? 1 : 0, pRight: p };
  }

  /** Run one episode with the current policy (no learning). */
  rollout(rng: Rng = this.rng): Episode {
    let s = resetCartPole(rng);
    const states: CartPoleState[] = [];
    const actions: number[] = [];
    const pRight: number[] = [];
    for (let t = 0; t < CARTPOLE.maxSteps; t++) {
      const { action, pRight: p } = this.act(s, rng);
      states.push(s);
      actions.push(action);
      pRight.push(p);
      s = cartPoleStep(s, actionForce(action));
      if (cartPoleFailed(s)) break;
    }
    return { states, actions, pRight, length: states.length };
  }

  /**
   * Run one training episode; every `batchEpisodes` episodes, take one policy
   * step (and one value step). Returns the episode.
   */
  trainEpisode(): Episode {
    const ep = this.rollout();
    this.lengths.push(ep.length);
    this.steps += ep.length;
    this.lastEpisode = ep;
    this.pending.push(ep);
    if (this.pending.length >= this.opts.batchEpisodes) this.update();
    return ep;
  }

  private update(): void {
    const { gamma, baseline } = this.opts;
    const RETURN_SCALE = 100;
    let count = 0;
    const dOut = new Float64Array(2);
    const dV = new Float64Array(1);
    for (const ep of this.pending) {
      const T = ep.length;
      // A truncated episode (500 steps) did not fail, so it would have earned more;
      // the value net bootstraps the tail, otherwise reward-to-go counts only what was seen.
      const truncated = T >= CARTPOLE.maxSteps;
      let G = 0;
      if (truncated && baseline) {
        const last = cartPoleStep(ep.states[T - 1], actionForce(ep.actions[T - 1]));
        G = forward(this.value, normaliseObs(last)).out[0] * RETURN_SCALE;
      }
      for (let t = T - 1; t >= 0; t--) {
        G = 1 + gamma * G;
        const x = normaliseObs(ep.states[t]);
        let adv = G / RETURN_SCALE;
        if (baseline) {
          const v = forward(this.value, x);
          adv -= v.out[0];
          dV[0] = v.out[0] - G / RETURN_SCALE; // squared-error gradient
          backward(this.value, v.cache, dV, this.vGrads);
        }
        const f = forward(this.policy, x);
        const pR = 1 / (1 + Math.exp(f.out[0] - f.out[1]));
        const pi = [1 - pR, pR];
        const a = ep.actions[t];
        // loss = −adv · log π(a|s); dloss/dlogits = −adv (onehot − π)
        dOut[0] = -adv * ((a === 0 ? 1 : 0) - pi[0]);
        dOut[1] = -adv * ((a === 1 ? 1 : 0) - pi[1]);
        backward(this.policy, f.cache, dOut, this.pGrads);
        count++;
      }
    }
    this.pAdam.step(this.policy, this.pGrads, { lr: this.opts.lr, scale: 1 / count, clip: 1 });
    zeroGradsInPlace(this.pGrads);
    if (baseline) {
      this.vAdam.step(this.value, this.vGrads, { lr: this.opts.valueLr, scale: 1 / count, clip: 1 });
      zeroGradsInPlace(this.vGrads);
    }
    this.pending = [];
    this.updates++;
  }

  /** Mean length of the last n training episodes. */
  recentMean(n = 20): number {
    const xs = this.lengths.slice(-n);
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
  }
}

/* ------------------------------------------------------------------------ */
/* 3. A Gaussian policy on a one-dimensional bandit                          */
/* ------------------------------------------------------------------------ */

/** Domain of the continuous action a. */
export const ACTION_RANGE: Vec2 = [-4, 4];

/**
 * A smooth reward curve r(a) through control points spaced evenly over
 * ACTION_RANGE (Catmull–Rom spline). Beyond the range the curve falls away
 * linearly, so the edges are never a hiding place.
 */
export class RewardCurve {
  readonly xs: number[];
  constructor(readonly ys: number[]) {
    const [lo, hi] = ACTION_RANGE;
    this.xs = ys.map((_, i) => lo + ((hi - lo) * i) / (ys.length - 1));
  }

  at(a: number): number {
    const [lo, hi] = ACTION_RANGE;
    const n = this.ys.length;
    if (a <= lo) return this.ys[0] - (lo - a) * 0.5;
    if (a >= hi) return this.ys[n - 1] - (a - hi) * 0.5;
    const u = ((a - lo) / (hi - lo)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(u));
    const t = u - i;
    const p0 = this.ys[Math.max(0, i - 1)];
    const p1 = this.ys[i];
    const p2 = this.ys[i + 1];
    const p3 = this.ys[Math.min(n - 1, i + 2)];
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
}

/** Default reward curve: a broad low hill on the left and a narrow tall peak on the right. */
export const DEFAULT_REWARD_POINTS = [0.05, 0.25, 0.45, 0.4, 0.2, 0.1, 0.25, 1.0, 0.2, 0.05, 0.0];

/** Gaussian policy parameters: mean μ and log standard deviation s = log σ. */
export interface GaussParams {
  mu: number;
  logSigma: number;
}

// Quadrature nodes in standard-normal units, a = μ + σ·ε, with trapezoid weights.
const NODES = 241;
const EPS: number[] = [];
const WEIGHTS: number[] = [];
{
  const span = 5;
  const h = (2 * span) / (NODES - 1);
  let total = 0;
  for (let i = 0; i < NODES; i++) {
    const e = -span + i * h;
    EPS.push(e);
    const w = Math.exp(-0.5 * e * e);
    WEIGHTS.push(w);
    total += w;
  }
  for (let i = 0; i < NODES; i++) WEIGHTS[i] /= total;
}

export interface GaussStats {
  J: number;
  /** ∂J/∂μ and ∂J/∂s (s = log σ). */
  gMu: number;
  gS: number;
}

/**
 * J(μ, σ) = E[r(a)] for a ~ N(μ, σ²), and its exact gradient via the score
 * function: ∂J/∂μ = E[r · (a − μ)/σ²], ∂J/∂s = E[r · ((a − μ)²/σ² − 1)].
 */
export function gaussStats(curve: RewardCurve, p: GaussParams): GaussStats {
  const sigma = Math.exp(p.logSigma);
  let J = 0;
  let gMu = 0;
  let gS = 0;
  for (let i = 0; i < NODES; i++) {
    const e = EPS[i];
    const r = curve.at(p.mu + sigma * e) * WEIGHTS[i];
    J += r;
    gMu += (r * e) / sigma;
    gS += r * (e * e - 1);
  }
  return { J, gMu, gS };
}

/** KL(N(μ₀, σ₀²) ‖ N(μ₁, σ₁²)). */
export function klGauss(p0: GaussParams, p1: GaussParams): number {
  const s0 = Math.exp(p0.logSigma);
  const s1 = Math.exp(p1.logSigma);
  return p1.logSigma - p0.logSigma + (s0 * s0 + (p0.mu - p1.mu) ** 2) / (2 * s1 * s1) - 0.5;
}

const LOG_SIGMA_MIN = Math.log(0.02);
const LOG_SIGMA_MAX = Math.log(4);
const MU_LIMIT = 8;

function clampParams(p: GaussParams): GaussParams {
  return {
    mu: Math.max(-MU_LIMIT, Math.min(MU_LIMIT, p.mu)),
    logSigma: Math.max(LOG_SIGMA_MIN, Math.min(LOG_SIGMA_MAX, p.logSigma)),
  };
}

/** Vanilla gradient ascent in (μ, log σ): θ ← θ + α ∇J. */
export function vanillaStep(curve: RewardCurve, p: GaussParams, alpha: number): GaussParams {
  const g = gaussStats(curve, p);
  return clampParams({ mu: p.mu + alpha * g.gMu, logSigma: p.logSigma + alpha * g.gS });
}

/**
 * Natural gradient step scaled to a target KL δ. The Fisher information in
 * (μ, log σ) is diag(1/σ², 2), so F⁻¹∇J = (σ² ∂J/∂μ, ½ ∂J/∂s), and the step
 * size η = √(2δ / ∇Jᵀ F⁻¹ ∇J) makes ½ ΔθᵀFΔθ = δ.
 */
export function naturalStep(curve: RewardCurve, p: GaussParams, delta: number): GaussParams {
  const g = gaussStats(curve, p);
  const sigma2 = Math.exp(2 * p.logSigma);
  const nMu = sigma2 * g.gMu;
  const nS = 0.5 * g.gS;
  const quad = g.gMu * nMu + g.gS * nS;
  if (!(quad > 1e-14)) return p;
  const eta = Math.sqrt((2 * delta) / quad);
  return clampParams({ mu: p.mu + eta * nMu, logSigma: p.logSigma + eta * nS });
}

/**
 * One PPO update (Schulman et al., 2017) computed exactly: maximise the
 * clipped surrogate L(θ) = E_{a ~ π_old}[min(r Â, clip(r, 1 − ε, 1 + ε) Â)],
 * r = π_θ(a)/π_old(a), Â = (r(a) − J_old)/std, by `epochs` Adam steps of
 * size `lr` from θ_old (PPO also optimises its surrogate with Adam).
 */
export function ppoStep(
  curve: RewardCurve,
  p: GaussParams,
  epsilon: number,
  { epochs = 10, lr = 0.01 }: { epochs?: number; lr?: number } = {}
): GaussParams {
  const s0 = Math.exp(p.logSigma);
  const as: number[] = [];
  const adv: number[] = [];
  let J = 0;
  for (let i = 0; i < NODES; i++) {
    const a = p.mu + s0 * EPS[i];
    as.push(a);
    const r = curve.at(a);
    adv.push(r);
    J += r * WEIGHTS[i];
  }
  let v = 0;
  for (let i = 0; i < NODES; i++) {
    adv[i] -= J;
    v += adv[i] * adv[i] * WEIGHTS[i];
  }
  const sd = Math.sqrt(v) || 1;
  for (let i = 0; i < NODES; i++) adv[i] /= sd;

  let mu = p.mu;
  let ls = p.logSigma;
  // Adam moments for the two parameters, reset every update (as PPO restarts its minibatch epochs).
  const m = [0, 0];
  const v2 = [0, 0];
  for (let k = 0; k < epochs; k++) {
    const sig = Math.exp(ls);
    let gMu = 0;
    let gS = 0;
    for (let i = 0; i < NODES; i++) {
      const a = as[i];
      const z = (a - mu) / sig;
      // log ratio = log π_θ(a) − log π_old(a)
      const logRatio = -ls - 0.5 * z * z + p.logSigma + 0.5 * EPS[i] * EPS[i];
      const ratio = Math.exp(logRatio);
      const A = adv[i];
      // gradient flows only when the unclipped term is the active minimum
      const active = A >= 0 ? ratio < 1 + epsilon : ratio > 1 - epsilon;
      if (!active) continue;
      const w = WEIGHTS[i] * A * ratio;
      gMu += w * (z / sig);
      gS += w * (z * z - 1);
    }
    const g = [gMu, gS];
    const step = [0, 0];
    for (let j = 0; j < 2; j++) {
      m[j] = 0.9 * m[j] + 0.1 * g[j];
      v2[j] = 0.999 * v2[j] + 0.001 * g[j] * g[j];
      const mh = m[j] / (1 - 0.9 ** (k + 1));
      const vh = v2[j] / (1 - 0.999 ** (k + 1));
      step[j] = (lr * mh) / (Math.sqrt(vh) + 1e-8);
    }
    mu += step[0];
    ls += step[1];
  }
  return clampParams({ mu, logSigma: ls });
}

/** The PPO clipped objective for one probability ratio r and advantage Â. */
export function clippedObjective(r: number, A: number, epsilon: number): number {
  const c = Math.max(1 - epsilon, Math.min(1 + epsilon, r));
  return Math.min(r * A, c * A);
}
