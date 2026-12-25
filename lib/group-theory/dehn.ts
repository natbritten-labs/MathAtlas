/**
 * Max Dehn's algorithm (1911) for the group of the two-holed surface, with the single rule
 * a b a⁻¹ b⁻¹ c d c⁻¹ d⁻¹ = e. A word that equals the identity must contain more than half of the
 * rule, read forwards or backwards from any starting point. Replace that piece by the inverse of the
 * rest, which is shorter, and go on. If the word shrinks to nothing it was the identity; if it gets
 * stuck before that, it was not.
 */
import { invertWord, reduceWord, type Letters } from './enumerate';
import { SURFACE_RULE } from './growing';

const turns = (w: Letters): number[][] => w.map((_, i) => [...w.slice(i), ...w.slice(0, i)]);
const RINGS = [...turns(SURFACE_RULE), ...turns(invertWord(SURFACE_RULE))];

export interface Swap {
  at: number;
  /** The piece found, longer than half the rule, and what replaces it. */
  found: number[];
  by: number[];
  word: number[];
}
/** Shorten a freely reduced word once, or return null if no piece longer than half the rule is in it. */
export function shorten(word: Letters): Swap | null {
  for (let size = SURFACE_RULE.length; size > SURFACE_RULE.length / 2; size--) for (let at = 0; at + size <= word.length; at++) for (const ring of RINGS) {
    if (!ring.slice(0, size).every((x, i) => x === word[at + i])) continue;
    const by = invertWord(ring.slice(size));
    return { at, found: ring.slice(0, size), by, word: reduceWord([...word.slice(0, at), ...by, ...word.slice(at + size)]) };
  }
  return null;
}
export function dehn(word: Letters): { start: number[]; swaps: Swap[]; trivial: boolean } {
  const start = reduceWord(word);
  const swaps: Swap[] = [];
  for (let w: number[] = start; ;) {
    const s = shorten(w);
    if (!s) return { start, swaps, trivial: w.length === 0 };
    swaps.push(s);
    w = s.word;
  }
}
