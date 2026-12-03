import { mulberry32 } from '../supply-and-demand/markets';

/**
 * Information cascades (Bikhchandani, Hirshleifer and Welch 1992). The world
 * is in one of two equally likely states, A or B. People decide in a line;
 * each gets a private signal that points to the true state with probability
 * q > 1/2, sees everyone’s earlier choices (not their signals), and picks
 * the state they think more likely.
 *
 * Evidence is measured in units of one private signal’s log-likelihood
 * ratio, λ = ln(q / (1 − q)), with positive numbers favouring A. While the
 * public evidence is within one signal of zero, each choice reveals the
 * chooser’s signal and moves the evidence by ±1. Once it is more than one
 * signal from zero, no single signal can outweigh it: everyone copies, the
 * choices reveal nothing, and the evidence freezes. That is a cascade.
 *
 * Ties (public evidence exactly one signal against you) are broken by
 * following your own signal. BHW broke ties with a coin flip, which changes
 * the numbers slightly but not the story.
 */

export type Choice = 'A' | 'B';

/** One signal’s worth of evidence, ln(q / (1 − q)). */
function signalWeight(q: number): number {
  return Math.log(q / (1 - q));
}

/** Probability that the state is A, given public evidence `e` in signal units. */
export function publicBelief(e: number, q: number): number {
  return 1 / (1 + Math.exp(-e * signalWeight(q)));
}

const EPS = 1e-9;

/** Choice of someone with private signal `signal`, facing public evidence `e`. */
export function decide(e: number, signal: Choice): Choice {
  const total = e + (signal === 'A' ? 1 : -1);
  if (total > EPS) return 'A';
  if (total < -EPS) return 'B';
  return signal;
}

/** 'A' or 'B' if the evidence has locked everyone into copying, otherwise null. */
export function cascadeOf(e: number): Choice | null {
  if (e > 1 + EPS) return 'A';
  if (e < -1 - EPS) return 'B';
  return null;
}

export interface Person {
  signal: Choice;
  choice: Choice;
  /** public evidence this person faced */
  before: number;
  /** whether others can learn this person’s signal from their choice */
  informative: boolean;
}

export interface Line {
  q: number;
  truth: Choice;
  people: Person[];
  /** public evidence after everyone so far, in signal units */
  evidence: number;
  rng: () => number;
}

export function createLine({ q = 0.6, truth = 'A' as Choice, seed = 1 } = {}): Line {
  return { q, truth, people: [], evidence: 0, rng: mulberry32(seed) };
}

/** The next person draws a signal, chooses, and everyone updates on the choice. */
export function nextPerson(line: Line): Person {
  const right = line.rng() < line.q;
  const signal: Choice = right ? line.truth : line.truth === 'A' ? 'B' : 'A';
  const before = line.evidence;
  const choice = decide(before, signal);
  const informative = cascadeOf(before) === null;
  if (informative) line.evidence += choice === 'A' ? 1 : -1;
  const person = { signal, choice, before, informative };
  line.people.push(person);
  return person;
}

/**
 * A public announcement that points to the truth with probability `accuracy`
 * (drawn from the line’s own random stream), added to the evidence in signal
 * units. Returns which state it pointed to.
 */
export function releasePublicSignal(line: Line, accuracy: number): Choice {
  const right = line.rng() < accuracy;
  const says: Choice = right ? line.truth : line.truth === 'A' ? 'B' : 'A';
  const strength = signalWeight(accuracy) / signalWeight(line.q);
  line.evidence += says === 'A' ? strength : -strength;
  return says;
}

/**
 * Exact odds for a line that starts with no public evidence. The evidence is
 * a random walk that steps toward the truth with probability q until it hits
 * ±2, so a cascade can only start after an even number of people, and the
 * chance of the right one is q² / (q² + (1 − q)²).
 */
export function cascadeOdds(q: number) {
  const right = (q * q) / (q * q + (1 - q) * (1 - q));
  return {
    right,
    wrong: 1 - right,
    /** chance that no cascade has started after n people */
    noneAfter: (n: number) => Math.pow(2 * q * (1 - q), Math.floor(n / 2)),
  };
}

/** Run `lines` independent lines of `length` people each; counts of how each ended. */
export function simulateLines(q: number, lines: number, length: number, seed = 1) {
  let right = 0;
  let wrong = 0;
  for (let i = 0; i < lines; i++) {
    const line = createLine({ q, seed: seed * 7919 + i });
    for (let k = 0; k < length; k++) nextPerson(line);
    const c = cascadeOf(line.evidence);
    if (c === line.truth) right++;
    else if (c) wrong++;
  }
  return { right, wrong, none: lines - right - wrong };
}

/**
 * The benchmark a cascade wastes: the chance that a majority vote of n
 * people’s private signals picks the right state (ties split evenly).
 */
export function majorityCorrect(q: number, n: number): number {
  let total = 0;
  let coef = 1;
  for (let k = 0; k <= n; k++) {
    const pk = coef * Math.pow(q, k) * Math.pow(1 - q, n - k);
    if (2 * k > n) total += pk;
    else if (2 * k === n) total += pk / 2;
    coef = (coef * (n - k)) / (k + 1);
  }
  return total;
}
