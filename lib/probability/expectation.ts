/**
 * Expectation: long-run averages of games, the hat-check problem, the coupon collector and the
 * St Petersburg game. Linearity of expectation gives the exact means; the simulators check them.
 */

import { factorial } from './counting';
import { pick, randInt, shuffle, type Rng } from './random';

export interface Game {
  id: string;
  name: string;
  /** Payouts and their probabilities. */
  values: readonly number[];
  probs: readonly number[];
  description: string;
}

export const GAMES: readonly Game[] = [
  { id: 'die', name: 'One die', values: [1, 2, 3, 4, 5, 6], probs: Array(6).fill(1 / 6), description: 'Win the number shown.' },
  {
    id: 'roulette',
    name: 'Roulette, bet on red',
    values: [1, -1],
    probs: [18 / 37, 19 / 37],
    description: 'A single-zero wheel: 18 red pockets of 37. Win 1 on red, lose 1 otherwise.',
  },
  {
    id: 'lottery',
    name: 'Scratch card',
    values: [-1, 4, 49, 999],
    probs: [0.889, 0.1, 0.01, 0.001],
    description: 'Pay 1 to play; prizes of 5, 50 and 1000 (shown net of the stake). A made-up card.',
  },
  {
    id: 'insurance',
    name: 'Insurance policy',
    values: [100, -9900],
    probs: [0.995, 0.005],
    description: 'The insurer collects 100; one claim in 200 costs it 10,000. A made-up policy.',
  },
];

export function expectedValue(values: readonly number[], probs: readonly number[]): number {
  return values.reduce((s, v, i) => s + v * probs[i], 0);
}

export function playGame(rng: Rng, game: Game): number {
  return game.values[pick(rng, game.probs)];
}

// ---------------------------------------------------------------------------
// Hat check: matches in a random permutation
// ---------------------------------------------------------------------------

/** Derangements D(n): permutations of n with no fixed point. D(n) = (n − 1)(D(n − 1) + D(n − 2)). */
export function derangements(n: number): number {
  if (n === 0) return 1;
  if (n === 1) return 0;
  let a = 1;
  let b = 0;
  for (let k = 2; k <= n; k++) [a, b] = [b, (k - 1) * (a + b)];
  return b;
}

/**
 * P(exactly k of n hats return to their owners) = C(n, k) D(n − k)/n! = D(n − k)/(k!(n − k)!),
 * computed by the alternating sum Σ (−1)ʲ/j! so it stays accurate for large n.
 */
export function matchProbability(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let s = 0;
  let term = 1;
  for (let j = 0; j <= n - k; j++) {
    if (j > 0) term /= -j;
    s += term;
  }
  return s / factorial(k);
}

/** Number of fixed points of a uniformly random permutation of n. */
export function randomMatches(rng: Rng, n: number): number {
  const perm = shuffle(rng, Array.from({ length: n }, (_, i) => i));
  return perm.reduce((s, v, i) => s + (v === i ? 1 : 0), 0);
}

// ---------------------------------------------------------------------------
// Coupon collector
// ---------------------------------------------------------------------------

export function harmonic(n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += 1 / k;
  return s;
}

/** Expected draws to collect all n coupons: n·H(n). */
export function couponExpected(n: number): number {
  return n * harmonic(n);
}

/** Variance of the draws: Σ (1 − pₖ)/pₖ² with pₖ = (n − k)/n. */
export function couponVariance(n: number): number {
  let v = 0;
  for (let k = 0; k < n; k++) {
    const p = (n - k) / n;
    v += (1 - p) / (p * p);
  }
  return v;
}

/** Exact P(T = t) for t = 0..maxT, by tracking how many distinct coupons have been seen. */
export function couponDistribution(n: number, maxT: number): number[] {
  let state = new Array<number>(n + 1).fill(0);
  state[0] = 1;
  const out = new Array<number>(maxT + 1).fill(0);
  for (let t = 1; t <= maxT; t++) {
    const next = new Array<number>(n + 1).fill(0);
    for (let j = 0; j < n; j++) {
      const p = state[j];
      if (!p) continue;
      next[j] += (p * j) / n;
      next[j + 1] += (p * (n - j)) / n;
    }
    out[t] = next[n];
    next[n] = 0; // finished: stop tracking
    state = next;
  }
  return out;
}

/** One collection: the draw on which each new coupon first appeared. */
export function collectCoupons(rng: Rng, n: number, cap = 1_000_000): number[] {
  const seen = new Uint8Array(n);
  const firsts: number[] = [];
  let draws = 0;
  while (firsts.length < n && draws < cap) {
    draws++;
    const c = randInt(rng, n);
    if (!seen[c]) {
      seen[c] = 1;
      firsts.push(draws);
    }
  }
  return firsts;
}

// ---------------------------------------------------------------------------
// St Petersburg
// ---------------------------------------------------------------------------

/** One game: toss until the first head; heads on toss k pays 2ᵏ. */
export function stPetersburg(rng: Rng): number {
  let pay = 2;
  while (rng() < 0.5 && pay < 2 ** 60) pay *= 2;
  return pay;
}

/**
 * The fair price when the bank can pay at most `bank`: Σ min(2ᵏ, bank)·2⁻ᵏ. It grows only like
 * log₂(bank), which is why nobody would pay much to play.
 */
export function stPetersburgCapped(bank: number): number {
  let ev = 0;
  for (let k = 1; k <= 200; k++) {
    const pay = Math.min(2 ** k, bank);
    ev += pay / 2 ** k;
    if (2 ** k >= bank) {
      ev += pay / 2 ** k; // every later toss pays the cap; their chances sum to 2⁻ᵏ
      break;
    }
  }
  return ev;
}

/** Daniel Bernoulli's answer: the certain sum worth as much as the game to someone with log utility and wealth w. */
export function bernoulliCertaintyEquivalent(wealth: number): number {
  let expectedLog = 0;
  for (let k = 1; k <= 200; k++) expectedLog += Math.log(wealth + 2 ** k) / 2 ** k;
  return Math.exp(expectedLog) - wealth;
}
