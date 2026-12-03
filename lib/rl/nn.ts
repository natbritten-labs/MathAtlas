/**
 * A small multilayer perceptron with hand-written backpropagation and Adam.
 *
 * Big enough for the module's in-browser learners (CartPole policies, a DQN on
 * a 10 × 10 game, reward models), small enough to read. Hidden layers use
 * tanh or ReLU; the output layer is linear, and callers apply softmax or
 * squared error themselves and pass dLoss/dOutput to `backward`.
 *
 * Usage:
 *   const net = createMLP([4, 32, 2], rng);
 *   const grads = zeroGrads(net);
 *   const { out, cache } = forward(net, x);
 *   backward(net, cache, dOut, grads);      // accumulates
 *   adam.step(net, grads, { lr: 1e-3, scale: 1 / batch }); zeroGradsInPlace(grads);
 */

import { randn, type Rng } from './random';

export type Activation = 'tanh' | 'relu';

export interface MLP {
  sizes: number[];
  activation: Activation;
  /** W[l] is sizes[l+1] × sizes[l], row-major: W[l][j * sizes[l] + i] maps input i to output j. */
  W: Float64Array[];
  b: Float64Array[];
}

export interface Grads {
  W: Float64Array[];
  b: Float64Array[];
}

export interface ForwardCache {
  /** a[0] is the input, a[l] the post-activation output of layer l (the last is linear). */
  a: Float64Array[];
}

export function createMLP(sizes: number[], rng: Rng, activation: Activation = 'tanh', { outputScale = 1 }: { outputScale?: number } = {}): MLP {
  const W: Float64Array[] = [];
  const b: Float64Array[] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const fanIn = sizes[l];
    const fanOut = sizes[l + 1];
    const last = l === sizes.length - 2;
    const std = activation === 'relu' && !last ? Math.sqrt(2 / fanIn) : Math.sqrt(1 / fanIn);
    const w = new Float64Array(fanIn * fanOut);
    for (let i = 0; i < w.length; i++) w[i] = randn(rng) * std * (last ? outputScale : 1);
    W.push(w);
    b.push(new Float64Array(fanOut));
  }
  return { sizes: [...sizes], activation, W, b };
}

export function forward(net: MLP, x: ArrayLike<number>): { out: Float64Array; cache: ForwardCache } {
  const a: Float64Array[] = [Float64Array.from(x)];
  const L = net.sizes.length - 1;
  for (let l = 0; l < L; l++) {
    const nIn = net.sizes[l];
    const nOut = net.sizes[l + 1];
    const input = a[l];
    const w = net.W[l];
    const out = new Float64Array(nOut);
    for (let j = 0; j < nOut; j++) {
      let z = net.b[l][j];
      const row = j * nIn;
      for (let i = 0; i < nIn; i++) z += w[row + i] * input[i];
      if (l < L - 1) z = net.activation === 'tanh' ? Math.tanh(z) : z > 0 ? z : 0;
      out[j] = z;
    }
    a.push(out);
  }
  return { out: a[L], cache: { a } };
}

/**
 * Backpropagate dLoss/dOutput through the cached forward pass, accumulating
 * parameter gradients into `grads`. Returns dLoss/dInput.
 */
export function backward(net: MLP, cache: ForwardCache, dOut: ArrayLike<number>, grads: Grads): Float64Array {
  const L = net.sizes.length - 1;
  let delta = Float64Array.from(dOut);
  for (let l = L - 1; l >= 0; l--) {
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
    if (l > 0) {
      const act = cache.a[l];
      for (let i = 0; i < nIn; i++) {
        dIn[i] *= net.activation === 'tanh' ? 1 - act[i] * act[i] : act[i] > 0 ? 1 : 0;
      }
    }
    delta = dIn;
  }
  return delta;
}

export function zeroGrads(net: MLP): Grads {
  return { W: net.W.map((w) => new Float64Array(w.length)), b: net.b.map((b) => new Float64Array(b.length)) };
}

export function zeroGradsInPlace(grads: Grads): void {
  for (const w of grads.W) w.fill(0);
  for (const b of grads.b) b.fill(0);
}

/** Deep copy (for target networks and snapshots). */
export function cloneMLP(net: MLP): MLP {
  return { sizes: [...net.sizes], activation: net.activation, W: net.W.map((w) => w.slice()), b: net.b.map((b) => b.slice()) };
}

/** Copy parameters of `src` into `dst` (same shape). */
export function copyParams(dst: MLP, src: MLP): void {
  for (let l = 0; l < src.W.length; l++) {
    dst.W[l].set(src.W[l]);
    dst.b[l].set(src.b[l]);
  }
}

/** Global L2 norm of the gradients. */
function gradNorm(grads: Grads): number {
  let s = 0;
  for (const w of grads.W) for (let i = 0; i < w.length; i++) s += w[i] * w[i];
  for (const b of grads.b) for (let i = 0; i < b.length; i++) s += b[i] * b[i];
  return Math.sqrt(s);
}

export function paramCount(net: MLP): number {
  return net.W.reduce((n, w) => n + w.length, 0) + net.b.reduce((n, b) => n + b.length, 0);
}

/** Adam (Kingma & Ba, 2015). Minimises: pass gradients of the loss. */
export class Adam {
  private m: Grads;
  private v: Grads;
  private t = 0;
  constructor(
    net: MLP,
    private beta1 = 0.9,
    private beta2 = 0.999,
    private eps = 1e-8
  ) {
    this.m = zeroGrads(net);
    this.v = zeroGrads(net);
  }

  /**
   * One update. `scale` multiplies the gradients first (e.g. 1 / batch size);
   * `clip` rescales them so their global norm is at most `clip`.
   */
  step(net: MLP, grads: Grads, { lr = 1e-3, scale = 1, clip }: { lr?: number; scale?: number; clip?: number } = {}): void {
    let s = scale;
    if (clip !== undefined) {
      const n = gradNorm(grads) * Math.abs(scale);
      if (n > clip) s *= clip / n;
    }
    this.t++;
    const c1 = 1 - Math.pow(this.beta1, this.t);
    const c2 = 1 - Math.pow(this.beta2, this.t);
    const update = (p: Float64Array, g: Float64Array, m: Float64Array, v: Float64Array) => {
      for (let i = 0; i < p.length; i++) {
        const gi = g[i] * s;
        m[i] = this.beta1 * m[i] + (1 - this.beta1) * gi;
        v[i] = this.beta2 * v[i] + (1 - this.beta2) * gi * gi;
        p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + this.eps);
      }
    };
    for (let l = 0; l < net.W.length; l++) {
      update(net.W[l], grads.W[l], this.m.W[l], this.v.W[l]);
      update(net.b[l], grads.b[l], this.m.b[l], this.v.b[l]);
    }
  }
}
