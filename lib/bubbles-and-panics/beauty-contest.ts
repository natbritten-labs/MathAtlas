import { mulberry32 } from '../supply-and-demand/markets';

/**
 * The p-beauty contest. Everyone picks a number from 0 to 100, and whoever
 * is closest to p times the average wins (p = 2/3 in the classic version).
 * The only Nash equilibrium for p < 1 is that everyone picks 0, but real
 * crowds stop a few steps short. Two standard models of how far people
 * reason:
 *
 * - Level-k: a level-0 player picks at random (average 50), and a level-k
 *   player best-responds to a crowd made entirely of level k − 1, picking
 *   50·p^k.
 * - Cognitive hierarchy (Camerer, Ho and Chong 2004): levels follow a
 *   Poisson distribution with mean τ, and a level-k player best-responds to
 *   the true mix of the levels below their own.
 *
 * Players here treat their own effect on the average as negligible, as in
 * both papers' large-crowd versions.
 */

export type ReasoningModel = 'level-k' | 'hierarchy';

/** The guess of a level-k reasoner when level 0 averages `anchor`. */
export function levelKGuess(k: number, p: number, anchor = 50): number {
  return anchor * Math.pow(p, k);
}

/** Poisson(τ) probabilities of levels 0…maxLevel, renormalised to sum to 1. */
export function poissonShares(tau: number, maxLevel: number): number[] {
  const raw: number[] = [];
  let term = Math.exp(-tau);
  for (let k = 0; k <= maxLevel; k++) {
    raw.push(term);
    term *= tau / (k + 1);
  }
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v / total);
}

/**
 * Guesses of each cognitive-hierarchy level: level 0 averages `anchor`, and
 * level k picks p times the average guess of levels 0…k−1, weighted by
 * their Poisson shares.
 */
export function hierarchyGuesses(tau: number, p: number, maxLevel: number, anchor = 50): number[] {
  const shares = poissonShares(tau, maxLevel);
  const guesses = [anchor];
  let weight = shares[0];
  let weighted = shares[0] * anchor;
  for (let k = 1; k <= maxLevel; k++) {
    const g = (p * weighted) / weight;
    guesses.push(g);
    weight += shares[k];
    weighted += shares[k] * g;
  }
  return guesses;
}

/** The guess each level makes under either model. */
export function levelGuesses(model: ReasoningModel, tau: number, p: number, maxLevel: number, anchor = 50): number[] {
  if (model === 'hierarchy') return hierarchyGuesses(tau, p, maxLevel, anchor);
  return Array.from({ length: maxLevel + 1 }, (_, k) => levelKGuess(k, p, anchor));
}

/** The winning number if the crowd's levels follow Poisson(τ) and each level plays its model guess (level 0 at its average). */
export function expectedTarget(model: ReasoningModel, tau: number, p: number, maxLevel: number): number {
  const shares = poissonShares(tau, maxLevel);
  const guesses = levelGuesses(model, tau, p, maxLevel);
  return p * shares.reduce((s, f, k) => s + f * guesses[k], 0);
}

export interface Player {
  level: number;
  guess: number;
}

export const MAX_LEVEL = 6;

/**
 * A crowd of `n` players whose levels are drawn from Poisson(τ), capped at
 * MAX_LEVEL. Level 0 picks uniformly from 0 to 100; higher levels play their
 * model guess with a little noise (people round, and are unsure exactly how
 * others think).
 */
export function createCrowd({ n = 200, tau = 1.5, p = 2 / 3, model = 'hierarchy' as ReasoningModel, seed = 1 } = {}): Player[] {
  const rng = mulberry32(seed);
  const shares = poissonShares(tau, MAX_LEVEL);
  const guesses = levelGuesses(model, tau, p, MAX_LEVEL);
  const players: Player[] = [];
  for (let i = 0; i < n; i++) {
    let u = rng();
    let level = 0;
    while (level < MAX_LEVEL && u > shares[level]) {
      u -= shares[level];
      level++;
    }
    const guess = level === 0 ? 100 * rng() : guesses[level] * (1 + 0.16 * (rng() + rng() + rng() - 1.5));
    players.push({ level, guess: clamp100(guess) });
  }
  return players;
}

export interface ContestResult {
  mean: number;
  target: number;
  /** index of the guess closest to the target (first one on ties) */
  winner: number;
}

/** Average, target and winner for a list of guesses. */
export function judge(guesses: readonly number[], p: number): ContestResult {
  const mean = guesses.reduce((a, b) => a + b, 0) / guesses.length;
  const target = p * mean;
  let winner = 0;
  for (let i = 1; i < guesses.length; i++) if (Math.abs(guesses[i] - target) < Math.abs(guesses[winner] - target)) winner = i;
  return { mean, target, winner };
}

/**
 * Repeated play, as in Nagel’s 1995 experiments. After each round everyone
 * sees the winning number, and next round each player reasons from it the
 * same number of steps as before: a level-k player picks the last target
 * times p^k, and level 0 picks at random around the last target. The
 * average shrinks by roughly the same factor every round, toward 0.
 * Returns the guesses round by round, starting with `crowd`.
 */
export function playRounds(crowd: readonly Player[], p: number, rounds: number, seed = 1): number[][] {
  const rng = mulberry32(seed);
  const history = [crowd.map((c) => c.guess)];
  for (let r = 1; r < rounds; r++) {
    const { target } = judge(history[r - 1], p);
    history.push(
      crowd.map((c) => {
        const noise = 1 + 0.2 * (rng() + rng() - 1);
        return clamp100(c.level === 0 ? target * 2 * rng() : target * Math.pow(p, c.level) * noise);
      })
    );
  }
  return history;
}

function clamp100(v: number) {
  return Math.max(0, Math.min(100, v));
}
