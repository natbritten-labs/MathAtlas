/**
 * Deep Q-learning (DQN; Mnih et al., 2013, 2015) on the pixel game Catch.
 *
 * The Q-network is the small MLP from `nn.ts` (100 pixels → hidden ReLU
 * units → one Q-value per action). Because a Catch frame has only four lit
 * pixels, the first layer is evaluated sparsely by `forwardSparse` and
 * `backwardSparse`: they compute exactly what `forward` and `backward` would
 * on the full 0/1 frame (the tests check this), only about twenty times faster,
 * which is what lets the demo train live in the browser.
 *
 * The learner has the two ingredients of the 2015 paper, each switchable for
 * the ablation demo:
 *  - experience replay: transitions go into a ring buffer and each update
 *    uses a random minibatch; without it, each transition is learned from
 *    once, in the order it happened;
 *  - a target network: a copy of the Q-network, refreshed every `targetSync`
 *    updates, supplies the bootstrap target r + γ maxₐ′ Q̂(s′, a′); without it
 *    the network being trained supplies its own target.
 * The loss is the Huber loss on the TD error, minimised by Adam.
 */

import { Adam, createMLP, zeroGrads, zeroGradsInPlace, type Grads, type MLP, cloneMLP, copyParams } from './nn';
import { argmax, mulberry32, randInt, type Rng } from './random';
import { ReplayBuffer } from './replay';
import { CATCH_ACTIONS, CATCH_PIXELS, catchStep, catchOptimalValues, litPixels, resetCatch, spawnBall, type CatchState } from './catch';

/* ------------------------------------------------------------------------ */
/* Sparse binary-input network evaluation                                    */
/* ------------------------------------------------------------------------ */

export interface SparseCache {
  /** Indices of the inputs that are 1 (all others are 0). */
  lit: readonly number[];
  /** a[l] is the output of layer l for l ≥ 1; a[0] is unused. */
  a: Float64Array[];
}

/** Forward pass for a 0/1 input given by the indices of its 1s. */
export function forwardSparse(net: MLP, lit: readonly number[]): { out: Float64Array; cache: SparseCache } {
  const L = net.sizes.length - 1;
  const a: Float64Array[] = [new Float64Array(0)];
  const relu = net.activation === 'relu';
  // First layer: z_j = b_j + Σ_{i lit} W[j, i].
  {
    const nIn = net.sizes[0];
    const nOut = net.sizes[1];
    const w = net.W[0];
    const out = new Float64Array(nOut);
    for (let j = 0; j < nOut; j++) {
      let z = net.b[0][j];
      const row = j * nIn;
      for (let k = 0; k < lit.length; k++) z += w[row + lit[k]];
      if (L > 1) z = relu ? (z > 0 ? z : 0) : Math.tanh(z);
      out[j] = z;
    }
    a.push(out);
  }
  for (let l = 1; l < L; l++) {
    const nIn = net.sizes[l];
    const nOut = net.sizes[l + 1];
    const input = a[l];
    const w = net.W[l];
    const out = new Float64Array(nOut);
    for (let j = 0; j < nOut; j++) {
      let z = net.b[l][j];
      const row = j * nIn;
      for (let i = 0; i < nIn; i++) z += w[row + i] * input[i];
      if (l < L - 1) z = relu ? (z > 0 ? z : 0) : Math.tanh(z);
      out[j] = z;
    }
    a.push(out);
  }
  return { out: a[L], cache: { lit, a } };
}

/** Accumulate parameter gradients for a sparse forward pass (no input gradient). */
export function backwardSparse(net: MLP, cache: SparseCache, dOut: ArrayLike<number>, grads: Grads): void {
  const L = net.sizes.length - 1;
  const relu = net.activation === 'relu';
  let delta = Float64Array.from(dOut);
  for (let l = L - 1; l >= 1; l--) {
    const nIn = net.sizes[l];
    const nOut = net.sizes[l + 1];
    const input = cache.a[l];
    const gw = grads.W[l];
    const gb = grads.b[l];
    const w = net.W[l];
    const dIn = new Float64Array(nIn);
    for (let j = 0; j < nOut; j++) {
      const d = delta[j];
      if (d === 0) continue;
      gb[j] += d;
      const row = j * nIn;
      for (let i = 0; i < nIn; i++) {
        gw[row + i] += d * input[i];
        dIn[i] += d * w[row + i];
      }
    }
    for (let i = 0; i < nIn; i++) {
      const act = input[i];
      dIn[i] *= relu ? (act > 0 ? 1 : 0) : 1 - act * act;
    }
    delta = dIn;
  }
  const nIn = net.sizes[0];
  const nOut = net.sizes[1];
  const gw = grads.W[0];
  const gb = grads.b[0];
  for (let j = 0; j < nOut; j++) {
    const d = delta[j];
    if (d === 0) continue;
    gb[j] += d;
    const row = j * nIn;
    for (let k = 0; k < cache.lit.length; k++) gw[row + cache.lit[k]] += d;
  }
}

/** Q-values for a frame given by its lit pixels. */
function qValues(net: MLP, lit: readonly number[]): Float64Array {
  return forwardSparse(net, lit).out;
}

/** dHuber/dδ with threshold 1: δ inside [−1, 1], ±1 outside. */
function huberGrad(delta: number): number {
  return delta > 1 ? 1 : delta < -1 ? -1 : delta;
}

function huberLoss(delta: number): number {
  const a = Math.abs(delta);
  return a <= 1 ? 0.5 * delta * delta : a - 0.5;
}

/* ------------------------------------------------------------------------ */
/* The DQN learner                                                           */
/* ------------------------------------------------------------------------ */

export interface Transition {
  /** The frame before the action (kept for drawing replay thumbnails). */
  state: CatchState;
  lit: number[];
  action: number;
  reward: number;
  done: boolean;
  nextLit: number[];
}

export interface DQNOptions {
  seed?: number;
  hidden?: number;
  lr?: number;
  gamma?: number;
  epsStart?: number;
  epsEnd?: number;
  /** Environment steps over which ε falls linearly from epsStart to epsEnd. */
  epsDecaySteps?: number;
  bufferSize?: number;
  batch?: number;
  /** Updates between copies of the online network into the target network. */
  targetSync?: number;
  /** Environment steps before learning starts (filling the buffer). */
  learnStart?: number;
  /** Use a replay buffer (otherwise learn from each transition once, in order). */
  replay?: boolean;
  /** Use a target network (otherwise bootstrap from the network being trained). */
  target?: boolean;
  /** The drifting-ball variant of Catch. */
  drift?: boolean;
  /** Gradient-norm clip passed to Adam. */
  clip?: number;
  /**
   * Continuing play: when a ball lands, the next one appears at once and the
   * agent bootstraps through it, so values add up over many balls (up to
   * 1 / (1 − γ⁹) instead of 1). Statistics still count one episode per ball.
   */
  continuing?: boolean;
}

export const DQN_DEFAULTS: Required<DQNOptions> = {
  seed: 1,
  hidden: 64,
  lr: 1e-3,
  gamma: 0.95,
  epsStart: 1,
  epsEnd: 0.05,
  epsDecaySteps: 3000,
  bufferSize: 5000,
  batch: 32,
  targetSync: 200,
  learnStart: 200,
  replay: true,
  target: true,
  drift: false,
  clip: 10,
  continuing: false,
};

/** Environment steps per second at Normal speed in the Learning to Catch demo. */
export const DQN_NORMAL_STEPS_PER_SECOND = 200;

export interface DQNSnapshot {
  steps: number;
  episodes: number;
  /** Catch rate over the last `window` training episodes. */
  catchRate: number;
  /** Mean of maxₐ Q(s, a) over a fixed set of probe frames. */
  meanMaxQ: number;
  epsilon: number;
}

export class DQNAgent {
  readonly opts: Required<DQNOptions>;
  readonly net: MLP;
  readonly targetNet: MLP;
  readonly buffer: ReplayBuffer<Transition>;
  /** 1 for a catch, 0 for a miss, one entry per finished training episode. */
  readonly outcomes: number[] = [];
  /** ε at the end of each training episode. */
  readonly epsilons: number[] = [];
  readonly history: DQNSnapshot[] = [];
  steps = 0;
  updates = 0;
  /** Mean Huber loss of the most recent update. */
  lastLoss = 0;
  /** Buffer slots used by the most recent minibatch. */
  lastBatch: number[] = [];
  state: CatchState;
  private rng: Rng;
  private adam: Adam;
  private grads: Grads;
  private probes: number[][];
  private probeStates: CatchState[];
  private trueProbeMean: number | null = null;
  private caughtWindow = 0;

  constructor(options: DQNOptions = {}) {
    this.opts = { ...DQN_DEFAULTS, ...options };
    this.rng = mulberry32(this.opts.seed);
    this.net = createMLP([CATCH_PIXELS, this.opts.hidden, CATCH_ACTIONS], this.rng, 'relu', { outputScale: 0.1 });
    this.targetNet = cloneMLP(this.net);
    this.adam = new Adam(this.net);
    this.grads = zeroGrads(this.net);
    this.buffer = new ReplayBuffer<Transition>(this.opts.bufferSize);
    this.state = resetCatch(this.rng, this.opts.drift);
    // A fixed set of frames on which to track the network’s value predictions.
    const probeRng = mulberry32(12345);
    this.probeStates = [];
    for (let i = 0; i < 64; i++) {
      const s = resetCatch(probeRng, this.opts.drift);
      s.ballY = randInt(probeRng, 9);
      this.probeStates.push(s);
    }
    this.probes = this.probeStates.map(litPixels);
  }

  get epsilon(): number {
    const { epsStart, epsEnd, epsDecaySteps } = this.opts;
    const t = Math.min(1, this.steps / epsDecaySteps);
    return epsStart + (epsEnd - epsStart) * t;
  }

  /** ε-greedy action for a frame. */
  act(s: CatchState, epsilon = this.epsilon, rng: Rng = this.rng): number {
    if (rng() < epsilon) return randInt(rng, CATCH_ACTIONS);
    return argmax(qValues(this.net, litPixels(s)), rng);
  }

  /** Greedy action and the Q-values it was chosen from. */
  greedy(s: CatchState, rng?: Rng): { action: number; q: Float64Array } {
    const q = qValues(this.net, litPixels(s));
    return { action: argmax(q, rng), q };
  }

  /** Catch rate over the last `n` training episodes. */
  recentCatchRate(n = 100): number {
    const k = Math.min(n, this.outcomes.length);
    if (!k) return 0;
    let s = 0;
    for (let i = this.outcomes.length - k; i < this.outcomes.length; i++) s += this.outcomes[i];
    return s / k;
  }

  meanMaxQ(): number {
    let s = 0;
    for (const p of this.probes) {
      const q = qValues(this.net, p);
      s += Math.max(q[0], q[1], q[2]);
    }
    return s / this.probes.length;
  }

  /** The true optimal value maxₐ Q*(s, a) averaged over the same probe frames. */
  trueMeanMaxQ(): number {
    if (this.trueProbeMean === null) {
      const v = catchOptimalValues(this.opts.gamma, { continuing: this.opts.continuing, drift: this.opts.drift });
      this.trueProbeMean = this.probeStates.reduce((sum, s) => sum + v(s), 0) / this.probeStates.length;
    }
    return this.trueProbeMean;
  }

  /**
   * One environment step with learning. Returns the transition and whether an
   * episode ended (and if so whether the ball was caught).
   */
  step(): { transition: Transition; done: boolean; caught: boolean; explored: boolean; q: Float64Array; next: CatchState } {
    const s = this.state;
    const lit = litPixels(s);
    const explored = this.rng() < this.epsilon;
    const q = qValues(this.net, lit);
    const action = explored ? randInt(this.rng, CATCH_ACTIONS) : argmax(q, this.rng);
    const res = catchStep(s, action);
    const next = res.done ? (this.opts.continuing ? spawnBall(this.rng, res.state.paddle, this.opts.drift) : null) : res.state;
    const transition: Transition = {
      state: s,
      lit,
      action,
      reward: res.reward,
      done: next === null,
      nextLit: next ? litPixels(next) : [],
    };
    this.steps++;
    if (this.opts.replay) {
      this.buffer.push(transition);
      if (this.steps >= this.opts.learnStart) {
        this.buffer.sampleSlots(this.opts.batch, this.rng, this.lastBatch);
        this.update(this.lastBatch.map((i) => this.buffer.get(i)));
      }
    } else {
      // Keep a short buffer only so the demo can still draw recent frames.
      this.buffer.push(transition);
      this.lastBatch = [this.buffer.newest];
      this.update([transition]);
    }
    if (res.done) {
      this.outcomes.push(res.caught ? 1 : 0);
      this.epsilons.push(this.epsilon);
      this.caughtWindow++;
      if (this.caughtWindow >= 25) {
        this.caughtWindow = 0;
        this.history.push({
          steps: this.steps,
          episodes: this.outcomes.length,
          catchRate: this.recentCatchRate(100),
          meanMaxQ: this.meanMaxQ(),
          epsilon: this.epsilon,
        });
      }
    }
    this.state = next ?? resetCatch(this.rng, this.opts.drift);
    // `next` for drawing: the landed frame when an episode ended, otherwise the new frame.
    return { transition, done: res.done, caught: res.caught, explored, q, next: res.state };
  }

  /** One gradient step on a minibatch of transitions. */
  update(batch: readonly Transition[]): void {
    const { gamma, target, lr, clip, targetSync } = this.opts;
    const boot = target ? this.targetNet : this.net;
    const dOut = new Float64Array(CATCH_ACTIONS);
    let loss = 0;
    for (const tr of batch) {
      let y = tr.reward;
      if (!tr.done) {
        const qn = qValues(boot, tr.nextLit);
        y += gamma * Math.max(qn[0], qn[1], qn[2]);
      }
      const { out, cache } = forwardSparse(this.net, tr.lit);
      const delta = out[tr.action] - y;
      loss += huberLoss(delta);
      dOut.fill(0);
      dOut[tr.action] = huberGrad(delta);
      backwardSparse(this.net, cache, dOut, this.grads);
    }
    this.adam.step(this.net, this.grads, { lr, scale: 1 / batch.length, clip });
    zeroGradsInPlace(this.grads);
    this.lastLoss = loss / batch.length;
    this.updates++;
    if (target && this.updates % targetSync === 0) copyParams(this.targetNet, this.net);
  }

  /** Greedy catch rate over `n` fresh episodes (no learning). */
  evaluate(n: number, rng: Rng = mulberry32(777)): number {
    let caught = 0;
    for (let e = 0; e < n; e++) {
      let s = resetCatch(rng, this.opts.drift);
      for (;;) {
        const r = catchStep(s, this.greedy(s).action);
        if (r.done) {
          if (r.caught) caught++;
          break;
        }
        s = r.state;
      }
    }
    return caught / n;
  }
}

/* ------------------------------------------------------------------------ */
/* The ablation (Why the Tricks Matter)                                      */
/* ------------------------------------------------------------------------ */

/**
 * The ablation runs continuing Catch with γ = 0.99, where values add up over
 * many balls (the true values are about 10.7 to 11.6 under perfect play).
 * On the ordinary one-ball game every variant copes with the bootstrapping,
 * because a value never has to be built from more than nine steps of its own
 * predictions; here it does, which is what the target network is for.
 */
export const ABLATION_DEFAULTS = {
  steps: 20000,
  seeds: 3,
  agent: { continuing: true, gamma: 0.99, targetSync: 200, bufferSize: 5000 } satisfies DQNOptions,
};

export interface AblationVariant {
  id: 'full' | 'noReplay' | 'noTarget' | 'neither';
  name: string;
  options: DQNOptions;
}

export const ABLATION_VARIANTS: readonly AblationVariant[] = [
  { id: 'full', name: 'Full DQN', options: { replay: true, target: true } },
  { id: 'noReplay', name: 'No replay', options: { replay: false, target: true } },
  { id: 'noTarget', name: 'No target network', options: { replay: true, target: false } },
  { id: 'neither', name: 'Neither', options: { replay: false, target: false } },
];
