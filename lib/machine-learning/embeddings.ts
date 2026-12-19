/**
 * Word embeddings learned from text. Skip-gram with negative sampling (Mikolov, Sutskever, Chen,
 * Corrado and Dean, 2013) trains a vector for every word so that words appearing in similar
 * contexts get similar vectors. Levy and Goldberg (2014) showed it implicitly factorises a
 * shifted matrix of pointwise mutual information, so the PPMI + eigendecomposition route here is
 * an independent check on the same idea.
 */

import { mulberry32, type Rng } from '@/lib/rl/random';
import { symmetricEigen } from './linalg';

export function tokenizeWords(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
}

export interface Vocab {
  words: string[];
  index: Map<string, number>;
  counts: number[];
}

/** Words seen at least minCount times, most frequent first (capped at maxSize). */
export function buildVocab(tokens: readonly string[], minCount = 1, maxSize = 400): Vocab {
  const c = new Map<string, number>();
  for (const t of tokens) c.set(t, (c.get(t) ?? 0) + 1);
  const words = [...c.entries()]
    .filter(([, n]) => n >= minCount)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, maxSize)
    .map(([w]) => w);
  return { words, index: new Map(words.map((w, i) => [w, i])), counts: words.map((w) => c.get(w)!) };
}

/** Token ids with out-of-vocabulary words dropped. */
export function encodeTokens(tokens: readonly string[], vocab: Vocab): number[] {
  return tokens.flatMap((t) => (vocab.index.has(t) ? [vocab.index.get(t)!] : []));
}

/**
 * Words with built-in structure for the constructed corpus: each person is male or female, royal
 * or common, adult or young. The sentences below give each property its own context words, so
 * any structure the vectors find was put there on purpose.
 */
const PEOPLE: { w: string; female: boolean; royal: boolean; young: boolean }[] = [
  { w: 'king', female: false, royal: true, young: false },
  { w: 'queen', female: true, royal: true, young: false },
  { w: 'prince', female: false, royal: true, young: true },
  { w: 'princess', female: true, royal: true, young: true },
  { w: 'man', female: false, royal: false, young: false },
  { w: 'woman', female: true, royal: false, young: false },
  { w: 'boy', female: false, royal: false, young: true },
  { w: 'girl', female: true, royal: false, young: true },
];
const ANIMALS = ['cat', 'dog', 'horse', 'cow'];
const FOODS = ['bread', 'apples', 'cheese', 'fish'];

/** A constructed corpus of `n` short sentences, from a seed. */
export function toyCorpus(n: number, seed: number): string {
  const rng = mulberry32(seed);
  const pick = <T>(a: readonly T[]) => a[Math.floor(rng() * a.length)];
  const lines: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = rng();
    if (r < 0.78) {
      const p = pick(PEOPLE);
      const pron = p.female ? 'she' : 'he';
      const pos = p.female ? 'her' : 'his';
      const options = [
        `the ${p.w} said ${pron} was tired`,
        `the ${p.w} lost ${pos} hat`,
        p.royal ? `the ${p.w} wears a crown` : `the ${p.w} works on the farm`,
        p.royal ? `the ${p.w} lives in the palace` : `the ${p.w} lives in the village`,
        p.young ? `the ${p.w} plays in the garden` : `the ${p.w} reads the news`,
        p.young ? `the ${p.w} goes to school` : `the ${p.w} drives the cart`,
      ];
      lines.push(pick(options));
    } else {
      const a = pick(ANIMALS);
      lines.push(pick([`the ${a} eats ${pick(FOODS)}`, `the ${a} sleeps in the barn`, `the hungry ${a} wants ${pick(FOODS)}`, `we bought ${pick(FOODS)} at the market`]));
    }
  }
  return lines.join('. ') + '.';
}

/** Skip-gram with negative sampling, trained a few hundred pairs at a time. */
export class SkipGram {
  readonly input: Float64Array[];
  readonly output: Float64Array[];
  private readonly rng: Rng;
  private readonly noiseTable: Int32Array;
  pairsSeen = 0;
  private pos = 0;
  private recentLoss = 0;

  constructor(
    private readonly ids: readonly number[],
    readonly V: number,
    readonly dim: number,
    readonly window: number,
    readonly negatives: number,
    seed: number,
    counts: readonly number[],
  ) {
    this.rng = mulberry32(seed);
    this.input = Array.from({ length: V }, () => Float64Array.from({ length: dim }, () => (this.rng() - 0.5) / dim));
    this.output = Array.from({ length: V }, () => new Float64Array(dim));
    // Negative samples drawn in proportion to count^(3/4), as in word2vec.
    const weights = counts.map((c) => Math.pow(c, 0.75));
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    const table: number[] = [];
    weights.forEach((wt, i) => {
      for (let k = 0; k < Math.max(1, Math.round((wt / total) * 2000)); k++) table.push(i);
    });
    this.noiseTable = Int32Array.from(table);
  }

  /** Train on the next `n` centre words; returns the mean loss per pair over this chunk. */
  train(n: number, lr: number): number {
    let loss = 0;
    let pairs = 0;
    if (this.ids.length < 2) return 0;
    for (let s = 0; s < n; s++) {
      const centre = this.ids[this.pos];
      const lo = Math.max(0, this.pos - this.window);
      const hi = Math.min(this.ids.length - 1, this.pos + this.window);
      for (let c = lo; c <= hi; c++) {
        if (c === this.pos) continue;
        loss += this.update(centre, this.ids[c], lr);
        pairs++;
      }
      this.pos = (this.pos + 1) % this.ids.length;
    }
    this.pairsSeen += pairs;
    const mean = pairs ? loss / pairs : 0;
    this.recentLoss = this.recentLoss === 0 ? mean : 0.9 * this.recentLoss + 0.1 * mean;
    return mean;
  }

  get loss() {
    return this.recentLoss;
  }

  private update(centre: number, context: number, lr: number): number {
    const v = this.input[centre];
    const grad = new Float64Array(this.dim);
    let loss = 0;
    for (let k = 0; k <= this.negatives; k++) {
      const target = k === 0 ? context : this.noiseTable[Math.floor(this.rng() * this.noiseTable.length)];
      if (k > 0 && target === context) continue;
      const label = k === 0 ? 1 : 0;
      const u = this.output[target];
      let z = 0;
      for (let d = 0; d < this.dim; d++) z += v[d] * u[d];
      const s = 1 / (1 + Math.exp(-z));
      loss -= label ? Math.log(Math.max(s, 1e-12)) : Math.log(Math.max(1 - s, 1e-12));
      const g = lr * (label - s);
      for (let d = 0; d < this.dim; d++) {
        grad[d] += g * u[d];
        u[d] += g * v[d];
      }
    }
    for (let d = 0; d < this.dim; d++) v[d] += grad[d];
    return loss;
  }
}

/** Co-occurrence counts: C[w][c] = how often c appears within `window` words of w. */
export function cooccurrence(ids: readonly number[], V: number, window: number): number[][] {
  const C = Array.from({ length: V }, () => new Array(V).fill(0));
  for (let i = 0; i < ids.length; i++)
    for (let j = Math.max(0, i - window); j <= Math.min(ids.length - 1, i + window); j++) if (j !== i) C[ids[i]][ids[j]]++;
  return C;
}

/** Positive pointwise mutual information, PPMI(w, c) = max(0, log P(w, c) / (P(w) P(c))). */
export function ppmi(C: readonly (readonly number[])[]): number[][] {
  const row = C.map((r) => r.reduce((a, b) => a + b, 0));
  const total = row.reduce((a, b) => a + b, 0) || 1;
  return C.map((r, i) => r.map((c, j) => (c > 0 && row[i] > 0 && row[j] > 0 ? Math.max(0, Math.log((c * total) / (row[i] * row[j]))) : 0)));
}

/**
 * Embeddings from the PPMI matrix of the co-occurrence counts: its top `dim` eigenvectors (by
 * |eigenvalue|), scaled by √|eigenvalue|.
 */
export function ppmiEmbeddings(ids: readonly number[], V: number, window: number, dim: number): number[][] {
  const M = ppmi(cooccurrence(ids, V, window));
  const { values, vectors } = symmetricEigen(M);
  const order = values.map((v, i) => i).sort((a, b) => Math.abs(values[b]) - Math.abs(values[a])).slice(0, dim);
  return Array.from({ length: V }, (_, w) => order.map((k) => vectors[k][w] * Math.sqrt(Math.abs(values[k]))));
}

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < a.length; i++) {
    ab += a[i] * b[i];
    aa += a[i] * a[i];
    bb += b[i] * b[i];
  }
  return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0;
}

/** The k words most similar to the query vector, by cosine, skipping `exclude`. */
export function nearestWords(vecs: readonly ArrayLike<number>[], query: ArrayLike<number>, k: number, exclude: readonly number[] = []): { id: number; sim: number }[] {
  return vecs
    .map((v, id) => ({ id, sim: cosine(v, query) }))
    .filter((r) => !exclude.includes(r.id))
    .sort((a, b) => b.sim - a.sim)
    .slice(0, k);
}

/**
 * The analogy "a is to b as c is to ?", answered by the word nearest b − a + c (3CosAdd). The
 * usual benchmark code forbids the answer from being a, b or c; with excludeInputs false, the
 * honest nearest word is shown, which is often c or b itself (Nissim, van Noord and van der Goot,
 * Computational Linguistics, 2020).
 */
export function analogy(vecs: readonly ArrayLike<number>[], a: number, b: number, c: number, excludeInputs: boolean, k = 5): { id: number; sim: number }[] {
  const dim = vecs[0]?.length ?? 0;
  const unit = (v: ArrayLike<number>) => {
    let n = 0;
    for (let i = 0; i < v.length; i++) n += v[i] * v[i];
    n = Math.sqrt(n) || 1;
    return Array.from(v, (x) => x / n);
  };
  const [ua, ub, uc] = [unit(vecs[a]), unit(vecs[b]), unit(vecs[c])];
  const q = Array.from({ length: dim }, (_, i) => ub[i] - ua[i] + uc[i]);
  return nearestWords(vecs, q, k, excludeInputs ? [a, b, c] : []);
}
