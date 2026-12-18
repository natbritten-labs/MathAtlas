/**
 * Attention and the transformer block (Vaswani et al., "Attention Is All You Need", 2017).
 * Attention is a soft dictionary lookup: a query is compared with every key, the scores go
 * through a softmax, and the output is the weighted average of the values.
 */

import { mulberry32, randn } from '@/lib/rl/random';

export type Mat = number[][];

export function softmaxRow(z: readonly number[]): number[] {
  const finite = z.filter(Number.isFinite);
  if (finite.length === 0) return z.map(() => 1 / Math.max(1, z.length));
  const m = Math.max(...finite);
  const e = z.map((v) => (Number.isFinite(v) ? Math.exp(v - m) : 0));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

export const matmul = (A: Mat, B: Mat): Mat => A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0)));

/**
 * Scaled dot-product attention: weights = softmax(Q Kᵀ / √d), output = weights · V. With
 * `causal`, position i may only look at positions j ≤ i (what a language model uses). `scale`
 * overrides 1/√d.
 */
export function attention(Q: Mat, K: Mat, V: Mat, causal = false, scale?: number): { weights: Mat; output: Mat } {
  const d = Q[0]?.length ?? 1;
  const s = scale ?? 1 / Math.sqrt(d);
  const weights = Q.map((q, i) => softmaxRow(K.map((k, j) => (causal && j > i ? -Infinity : s * q.reduce((a, v, t) => a + v * k[t], 0)))));
  return { weights, output: weights.map((w) => V[0].map((_, c) => w.reduce((a, wj, j) => a + wj * V[j][c], 0))) };
}

/** Sinusoidal position encodings: PE(p, 2i) = sin(p / 10000^(2i/d)), PE(p, 2i+1) = cos(…). */
export function sinusoidalPositions(n: number, d: number): Mat {
  return Array.from({ length: n }, (_, p) =>
    Array.from({ length: d }, (_, k) => {
      const i = Math.floor(k / 2);
      const angle = p / Math.pow(10000, (2 * i) / d);
      return k % 2 === 0 ? Math.sin(angle) : Math.cos(angle);
    }),
  );
}

/** Normalise a vector to mean 0 and variance 1 (layer normalisation without learned gain). */
export function layerNorm(x: readonly number[]): number[] {
  const m = x.reduce((a, b) => a + b, 0) / x.length;
  const v = x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length;
  return x.map((t) => (t - m) / Math.sqrt(v + 1e-5));
}

/** GELU, in the tanh approximation GPT-2 uses. */
export const gelu = (x: number) => 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3)));

/**
 * The hand-built attention head of the pronoun demo. Every word has a kind; the head's query and
 * key matrices are chosen (not learned) so a singular pronoun looks for singular nouns and a
 * plural pronoun for plural nouns. Features: [singular noun, plural noun, singular pronoun,
 * plural pronoun, verb, other].
 */
export type WordKind = 'sgNoun' | 'plNoun' | 'sgPron' | 'plPron' | 'verb' | 'other';
const KIND_INDEX: Record<WordKind, number> = { sgNoun: 0, plNoun: 1, sgPron: 2, plPron: 3, verb: 4, other: 5 };

export const LEXICON: Record<string, WordKind> = {
  cat: 'sgNoun',
  dog: 'sgNoun',
  fox: 'sgNoun',
  bird: 'sgNoun',
  farmer: 'sgNoun',
  child: 'sgNoun',
  river: 'sgNoun',
  bridge: 'sgNoun',
  mice: 'plNoun',
  birds: 'plNoun',
  hens: 'plNoun',
  children: 'plNoun',
  sheep: 'other',
  apples: 'plNoun',
  it: 'sgPron',
  she: 'sgPron',
  he: 'sgPron',
  they: 'plPron',
  chased: 'verb',
  watched: 'verb',
  fed: 'verb',
  crossed: 'verb',
  was: 'verb',
  were: 'verb',
  ran: 'verb',
  slept: 'verb',
};

export function wordKind(w: string): WordKind {
  return LEXICON[w.toLowerCase()] ?? 'other';
}

export function wordFeatures(w: string): number[] {
  const f = new Array(6).fill(0);
  f[KIND_INDEX[wordKind(w)]] = 1;
  return f;
}

/** W_Q and W_K (6 features → 2 dimensions) of the pronoun head; `strength` scales the queries. */
export function pronounHead(strength: number): { WQ: Mat; WK: Mat } {
  const WQ = Array.from({ length: 6 }, () => [0, 0]);
  const WK = Array.from({ length: 6 }, () => [0, 0]);
  WQ[KIND_INDEX.sgPron] = [strength, 0];
  WQ[KIND_INDEX.plPron] = [0, strength];
  WK[KIND_INDEX.sgNoun] = [1, 0];
  WK[KIND_INDEX.plNoun] = [0, 1];
  return { WQ, WK };
}

export interface BlockConfig {
  vocab: number;
  context: number;
  dModel: number;
  layers: number;
  /** Hidden width of each MLP as a multiple of dModel (4 in GPT-2). */
  mlpRatio: number;
}

/**
 * Parameters of a GPT-2-style decoder: token and position embeddings, then per layer two layer
 * norms (gain and bias), the query/key/value and output projections with biases, and the MLP,
 * plus a final layer norm. The output layer shares the token embedding matrix. The number of
 * heads does not change the count: heads split dModel between them.
 */
export function transformerParameters(c: BlockConfig): { embeddings: number; attention: number; mlp: number; norms: number; total: number } {
  const d = c.dModel;
  const h = c.mlpRatio * d;
  const embeddings = c.vocab * d + c.context * d;
  const attention = c.layers * (3 * d * d + 3 * d + d * d + d);
  const mlp = c.layers * (d * h + h + h * d + d);
  const norms = c.layers * 4 * d + 2 * d;
  return { embeddings, attention, mlp, norms, total: embeddings + attention + mlp + norms };
}

export const GPT2_SMALL: BlockConfig = { vocab: 50257, context: 1024, dModel: 768, layers: 12, mlpRatio: 4 };

export interface BlockTrace {
  input: Mat;
  weights: Mat[]; // one attention map per head
  afterAttention: Mat;
  afterMlp: Mat;
}

/**
 * One pre-norm transformer block with random weights (seeded), run on the given input vectors:
 * x + Attention(LN(x)), then x + MLP(LN(x)). Causal attention, `heads` heads splitting dModel.
 */
export function transformerBlock(x: Mat, heads: number, seed: number): BlockTrace {
  const n = x.length;
  const d = x[0]?.length ?? 0;
  const rng = mulberry32(seed);
  const rand = (r: number, c: number, sd: number) => Array.from({ length: r }, () => Array.from({ length: c }, () => sd * randn(rng)));
  const hd = Math.max(1, Math.floor(d / heads));
  const WQ = rand(d, d, 1 / Math.sqrt(d));
  const WK = rand(d, d, 1 / Math.sqrt(d));
  const WV = rand(d, d, 1 / Math.sqrt(d));
  const WO = rand(d, d, 1 / Math.sqrt(d));
  const W1 = rand(d, 4 * d, 1 / Math.sqrt(d));
  const W2 = rand(4 * d, d, 1 / Math.sqrt(4 * d));
  const ln = x.map(layerNorm);
  const Q = matmul(ln, WQ);
  const K = matmul(ln, WK);
  const V = matmul(ln, WV);
  const concat: Mat = Array.from({ length: n }, () => []);
  const weights: Mat[] = [];
  for (let hIdx = 0; hIdx < heads; hIdx++) {
    const cols = (M: Mat) => M.map((r) => r.slice(hIdx * hd, (hIdx + 1) * hd));
    const a = attention(cols(Q), cols(K), cols(V), true);
    weights.push(a.weights);
    a.output.forEach((r, i) => concat[i].push(...r));
  }
  const attnOut = matmul(
    concat.map((r) => (r.length < d ? [...r, ...new Array(d - r.length).fill(0)] : r)),
    WO,
  );
  const afterAttention = x.map((r, i) => r.map((v, c) => v + attnOut[i][c]));
  const hidden = matmul(afterAttention.map(layerNorm), W1).map((r) => r.map(gelu));
  const mlpOut = matmul(hidden, W2);
  const afterMlp = afterAttention.map((r, i) => r.map((v, c) => v + mlpOut[i][c]));
  return { input: x, weights, afterAttention, afterMlp };
}
