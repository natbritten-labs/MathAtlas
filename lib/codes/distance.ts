import { popcount } from './linear';

/** Packing words so that every two differ in at least d places. */

/**
 * A(n, d): the largest number of binary words of length n with every two at least d apart, for the small
 * cases the demo offers. Published values; see A. E. Brouwer's tables, https://www.win.tue.nl/~aeb/codes/binary-1.html.
 * The tests confirm that the greedy search never beats them.
 */
const LARGEST: Record<number, Record<number, number>> = {
  4: { 2: 8, 3: 2, 4: 2 },
  5: { 2: 16, 3: 4, 4: 2 },
  6: { 2: 32, 3: 8, 4: 4 },
  7: { 2: 64, 3: 16, 4: 8 },
  8: { 2: 128, 3: 20, 4: 16 },
};
export const largestCode = (n: number, d: number): number => LARGEST[n][d];

/** Go through all words in numerical order, keeping each that is far enough from those kept so far. */
export function greedyCode(n: number, d: number, start: readonly number[] = []): number[] {
  const kept = [...start];
  for (let w = 0; w < 1 << n; w++) if (kept.every((k) => popcount(k ^ w) >= d)) kept.push(w);
  return kept;
}

/** Smallest distance between two different words, or null with fewer than two. */
export function smallestDistance(words: readonly number[]): number | null {
  let best: number | null = null;
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
    const d = popcount(words[i] ^ words[j]);
    if (best === null || d < best) best = d;
  }
  return best;
}

/** Number of words within distance t of a given word: 1 + n + C(n,2) + … + C(n,t). */
export function ballSize(n: number, t: number): bigint {
  let c = BigInt(1);
  let sum = BigInt(1);
  for (let i = 1; i <= t; i++) {
    c = (c * BigInt(n - i + 1)) / BigInt(i);
    sum += c;
  }
  return sum;
}

/** The Hamming bound: no code correcting t errors has more than this many words. */
export const hammingBound = (n: number, t: number): number => Number((BigInt(1) << BigInt(n)) / ballSize(n, t));

export type PerfectKind = 'no' | 'repetition' | 'Hamming' | 'Golay' | 'numbers only' | 'one word';

/** Whether spheres of radius t could tile the space of n-bit words exactly, and which code does it. */
export function perfectKind(n: number, t: number): PerfectKind {
  if (t >= n) return 'one word';
  const v = ballSize(n, t);
  if ((v & (v - BigInt(1))) !== BigInt(0)) return 'no';
  if (n === 2 * t + 1) return 'repetition';
  if (t === 1) return 'Hamming';
  if (n === 23 && t === 3) return 'Golay';
  return 'numbers only';
}
