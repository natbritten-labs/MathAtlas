import { ALICE } from '@/lib/machine-learning/data/alice';
import { LETTERS, letterCounts, smoothed } from '@/lib/machine-learning/information';

/** Letter-and-space frequencies of the Alice text, computed once. */
let cached: { counts: number[]; p: number[] } | null = null;

export function aliceLetters() {
  if (!cached) {
    const counts = letterCounts(ALICE);
    cached = { counts, p: smoothed(counts, 0) };
  }
  return cached;
}

export const showLetter = (i: number) => (LETTERS[i] === ' ' ? '␣' : LETTERS[i]);
