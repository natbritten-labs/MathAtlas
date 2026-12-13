/**
 * Erdős–Szekeres (1935): any sequence of n² + 1 distinct numbers has a monotone subsequence of
 * length n + 1. Seidenberg's 1959 proof labels each term with the pair (longest increasing
 * subsequence ending there, longest decreasing subsequence ending there). Distinct terms get
 * distinct pairs, so if every label were at most n there would be at most n² pairs for n² + 1
 * terms: pigeonhole.
 */
import { seededRandom } from '@/lib/topology/plane-curves';

/** Longest sequence the demo labels; the O(length²) labelling is instant at this size. */
export const MAX_SEQUENCE = 50;

export interface Labels {
  /** inc[i]: length of the longest increasing subsequence ending at term i. */
  inc: number[];
  /** dec[i]: length of the longest decreasing subsequence ending at term i. */
  dec: number[];
  /** The term before i on one longest increasing (decreasing) subsequence ending at i, or −1. */
  incPrev: number[];
  decPrev: number[];
}

export function labels(seq: readonly number[]): Labels {
  const n = seq.length;
  const inc = new Array<number>(n).fill(1);
  const dec = new Array<number>(n).fill(1);
  const incPrev = new Array<number>(n).fill(-1);
  const decPrev = new Array<number>(n).fill(-1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (seq[j] < seq[i] && inc[j] + 1 > inc[i]) {
        inc[i] = inc[j] + 1;
        incPrev[i] = j;
      }
      if (seq[j] > seq[i] && dec[j] + 1 > dec[i]) {
        dec[i] = dec[j] + 1;
        decPrev[i] = j;
      }
    }
  }
  return { inc, dec, incPrev, decPrev };
}

/** The indices of the subsequence ending at `end`, following the `prev` links back. */
export function chain(prev: readonly number[], end: number): number[] {
  const out: number[] = [];
  for (let i = end; i >= 0; i = prev[i]) out.unshift(i);
  return out;
}

/** The size of the boxes: the largest n with n² + 1 ≤ length, so a run of n + 1 is guaranteed. */
export function guaranteedRun(length: number): number {
  if (length <= 1) return length <= 0 ? 0 : 1;
  let n = Math.floor(Math.sqrt(length - 1));
  while ((n + 1) * (n + 1) + 1 <= length) n++;
  while (n * n + 1 > length) n--;
  return n + 1;
}

export interface MonotoneRun {
  kind: 'increasing' | 'decreasing';
  indices: number[];
}

/** A longest monotone subsequence: whichever of the longest increasing and decreasing is longer. */
export function longestMonotone(seq: readonly number[]): MonotoneRun | null {
  if (seq.length === 0) return null;
  const { inc, dec, incPrev, decPrev } = labels(seq);
  let bi = 0;
  let bd = 0;
  for (let i = 1; i < seq.length; i++) {
    if (inc[i] > inc[bi]) bi = i;
    if (dec[i] > dec[bd]) bd = i;
  }
  return inc[bi] >= dec[bd] ? { kind: 'increasing', indices: chain(incPrev, bi) } : { kind: 'decreasing', indices: chain(decPrev, bd) };
}

/**
 * A sequence of n² distinct numbers with no monotone subsequence longer than n: n decreasing
 * blocks of n, each block above the last. It shows n² + 1 cannot be lowered.
 */
export function extremalSequence(n: number): number[] {
  const out: number[] = [];
  for (let b = 0; b < n; b++) for (let i = n; i >= 1; i--) out.push(b * n + i);
  return out;
}

/** A seeded shuffle of 1..length. */
export function randomSequence(length: number, seed: number): number[] {
  const rand = seededRandom(seed);
  const a = Array.from({ length }, (_, i) => i + 1);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
