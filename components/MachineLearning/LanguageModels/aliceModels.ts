import { ALICE } from '@/lib/machine-learning/data/alice';
import { NGramModel, alphabetOf, bitsPerChar } from '@/lib/machine-learning/charlm';

/** Alice split 90/10 into training and test text, and n-gram models of orders 1–8, built once. */
export const ALPHABET = alphabetOf(ALICE);
const split = Math.floor(ALICE.length * 0.9);
export const TRAIN_TEXT = ALICE.slice(0, split);
export const TEST_TEXT = ALICE.slice(split);
export const MAX_ORDER = 8;

let cached: { models: NGramModel[]; train: number[]; test: number[] } | null = null;

export function ngrams() {
  if (!cached) {
    const models = Array.from({ length: MAX_ORDER }, (_, i) => new NGramModel(TRAIN_TEXT, i + 1, ALPHABET));
    cached = {
      models,
      train: models.map((m) => bitsPerChar(m, TRAIN_TEXT.slice(0, 2000), MAX_ORDER, 2000)),
      test: models.map((m) => bitsPerChar(m, TEST_TEXT, MAX_ORDER, 2000)),
    };
  }
  return cached;
}
