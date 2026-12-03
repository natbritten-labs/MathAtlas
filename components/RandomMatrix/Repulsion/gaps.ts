/**
 * Matched comparisons between eigenvalues and independent random points.
 *
 * The comparison only means anything if it is exactly fair, so every routine
 * here works with a fixed window and a fixed number of gaps. Take K unfolded
 * eigenvalue spacings; they define K+1 points spanning a window of length
 * L = sum of the spacings. The Poisson counterpart pins points at 0 and L and
 * scatters K−1 more uniformly inside, giving the same K gaps summing to the
 * same L. Same points, same span, same average density — the only difference
 * left is how the points are arranged.
 *
 * The largest gap among K gaps made by K−1 uniform interior points has a known
 * mean, L * H_K / K with H_K the K-th harmonic number, which the tests use as
 * an independent check on the sampler rather than trusting the sampler to
 * check itself.
 */

import type { Random } from '@/lib/random-matrix/ensembles';

/** The K-th harmonic number, 1 + 1/2 + ... + 1/K. */
export function harmonic(k: number): number {
  let total = 0;
  for (let i = 1; i <= k; i++) total += 1 / i;
  return total;
}

/**
 * Expected largest of `gapCount` gaps cut from a window of length `window` by
 * uniformly scattered interior points. Exact, not an approximation.
 */
export function expectedLargestUniformGap(
  gapCount: number,
  window: number,
): number {
  if (gapCount <= 0) return 0;
  return (window * harmonic(gapCount)) / gapCount;
}

/** Turn a run of spacings into positions starting at zero. */
export function cumulativePositions(spacings: readonly number[]): number[] {
  const positions = [0];
  for (const s of spacings) positions.push(positions[positions.length - 1] + s);
  return positions;
}

/**
 * `gapCount` gaps' worth of independent points in [0, window]: the two ends
 * are pinned and the rest fall where they like.
 */
export function uniformPositions(
  gapCount: number,
  window: number,
  random: Random,
): number[] {
  const interior = Array.from({ length: Math.max(0, gapCount - 1) }, () =>
    random() * window,
  ).sort((a, b) => a - b);
  return [0, ...interior, window];
}

export function gapsOf(positions: readonly number[]): number[] {
  const gaps: number[] = [];
  for (let i = 0; i + 1 < positions.length; i++) {
    gaps.push(positions[i + 1] - positions[i]);
  }
  return gaps;
}

interface GapSummary {
  largest: number;
  largestIndex: number;
  smallest: number;
  smallestIndex: number;
  mean: number;
}

export function summariseGaps(gaps: readonly number[]): GapSummary {
  if (gaps.length === 0) {
    return { largest: 0, largestIndex: -1, smallest: 0, smallestIndex: -1, mean: 0 };
  }
  let largest = -Infinity;
  let largestIndex = 0;
  let smallest = Infinity;
  let smallestIndex = 0;
  let total = 0;
  for (let i = 0; i < gaps.length; i++) {
    total += gaps[i];
    if (gaps[i] > largest) {
      largest = gaps[i];
      largestIndex = i;
    }
    if (gaps[i] < smallest) {
      smallest = gaps[i];
      smallestIndex = i;
    }
  }
  return {
    largest,
    largestIndex,
    smallest,
    smallestIndex,
    mean: total / gaps.length,
  };
}

/**
 * Pick a run of `count` consecutive spacings out of a longer list, starting
 * somewhere the run will actually fit.
 */
function pickRun(
  spacings: readonly number[],
  count: number,
  random: Random,
): number[] {
  if (spacings.length <= count) return [...spacings];
  const start = Math.floor(random() * (spacings.length - count));
  return spacings.slice(start, start + count);
}

/** A matched pair of point sets: one from a matrix, one from pure chance. */
interface MatchedPair {
  eigenvalues: number[];
  uniform: number[];
  window: number;
  gapCount: number;
}

export function matchedPair(
  spacings: readonly number[],
  count: number,
  random: Random,
): MatchedPair {
  const run = pickRun(spacings, count, random);
  const eigenvalues = cumulativePositions(run);
  const window = eigenvalues[eigenvalues.length - 1];
  return {
    eigenvalues,
    uniform: uniformPositions(run.length, window, random),
    window,
    gapCount: run.length,
  };
}
