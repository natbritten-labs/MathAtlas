import { Tokenizer, characterVocabulary, normalize } from '@/lib/language-models/tokenizer';

export const CHARS = new Tokenizer(characterVocabulary());

/** Training and held-out character streams from a text: the last tenth is held out. */
export function splitText(text: string, limit = 200_000): { train: number[]; valid: number[] } {
  const ids = CHARS.encode(normalize(text).slice(0, limit));
  const cut = Math.floor(ids.length * 0.9);
  return { train: ids.slice(0, cut), valid: ids.slice(cut) };
}

/**
 * Bits per character of two counting models scored on the held-out part: letter frequencies alone, and the next
 * letter given the one before (both with add-one smoothing). Lines a learning model must get below.
 */
export function countingBaselines(train: readonly number[], valid: readonly number[], V: number): { unigram: number; bigram: number } {
  const one = new Float64Array(V).fill(1);
  const two = new Float64Array(V * V).fill(1);
  const rowSum = new Float64Array(V).fill(V);
  for (let i = 0; i < train.length; i++) {
    one[train[i]]++;
    if (i) {
      two[train[i - 1] * V + train[i]]++;
      rowSum[train[i - 1]]++;
    }
  }
  const total = train.length + V;
  let u = 0;
  let b = 0;
  for (let i = 1; i < valid.length; i++) {
    u -= Math.log2(one[valid[i]] / total);
    b -= Math.log2(two[valid[i - 1] * V + valid[i]] / rowSum[valid[i - 1]]);
  }
  const n = Math.max(1, valid.length - 1);
  return { unigram: u / n, bigram: b / n };
}
