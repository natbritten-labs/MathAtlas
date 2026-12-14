/**
 * The probabilistic heuristic for the Collatz conjecture, and the data to test it against.
 *
 * Under the shortcut map T(n) = n/2 or (3n + 1)/2, model the parities of successive values as fair
 * coin flips (Terras 1976 and Everett 1977 show the first k parities of n really are equidistributed
 * over n mod 2ᵏ). Then each T-step multiplies by about 3/2 or 1/2 with equal chance, so log n changes
 * on average by
 *
 *   ½ log(3/2) + ½ log(1/2) = ½ log(3/4) ≈ −0.14384
 *
 * per step. Seen from the odd numbers: after 3n + 1 the number of halvings a is k with probability
 * 2⁻ᵏ, with mean 2, so one odd number to the next multiplies by 3/2ᵃ, which is 3/4 on average in the
 * logarithm. Falling from n to 1 at that rate takes (2 / log(4/3)) · log n ≈ 6.95212 log n T-steps
 * (Lagarias, "The 3x+1 problem: an overview", 2010), and since a T-step is one Collatz step for an
 * even value and two for an odd one, about 1.5 times as many steps of C: (3 / log(4/3)) · log n.
 */

import { ONE, THREE, ZERO, logBig, shortcutStep } from './core';

/** Expected change of the natural log per T-step in the coin-flip model: ½ log(3/4). */
export const DRIFT = 0.5 * Math.log(3 / 4);
/** Predicted T-steps to reach 1, per unit of ln n: 2 / ln(4/3) ≈ 6.95212. */
export const T_STEPS_PER_LOG = 2 / Math.log(4 / 3);
/** Predicted Collatz (C) steps to reach 1, per unit of ln n: 3 / ln(4/3) ≈ 10.428. */
export const C_STEPS_PER_LOG = 3 / Math.log(4 / 3);

/** A small seeded pseudorandom generator (mulberry32): the same seed gives the same sequence. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random whole number with exactly `digits` decimal digits, from the seeded generator. */
export function randomWithDigits(digits: number, rand: () => number): bigint {
  const d = Math.max(1, Math.min(2000, Math.floor(digits)));
  let s = String(1 + Math.floor(rand() * 9));
  for (let i = 1; i < d; i++) s += String(Math.floor(rand() * 10));
  return BigInt(s);
}

/** The number of times 2 divides m (m > 0). */
export function twoAdicValuation(m: bigint): number {
  if (m <= ZERO) return 0;
  let k = 0;
  while ((m & ONE) === ZERO) {
    m >>= ONE;
    k++;
  }
  return k;
}

export interface OddStepSample {
  /** counts[a] = how many sampled odd n had 3n + 1 divisible by exactly 2ᵃ. */
  counts: number[];
  samples: number;
  /** Mean of a. */
  meanHalvings: number;
  /** Mean of ln(next odd / n) = ln((3n + 1)/2ᵃ / n). */
  meanLogFactor: number;
}

/**
 * Sample `count` random odd numbers of `digits` digits and, for each, count the halvings a after
 * 3n + 1 and the log of the factor from n to the next odd number (3n + 1)/2ᵃ.
 */
export function sampleOddSteps(digits: number, count: number, seed: number): OddStepSample {
  const rand = seededRandom(seed);
  const counts: number[] = [0];
  let sumA = 0;
  let sumLog = 0;
  const N = Math.max(1, Math.floor(count));
  for (let i = 0; i < N; i++) {
    const n = randomWithDigits(digits, rand) | ONE;
    const m = THREE * n + ONE;
    const a = twoAdicValuation(m);
    while (counts.length <= a) counts.push(0);
    counts[a]++;
    sumA += a;
    // ln((3n + 1)/2ᵃ / n) = ln((3n + 1)/n) − a ln 2; for large n, (3n + 1)/n is 3 to double precision.
    sumLog += Math.log(Number(m * BigInt(1_000_000) / n) / 1_000_000) - a * Math.LN2;
  }
  return { counts, samples: N, meanHalvings: sumA / N, meanLogFactor: sumLog / N };
}

/** ln of each value of the T-orbit of n, from n down to 1, or until `maxSteps` steps. */
export function logOrbit(n: bigint, maxSteps = 20_000): { logs: number[]; reachedOne: boolean } {
  const logs = [logBig(n)];
  let x = n;
  let k = 0;
  while (x > ONE && k < maxSteps) {
    x = shortcutStep(x);
    logs.push(logBig(x));
    k++;
  }
  return { logs, reachedOne: x === ONE };
}

/**
 * The coin-flip model: start at ln n, and at each step add ln(3/2) or ln(1/2) with equal chance,
 * until the walk falls to 0 (that is, n = 1) or `maxSteps` steps.
 */
export function randomWalk(startLog: number, rand: () => number, maxSteps = 20_000): number[] {
  const up = Math.log(1.5);
  const down = Math.log(0.5);
  const out = [startLog];
  let v = startLog;
  for (let k = 0; k < maxSteps && v > 0; k++) {
    v += rand() < 0.5 ? up : down;
    out.push(Math.max(0, v));
  }
  return out;
}

/** T-steps and C-steps from n to 1 (C-steps = T-steps + number of odd steps). */
export function stepsToOne(n: bigint, maxSteps = 100_000): { tSteps: number; cSteps: number } | null {
  let x = n;
  let t = 0;
  let odd = 0;
  while (x > ONE) {
    if (t >= maxSteps) return null;
    if ((x & ONE) === ONE) odd++;
    x = shortcutStep(x);
    t++;
  }
  return x === ONE ? { tSteps: t, cSteps: t + odd } : null;
}

export interface MagnitudeSample {
  digits: number;
  /** ln of the median sampled start, for plotting. */
  log: number;
  meanT: number;
  meanC: number;
  minT: number;
  maxT: number;
}

/** Mean T-steps and C-steps to reach 1 over `count` random starts with `digits` digits. */
export function sampleMagnitude(digits: number, count: number, seed: number): MagnitudeSample {
  const rand = seededRandom(seed);
  let sumT = 0;
  let sumC = 0;
  let sumLog = 0;
  let minT = Infinity;
  let maxT = 0;
  let k = 0;
  for (let i = 0; i < count; i++) {
    const n = randomWithDigits(digits, rand);
    const r = stepsToOne(n);
    if (!r) continue;
    sumT += r.tSteps;
    sumC += r.cSteps;
    sumLog += logBig(n);
    minT = Math.min(minT, r.tSteps);
    maxT = Math.max(maxT, r.tSteps);
    k++;
  }
  const d = Math.max(1, k);
  return { digits, log: sumLog / d, meanT: sumT / d, meanC: sumC / d, minT: k ? minT : 0, maxT };
}

/** The geometric-distribution prediction: a fraction 2⁻ᵃ of odd n have exactly a halvings after 3n + 1. */
export const predictedHalvingShare = (a: number) => (a >= 1 ? 2 ** -a : 0);

