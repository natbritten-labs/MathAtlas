/**
 * Summaries for the search lesson: live counts in the same shape as the published table, the work
 * a search does, and when the good triples were found.
 */
import { HIT_COUNTS, QUALITY_THRESHOLDS } from './hit-counts';
import { countHits, type Hit } from './hits';
import { RECORD_TRIPLES, type RecordTriple } from './records';

export interface LiveCountRow {
  exponent: number;
  counts: number[];
  /** The published row for the same bound, if there is one. */
  published: readonly number[] | null;
}

/** Counts of hits below 10^k for each k whose bound the search has fully covered (c ≤ searchedTo). */
export function liveCountRows(hits: readonly Hit[], searchedTo: number): LiveCountRow[] {
  const rows: LiveCountRow[] = [];
  for (let k = 1; 10 ** k <= searchedTo + 1; k++) {
    const bound = 10 ** k;
    rows.push({
      exponent: k,
      counts: QUALITY_THRESHOLDS.map((q) => countHits(hits, bound, q)),
      published: HIT_COUNTS.find((r) => r.exponent === k)?.counts ?? null,
    });
  }
  return rows;
}

/** The number of pairs a < b with a + b = c for every c up to N: what a brute-force search tries. */
export function bruteForcePairs(N: number): number {
  if (!(N >= 3)) return 0;
  const n = Math.floor(N);
  // Σ_{c=3}^{n} ⌊(c − 1)/2⌋
  let total = 0;
  for (let c = 3; c <= n; c++) total += Math.floor((c - 1) / 2);
  return total;
}

export interface YearCount {
  year: number;
  count: number;
  /** Count by finder code in that year. */
  byFinder: Record<string, number>;
}

/** Good triples (q > 1.4) with a recorded discovery date, counted by year. */
export function discoveriesByYear(records: readonly RecordTriple[] = RECORD_TRIPLES): YearCount[] {
  const map = new Map<number, YearCount>();
  for (const r of records) {
    if (!r.date) continue;
    const year = Number(r.date.slice(0, 4));
    const entry = map.get(year) ?? { year, count: 0, byFinder: {} };
    entry.count++;
    entry.byFinder[r.finders] = (entry.byFinder[r.finders] ?? 0) + 1;
    map.set(year, entry);
  }
  return [...map.values()].sort((u, v) => u.year - v.year);
}

/** How many good triples each finder code contributed. */
export function triplesByFinder(records: readonly RecordTriple[] = RECORD_TRIPLES): [string, number][] {
  const map = new Map<string, number>();
  for (const r of records) map.set(r.finders, (map.get(r.finders) ?? 0) + 1);
  return [...map.entries()].sort((u, v) => v[1] - u[1]);
}
