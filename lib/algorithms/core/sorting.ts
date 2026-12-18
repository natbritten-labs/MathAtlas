/**
 * Instrumented comparison sorts. Each sort runs on a copy of its input and counts every comparison,
 * swap and array write. With `record`, it also keeps the sequence of events (compare, swap, write,
 * pivot, active range, settled position) so a demo can replay the run one step at a time; the event
 * list is capped, and the counts carry on past the cap. With `logValues`, it keeps the values
 * compared and the outcome, which is what the decision-tree builder needs.
 */
import { seededRng } from './random';

export type SortEvent =
  | { t: 'compare'; i: number; j: number }
  | { t: 'swap'; i: number; j: number }
  | { t: 'write'; i: number; v: number }
  | { t: 'pivot'; i: number }
  | { t: 'range'; lo: number; hi: number }
  | { t: 'settled'; i: number };

export type SortAlgorithm = 'insertion' | 'selection' | 'bubble' | 'merge' | 'quick';
export type PivotRule = 'first' | 'last' | 'median3' | 'random';
export type PartitionScheme = 'lomuto' | 'hoare';

export interface SortOptions {
  record?: boolean;
  /** Most events kept when recording (default 200 000). */
  maxEvents?: number;
  logValues?: boolean;
  pivot?: PivotRule;
  scheme?: PartitionScheme;
  /** Seed for random pivots. */
  seed?: number;
}

export interface SortRun {
  output: number[];
  comparisons: number;
  swaps: number;
  writes: number;
  events: SortEvent[];
  /** True if events were dropped because of the cap. */
  truncated: boolean;
  /** Values compared and whether the first was smaller, in order (with logValues). */
  log: [number, number, boolean][];
  /** Deepest recursion (merge sort and quicksort), 0 for the simple sorts. */
  depth: number;
}

class Recorder {
  readonly a: number[];
  comparisons = 0;
  swaps = 0;
  writes = 0;
  depth = 0;
  readonly events: SortEvent[] = [];
  truncated = false;
  readonly log: [number, number, boolean][] = [];
  constructor(
    input: readonly number[],
    private readonly record: boolean,
    private readonly cap: number,
    private readonly logValues: boolean,
  ) {
    this.a = input.slice();
  }
  note(e: SortEvent) {
    if (!this.record) return;
    if (this.events.length < this.cap) this.events.push(e);
    else this.truncated = true;
  }
  /** Is x < y? Counts one comparison; i and j are where the values sit, for the replay. */
  lessValues(x: number, y: number, i: number, j: number): boolean {
    this.comparisons++;
    this.note({ t: 'compare', i, j });
    const r = x < y;
    if (this.logValues) this.log.push([x, y, r]);
    return r;
  }
  less(i: number, j: number): boolean {
    return this.lessValues(this.a[i], this.a[j], i, j);
  }
  swap(i: number, j: number) {
    if (i === j) return;
    this.swaps++;
    this.note({ t: 'swap', i, j });
    const t = this.a[i];
    this.a[i] = this.a[j];
    this.a[j] = t;
  }
  write(i: number, v: number) {
    this.writes++;
    this.note({ t: 'write', i, v });
    this.a[i] = v;
  }
  finish(): SortRun {
    return {
      output: this.a,
      comparisons: this.comparisons,
      swaps: this.swaps,
      writes: this.writes,
      events: this.events,
      truncated: this.truncated,
      log: this.log,
      depth: this.depth,
    };
  }
}

/** Insertion sort by adjacent swaps: each element sinks left until the one before it is not larger. */
function insertion(r: Recorder) {
  const n = r.a.length;
  for (let i = 1; i < n; i++) {
    for (let j = i; j > 0 && r.less(j, j - 1); j--) r.swap(j, j - 1);
  }
  for (let i = 0; i < n; i++) r.note({ t: 'settled', i });
}

/** Selection sort: find the smallest remaining element and swap it into place. */
function selection(r: Recorder) {
  const n = r.a.length;
  for (let i = 0; i < n - 1; i++) {
    let m = i;
    for (let j = i + 1; j < n; j++) if (r.less(j, m)) m = j;
    r.swap(i, m);
    r.note({ t: 'settled', i });
  }
  if (n > 0) r.note({ t: 'settled', i: n - 1 });
}

/** Bubble sort with the early exit: stop after a pass with no swaps. */
function bubble(r: Recorder) {
  const n = r.a.length;
  for (let end = n - 1; end > 0; end--) {
    let swapped = false;
    for (let j = 0; j < end; j++) {
      if (r.less(j + 1, j)) {
        r.swap(j, j + 1);
        swapped = true;
      }
    }
    r.note({ t: 'settled', i: end });
    if (!swapped) {
      for (let i = 0; i < end; i++) r.note({ t: 'settled', i });
      return;
    }
  }
  if (n > 0) r.note({ t: 'settled', i: 0 });
}

/** Top-down merge sort. The merge reads from a copy of the range and writes back in order. */
function merge(r: Recorder) {
  const sort = (lo: number, hi: number, depth: number) => {
    if (depth > r.depth) r.depth = depth;
    if (hi - lo < 2) return;
    const mid = (lo + hi) >>> 1;
    sort(lo, mid, depth + 1);
    sort(mid, hi, depth + 1);
    r.note({ t: 'range', lo, hi });
    const left = r.a.slice(lo, mid);
    const right = r.a.slice(mid, hi);
    let i = 0;
    let j = 0;
    let k = lo;
    while (i < left.length && j < right.length) {
      // Take from the right only if strictly smaller, which keeps the sort stable.
      if (r.lessValues(right[j], left[i], mid + j, lo + i)) r.write(k++, right[j++]);
      else r.write(k++, left[i++]);
    }
    while (i < left.length) r.write(k++, left[i++]);
    while (j < right.length) r.write(k++, right[j++]);
  };
  sort(0, r.a.length, 0);
  for (let i = 0; i < r.a.length; i++) r.note({ t: 'settled', i });
}

function choosePivot(r: Recorder, lo: number, hi: number, rule: PivotRule, rand: () => number): number {
  switch (rule) {
    case 'first':
      return lo;
    case 'last':
      return hi;
    case 'random':
      return lo + Math.floor(rand() * (hi - lo + 1));
    case 'median3': {
      const mid = (lo + hi) >>> 1;
      // The median of a[lo], a[mid], a[hi], found with at most three comparisons.
      const ab = r.less(lo, mid);
      const bc = r.less(mid, hi);
      if (ab === bc) return mid;
      const ac = r.less(lo, hi);
      return ab === ac ? hi : lo;
    }
  }
}

/**
 * Quicksort with an explicit stack. Lomuto moves the pivot to the end and sweeps once; Hoare moves
 * it to the front and closes in from both ends, then drops the pivot into place.
 */
function quick(r: Recorder, rule: PivotRule, scheme: PartitionScheme, seed: number) {
  const rand = seededRng(seed);
  const stack: [number, number, number][] = [[0, r.a.length - 1, 0]];
  while (stack.length) {
    const [lo, hi, depth] = stack.pop()!;
    if (depth > r.depth) r.depth = depth;
    if (lo > hi) continue;
    if (lo === hi) {
      r.note({ t: 'settled', i: lo });
      continue;
    }
    r.note({ t: 'range', lo, hi });
    const p = choosePivot(r, lo, hi, rule, rand);
    let at: number;
    if (scheme === 'lomuto') {
      r.swap(p, hi);
      r.note({ t: 'pivot', i: hi });
      let store = lo;
      for (let j = lo; j < hi; j++) {
        if (r.less(j, hi)) r.swap(store++, j);
      }
      r.swap(store, hi);
      at = store;
    } else {
      r.swap(p, lo);
      r.note({ t: 'pivot', i: lo });
      let i = lo + 1;
      let j = hi;
      for (;;) {
        while (i <= j && r.less(i, lo)) i++;
        while (i <= j && r.less(lo, j)) j--;
        if (i >= j) break;
        r.swap(i++, j--);
      }
      r.swap(lo, j);
      at = j;
    }
    r.note({ t: 'settled', i: at });
    // Push the larger side first so the smaller is handled next and the stack stays short.
    const left: [number, number, number] = [lo, at - 1, depth + 1];
    const right: [number, number, number] = [at + 1, hi, depth + 1];
    if (at - lo > hi - at) stack.push(left, right);
    else stack.push(right, left);
  }
}

/** Run a sort on a copy of `input`. */
export function runSort(algorithm: SortAlgorithm, input: readonly number[], options: SortOptions = {}): SortRun {
  const r = new Recorder(input, options.record ?? false, options.maxEvents ?? 200_000, options.logValues ?? false);
  switch (algorithm) {
    case 'insertion':
      insertion(r);
      break;
    case 'selection':
      selection(r);
      break;
    case 'bubble':
      bubble(r);
      break;
    case 'merge':
      merge(r);
      break;
    case 'quick':
      quick(r, options.pivot ?? 'random', options.scheme ?? 'lomuto', options.seed ?? 1);
      break;
  }
  return r.finish();
}

export const SORT_NAMES: Record<SortAlgorithm, string> = {
  insertion: 'Insertion sort',
  selection: 'Selection sort',
  bubble: 'Bubble sort',
  merge: 'Merge sort',
  quick: 'Quicksort',
};

/** Apply one recorded event to an array (in place). Returns the array for chaining. */
export function applyEvent(a: number[], e: SortEvent): number[] {
  if (e.t === 'swap') {
    const t = a[e.i];
    a[e.i] = a[e.j];
    a[e.j] = t;
  } else if (e.t === 'write') a[e.i] = e.v;
  return a;
}

/** The state of a replay after the first `step` events: the array, the counts so far, and highlights. */
export interface ReplayState {
  values: number[];
  comparisons: number;
  swaps: number;
  writes: number;
  last: SortEvent | null;
  settled: boolean[];
  range: { lo: number; hi: number } | null;
  pivot: number | null;
}

export function replay(input: readonly number[], events: readonly SortEvent[], step: number): ReplayState {
  const values = input.slice();
  const settled = new Array<boolean>(input.length).fill(false);
  let comparisons = 0;
  let swaps = 0;
  let writes = 0;
  let range: ReplayState['range'] = null;
  let pivot: number | null = null;
  const upto = Math.max(0, Math.min(step, events.length));
  for (let k = 0; k < upto; k++) {
    const e = events[k];
    if (e.t === 'compare') comparisons++;
    else if (e.t === 'swap') {
      swaps++;
      if (pivot === e.i) pivot = e.j;
      else if (pivot === e.j) pivot = e.i;
    } else if (e.t === 'write') writes++;
    else if (e.t === 'settled') {
      settled[e.i] = true;
      if (pivot === e.i) pivot = null;
    } else if (e.t === 'range') range = { lo: e.lo, hi: e.hi };
    else if (e.t === 'pivot') pivot = e.i;
    applyEvent(values, e);
  }
  return { values, comparisons, swaps, writes, last: upto > 0 ? events[upto - 1] : null, settled, range, pivot };
}

/** Is the array in non-decreasing order? */
export function isSorted(a: readonly number[]): boolean {
  for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1]) return false;
  return true;
}
