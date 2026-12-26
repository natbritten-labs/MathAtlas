/**
 * Turning a model's next-token distribution into a choice: temperature, top-k and top-p (nucleus) sampling
 * (Holtzman, Buys, Du, Forbes and Choi, 2019), greedy decoding, and the measures the demos report.
 */

export interface Decoding {
  /** 0 means greedy: always the most likely token. */
  temperature: number;
  /** Keep only the k most likely tokens; 0 keeps all. */
  topK?: number;
  /** Keep the smallest set of most likely tokens whose probabilities add up to at least p; 1 keeps all. */
  topP?: number;
}

/** The distribution actually sampled from, after temperature, top-k and top-p. Greedy puts all weight on the top token. */
export function reshape(logits: ArrayLike<number>, s: Decoding): Float64Array {
  const n = logits.length;
  const out = new Float64Array(n);
  if (n === 0) return out;
  let best = 0;
  for (let i = 1; i < n; i++) if (logits[i] > logits[best]) best = i;
  if (!(s.temperature > 0)) {
    out[best] = 1;
    return out;
  }
  const t = Math.max(s.temperature, 1e-3);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += out[i] = Math.exp((logits[i] - logits[best]) / t);
  for (let i = 0; i < n; i++) out[i] /= sum;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => out[b] - out[a] || a - b);
  let keep = n;
  if (s.topK && s.topK > 0) keep = Math.min(keep, Math.floor(s.topK));
  if (s.topP !== undefined && s.topP < 1) {
    let c = 0;
    let k = 0;
    while (k < n && c < s.topP) c += out[order[k++]];
    keep = Math.min(keep, Math.max(1, k));
  }
  if (keep < n) {
    for (let r = keep; r < n; r++) out[order[r]] = 0;
    let z = 0;
    for (let i = 0; i < n; i++) z += out[i];
    for (let i = 0; i < n; i++) out[i] /= z;
  }
  return out;
}

/** An index drawn from a distribution (which must add up to about 1). */
export function sample(p: ArrayLike<number>, rand: () => number): number {
  let u = rand();
  let last = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] <= 0) continue;
    last = i;
    u -= p[i];
    if (u < 0) return i;
  }
  return last;
}

/** The k most likely indices, most likely first. */
export function topIndices(p: ArrayLike<number>, k: number): number[] {
  const best: number[] = [];
  for (let i = 0; i < p.length; i++) {
    if (best.length < k || p[i] > p[best[best.length - 1]]) {
      let at = best.length;
      while (at > 0 && p[best[at - 1]] < p[i]) at--;
      best.splice(at, 0, i);
      if (best.length > k) best.pop();
    }
  }
  return best;
}

/** Entropy in bits. */
export function entropyBits(p: ArrayLike<number>): number {
  let h = 0;
  for (let i = 0; i < p.length; i++) if (p[i] > 0) h -= p[i] * Math.log2(p[i]);
  return h;
}

/** Log-probabilities (natural log) from logits, computed stably. */
export function logSoftmax(logits: ArrayLike<number>): Float64Array {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) max = Math.max(max, logits[i]);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) sum += Math.exp(logits[i] - max);
  const z = max + Math.log(sum);
  return Float64Array.from(logits, (v) => v - z);
}

/** Kullback–Leibler divergence D(p ‖ q) in bits. Infinite when q misses something p allows. */
export function klBits(p: ArrayLike<number>, q: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] <= 0) continue;
    if (q[i] <= 0) return Infinity;
    s += p[i] * Math.log2(p[i] / q[i]);
  }
  return s;
}
