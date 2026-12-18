/**
 * Binary min-heaps stored in an array (Williams, 1964): the children of slot i are 2i + 1 and
 * 2i + 2, and every parent is no larger than its children. Push sifts a new item up; pop moves the
 * last item to the root and sifts it down. Every comparison and swap is recorded so the demos can
 * step through them, and counted so building by repeated pushes can be raced against Floyd's (1964)
 * bottom-up heapify.
 */

export interface HeapStep {
  heap: number[];
  /** Slots compared (or being placed). */
  focus: number[];
  kind: 'compare' | 'swap' | 'place' | 'remove' | 'done';
  note: string;
}

export interface HeapRun {
  heap: number[];
  steps: HeapStep[];
  comparisons: number;
  swaps: number;
}

const parent = (i: number) => (i - 1) >> 1;
const MAX_STEPS = 5000;

/** Every parent no larger than its children. */
export function isMinHeap(a: readonly number[]): boolean {
  for (let i = 1; i < a.length; i++) if (a[parent(i)] > a[i]) return false;
  return true;
}

function siftUp(a: number[], i: number, run: HeapRun, record: boolean) {
  while (i > 0) {
    const p = parent(i);
    run.comparisons++;
    if (record && run.steps.length < MAX_STEPS) run.steps.push({ heap: a.slice(), focus: [i, p], kind: 'compare', note: `Compare ${a[i]} with its parent ${a[p]}.` });
    if (a[p] <= a[i]) break;
    [a[p], a[i]] = [a[i], a[p]];
    run.swaps++;
    if (record && run.steps.length < MAX_STEPS) run.steps.push({ heap: a.slice(), focus: [p, i], kind: 'swap', note: `${a[p]} is smaller than its parent: swap them.` });
    i = p;
  }
}

function siftDown(a: number[], i: number, n: number, run: HeapRun, record: boolean) {
  for (;;) {
    const l = 2 * i + 1;
    const r = l + 1;
    if (l >= n) return;
    let c = l;
    if (r < n) {
      run.comparisons++;
      if (a[r] < a[l]) c = r;
    }
    run.comparisons++;
    if (record && run.steps.length < MAX_STEPS)
      run.steps.push({ heap: a.slice(), focus: [i, c], kind: 'compare', note: `Compare ${a[i]} with its ${r < n ? 'smaller' : 'only'} child ${a[c]}.` });
    if (a[i] <= a[c]) return;
    [a[i], a[c]] = [a[c], a[i]];
    run.swaps++;
    if (record && run.steps.length < MAX_STEPS) run.steps.push({ heap: a.slice(), focus: [c, i], kind: 'swap', note: `${a[c]} is larger than its child: swap them.` });
    i = c;
  }
}

/** Push one value. */
export function heapPush(heap: readonly number[], value: number, record = true): HeapRun {
  const a = [...heap, value];
  const run: HeapRun = { heap: a, steps: [], comparisons: 0, swaps: 0 };
  if (record) run.steps.push({ heap: a.slice(), focus: [a.length - 1], kind: 'place', note: `Put ${value} in the next free slot, ${a.length - 1}.` });
  siftUp(a, a.length - 1, run, record);
  if (record) run.steps.push({ heap: a.slice(), focus: [], kind: 'done', note: `Done: ${run.comparisons} comparison${run.comparisons === 1 ? '' : 's'}, ${run.swaps} swap${run.swaps === 1 ? '' : 's'}.` });
  return run;
}

/** Pop the minimum. */
export function heapPop(heap: readonly number[], record = true): HeapRun & { min: number | null } {
  if (!heap.length) return { heap: [], steps: [], comparisons: 0, swaps: 0, min: null };
  const a = heap.slice();
  const min = a[0];
  const last = a.pop()!;
  const run: HeapRun = { heap: a, steps: [], comparisons: 0, swaps: 0 };
  if (a.length) {
    a[0] = last;
    if (record) run.steps.push({ heap: a.slice(), focus: [0], kind: 'remove', note: `Take the minimum ${min} from the root; move the last item, ${last}, up to the root.` });
    siftDown(a, 0, a.length, run, record);
  } else if (record) run.steps.push({ heap: [], focus: [], kind: 'remove', note: `Take ${min}; the heap is now empty.` });
  if (record) run.steps.push({ heap: a.slice(), focus: [], kind: 'done', note: `Removed ${min}: ${run.comparisons} comparison${run.comparisons === 1 ? '' : 's'}, ${run.swaps} swap${run.swaps === 1 ? '' : 's'}.` });
  return { ...run, min };
}

/** Build a heap by pushing the values one at a time: O(n log n) comparisons in the worst case. */
export function buildByPushes(values: readonly number[]): HeapRun {
  const a: number[] = [];
  const run: HeapRun = { heap: a, steps: [], comparisons: 0, swaps: 0 };
  for (const v of values) {
    a.push(v);
    siftUp(a, a.length - 1, run, false);
  }
  return run;
}

/** Floyd's heapify: sift down every parent from the last one back to the root. At most 2n comparisons. */
export function heapify(values: readonly number[], record = false): HeapRun {
  const a = values.slice();
  const run: HeapRun = { heap: a, steps: [], comparisons: 0, swaps: 0 };
  for (let i = parent(a.length - 1); i >= 0; i--) siftDown(a, i, a.length, run, record);
  return run;
}

/**
 * Heapsort into ascending order with a max-heap built in place, recorded step by step: heapify,
 * then repeatedly swap the maximum to the end of the unsorted part and sift the new root down.
 */
export function heapsort(values: readonly number[], record = true): { sorted: number[]; steps: HeapStep[]; comparisons: number; swaps: number; heapEnd: number[] } {
  // Run the min-heap code on negated values: a min-heap of −x is a max-heap of x.
  const a = values.map((v) => -v);
  const run: HeapRun = { heap: a, steps: [], comparisons: 0, swaps: 0 };
  const heapEnd: number[] = [];
  const snap = (focus: number[], kind: HeapStep['kind'], note: string, end: number) => {
    if (record && run.steps.length < MAX_STEPS) {
      run.steps.push({ heap: a.map((v) => -v), focus, kind, note });
      heapEnd.push(end);
    }
  };
  const n = a.length;
  const sub: HeapRun = { heap: a, steps: [], comparisons: 0, swaps: 0 };
  for (let i = parent(n - 1); i >= 0; i--) {
    siftDown(a, i, n, sub, false);
    snap([i], 'compare', `Heapify: sift ${-a[i]} down from slot ${i}.`, n);
  }
  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    sub.swaps++;
    snap([0, end], 'swap', `The largest, ${-a[end]}, is at the root: swap it to slot ${end}, its final place.`, end);
    siftDown(a, 0, end, sub, false);
    snap([0], 'compare', `Sift the new root down through the remaining ${end} item${end === 1 ? '' : 's'}.`, end);
  }
  snap([], 'done', `Sorted with ${sub.comparisons} comparisons.`, 0);
  return { sorted: a.map((v) => -v), steps: run.steps, comparisons: sub.comparisons, swaps: sub.swaps, heapEnd };
}
