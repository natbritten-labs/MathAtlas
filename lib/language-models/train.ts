/**
 * Training: the AdamW optimiser (Kingma and Ba, 2015; Loshchilov and Hutter, 2019) with gradient clipping, and a
 * trainer that draws random windows of a token stream. The same loop runs in the browser on text the reader chooses.
 */
import { Model, type Floats, type ModelConfig } from './model';

export interface AdamSettings {
  learningRate: number;
  beta1?: number;
  beta2?: number;
  /** Decoupled weight decay, applied to matrices only. */
  weightDecay?: number;
  /** Clip the gradient's overall length to this. 0 means no clipping. */
  clip?: number;
}

export class Adam {
  private readonly m: Float64Array;
  private readonly v: Float64Array;
  private readonly decays: Uint8Array;
  steps = 0;

  constructor(readonly model: Model) {
    const n = model.data.length;
    this.m = new Float64Array(n);
    this.v = new Float64Array(n);
    // Weight decay on the matrices, not on norms.
    this.decays = new Uint8Array(n);
    let at = 0;
    for (const name of matrixNames(model.config)) {
      const view = model.view(name);
      at = view.byteOffset / view.BYTES_PER_ELEMENT - model.data.byteOffset / model.data.BYTES_PER_ELEMENT;
      this.decays.fill(1, at, at + view.length);
    }
  }

  /** Apply one step; returns the gradient's length before clipping. */
  step(grad: Floats, s: AdamSettings): number {
    const b1 = s.beta1 ?? 0.9;
    const b2 = s.beta2 ?? 0.99;
    const wd = s.weightDecay ?? 0;
    let norm = 0;
    for (let i = 0; i < grad.length; i++) norm += grad[i] * grad[i];
    norm = Math.sqrt(norm);
    const k = s.clip && norm > s.clip ? s.clip / norm : 1;
    this.steps++;
    const c1 = 1 - b1 ** this.steps;
    const c2 = 1 - b2 ** this.steps;
    const p = this.model.data;
    const lr = s.learningRate;
    for (let i = 0; i < p.length; i++) {
      const g = grad[i] * k;
      if (g === 0 && this.m[i] === 0) continue;
      this.m[i] = b1 * this.m[i] + (1 - b1) * g;
      this.v[i] = b2 * this.v[i] + (1 - b2) * g * g;
      if (this.decays[i]) p[i] -= lr * wd * p[i];
      p[i] -= (lr * (this.m[i] / c1)) / (Math.sqrt(this.v[i] / c2) + 1e-8);
    }
    return norm;
  }
}

function matrixNames(c: ModelConfig): string[] {
  const out = ['wte', 'wpe'];
  for (let l = 0; l < c.layers; l++) out.push(`h${l}.wq`, `h${l}.wk`, `h${l}.wv`, `h${l}.wo`, `h${l}.w1`, `h${l}.w2`);
  return out;
}

/** Random windows of `length + 1` tokens from a stream (each predicts its last `length` tokens). */
export function windows(stream: ArrayLike<number>, length: number, count: number, rand: () => number): Int32Array[] {
  const out: Int32Array[] = [];
  const n = Math.min(length + 1, stream.length);
  if (n < 2) return out;
  for (let i = 0; i < count; i++) {
    const start = Math.floor(rand() * (stream.length - n + 1));
    out.push(Int32Array.from({ length: n }, (_, j) => stream[start + j]));
  }
  return out;
}

export interface TrainReport {
  step: number;
  loss: number;
  gradientNorm: number;
}

/** A training run on one token stream: each call to `step` draws a batch and takes one AdamW step. */
export class Trainer {
  readonly adam: Adam;
  private readonly grad: Float32Array;

  constructor(
    readonly model: Model,
    private readonly stream: ArrayLike<number>,
    private readonly rand: () => number,
    public batch = 8,
  ) {
    this.adam = new Adam(model);
    this.grad = new Float32Array(model.data.length);
  }

  step(settings: AdamSettings): TrainReport {
    const seqs = windows(this.stream, this.model.config.context, this.batch, this.rand);
    this.grad.fill(0);
    const loss = this.model.lossAndGradient(seqs, this.grad);
    const gradientNorm = this.adam.step(this.grad, settings);
    return { step: this.adam.steps, loss, gradientNorm };
  }
}
