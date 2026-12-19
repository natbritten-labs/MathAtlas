/**
 * Poisson processes: arrivals at a constant rate, counts in windows, exponential gaps and
 * memorylessness, and the waiting-time paradox of buses that arrive irregularly.
 */

import { poissonPmf } from '@/lib/statistics/distributions';
import { exponential, type Rng } from './random';

/** Arrival times in [0, T) of a Poisson process with the given rate. */
export function arrivals(rng: Rng, rate: number, T: number, cap = 200_000): number[] {
  const out: number[] = [];
  if (!(rate > 0)) return out;
  let t = exponential(rng, rate);
  while (t < T && out.length < cap) {
    out.push(t);
    t += exponential(rng, rate);
  }
  return out;
}

/** Counts of arrivals in consecutive windows of the given width over [0, T). */
export function windowCounts(times: readonly number[], width: number, T: number): number[] {
  const n = Math.max(1, Math.floor(T / width));
  const counts = new Array<number>(n).fill(0);
  for (const t of times) {
    const i = Math.floor(t / width);
    if (i < n) counts[i]++;
  }
  return counts;
}

/** Gaps between consecutive arrivals (the first measured from time 0). */
export function gaps(times: readonly number[]): number[] {
  return times.map((t, i) => t - (i ? times[i - 1] : 0));
}

/**
 * Memorylessness, measured: among gaps longer than s, the share longer than s + t, against the
 * share of all gaps longer than t. For exponential gaps the two agree.
 */
export function memoryCheck(gapList: readonly number[], s: number, t: number) {
  const survivors = gapList.filter((g) => g > s);
  const conditional = survivors.length ? survivors.filter((g) => g > s + t).length / survivors.length : NaN;
  const unconditional = gapList.length ? gapList.filter((g) => g > t).length / gapList.length : NaN;
  return { survivors: survivors.length, conditional, unconditional };
}

/** Frequencies of each count 0..max in a list of counts, as shares, against Poisson(mean). */
export function countTable(counts: readonly number[], max: number) {
  const n = counts.length;
  const mean = n ? counts.reduce((a, b) => a + b, 0) / n : 0;
  const observed = new Array<number>(max + 1).fill(0);
  for (const c of counts) observed[Math.min(max, c)]++;
  const expected = observed.map((_, k) => (k < max ? poissonPmf(k, mean) : 1 - Array.from({ length: max }, (_, j) => poissonPmf(j, mean)).reduce((a, b) => a + b, 0)) * n);
  const variance = n > 1 ? counts.reduce((s, c) => s + (c - mean) ** 2, 0) / (n - 1) : 0;
  return { n, mean, variance, observed, expected };
}

// ---------------------------------------------------------------------------
// Buses and the inspection paradox
// ---------------------------------------------------------------------------

export type Schedule = 'regular' | 'random' | 'bunched';

/**
 * Headways (gaps between buses) with the given mean:
 *  - regular: every gap exactly the mean;
 *  - random: exponential gaps, a Poisson process of buses;
 *  - bunched: buses in pairs, a short gap (a fifth of the mean) then a long one.
 */
export function headways(rng: Rng, schedule: Schedule, mean: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    if (schedule === 'regular') return mean;
    if (schedule === 'random') return exponential(rng, 1 / mean);
    return i % 2 === 0 ? 0.2 * mean : 1.8 * mean;
  });
}

/**
 * For a passenger arriving at a uniformly random time: the expected wait, E[H²]/(2E[H]), and the
 * expected length of the gap they land in, E[H²]/E[H]. Both exceed the naive H̄/2 and H̄ unless
 * every gap is the same.
 */
export function inspection(hs: readonly number[]) {
  const sum = hs.reduce((a, b) => a + b, 0);
  const sumSq = hs.reduce((a, b) => a + b * b, 0);
  const mean = hs.length ? sum / hs.length : 0;
  return {
    meanHeadway: mean,
    naiveWait: mean / 2,
    expectedWait: sum > 0 ? sumSq / (2 * sum) : 0,
    gapYouLandIn: sum > 0 ? sumSq / sum : 0,
  };
}

/** A passenger arriving at time t: the wait until the next bus, and the gap they landed in. */
export function waitAt(hs: readonly number[], t: number): { wait: number; gap: number; index: number } {
  let start = 0;
  for (let i = 0; i < hs.length; i++) {
    if (t < start + hs[i]) return { wait: start + hs[i] - t, gap: hs[i], index: i };
    start += hs[i];
  }
  return { wait: 0, gap: 0, index: hs.length - 1 };
}

/** Simulated passengers at uniform random times over the schedule: their mean wait and mean gap. */
export function simulatePassengers(rng: Rng, hs: readonly number[], passengers: number) {
  const total = hs.reduce((a, b) => a + b, 0);
  let wait = 0;
  let gap = 0;
  for (let i = 0; i < passengers; i++) {
    const r = waitAt(hs, rng() * total);
    wait += r.wait;
    gap += r.gap;
  }
  return { meanWait: passengers ? wait / passengers : 0, meanGap: passengers ? gap / passengers : 0 };
}
