/**
 * Paradoxes and pitfalls: regression to the mean, Bertrand's chords, and the two envelopes.
 * Simpson's paradox uses the Berkeley admissions data from the Statistics module.
 */

import { exponential, randn, type Rng } from './random';

// ---------------------------------------------------------------------------
// Regression to the mean
// ---------------------------------------------------------------------------

export interface Scores {
  skill: number[];
  first: number[];
  second: number[];
}

/** People with a true skill (standard normal) measured twice with independent noise of the given SD. */
export function testRetest(rng: Rng, people: number, noise: number): Scores {
  const skill: number[] = [];
  const first: number[] = [];
  const second: number[] = [];
  for (let i = 0; i < people; i++) {
    const s = randn(rng);
    skill.push(s);
    first.push(s + noise * randn(rng));
    second.push(s + noise * randn(rng));
  }
  return { skill, first, second };
}

/** Reliability: the share of the first score's variance that is skill, 1/(1 + noise²). */
export function reliability(noise: number): number {
  return 1 / (1 + noise * noise);
}

/** The top `share` of people by first score: their mean first score and mean second score. */
export function topGroup(scores: Scores, share: number) {
  const n = scores.first.length;
  const k = Math.max(1, Math.round(n * share));
  const order = scores.first.map((v, i) => i).sort((a, b) => scores.first[b] - scores.first[a]).slice(0, k);
  const mean = (xs: number[]) => order.reduce((s, i) => s + xs[i], 0) / k;
  return { count: k, indices: order, firstMean: mean(scores.first), secondMean: mean(scores.second) };
}

// ---------------------------------------------------------------------------
// Bertrand's chords
// ---------------------------------------------------------------------------

export type ChordMethod = 'endpoints' | 'radius' | 'midpoint';

export interface Chord {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  length: number;
}

function chordFromMidpoint(mx: number, my: number): Chord {
  const r = Math.hypot(mx, my);
  const half = Math.sqrt(Math.max(0, 1 - r * r));
  // Direction perpendicular to the radius through the midpoint (any direction if it is the centre).
  const ux = r > 1e-12 ? -my / r : 1;
  const uy = r > 1e-12 ? mx / r : 0;
  return { x1: mx - half * ux, y1: my - half * uy, x2: mx + half * ux, y2: my + half * uy, length: 2 * half };
}

/**
 * A "random chord" of the unit circle, three ways:
 *  - endpoints: two independent uniform points on the circle;
 *  - radius: a uniform random radius, and a uniform point along it as the midpoint;
 *  - midpoint: a uniform point in the disc as the midpoint.
 */
export function randomChord(rng: Rng, method: ChordMethod): Chord {
  if (method === 'endpoints') {
    const a = 2 * Math.PI * rng();
    const b = 2 * Math.PI * rng();
    const x1 = Math.cos(a);
    const y1 = Math.sin(a);
    const x2 = Math.cos(b);
    const y2 = Math.sin(b);
    return { x1, y1, x2, y2, length: Math.hypot(x2 - x1, y2 - y1) };
  }
  if (method === 'radius') {
    const a = 2 * Math.PI * rng();
    const r = rng();
    return chordFromMidpoint(r * Math.cos(a), r * Math.sin(a));
  }
  let x = 0;
  let y = 0;
  do {
    x = 2 * rng() - 1;
    y = 2 * rng() - 1;
  } while (x * x + y * y > 1);
  return chordFromMidpoint(x, y);
}

/** P(chord longer than the side √3 of the inscribed equilateral triangle) under each method. */
export const BERTRAND_ANSWERS: Record<ChordMethod, number> = { endpoints: 1 / 3, radius: 1 / 2, midpoint: 1 / 4 };

// ---------------------------------------------------------------------------
// Two envelopes
// ---------------------------------------------------------------------------

export type EnvelopePrior = 'uniform' | 'doubling';

/**
 * The smaller amount X:
 *  - uniform: uniform on [1, 100];
 *  - doubling: 2ᵏ with probability (1/3)(2/3)ᵏ, k = 0, 1, 2, … (capped at 2⁴⁰), the prior for
 *    which switching looks better whatever you see.
 */
export function smallerAmount(rng: Rng, prior: EnvelopePrior): number {
  if (prior === 'uniform') return 1 + 99 * rng();
  let k = 0;
  while (rng() < 2 / 3 && k < 40) k++;
  return 2 ** k;
}

export type EnvelopeStrategy = 'never' | 'always' | 'threshold' | 'random-threshold';

/** One game: the amount you see, whether you switch, and what you end with. */
export function envelopeGame(rng: Rng, prior: EnvelopePrior, strategy: EnvelopeStrategy, threshold: number) {
  const x = smallerAmount(rng, prior);
  const pickedSmall = rng() < 0.5;
  const seen = pickedSmall ? x : 2 * x;
  const other = pickedSmall ? 2 * x : x;
  let swap = false;
  if (strategy === 'always') swap = true;
  else if (strategy === 'threshold') swap = seen < threshold;
  else if (strategy === 'random-threshold') swap = seen < exponential(rng, 1 / threshold);
  const final = swap ? other : seen;
  return { seen, other, swap, final, won: final === 2 * x };
}

/** Under the doubling prior: the expected amount in the other envelope given that you see 2ᵏ. */
export function doublingConditionalOther(k: number): number {
  if (k === 0) return 2; // you must hold the smaller amount
  // You hold the smaller (X = 2ᵏ) or the larger (X = 2ᵏ⁻¹), with weights (2/3)ᵏ and (2/3)ᵏ⁻¹.
  const small = Math.pow(2 / 3, k);
  const large = Math.pow(2 / 3, k - 1);
  return (small * 2 ** (k + 1) + large * 2 ** (k - 1)) / (small + large);
}
