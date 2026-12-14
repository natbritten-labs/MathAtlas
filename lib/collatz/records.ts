/**
 * Delay records, peak records and stopping times over a range of starts, computed in chunks so a
 * browser can scan millions of numbers without freezing.
 *
 * A delay record is a start whose total stopping time (steps to reach 1) beats every smaller start
 * (OEIS A006877, with step counts A006878). A peak record is a start whose highest point beats every
 * smaller start's (OEIS A006884, with peaks A006885). Every 3n + 1 step and every halving counts.
 *
 * The scan memoises: to find the total stopping time of n it follows the orbit only until it first
 * drops below n, then adds the stored time of that smaller value. The same drop settles the peak
 * record question: everything after the drop belongs to the orbit of a smaller start, whose peak is
 * at most the best peak so far, so n is a peak record exactly when the part before the drop beats it.
 */

import { flightOf } from './core';
import { DELAY_RECORDS, PEAK_RECORDS } from './data/records';

/** Largest value the scan handles in Number arithmetic: 3x + 1 must stay exact. */
const SAFE = Math.floor((Number.MAX_SAFE_INTEGER - 1) / 3);

/** The largest scan the browser demos allow. */
export const MAX_SCAN = 10_000_000;

export interface DelayRecord {
  n: number;
  steps: number;
}

export interface PeakRecord {
  n: number;
  peak: number;
}

export interface RecordScan {
  /** Scan every start from 1 to `limit`. */
  limit: number;
  /** The next start to process; the scan is done when next > limit. */
  next: number;
  /** times[n] = total stopping time of n, filled for n < next. */
  times: Uint16Array;
  /** stops[n] = stopping time of n (steps until the orbit first drops below n), for n < next. */
  stops: Uint16Array;
  delayRecords: DelayRecord[];
  peakRecords: PeakRecord[];
  /** The largest total stopping time so far, and the largest peak so far. */
  bestSteps: number;
  bestPeak: number;
}

/** A fresh scan of 1..limit (1 ≤ limit ≤ MAX_SCAN). */
export function startRecordScan(limit: number): RecordScan {
  const L = Math.max(1, Math.min(MAX_SCAN, Math.floor(Number.isFinite(limit) ? limit : 1)));
  return {
    limit: L,
    next: 1,
    times: new Uint16Array(L + 1),
    stops: new Uint16Array(L + 1),
    delayRecords: [],
    peakRecords: [],
    bestSteps: -1,
    bestPeak: 0,
  };
}

/** Whether a scan has more starts to process. */
export const scanRunning = (s: RecordScan) => s.next <= s.limit;

/**
 * Process about `budget` orbit steps' worth of starts (at least one start) and return the updated
 * scan. The typed arrays are filled in place; the returned object is new, so React sees a change.
 */
export function advanceRecordScan(s: RecordScan, budget = 400_000): RecordScan {
  const { limit, times, stops } = s;
  let { next, bestSteps, bestPeak } = s;
  const delayRecords = s.delayRecords.slice();
  const peakRecords = s.peakRecords.slice();
  let work = 0;
  while (next <= limit && (work < budget || next === s.next)) {
    const n = next;
    let steps: number;
    let peak = n;
    if (n === 1) {
      steps = 0;
      stops[1] = 0;
    } else {
      let x = n;
      let k = 0;
      let overflow = false;
      while (x >= n) {
        if (x > SAFE) {
          overflow = true;
          break;
        }
        x = x % 2 === 0 ? x / 2 : 3 * x + 1;
        k++;
        if (x > peak) peak = x;
      }
      if (overflow) {
        // Never reached for starts below MAX_SCAN, but kept exact all the same.
        const f = flightOf(n);
        steps = f.steps;
        peak = typeof f.peak === 'number' ? f.peak : Number.MAX_SAFE_INTEGER;
        stops[n] = Math.min(65535, k);
      } else {
        steps = k + times[x];
        stops[n] = k;
      }
      work += k;
    }
    times[n] = Math.min(65535, steps);
    if (steps > bestSteps) {
      bestSteps = steps;
      delayRecords.push({ n, steps });
    }
    if (peak > bestPeak) {
      bestPeak = peak;
      peakRecords.push({ n, peak });
    }
    work += 4;
    next++;
  }
  return { ...s, next, bestSteps, bestPeak, delayRecords, peakRecords };
}

/** Run a whole scan synchronously (for tests and small limits). */
export function runRecordScan(limit: number): RecordScan {
  let s = startRecordScan(limit);
  while (scanRunning(s)) s = advanceRecordScan(s, 5_000_000);
  return s;
}

export interface PublishedDelayRecord {
  n: bigint;
  steps: number;
}

export interface PublishedPeakRecord {
  n: bigint;
  peak: bigint;
}

/** The bundled OEIS delay records (A006877 with A006878). */
export const PUBLISHED_DELAY_RECORDS: readonly PublishedDelayRecord[] = DELAY_RECORDS.map(([n, steps]) => ({ n: BigInt(n), steps }));

/** The bundled OEIS peak records (A006884 with A006885). */
export const PUBLISHED_PEAK_RECORDS: readonly PublishedPeakRecord[] = PEAK_RECORDS.map(([n, peak]) => ({ n: BigInt(n), peak: BigInt(peak) }));

/**
 * Compare records found by a scan with the published list: how many agree, in order, and the first
 * disagreement if any. Only published records up to `limit` (the last start scanned) are compared.
 */
export function compareWithPublished(
  found: readonly { n: number; value: number }[],
  published: readonly { n: bigint; value: bigint }[],
  limit: number,
): { agree: number; expected: number; mismatch: number | null } {
  const expected = published.filter((r) => r.n <= BigInt(limit)).length;
  let agree = 0;
  for (let i = 0; i < Math.min(found.length, expected); i++) {
    if (BigInt(found[i].n) !== published[i].n || BigInt(found[i].value) !== published[i].value) return { agree, expected, mismatch: i };
    agree++;
  }
  return { agree, expected, mismatch: found.length > expected ? agree : null };
}

/** Delay records found by a scan, in the shape compareWithPublished takes. */
export const delayAsPairs = (s: RecordScan) => s.delayRecords.map((r) => ({ n: r.n, value: r.steps }));
/** Peak records found by a scan, in the shape compareWithPublished takes. */
export const peakAsPairs = (s: RecordScan) => s.peakRecords.map((r) => ({ n: r.n, value: r.peak }));
/** The published delay records in the shape compareWithPublished takes. */
export const PUBLISHED_DELAY_PAIRS = PUBLISHED_DELAY_RECORDS.map((r) => ({ n: r.n, value: BigInt(r.steps) }));
/** The published peak records in the shape compareWithPublished takes. */
export const PUBLISHED_PEAK_PAIRS = PUBLISHED_PEAK_RECORDS.map((r) => ({ n: r.n, value: r.peak }));

/**
 * A histogram of stopping times (steps until the orbit first drops below n) over 2..N, from a
 * finished part of a scan. Index s holds the count of starts with stopping time s.
 */
export function stoppingTimeHistogram(s: RecordScan, upTo = s.next - 1): number[] {
  const N = Math.min(upTo, s.next - 1);
  const hist: number[] = [];
  for (let n = 2; n <= N; n++) {
    const t = s.stops[n];
    while (hist.length <= t) hist.push(0);
    hist[t]++;
  }
  return hist;
}
