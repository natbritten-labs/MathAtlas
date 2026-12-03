/**
 * Longest increasing subsequences of a random permutation.
 *
 * Shuffle the numbers 1 to n and ask how long an increasing run you can pick
 * out, taking terms in order but not necessarily adjacent. The answer
 * concentrates near 2*sqrt(n), and — this is the surprise — the fluctuation
 * around it, once divided by n^(1/6), follows the same Tracy–Widom law as the
 * largest eigenvalue of a random Hermitian matrix. There is no matrix anywhere
 * in the setup.
 *
 * Both the 2*sqrt(n) centring and the n^(1/6) scale are measured in
 * `__tests__/random-matrix/everywhere.test.ts` rather than assumed.
 */

type Random = () => number;

/** A uniformly random permutation of 0..n-1, by Fisher–Yates. */
export function randomPermutation(n: number, random: Random): number[] {
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  return p;
}

/**
 * The length of a longest increasing subsequence, by patience sorting.
 *
 * Deal the sequence into piles: each card goes on the leftmost pile whose top
 * is at least as large, or starts a new pile. The number of piles at the end is
 * exactly the length of a longest increasing subsequence. Binary searching for
 * the pile makes it O(n log n), which is what lets a demo average over
 * thousands of shuffles of ten thousand cards.
 */
export function longestIncreasingLength(sequence: readonly number[]): number {
  const piles: number[] = [];
  for (const x of sequence) {
    let lo = 0;
    let hi = piles.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (piles[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    piles[lo] = x;
  }
  return piles.length;
}

/**
 * One actual longest increasing subsequence, not just its length.
 *
 * Same patience sort, with back-pointers, so a demo can draw the run it found
 * rather than assert a number. Returns indices into the input.
 */
export function longestIncreasingSubsequence(sequence: readonly number[]): number[] {
  const n = sequence.length;
  if (n === 0) return [];
  const pileTops: number[] = [];
  const pileIndex: number[] = [];
  const parent = new Array<number>(n).fill(-1);

  for (let i = 0; i < n; i++) {
    const x = sequence[i];
    let lo = 0;
    let hi = pileTops.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pileTops[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    pileTops[lo] = x;
    pileIndex[lo] = i;
    parent[i] = lo > 0 ? pileIndex[lo - 1] : -1;
  }

  const out: number[] = [];
  let cursor = pileIndex[pileIndex.length - 1];
  while (cursor >= 0) {
    out.push(cursor);
    cursor = parent[cursor];
  }
  return out.reverse();
}

/**
 * The Tracy–Widom centring and scaling for the longest increasing subsequence:
 * (L - 2*sqrt(n)) / n^(1/6).
 *
 * The exponent 1/6 is the same 2/3 that governs the eigenvalue edge, seen
 * through the square root: length is like sqrt of a matrix size, so n^(-2/3)
 * becomes n^(1/6) here.
 */
export function lisScale(length: number, n: number): number {
  return (length - 2 * Math.sqrt(n)) / Math.pow(n, 1 / 6);
}
