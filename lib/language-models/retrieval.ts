/** A small search engine over short texts: letter-trigram vectors weighted by rarity, compared by cosine. */

/** The three-letter pieces of a text, with word ends marked, so "Ada" and "Adah" share pieces but are not equal. */
export function trigrams(text: string): string[] {
  const out: string[] = [];
  for (const w of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    const s = `_${w}_`;
    for (let i = 0; i + 3 <= s.length; i++) out.push(s.slice(i, i + 3));
  }
  return out;
}

export interface Hit {
  index: number;
  score: number;
}

export class SearchIndex {
  private readonly idf = new Map<string, number>();
  private readonly vectors: Map<string, number>[];

  constructor(readonly texts: readonly string[]) {
    const seenIn = new Map<string, number>();
    const all = texts.map(trigrams);
    for (const g of all) for (const t of new Set(g)) seenIn.set(t, (seenIn.get(t) ?? 0) + 1);
    // A piece found in every text says nothing about which one is wanted and weighs nothing.
    for (const [t, n] of seenIn) this.idf.set(t, Math.log(texts.length / n));
    this.vectors = all.map((g) => this.vector(g));
  }

  private vector(grams: readonly string[]): Map<string, number> {
    const v = new Map<string, number>();
    for (const t of grams) {
      const w = this.idf.get(t);
      if (w) v.set(t, (v.get(t) ?? 0) + w);
    }
    const length = Math.hypot(...v.values());
    if (length > 0) for (const [t, w] of v) v.set(t, w / length);
    return v;
  }

  /** The k texts most like the query, best first; texts that share nothing with it are left out. */
  search(query: string, k: number): Hit[] {
    const q = this.vector(trigrams(query));
    return this.vectors
      .map((v, index) => {
        let score = 0;
        for (const [t, w] of q) score += w * (v.get(t) ?? 0);
        return { index, score };
      })
      .filter((h) => h.score > 1e-9)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, k);
  }
}
