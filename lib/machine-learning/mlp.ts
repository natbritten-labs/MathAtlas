/**
 * A small multilayer perceptron with hand-written backpropagation, fast enough to train in the
 * browser between animation frames. Layer l maps a vector of size sizes[l] to sizes[l + 1] by
 * h ↦ act(W h + b); the last layer has no activation and is read either as class scores
 * (softmax and cross-entropy) or as real outputs (squared error).
 */

import { mulberry32, randn, type Rng } from '@/lib/rl/random';

export type Activation = 'tanh' | 'relu' | 'sigmoid';
export type OutputKind = 'softmax' | 'linear';

export interface Mlp {
  sizes: number[];
  act: Activation;
  output: OutputKind;
  /** W[l] is sizes[l + 1] × sizes[l], row-major. */
  W: Float64Array[];
  b: Float64Array[];
}

export interface Grads {
  W: Float64Array[];
  b: Float64Array[];
}

const ACT: Record<Activation, { f: (z: number) => number; df: (z: number, a: number) => number }> = {
  tanh: { f: Math.tanh, df: (_z, a) => 1 - a * a },
  relu: { f: (z) => (z > 0 ? z : 0), df: (z) => (z > 0 ? 1 : 0) },
  sigmoid: { f: (z) => 1 / (1 + Math.exp(-z)), df: (_z, a) => a * (1 - a) },
};

export const activate = (act: Activation, z: number) => ACT[act].f(z);

/**
 * Random initial weights: Gaussian with variance gain/fan-in (gain 2 for ReLU, as He et al. 2015
 * recommend, and 1 otherwise, close to Glorot and Bengio 2010), times `scale`. Biases start at 0.
 */
export function createMlp(sizes: readonly number[], act: Activation, output: OutputKind, seed: number | Rng, scale = 1): Mlp {
  const rng = typeof seed === 'number' ? mulberry32(seed) : seed;
  const W: Float64Array[] = [];
  const b: Float64Array[] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const fanIn = sizes[l];
    const sd = scale * Math.sqrt((act === 'relu' ? 2 : 1) / fanIn);
    const w = new Float64Array(sizes[l + 1] * fanIn);
    for (let i = 0; i < w.length; i++) w[i] = sd * randn(rng);
    W.push(w);
    b.push(new Float64Array(sizes[l + 1]));
  }
  return { sizes: sizes.slice(), act, output, W, b };
}

export function parameterCount(net: Mlp): number {
  return net.W.reduce((s, w) => s + w.length, 0) + net.b.reduce((s, v) => s + v.length, 0);
}

/** Every layer's activations for one input: acts[0] is the input, acts[L] the output scores. */
export function forward(net: Mlp, x: ArrayLike<number>): Float64Array[] {
  const acts = [Float64Array.from(x as ArrayLike<number>)];
  const L = net.W.length;
  for (let l = 0; l < L; l++) {
    const nIn = net.sizes[l];
    const nOut = net.sizes[l + 1];
    const w = net.W[l];
    const h = acts[l];
    const out = new Float64Array(nOut);
    for (let i = 0; i < nOut; i++) {
      let s = net.b[l][i];
      const row = i * nIn;
      for (let j = 0; j < nIn; j++) s += w[row + j] * h[j];
      out[i] = l < L - 1 ? ACT[net.act].f(s) : s;
    }
    acts.push(out);
  }
  return acts;
}

export function softmax(z: ArrayLike<number>): Float64Array {
  let m = -Infinity;
  for (let i = 0; i < z.length; i++) m = Math.max(m, z[i]);
  const out = new Float64Array(z.length);
  let s = 0;
  for (let i = 0; i < z.length; i++) {
    out[i] = Math.exp(z[i] - m);
    s += out[i];
  }
  for (let i = 0; i < z.length; i++) out[i] /= s;
  return out;
}

/** The network's output: class probabilities (softmax) or the raw outputs (linear). */
export function predict(net: Mlp, x: ArrayLike<number>): Float64Array {
  const out = forward(net, x)[net.W.length];
  return net.output === 'softmax' ? softmax(out) : out;
}

/** Targets: a class index per example (softmax) or a target vector (linear). */
export type Target = number | ArrayLike<number>;

export function zeroGrads(net: Mlp): Grads {
  return { W: net.W.map((w) => new Float64Array(w.length)), b: net.b.map((v) => new Float64Array(v.length)) };
}

/**
 * Mean loss over the examples in `idx` (all if omitted) and its gradient. Softmax output: mean
 * cross-entropy in nats. Linear output: mean of ½|output − target|².
 */
export function lossAndGradient(net: Mlp, X: readonly ArrayLike<number>[], Y: readonly Target[], idx?: readonly number[]): { loss: number; grads: Grads } {
  const grads = zeroGrads(net);
  const rows = idx ?? X.map((_, i) => i);
  const n = Math.max(1, rows.length);
  const L = net.W.length;
  let loss = 0;
  for (const r of rows) {
    const acts = forward(net, X[r]);
    const out = acts[L];
    let delta: Float64Array;
    if (net.output === 'softmax') {
      const p = softmax(out);
      const k = Y[r] as number;
      loss -= Math.log(Math.max(p[k], 1e-300));
      delta = p;
      delta[k] -= 1;
    } else {
      const t = Y[r] as ArrayLike<number>;
      delta = new Float64Array(out.length);
      for (let i = 0; i < out.length; i++) {
        delta[i] = out[i] - t[i];
        loss += 0.5 * delta[i] * delta[i];
      }
    }
    for (let l = L - 1; l >= 0; l--) {
      const nIn = net.sizes[l];
      const h = acts[l];
      const gw = grads.W[l];
      const gb = grads.b[l];
      for (let i = 0; i < delta.length; i++) {
        const d = delta[i] / n;
        if (d === 0) continue;
        gb[i] += d;
        const row = i * nIn;
        for (let j = 0; j < nIn; j++) gw[row + j] += d * h[j];
      }
      if (l === 0) break;
      const prev = new Float64Array(nIn);
      const w = net.W[l];
      for (let j = 0; j < nIn; j++) {
        let s = 0;
        for (let i = 0; i < delta.length; i++) s += w[i * nIn + j] * delta[i];
        // h = act(z): recover the derivative from the stored activation (z only needed for ReLU's sign).
        prev[j] = s * ACT[net.act].df(h[j], h[j]);
      }
      delta = prev;
    }
  }
  return { loss: loss / n, grads };
}

export function meanLoss(net: Mlp, X: readonly ArrayLike<number>[], Y: readonly Target[]): number {
  if (X.length === 0) return 0;
  let loss = 0;
  for (let r = 0; r < X.length; r++) {
    const out = forward(net, X[r])[net.W.length];
    if (net.output === 'softmax') loss -= Math.log(Math.max(softmax(out)[Y[r] as number], 1e-300));
    else {
      const t = Y[r] as ArrayLike<number>;
      for (let i = 0; i < out.length; i++) loss += 0.5 * (out[i] - t[i]) ** 2;
    }
  }
  return loss / X.length;
}

export function classify(net: Mlp, x: ArrayLike<number>): number {
  const out = forward(net, x)[net.W.length];
  let best = 0;
  for (let i = 1; i < out.length; i++) if (out[i] > out[best]) best = i;
  return best;
}

export interface Adam {
  m: Grads;
  v: Grads;
  t: number;
}

export function createAdam(net: Mlp): Adam {
  return { m: zeroGrads(net), v: zeroGrads(net), t: 0 };
}

/** One Adam step (Kingma and Ba, 2014) with the usual β₁ = 0.9, β₂ = 0.999. */
export function adamStep(net: Mlp, opt: Adam, g: Grads, lr: number): void {
  opt.t++;
  const b1 = 0.9;
  const b2 = 0.999;
  const c1 = 1 - b1 ** opt.t;
  const c2 = 1 - b2 ** opt.t;
  const update = (p: Float64Array, gp: Float64Array, m: Float64Array, v: Float64Array) => {
    for (let i = 0; i < p.length; i++) {
      m[i] = b1 * m[i] + (1 - b1) * gp[i];
      v[i] = b2 * v[i] + (1 - b2) * gp[i] * gp[i];
      p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8);
    }
  };
  net.W.forEach((w, l) => update(w, g.W[l], opt.m.W[l], opt.v.W[l]));
  net.b.forEach((bb, l) => update(bb, g.b[l], opt.m.b[l], opt.v.b[l]));
}

/** One plain gradient-descent step. */
export function sgdStep(net: Mlp, g: Grads, lr: number): void {
  net.W.forEach((w, l) => {
    for (let i = 0; i < w.length; i++) w[i] -= lr * g.W[l][i];
  });
  net.b.forEach((bb, l) => {
    for (let i = 0; i < bb.length; i++) bb[i] -= lr * g.b[l][i];
  });
}

/** Euclidean norm of each layer's weight gradient, input layer first. */
export function layerGradientNorms(g: Grads): number[] {
  return g.W.map((w) => Math.sqrt(w.reduce((s, v) => s + v * v, 0)));
}

/** A random minibatch of indices into a dataset of size n. */
export function minibatch(n: number, size: number, rng: Rng): number[] {
  if (size >= n) return Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: size }, () => Math.floor(rng() * n));
}
