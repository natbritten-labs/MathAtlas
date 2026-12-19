/**
 * What a probability is: long-run frequencies of dice and coins, events as sets of outcomes in
 * a finite sample space, and what goes wrong when outcomes that are not equally likely are
 * counted as if they were.
 */

import { pick, type Rng } from './random';

/** A die or coin given by its faces and their probabilities. */
export interface Device {
  id: string;
  name: string;
  faces: readonly string[];
  probs: readonly number[];
}

export const DEVICES: readonly Device[] = [
  { id: 'coin', name: 'Fair coin', faces: ['H', 'T'], probs: [0.5, 0.5] },
  { id: 'die', name: 'Fair die', faces: ['1', '2', '3', '4', '5', '6'], probs: [1, 1, 1, 1, 1, 1].map((v) => v / 6) },
  { id: 'loaded', name: 'Loaded die', faces: ['1', '2', '3', '4', '5', '6'], probs: [0.1, 0.1, 0.1, 0.1, 0.1, 0.5] },
  { id: 'd20', name: 'Twenty-sided die', faces: Array.from({ length: 20 }, (_, i) => String(i + 1)), probs: Array(20).fill(0.05) },
];

/** Roll a device `count` times, adding to the running tallies. */
export function rollInto(rng: Rng, probs: readonly number[], counts: number[], count: number): void {
  for (let i = 0; i < count; i++) counts[pick(rng, probs)]++;
}

/** The largest gap between observed frequencies and the probabilities. */
export function largestGap(counts: readonly number[], probs: readonly number[]): number {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  return counts.reduce((worst, c, i) => Math.max(worst, Math.abs(c / total - probs[i])), 0);
}

/** Normalise non-negative weights to probabilities; all-zero weights become uniform. */
export function normalise(weights: readonly number[]): number[] {
  const clean = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const total = clean.reduce((a, b) => a + b, 0);
  return total > 0 ? clean.map((w) => w / total) : clean.map(() => 1 / clean.length);
}

// ---------------------------------------------------------------------------
// Two dice: the 36 outcomes and events as subsets of them
// ---------------------------------------------------------------------------

export interface DiceEvent {
  id: string;
  label: string;
  test: (a: number, b: number) => boolean;
}

export const DICE_EVENTS: readonly DiceEvent[] = [
  { id: 'sum7', label: 'Sum is 7', test: (a, b) => a + b === 7 },
  { id: 'doubles', label: 'Doubles', test: (a, b) => a === b },
  { id: 'six', label: 'At least one 6', test: (a, b) => a === 6 || b === 6 },
  { id: 'sum10', label: 'Sum at least 10', test: (a, b) => a + b >= 10 },
  { id: 'firstEven', label: 'First die even', test: (a) => a % 2 === 0 },
  { id: 'gap', label: 'Dice differ by 2 or more', test: (a, b) => Math.abs(a - b) >= 2 },
  { id: 'first4', label: 'First die is 4', test: (a) => a === 4 },
  { id: 'sum8', label: 'Sum is 8', test: (a, b) => a + b === 8 },
];

export function diceEvent(id: string): DiceEvent {
  return DICE_EVENTS.find((e) => e.id === id) ?? DICE_EVENTS[0];
}

/** Outcomes (a, b) of two fair dice in the event, out of 36. */
export function countOutcomes(test: (a: number, b: number) => boolean): number {
  let k = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (test(a, b)) k++;
  return k;
}

// ---------------------------------------------------------------------------
// Counting outcomes that are not equally likely
// ---------------------------------------------------------------------------

export interface CountingModel {
  id: string;
  question: string;
  /** The answer from listing outcomes that are not equally likely as if they were. */
  naive: { outcomes: readonly string[]; favourable: number };
  /** The answer from equally likely outcomes. */
  correct: { outcomes: readonly string[]; favourable: number };
  /** Simulate once: did the event happen? */
  trial: (rng: Rng) => boolean;
}

const roll = (rng: Rng) => 1 + Math.floor(rng() * 6);

export const COUNTING_MODELS: readonly CountingModel[] = [
  {
    id: 'two-coins',
    question: 'Toss a coin twice. What is the chance of at least one head?',
    naive: { outcomes: ['H (stop)', 'TH', 'TT'], favourable: 2 },
    correct: { outcomes: ['HH', 'HT', 'TH', 'TT'], favourable: 3 },
    trial: (rng) => rng() < 0.5 || rng() < 0.5,
  },
  {
    id: 'sum-seven',
    question: 'Roll two dice. What is the chance the sum is 7?',
    naive: { outcomes: ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], favourable: 1 },
    correct: { outcomes: Array.from({ length: 36 }, (_, i) => `${1 + Math.floor(i / 6)}${1 + (i % 6)}`), favourable: 6 },
    trial: (rng) => roll(rng) + roll(rng) === 7,
  },
  {
    id: 'boys',
    question: 'A family has two children. What is the chance they are one boy and one girl?',
    naive: { outcomes: ['two boys', 'two girls', 'one of each'], favourable: 1 },
    correct: { outcomes: ['BB', 'BG', 'GB', 'GG'], favourable: 2 },
    trial: (rng) => rng() < 0.5 !== rng() < 0.5,
  },
];
