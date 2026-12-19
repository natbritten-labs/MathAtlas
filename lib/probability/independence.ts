/**
 * Independence: runs and streaks in coin sequences, the bias in "what happens after a streak",
 * and events that are independent in pairs but not all together.
 */

import type { Rng } from './random';

/** Fair coin flips: true is heads. */
export function flips(rng: Rng, n: number): boolean[] {
  return Array.from({ length: n }, () => rng() < 0.5);
}

/**
 * Read a typed sequence of heads and tails: H/T or 1/0, case-insensitive, with spaces and
 * commas ignored. Returns an error message for anything else.
 */
export function parseFlips(text: string, max = 400): { flips: boolean[] } | { error: string } {
  const cleaned = text.replace(/[\s,]+/g, '').toUpperCase();
  if (!cleaned) return { error: 'type some heads and tails, such as HTTHH' };
  if (!/^[HT10]+$/.test(cleaned)) return { error: 'use only H and T (or 1 and 0)' };
  if (cleaned.length > max) return { error: `keep it to ${max} flips` };
  return { flips: cleaned.split('').map((c) => c === 'H' || c === '1') };
}

/** The longest run of equal outcomes in a row (0 for an empty sequence). */
export function longestRun(seq: readonly boolean[]): number {
  let best = 0;
  let run = 0;
  for (let i = 0; i < seq.length; i++) {
    run = i > 0 && seq[i] === seq[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/** The number of runs (maximal blocks of equal outcomes). */
export function runCount(seq: readonly boolean[]): number {
  let runs = seq.length ? 1 : 0;
  for (let i = 1; i < seq.length; i++) if (seq[i] !== seq[i - 1]) runs++;
  return runs;
}

/** Number of switches between heads and tails (runs − 1). */
export function switchCount(seq: readonly boolean[]): number {
  return Math.max(0, runCount(seq) - 1);
}

/** P(no run of heads longer than r in m fair flips), by dynamic programming over the current run. */
function headRunAtMost(m: number, r: number): number {
  if (r < 0) return 0;
  let state = new Array<number>(r + 1).fill(0);
  state[0] = 1;
  for (let i = 0; i < m; i++) {
    const next = new Array<number>(r + 1).fill(0);
    for (let j = 0; j <= r; j++) {
      const p = state[j];
      if (!p) continue;
      next[0] += p / 2; // tails
      if (j + 1 <= r) next[j + 1] += p / 2; // heads
    }
    state = next;
  }
  return state.reduce((a, b) => a + b, 0);
}

/**
 * The exact distribution of the longest run of either face in n fair flips, for lengths 1..maxLen
 * (the last entry collects everything longer). A run of equal faces of length L is a run of L − 1
 * "same as the one before" in the n − 1 comparisons, and those comparisons are fair coins too.
 */
export function longestRunDistribution(n: number, maxLen = 30): number[] {
  if (n <= 0) return [];
  const top = Math.min(n, maxLen);
  const atMost = (L: number) => (L >= n ? 1 : headRunAtMost(n - 1, L - 1));
  const out: number[] = [];
  for (let L = 1; L <= top; L++) out.push(atMost(L) - atMost(L - 1));
  out[top - 1] += 1 - atMost(top);
  return out;
}

/** Mean of the longest-run distribution. */
export function expectedLongestRun(n: number): number {
  return longestRunDistribution(n, n).reduce((s, p, i) => s + p * (i + 1), 0);
}

/** Among flips that come right after k heads in a row, how many there were and how many were heads. */
export function afterStreak(seq: readonly boolean[], k: number): { opportunities: number; heads: number } {
  let opportunities = 0;
  let heads = 0;
  let run = 0;
  for (let i = 0; i < seq.length; i++) {
    if (run >= k) {
      opportunities++;
      if (seq[i]) heads++;
    }
    run = seq[i] ? run + 1 : 0;
  }
  return { opportunities, heads };
}

/**
 * Miller and Sanjurjo's streak selection bias: the expected proportion of heads among flips that
 * follow k heads in a row, averaged over all 2ⁿ sequences of n fair flips in which such a flip
 * exists. It is below 1/2 for n ≥ k + 2 although every flip is fair (for n = k + 1 only the last
 * flip can qualify, and the average is exactly 1/2).
 *
 * Exact by dynamic programming over (current run of heads capped at k, qualifying flips so far,
 * heads among them), which gives the same answer as enumerating all 2ⁿ sequences in O(k n³)
 * steps instead of O(n 2ⁿ). n is capped at 200.
 */
export function expectedProportionAfterStreak(n: number, k: number): number {
  const m = Math.min(200, Math.max(1, Math.floor(n)));
  const K = Math.max(1, Math.floor(k));
  // mass[r][o][h]: probability of the current run r (capped at K), o qualifying flips, h heads among them.
  const zero = () => Array.from({ length: K + 1 }, () => Array.from({ length: m + 1 }, () => new Array<number>(m + 1).fill(0)));
  let mass = zero();
  mass[0][0][0] = 1;
  for (let i = 0; i < m; i++) {
    const next = zero();
    for (let r = 0; r <= K; r++)
      for (let o = 0; o <= i; o++)
        for (let h = 0; h <= o; h++) {
          const p = mass[r][o][h];
          if (!p) continue;
          const counts = r >= K;
          const o2 = counts ? o + 1 : o;
          next[Math.min(K, r + 1)][o2][counts ? h + 1 : h] += p / 2; // heads
          next[0][o2][h] += p / 2; // tails
        }
    mass = next;
  }
  let sum = 0;
  let counted = 0;
  for (let r = 0; r <= K; r++)
    for (let o = 1; o <= m; o++)
      for (let h = 0; h <= o; h++) {
        const p = mass[r][o][h];
        if (!p) continue;
        sum += (p * h) / o;
        counted += p;
      }
  return counted > 0 ? sum / counted : NaN;
}

// ---------------------------------------------------------------------------
// Independence of events on a finite space
// ---------------------------------------------------------------------------

export interface FiniteEvent {
  id: string;
  label: string;
  /** Indices of the outcomes in the event. */
  has: (outcome: number) => boolean;
}

/** Two fair coins: outcomes 0 HH, 1 HT, 2 TH, 3 TT, each with probability 1/4. */
export const TWO_COINS = ['HH', 'HT', 'TH', 'TT'] as const;

export const TWO_COIN_EVENTS: readonly FiniteEvent[] = [
  { id: 'A', label: 'A: first coin heads', has: (o) => o === 0 || o === 1 },
  { id: 'B', label: 'B: second coin heads', has: (o) => o === 0 || o === 2 },
  { id: 'C', label: 'C: the coins differ', has: (o) => o === 1 || o === 2 },
];

function eventProbability(weights: readonly number[], has: (o: number) => boolean): number {
  return weights.reduce((s, w, o) => (has(o) ? s + w : s), 0);
}

export interface IndependenceReport {
  pairs: { a: string; b: string; joint: number; product: number; independent: boolean }[];
  triple: { joint: number; product: number; independent: boolean };
}

/** Pairwise and three-way independence of three events under the given outcome weights. */
export function independenceReport(weights: readonly number[], events: readonly FiniteEvent[], tol = 1e-12): IndependenceReport {
  const p = (has: (o: number) => boolean) => eventProbability(weights, has);
  const [A, B, C] = events;
  const pairs = [
    [A, B],
    [A, C],
    [B, C],
  ].map(([x, y]) => {
    const joint = p((o) => x.has(o) && y.has(o));
    const product = p(x.has) * p(y.has);
    return { a: x.id, b: y.id, joint, product, independent: Math.abs(joint - product) <= tol };
  });
  const joint = p((o) => A.has(o) && B.has(o) && C.has(o));
  const product = p(A.has) * p(B.has) * p(C.has);
  return { pairs, triple: { joint, product, independent: Math.abs(joint - product) <= tol } };
}

/**
 * Two events given by P(A), P(B) and P(A and B): whether that is possible, and whether the events
 * are independent, mutually exclusive, or both.
 */
export function relateEvents(pA: number, pB: number, pAB: number, tol = 1e-9) {
  const feasible = pAB >= Math.max(0, pA + pB - 1) - tol && pAB <= Math.min(pA, pB) + tol;
  return {
    feasible,
    independent: Math.abs(pAB - pA * pB) <= tol,
    exclusive: Math.abs(pAB) <= tol,
    lowest: Math.max(0, pA + pB - 1),
    highest: Math.min(pA, pB),
  };
}
