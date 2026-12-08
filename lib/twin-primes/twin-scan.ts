/**
 * One pass over the primes that keeps every running statistic the twin-prime demos need:
 * π(x), π₂(x) (twin pairs (p, p + 2) with p ≤ x), Brun's partial sum B(x) = Σ (1/p + 1/(p + 2))
 * over those pairs, the histogram of gaps between consecutive primes, and the maximal gaps.
 * Snapshots are taken at chosen checkpoints x, so a demo can plot counts against x as the scan
 * runs. The scan sieves 2 past the last checkpoint so a pair straddling it is still seen.
 */
import { createPrimeStream, runPrimeStreamFor, streamProgress, MAX_SIEVE_LIMIT, type PrimeStream } from './sieve';

export interface TwinSnapshot {
  x: number;
  /** π(x): primes ≤ x. */
  primes: number;
  /** π₂(x): twin pairs (p, p + 2) with p ≤ x. */
  twins: number;
  /** B(x): the sum of 1/p + 1/(p + 2) over those pairs. */
  brun: number;
}

export interface MaximalGap {
  /** The prime before the gap. */
  p: number;
  gap: number;
}

export interface TwinScan {
  stream: PrimeStream;
  /** Scanning stops after the last checkpoint. */
  limit: number;
  checkpoints: number[];
  nextCheckpoint: number;
  snapshots: TwinSnapshot[];
  primes: number;
  twins: number;
  brun: number;
  /** Kahan compensation for the Brun sum. */
  brunC: number;
  prev: number;
  /** gapCounts[g] = number of consecutive primes p < q ≤ limit with q − p = g. */
  gapCounts: number[];
  maximalGaps: MaximalGap[];
  /** The last few twin pairs found (smaller members), newest last. */
  recentTwins: number[];
}

/** Checkpoints spaced evenly in log x, from 10 to `limit`, plus every power of 10 on the way. */
export function logCheckpoints(limit: number, perDecade = 12): number[] {
  const out = new Set<number>();
  const top = Math.log10(Math.max(10, limit));
  for (let t = 1; t <= top + 1e-9; t += 1 / perDecade) out.add(Math.round(10 ** t));
  for (let k = 1; 10 ** k <= limit; k++) out.add(10 ** k);
  out.add(Math.floor(limit));
  return [...out].filter((x) => x >= 2 && x <= limit).sort((a, b) => a - b);
}

export function createTwinScan(checkpoints: readonly number[]): TwinScan {
  const cps = [...new Set(checkpoints.map((x) => Math.floor(x)))]
    .filter((x) => x >= 2 && x <= MAX_SIEVE_LIMIT)
    .sort((a, b) => a - b);
  const limit = cps.length ? cps[cps.length - 1] : 2;
  return {
    stream: createPrimeStream(limit + 2),
    limit,
    checkpoints: cps,
    nextCheckpoint: 0,
    snapshots: [],
    primes: 0,
    twins: 0,
    brun: 0,
    brunC: 0,
    prev: 0,
    gapCounts: [],
    maximalGaps: [],
    recentTwins: [],
  };
}

function snapshotBefore(s: TwinScan, q: number) {
  // Every checkpoint x < q sees the state before q is counted.
  while (s.nextCheckpoint < s.checkpoints.length && s.checkpoints[s.nextCheckpoint] < q) {
    s.snapshots.push({ x: s.checkpoints[s.nextCheckpoint], primes: s.primes, twins: s.twins, brun: s.brun });
    s.nextCheckpoint++;
  }
}

function visit(s: TwinScan, q: number) {
  const p = s.prev;
  if (p > 0 && q - p === 2 && p <= s.limit) {
    s.twins++;
    // Kahan summation keeps the 15 digits that a Brun partial sum needs.
    const y = 1 / p + 1 / q - s.brunC;
    const t = s.brun + y;
    s.brunC = t - s.brun - y;
    s.brun = t;
    s.recentTwins.push(p);
    if (s.recentTwins.length > 12) s.recentTwins.shift();
  }
  snapshotBefore(s, q);
  if (q <= s.limit) {
    s.primes++;
    if (p > 0) {
      const g = q - p;
      while (s.gapCounts.length <= g) s.gapCounts.push(0);
      s.gapCounts[g]++;
      const best = s.maximalGaps.length ? s.maximalGaps[s.maximalGaps.length - 1].gap : 0;
      if (g > best) s.maximalGaps.push({ p, gap: g });
    }
  }
  s.prev = q;
}

/** Scan for up to `budgetMs`. Returns true while there is more to do. */
export function runTwinScanFor(s: TwinScan, budgetMs: number): boolean {
  const more = runPrimeStreamFor(s.stream, budgetMs, (q) => visit(s, q));
  if (!more) snapshotBefore(s, Number.POSITIVE_INFINITY);
  return more;
}

/** Run a scan to completion in one go. For tests and small limits. */
export function scanTwins(checkpoints: readonly number[]): TwinScan {
  const s = createTwinScan(checkpoints);
  while (runTwinScanFor(s, 1e9));
  return s;
}

export function twinScanProgress(s: TwinScan): number {
  return streamProgress(s.stream);
}

/** The snapshot for checkpoint x, if the scan has reached it. */
export function snapshotAt(s: TwinScan, x: number): TwinSnapshot | undefined {
  return s.snapshots.find((r) => r.x === x);
}
