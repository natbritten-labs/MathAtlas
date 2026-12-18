/**
 * Character-level language models: count-based n-grams (Shannon, 1948, generated English this
 * way by hand) and a small neural model in the style of Bengio, Ducharme, Vincent and Jauvin
 * (2003): each of the previous k characters is looked up in an embedding table, the vectors are
 * concatenated and passed through a hidden layer to a softmax over the next character. Also the
 * ways a predicted distribution is turned into text: temperature, top-k and top-p (nucleus)
 * sampling (Holtzman et al., 2019).
 */

import { mulberry32, randn, type Rng } from '@/lib/rl/random';

export interface CharModel {
  alphabet: string;
  /** Probability of each alphabet character coming next after `context`. */
  probs(context: string): Float64Array;
}

export function alphabetOf(text: string): string {
  return [...new Set(Array.from(text))].sort().join('');
}

/** A character n-gram model, interpolating each context with shorter ones (Witten–Bell). */
export class NGramModel implements CharModel {
  private readonly tables: Map<string, Float64Array>[] = [];
  private readonly index: Map<string, number>;

  constructor(
    text: string,
    readonly order: number,
    readonly alphabet: string,
    readonly k = 0.05,
  ) {
    this.index = new Map(Array.from(alphabet, (c, i) => [c, i]));
    for (let len = 0; len < order; len++) {
      const t = new Map<string, Float64Array>();
      for (let i = len; i < text.length; i++) {
        const ci = this.index.get(text[i]);
        if (ci === undefined) continue;
        const ctx = text.slice(i - len, i);
        let row = t.get(ctx);
        if (!row) t.set(ctx, (row = new Float64Array(alphabet.length)));
        row[ci]++;
      }
      this.tables.push(t);
    }
  }

  /**
   * Witten–Bell interpolation: each context length mixes its own counts with the next-shorter
   * context's distribution, giving the shorter one weight in proportion to how many different
   * characters have followed this context. The empty context uses add-k smoothing, so every
   * character keeps a nonzero probability.
   */
  probs(context: string): Float64Array {
    const V = this.alphabet.length;
    const base = this.tables[0].get('');
    let p = new Float64Array(V);
    const total0 = (base ? base.reduce((a, b) => a + b, 0) : 0) + this.k * V;
    for (let i = 0; i < V; i++) p[i] = ((base ? base[i] : 0) + this.k) / total0;
    const maxLen = Math.min(this.order - 1, context.length);
    for (let len = 1; len <= maxLen; len++) {
      const row = this.tables[len].get(context.slice(context.length - len));
      if (!row) break;
      let total = 0;
      let types = 0;
      for (let i = 0; i < V; i++) {
        total += row[i];
        if (row[i] > 0) types++;
      }
      const next = new Float64Array(V);
      for (let i = 0; i < V; i++) next[i] = (row[i] + types * p[i]) / (total + types);
      p = next;
    }
    return p;
  }

  /** Number of distinct contexts stored, summed over the lengths. */
  get size(): number {
    return this.tables.reduce((s, t) => s + t.size, 0);
  }
}

/** Mean −log₂ p(next character) over the text, the model's cross-entropy in bits per character. */
export function bitsPerChar(model: CharModel, text: string, context: number, maxChars = 4000): number {
  const idx = new Map(Array.from(model.alphabet, (c, i) => [c, i]));
  let s = 0;
  let n = 0;
  for (let i = 1; i < Math.min(text.length, maxChars + 1); i++) {
    const ci = idx.get(text[i]);
    if (ci === undefined) continue;
    const p = model.probs(text.slice(Math.max(0, i - context), i))[ci];
    s -= Math.log2(Math.max(p, 1e-12));
    n++;
  }
  return n ? s / n : 0;
}

/** A neural character model: embeddings → tanh hidden layer → softmax. Trained with Adam. */
export class NeuralCharModel implements CharModel {
  readonly V: number;
  readonly E: Float64Array; // V × e
  readonly W1: Float64Array; // h × (k·e)
  readonly b1: Float64Array;
  readonly W2: Float64Array; // V × h
  readonly b2: Float64Array;
  private readonly params: Float64Array[];
  private readonly m: Float64Array[];
  private readonly v: Float64Array[];
  private t = 0;
  private readonly index: Map<string, number>;
  steps = 0;

  constructor(
    readonly alphabet: string,
    readonly k: number,
    readonly e: number,
    readonly h: number,
    seed: number,
  ) {
    const rng = mulberry32(seed);
    const V = (this.V = alphabet.length);
    const g = (n: number, sd: number) => Float64Array.from({ length: n }, () => sd * randn(rng));
    this.E = g(V * e, 1);
    this.W1 = g(h * k * e, 1 / Math.sqrt(k * e));
    this.b1 = new Float64Array(h);
    this.W2 = g(V * h, 1 / Math.sqrt(h));
    this.b2 = new Float64Array(V);
    this.params = [this.E, this.W1, this.b1, this.W2, this.b2];
    this.m = this.params.map((p) => new Float64Array(p.length));
    this.v = this.params.map((p) => new Float64Array(p.length));
    this.index = new Map(Array.from(alphabet, (c, i) => [c, i]));
  }

  get parameterCount(): number {
    return this.params.reduce((s, p) => s + p.length, 0);
  }

  /** Character ids of the last k characters, padded on the left with spaces. */
  private ids(context: string): number[] {
    const pad = this.index.get(' ') ?? 0;
    const tail = context.slice(-this.k);
    const ids = Array.from(tail, (c) => this.index.get(c) ?? pad);
    while (ids.length < this.k) ids.unshift(pad);
    return ids;
  }

  private forward(ids: number[]) {
    const { e, h, V } = this;
    const x = new Float64Array(this.k * e);
    ids.forEach((id, j) => {
      for (let d = 0; d < e; d++) x[j * e + d] = this.E[id * e + d];
    });
    const hid = new Float64Array(h);
    for (let i = 0; i < h; i++) {
      let s = this.b1[i];
      for (let j = 0; j < x.length; j++) s += this.W1[i * x.length + j] * x[j];
      hid[i] = Math.tanh(s);
    }
    const logits = new Float64Array(V);
    let mx = -Infinity;
    for (let c = 0; c < V; c++) {
      let s = this.b2[c];
      for (let i = 0; i < h; i++) s += this.W2[c * h + i] * hid[i];
      logits[c] = s;
      mx = Math.max(mx, s);
    }
    let z = 0;
    for (let c = 0; c < V; c++) z += (logits[c] = Math.exp(logits[c] - mx));
    for (let c = 0; c < V; c++) logits[c] /= z;
    return { x, hid, p: logits };
  }

  probs(context: string): Float64Array {
    return this.forward(this.ids(context)).p;
  }

  /** One Adam step on a random minibatch of positions in `text`; returns the batch loss in bits. */
  trainStep(text: string, batch: number, lr: number, rng: Rng): number {
    const { e, h, V } = this;
    const grads = this.params.map((p) => new Float64Array(p.length));
    const [gE, gW1, gb1, gW2, gb2] = grads;
    let loss = 0;
    const n = Math.max(1, batch);
    for (let s = 0; s < n; s++) {
      const pos = 1 + Math.floor(rng() * (text.length - 1));
      const target = this.index.get(text[pos]);
      if (target === undefined) continue;
      const ids = this.ids(text.slice(Math.max(0, pos - this.k), pos));
      const { x, hid, p } = this.forward(ids);
      loss -= Math.log2(Math.max(p[target], 1e-12));
      p[target] -= 1;
      const dh = new Float64Array(h);
      for (let c = 0; c < V; c++) {
        const d = p[c] / n;
        gb2[c] += d;
        for (let i = 0; i < h; i++) {
          gW2[c * h + i] += d * hid[i];
          dh[i] += d * this.W2[c * h + i];
        }
      }
      const L = x.length;
      for (let i = 0; i < h; i++) {
        const dz = dh[i] * (1 - hid[i] * hid[i]);
        if (dz === 0) continue;
        gb1[i] += dz;
        for (let j = 0; j < L; j++) {
          gW1[i * L + j] += dz * x[j];
          gE[ids[Math.floor(j / e)] * e + (j % e)] += dz * this.W1[i * L + j];
        }
      }
    }
    this.t++;
    const c1 = 1 - 0.9 ** this.t;
    const c2 = 1 - 0.999 ** this.t;
    this.params.forEach((p, k) => {
      const g = grads[k];
      const m = this.m[k];
      const v = this.v[k];
      for (let i = 0; i < p.length; i++) {
        m[i] = 0.9 * m[i] + 0.1 * g[i];
        v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i];
        p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8);
      }
    });
    this.steps++;
    return loss / n;
  }
}

export interface SamplingSettings {
  temperature: number;
  topK: number;
  topP: number;
}

/**
 * Reshape a distribution for sampling: divide log-probabilities by the temperature, keep the
 * topK most likely, then the smallest set whose probability reaches topP, and renormalise.
 * Temperature 0 means always take the most likely.
 */
export function reshape(p: ArrayLike<number>, s: SamplingSettings): Float64Array {
  const n = p.length;
  const out = new Float64Array(n);
  if (n === 0) return out;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => p[b] - p[a]);
  if (s.temperature <= 1e-6) {
    out[order[0]] = 1;
    return out;
  }
  let mx = -Infinity;
  const logits = Array.from(p, (v) => Math.log(Math.max(v, 1e-300)) / s.temperature);
  for (const l of logits) mx = Math.max(mx, l);
  let z = 0;
  for (let i = 0; i < n; i++) z += out[i] = Math.exp(logits[i] - mx);
  for (let i = 0; i < n; i++) out[i] /= z;
  const keep = new Set<number>();
  let mass = 0;
  for (const i of order.slice(0, Math.max(1, Math.floor(s.topK)))) {
    if (keep.size > 0 && mass >= s.topP - 1e-9) break;
    keep.add(i);
    mass += out[i];
  }
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (!keep.has(i)) out[i] = 0;
    total += out[i];
  }
  for (let i = 0; i < n; i++) out[i] /= total;
  return out;
}

export function entropyBits(p: ArrayLike<number>): number {
  let h = 0;
  for (let i = 0; i < p.length; i++) if (p[i] > 0) h -= p[i] * Math.log2(p[i]);
  return h;
}

export function sampleIndex(p: ArrayLike<number>, rng: Rng): number {
  let r = rng();
  for (let i = 0; i < p.length; i++) {
    r -= p[i];
    if (r < 0) return i;
  }
  for (let i = p.length - 1; i >= 0; i--) if (p[i] > 0) return i;
  return 0;
}

/** Continue a prompt by sampling `n` characters. */
export function generate(model: CharModel, prompt: string, n: number, s: SamplingSettings, rng: Rng, context = 12): string {
  let text = prompt;
  for (let i = 0; i < Math.min(n, 2000); i++) {
    const p = reshape(model.probs(text.slice(-context)), s);
    text += model.alphabet[sampleIndex(p, rng)];
  }
  return text.slice(prompt.length);
}
