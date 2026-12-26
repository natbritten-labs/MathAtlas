/**
 * A training run in the browser, in small slices so a page (or a worker that must answer messages) stays responsive.
 * Plain data in, plain reports out: the same class runs inside a worker or, when workers are unavailable, on the page.
 */
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Model, Session, type ModelConfig } from './model';
import { Adam, windows, type AdamSettings } from './train';
import { reshape, sample } from './sampling';

export interface Example {
  ids: number[];
  /** Which predictions count, one entry per token after the first (1 counts, 0 ignores). */
  mask?: number[];
}

export interface LiveSpec {
  config: ModelConfig;
  /** Starting weights (a model's `data`), or omit to start from random numbers. */
  weights?: Float32Array;
  /** Train on random windows of one token stream… */
  stream?: number[];
  /** …or on whole examples, each with an optional loss mask. */
  examples?: Example[];
  /** Held-out tokens or examples for an honest loss. */
  validStream?: number[];
  validExamples?: Example[];
  batch: number;
  seed: number;
  settings: AdamSettings;
  /** Freeze the layers below this one and the embeddings. */
  trainFrom?: number;
  /** Warm the learning rate up over this many steps, then hold it. */
  warmup?: number;
  /** Generate from this prompt every `sampleEvery` steps. */
  prompt?: number[];
  sampleSteps?: number;
  sampleEvery?: number;
  validEvery?: number;
  /** Stop after this many steps. */
  maxSteps: number;
}

export interface LiveReport {
  step: number;
  loss: number;
  gradientNorm: number;
  valid?: number;
  sample?: number[];
  done: boolean;
}

export class LiveRun {
  readonly model: Model;
  private readonly adam: Adam;
  private readonly grad: Float32Array;
  private readonly rand: () => number;
  private learningRate: number;

  constructor(readonly spec: LiveSpec) {
    this.rand = makeRandom(spec.seed);
    this.model = spec.weights ? new Model(spec.config, Float32Array.from(spec.weights)) : new Model(spec.config).initialise(this.rand);
    this.adam = new Adam(this.model);
    this.grad = new Float32Array(this.model.data.length);
    this.learningRate = spec.settings.learningRate;
  }

  get steps(): number {
    return this.adam.steps;
  }

  setLearningRate(lr: number) {
    this.learningRate = lr;
  }

  private batch(): { seqs: ArrayLike<number>[]; masks?: number[][] } {
    const { spec } = this;
    if (spec.stream) return { seqs: windows(spec.stream, spec.config.context, spec.batch, this.rand) };
    const ex = spec.examples ?? [];
    const seqs: number[][] = [];
    const masks: number[][] = [];
    for (let i = 0; i < spec.batch && ex.length; i++) {
      const e = ex[Math.floor(this.rand() * ex.length)];
      const ids = e.ids.slice(0, spec.config.context + 1);
      seqs.push(ids);
      masks.push((e.mask ?? ids.slice(1).map(() => 1)).slice(0, ids.length - 1));
    }
    return { seqs, masks };
  }

  /** One AdamW step. */
  step(): { loss: number; gradientNorm: number } {
    const { seqs, masks } = this.batch();
    this.grad.fill(0);
    const loss = this.model.lossAndGradient(seqs, this.grad, { masks, trainFrom: this.spec.trainFrom });
    const warm = this.spec.warmup ? Math.min(1, (this.adam.steps + 1) / this.spec.warmup) : 1;
    const gradientNorm = this.adam.step(this.grad, { ...this.spec.settings, learningRate: this.learningRate * warm });
    return { loss, gradientNorm };
  }

  /** Mean loss in nats on the held-out data (deterministic: the same windows every time). */
  validLoss(): number {
    const { spec, model } = this;
    if (spec.validExamples?.length) {
      const ex = spec.validExamples.slice(0, 32);
      return model.loss(
        ex.map((e) => e.ids.slice(0, spec.config.context + 1)),
        ex.map((e) => (e.mask ?? e.ids.slice(1).map(() => 1)).slice(0, Math.min(e.ids.length, spec.config.context + 1) - 1)),
      );
    }
    const v = spec.validStream;
    if (!v || v.length < 2) return NaN;
    const n = spec.config.context + 1;
    const seqs: number[][] = [];
    for (let s = 0; s + n <= v.length && seqs.length < 16; s += n) seqs.push(v.slice(s, s + n));
    if (!seqs.length) seqs.push(v.slice(0, n));
    return model.loss(seqs);
  }

  /** Text continued from the prompt, with a fixed seed so successive samples compare (temperature 0: top token). */
  sample(prompt: number[], steps: number, seed = 7, temperature = 0.8): number[] {
    const r = makeRandom(seed);
    const s = new Session(this.model);
    let logits = new Float64Array(0);
    const C = this.model.config.context;
    for (const id of prompt.slice(-(C - 1))) logits = s.step(id);
    const out: number[] = [];
    for (let k = 0; k < steps && !s.full && logits.length; k++) {
      const id = sample(reshape(logits, { temperature }), r);
      out.push(id);
      logits = s.step(id);
    }
    return out;
  }

  /** Run steps for about `ms` milliseconds (at least one), and report. */
  slice(ms: number, now: () => number = () => Date.now()): LiveReport {
    const { spec } = this;
    const start = now();
    let loss = 0;
    let norm = 0;
    let n = 0;
    let valid: number | undefined;
    let sampled: number[] | undefined;
    do {
      if (this.steps >= spec.maxSteps) break;
      const r = this.step();
      loss += r.loss;
      norm += r.gradientNorm;
      n++;
      const k = this.steps;
      if (spec.validEvery && k % spec.validEvery === 0) valid = this.validLoss();
      if (spec.sampleEvery && spec.prompt && k % spec.sampleEvery === 0) sampled = this.sample(spec.prompt, spec.sampleSteps ?? 60);
    } while (now() - start < ms);
    return { step: this.steps, loss: n ? loss / n : NaN, gradientNorm: n ? norm / n : NaN, valid, sample: sampled, done: this.steps >= spec.maxSteps };
  }
}
