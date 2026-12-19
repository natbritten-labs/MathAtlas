/**
 * Byte-pair encoding as a tokeniser (Gage, 1994, as a compression scheme; Sennrich, Haddow and
 * Birch, 2016, for translation; GPT-2 and most later language models use a byte-level version).
 * Start from single characters and repeatedly merge the most frequent adjacent pair into a new
 * token. Text is first split into words, each keeping its leading space, and merges never cross
 * a word boundary.
 */

export interface Merge {
  left: string;
  right: string;
  count: number;
}

/** Split into words that keep their leading space: "the cat" → ["the", " cat"]. */
export function preTokenize(text: string): string[] {
  return text.match(/\s*\S+|\s+$/g) ?? [];
}

/** Learn up to `merges` merges from the text. Ties go to the pair that sorts first. */
export function trainBpe(text: string, merges: number): Merge[] {
  const counts = new Map<string, number>();
  for (const w of preTokenize(text)) counts.set(w, (counts.get(w) ?? 0) + 1);
  let words = [...counts.entries()].map(([w, c]) => ({ parts: Array.from(w), c }));
  const out: Merge[] = [];
  for (let m = 0; m < Math.min(merges, 2000); m++) {
    const pairs = new Map<string, number>();
    for (const { parts, c } of words)
      for (let i = 0; i < parts.length - 1; i++) {
        const key = parts[i] + '\u0000' + parts[i + 1];
        pairs.set(key, (pairs.get(key) ?? 0) + c);
      }
    let best: string | null = null;
    let bestCount = 1;
    for (const [k, c] of pairs) if (c > bestCount || (c === bestCount && best !== null && k < best)) [best, bestCount] = [k, c];
    if (best === null) break;
    const [left, right] = best.split('\u0000');
    out.push({ left, right, count: bestCount });
    words = words.map(({ parts, c }) => ({ parts: applyMerge(parts, left, right), c }));
  }
  return out;
}

function applyMerge(parts: string[], left: string, right: string): string[] {
  const res: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i < parts.length - 1 && parts[i] === left && parts[i + 1] === right) {
      res.push(left + right);
      i++;
    } else res.push(parts[i]);
  }
  return res;
}

/** Tokenise text with learned merges, applied in the order they were learned. */
export function encodeBpe(text: string, merges: readonly Merge[]): string[] {
  return preTokenize(text).flatMap((w) => merges.reduce((parts, m) => applyMerge(parts, m.left, m.right), Array.from(w)));
}

/** Decoding is concatenation: tokenisation never loses a character. */
export const decodeBpe = (tokens: readonly string[]) => tokens.join('');

/** The vocabulary: every single character in the text plus one token per merge. */
export function bpeVocabulary(text: string, merges: readonly Merge[]): string[] {
  return [...[...new Set(Array.from(text))].sort(), ...merges.map((m) => m.left + m.right)];
}
