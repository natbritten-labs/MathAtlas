/**
 * Measuring attention patterns. `attention` holds every head's T × T weights, layer by layer: index
 * ((layer × heads + head) × T + query) × T + key.
 */

export type HeadPattern = 'previous' | 'first' | 'self' | 'broad' | 'other';

export interface HeadSummary {
  /** Mean weight on the token just before, over positions that have one. */
  previous: number;
  /** Mean weight on the first token. */
  first: number;
  /** Mean weight on the token itself. */
  self: number;
  /** Mean entropy of each row as a fraction of the most it could be (log of the tokens visible). */
  spread: number;
  kind: HeadPattern;
}

/** Summarise each head; positions 0 and 1 are skipped, since there the first, previous and own token coincide. */
export function headPatterns(attention: ArrayLike<number>, layers: number, heads: number, T: number): HeadSummary[] {
  const out: HeadSummary[] = [];
  for (let l = 0; l < layers; l++)
    for (let h = 0; h < heads; h++) {
      const base = (l * heads + h) * T * T;
      let prev = 0;
      let first = 0;
      let self = 0;
      let spread = 0;
      let n = 0;
      for (let t = 2; t < T; t++) {
        const r = base + t * T;
        prev += attention[r + t - 1];
        first += attention[r];
        self += attention[r + t];
        let e = 0;
        for (let s = 0; s <= t; s++) {
          const p = attention[r + s];
          if (p > 0) e -= p * Math.log(p);
        }
        spread += e / Math.log(t + 1);
        n++;
      }
      const m = (x: number) => (n ? x / n : 0);
      const s: HeadSummary = { previous: m(prev), first: m(first), self: m(self), spread: m(spread), kind: 'other' };
      const best = Math.max(s.previous, s.first, s.self);
      s.kind = best >= 0.4 ? (best === s.previous ? 'previous' : best === s.first ? 'first' : 'self') : s.spread > 0.6 ? 'broad' : 'other';
      out.push(s);
    }
  return out;
}

/** Pearson correlation of two equal-length lists (0 if either is constant). */
export function correlation(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i] / n;
    mb += b[i] / n;
  }
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < n; i++) {
    ab += (a[i] - ma) * (b[i] - mb);
    aa += (a[i] - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

/** Spearman rank correlation: the correlation of the ranks (ties share the mean rank). */
export function rankCorrelation(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const rank = (x: ArrayLike<number>) => {
    const idx = Array.from({ length: x.length }, (_, i) => i).sort((i, j) => x[i] - x[j]);
    const r = new Float64Array(x.length);
    for (let i = 0; i < idx.length; ) {
      let j = i;
      while (j + 1 < idx.length && x[idx[j + 1]] === x[idx[i]]) j++;
      for (let k = i; k <= j; k++) r[idx[k]] = (i + j) / 2;
      i = j + 1;
    }
    return r;
  };
  return correlation(rank(a), rank(b));
}
