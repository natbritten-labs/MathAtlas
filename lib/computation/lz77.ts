/**
 * LZ77 compression (Ziv and Lempel, "A universal algorithm for sequential data compression", IEEE
 * Transactions on Information Theory, 1977): replace each stretch that already occurred by a
 * pointer (how far back, how long). The compressed size is an upper bound on how much information
 * a string holds, which makes it a computable stand-in for Kolmogorov complexity: K(x) is at most
 * the length of the compressed text plus the fixed length of the decompressor.
 *
 * Tokens are either a literal character or a back-reference (distance, length). Overlapping
 * references are allowed, so "aaaa…" compresses to one literal and one long reference.
 */

export type LzToken = { kind: 'literal'; char: string } | { kind: 'ref'; distance: number; length: number };

export interface LzOptions {
  /** How far back to look. */
  window?: number;
  /** Shortest reference worth using. */
  minMatch?: number;
  /** Longest reference. */
  maxMatch?: number;
}

/** Compress greedily: at each position take the longest match in the window. */
export function lzCompress(text: string, { window = 4096, minMatch = 3, maxMatch = 258 }: LzOptions = {}): LzToken[] {
  const tokens: LzToken[] = [];
  // Index positions by their next three characters for speed.
  const heads = new Map<string, number[]>();
  const keyAt = (i: number) => text.slice(i, i + minMatch);
  const remember = (i: number) => {
    if (i + minMatch > text.length) return;
    const k = keyAt(i);
    const list = heads.get(k);
    if (list) {
      list.push(i);
      if (list.length > 64) list.shift();
    } else heads.set(k, [i]);
  };
  let i = 0;
  while (i < text.length) {
    let bestLen = 0;
    let bestDist = 0;
    const candidates = i + minMatch <= text.length ? heads.get(keyAt(i)) : undefined;
    if (candidates) {
      for (let c = candidates.length - 1; c >= 0; c--) {
        const j = candidates[c];
        if (i - j > window) continue;
        let len = 0;
        while (len < maxMatch && i + len < text.length && text[j + len] === text[i + len]) len++;
        if (len > bestLen) {
          bestLen = len;
          bestDist = i - j;
          if (len === maxMatch) break;
        }
      }
    }
    if (bestLen >= minMatch) {
      tokens.push({ kind: 'ref', distance: bestDist, length: bestLen });
      for (let k = 0; k < bestLen; k++) remember(i + k);
      i += bestLen;
    } else {
      tokens.push({ kind: 'literal', char: text[i] });
      remember(i);
      i++;
    }
  }
  return tokens;
}

/** Undo lzCompress. */
export function lzDecompress(tokens: readonly LzToken[]): string {
  const out: string[] = [];
  for (const t of tokens) {
    if (t.kind === 'literal') out.push(t.char);
    else {
      const start = out.length - t.distance;
      if (start < 0 || t.distance <= 0) throw new Error('reference before the start');
      for (let k = 0; k < t.length; k++) out.push(out[start + k]);
    }
  }
  return out.join('');
}

/**
 * Size of the token stream in bits under a simple fixed code: a flag bit, then 8 bits for a
 * literal (or `literalBits`), or enough bits for the window distance and the length.
 */
export function lzBits(tokens: readonly LzToken[], { window = 4096, maxMatch = 258, literalBits = 8 }: LzOptions & { literalBits?: number } = {}): number {
  const distBits = Math.ceil(Math.log2(window + 1));
  const lenBits = Math.ceil(Math.log2(maxMatch + 1));
  return tokens.reduce((sum, t) => sum + 1 + (t.kind === 'literal' ? literalBits : distBits + lenBits), 0);
}

/** A compact text form of the tokens: literals as themselves, references as ⟨distance,length⟩. */
export function lzToString(tokens: readonly LzToken[]): string {
  return tokens.map((t) => (t.kind === 'literal' ? t.char : `⟨${t.distance},${t.length}⟩`)).join('');
}
