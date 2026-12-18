/**
 * A skip list (Pugh, 1990): a sorted linked list with express lanes. Each key is promoted to the
 * next level up with probability p by a coin flip, so about n·pᵏ keys reach level k, and a search
 * that runs right along a lane and drops down when it would overshoot takes O(log n) steps on
 * average. Coin flips come from a seeded generator, so a list can be rebuilt exactly.
 */
import { seededRng, type Rng } from '@/lib/algorithms/core/random';

const MAX_LEVEL = 24;

export interface SkipList {
  /** Sorted keys. */
  keys: number[];
  /** levels[i] is the number of lanes key i appears in (at least 1). */
  levels: number[];
  p: number;
  rng: Rng;
}

export function createSkipList(p = 0.5, seed = 1): SkipList {
  return { keys: [], levels: [], p: Math.min(0.9, Math.max(0.05, p)), rng: seededRng(seed) };
}

function coinLevel(list: SkipList): number {
  let l = 1;
  while (l < MAX_LEVEL && list.rng() < list.p) l++;
  return l;
}

export function topLevel(list: SkipList): number {
  return list.levels.reduce((m, l) => Math.max(m, l), 0);
}

export interface SkipSearchStep {
  level: number;
  /** Index of the key the search stands on (−1 for the head). */
  at: number;
  /** Index of the key it looked at next on this level, or null for the end of the lane. */
  peek: number | null;
  move: 'right' | 'down' | 'found';
}

/**
 * Search for `key`, recording each look: at every level, move right while the next key on this
 * lane is smaller than the target, then drop down. Each peek at a next key is one comparison.
 */
export function skipSearch(list: SkipList, key: number): { found: boolean; index: number; steps: SkipSearchStep[]; comparisons: number } {
  const steps: SkipSearchStep[] = [];
  let at = -1;
  let comparisons = 0;
  for (let level = topLevel(list); level >= 1; level--) {
    for (;;) {
      let next = -1;
      for (let j = at + 1; j < list.keys.length; j++) {
        if (list.levels[j] >= level) {
          next = j;
          break;
        }
      }
      if (next < 0) {
        steps.push({ level, at, peek: null, move: 'down' });
        break;
      }
      comparisons++;
      if (list.keys[next] < key) {
        steps.push({ level, at, peek: next, move: 'right' });
        at = next;
      } else if (list.keys[next] === key) {
        steps.push({ level, at, peek: next, move: 'found' });
        return { found: true, index: next, steps, comparisons };
      } else {
        steps.push({ level, at, peek: next, move: 'down' });
        break;
      }
    }
  }
  return { found: false, index: at + 1, steps, comparisons };
}

/** Insert a key with a fresh coin-flipped height. Returns its height, or 0 if it was already there. */
export function skipInsert(list: SkipList, key: number): number {
  const r = skipSearch(list, key);
  if (r.found) return 0;
  const level = coinLevel(list);
  list.keys.splice(r.index, 0, key);
  list.levels.splice(r.index, 0, level);
  return level;
}

export function skipDelete(list: SkipList, key: number): boolean {
  const r = skipSearch(list, key);
  if (!r.found) return false;
  list.keys.splice(r.index, 1);
  list.levels.splice(r.index, 1);
  return true;
}

/** Expected comparisons for a search in a skip list of n keys: about log_{1/p}(n)/p (Pugh's bound). */
export function skipExpectedSearch(n: number, p: number): number {
  if (n <= 1) return 1;
  return Math.log(n) / Math.log(1 / p) / p;
}
