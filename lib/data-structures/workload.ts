/**
 * Choosing a structure: the same stream of operations run on six implementations of a set of
 * integers, with each implementation's elementary steps (comparisons, probes, pointer hops and
 * element moves) counted. Inserted keys are always new (the workload guarantees it), so an
 * unsorted array, a list or a heap can insert without first searching for a duplicate. Also abstract data types as contracts (a stack and a queue each with two
 * implementations, and a broken one caught by checking the laws on random sequences), and the
 * segment tree, which answers range queries for any associative operation (a monoid).
 */
import { seededRng } from '@/lib/algorithms/core/random';
import { HashTable } from './hash-table';
import { insert as treeInsert, remove as treeRemove, type TreeNode } from './trees';
import { heapPop, heapPush } from './heap';

export type OpKind = 'insert' | 'search' | 'delete' | 'min' | 'popMin';

export const OP_KINDS: readonly { value: OpKind; label: string }[] = [
  { value: 'insert', label: 'Insert' },
  { value: 'search', label: 'Search' },
  { value: 'delete', label: 'Delete' },
  { value: 'min', label: 'Find minimum' },
  { value: 'popMin', label: 'Remove minimum' },
];

export interface WorkOp {
  kind: OpKind;
  key: number;
}

export type ImplName = 'unsorted' | 'sorted' | 'list' | 'hash' | 'avl' | 'heap';

export const IMPLS: readonly { value: ImplName; label: string }[] = [
  { value: 'unsorted', label: 'Unsorted array' },
  { value: 'sorted', label: 'Sorted array' },
  { value: 'list', label: 'Linked list' },
  { value: 'hash', label: 'Hash table' },
  { value: 'avl', label: 'Balanced tree (AVL)' },
  { value: 'heap', label: 'Binary heap' },
];

/** The answer an operation gives: found or not, or the minimum (null when empty). */
type Answer = boolean | number | null;

interface SetImpl {
  apply(op: WorkOp): { answer: Answer; cost: number };
  size(): number;
}

function unsortedArray(): SetImpl {
  const a: number[] = [];
  const scan = (k: number) => {
    for (let i = 0; i < a.length; i++) if (a[i] === k) return { i, cost: i + 1 };
    return { i: -1, cost: Math.max(1, a.length) };
  };
  const minAt = () => {
    let m = 0;
    for (let i = 1; i < a.length; i++) if (a[i] < a[m]) m = i;
    return { i: a.length ? m : -1, cost: Math.max(1, a.length) };
  };
  return {
    size: () => a.length,
    apply(op) {
      if (op.kind === 'insert') {
        a.push(op.key);
        return { answer: true, cost: 1 };
      }
      if (op.kind === 'search') {
        const s = scan(op.key);
        return { answer: s.i >= 0, cost: s.cost };
      }
      if (op.kind === 'delete') {
        const s = scan(op.key);
        if (s.i >= 0) {
          a[s.i] = a[a.length - 1];
          a.pop();
        }
        return { answer: s.i >= 0, cost: s.cost + 1 };
      }
      const m = minAt();
      const answer = m.i >= 0 ? a[m.i] : null;
      if (op.kind === 'popMin' && m.i >= 0) {
        a[m.i] = a[a.length - 1];
        a.pop();
      }
      return { answer, cost: m.cost };
    },
  };
}

/** Kept in descending order, so the minimum is at the end where removing it moves nothing. */
function sortedArray(): SetImpl {
  const a: number[] = [];
  const bsearch = (k: number) => {
    let lo = 0;
    let hi = a.length;
    let cost = 0;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      cost++;
      if (a[mid] > k) lo = mid + 1;
      else hi = mid;
    }
    return { i: lo, hit: lo < a.length && a[lo] === k, cost: Math.max(1, cost) };
  };
  return {
    size: () => a.length,
    apply(op) {
      if (op.kind === 'insert') {
        const s = bsearch(op.key);
        if (s.hit) return { answer: false, cost: s.cost };
        a.splice(s.i, 0, op.key);
        return { answer: true, cost: s.cost + (a.length - 1 - s.i) };
      }
      if (op.kind === 'search') {
        const s = bsearch(op.key);
        return { answer: s.hit, cost: s.cost };
      }
      if (op.kind === 'delete') {
        const s = bsearch(op.key);
        if (!s.hit) return { answer: false, cost: s.cost };
        a.splice(s.i, 1);
        return { answer: true, cost: s.cost + (a.length - s.i) };
      }
      const answer = a.length ? a[a.length - 1] : null;
      if (op.kind === 'popMin' && a.length) a.pop();
      return { answer, cost: 1 };
    },
  };
}

function linkedList(): SetImpl {
  type N = { key: number; next: N | null };
  let head: N | null = null;
  let n = 0;
  const walk = (k: number) => {
    let prev: N | null = null;
    let p = head;
    let cost = 0;
    while (p) {
      cost++;
      if (p.key === k) return { prev, node: p, cost };
      prev = p;
      p = p.next;
    }
    return { prev, node: null, cost: Math.max(1, cost) };
  };
  const unlink = (prev: N | null, node: N) => {
    if (prev) prev.next = node.next;
    else head = node.next;
    n--;
  };
  return {
    size: () => n,
    apply(op) {
      if (op.kind === 'insert') {
        head = { key: op.key, next: head };
        n++;
        return { answer: true, cost: 1 };
      }
      if (op.kind === 'search') {
        const w = walk(op.key);
        return { answer: !!w.node, cost: w.cost };
      }
      if (op.kind === 'delete') {
        const w = walk(op.key);
        if (w.node) unlink(w.prev, w.node);
        return { answer: !!w.node, cost: w.cost + (w.node ? 1 : 0) };
      }
      let best: N | null = null;
      let bestPrev: N | null = null;
      let prev: N | null = null;
      let cost = 0;
      for (let p = head; p; prev = p, p = p.next) {
        cost++;
        if (!best || p.key < best.key) {
          best = p;
          bestPrev = prev;
        }
      }
      const answer = best ? best.key : null;
      if (op.kind === 'popMin' && best) unlink(bestPrev, best);
      return { answer, cost: Math.max(1, cost) };
    },
  };
}

function hashSet(): SetImpl {
  const t = new HashTable({ collision: 'chaining', hash: 'fnv1a', capacity: 8, maxLoad: 1 });
  const minScan = () => {
    let m: number | null = null;
    for (const b of t.buckets) for (const k of b) if (m === null || Number(k) < m) m = Number(k);
    return { m, cost: Math.max(1, t.capacity + t.size) };
  };
  return {
    size: () => t.size,
    apply(op) {
      const key = String(op.key);
      if (op.kind === 'insert') {
        const before = t.rehashWork;
        const r = t.insert(key);
        return { answer: r.ok, cost: Math.max(1, r.probes) + (t.rehashWork - before) };
      }
      if (op.kind === 'search') {
        const r = t.find(key);
        return { answer: r.ok, cost: Math.max(1, r.probes) };
      }
      if (op.kind === 'delete') {
        const r = t.delete(key);
        return { answer: r.ok, cost: Math.max(1, r.probes) };
      }
      const s = minScan();
      if (op.kind === 'popMin' && s.m !== null) t.delete(String(s.m));
      return { answer: s.m, cost: s.cost };
    },
  };
}

function avlSet(): SetImpl {
  let root: TreeNode | null = null;
  let n = 0;
  const searchCost = (k: number) => {
    let p = root;
    let cost = 0;
    while (p) {
      cost++;
      if (p.key === k) return { hit: true, cost };
      p = k < p.key ? p.left : p.right;
    }
    return { hit: false, cost: Math.max(1, cost) };
  };
  return {
    size: () => n,
    apply(op) {
      if (op.kind === 'insert') {
        const r = treeInsert('avl', root, op.key, false);
        root = r.root;
        if (r.changed) n++;
        return { answer: r.changed, cost: Math.max(1, r.comparisons) + r.rotations };
      }
      if (op.kind === 'search') {
        const s = searchCost(op.key);
        return { answer: s.hit, cost: s.cost };
      }
      if (op.kind === 'delete') {
        const s = searchCost(op.key);
        if (!s.hit) return { answer: false, cost: s.cost };
        const r = treeRemove('avl', root, op.key, false);
        root = r.root;
        n--;
        return { answer: true, cost: Math.max(1, r.comparisons) + r.rotations };
      }
      let p = root;
      let cost = 1;
      while (p && p.left) {
        p = p.left;
        cost++;
      }
      const answer = p ? p.key : null;
      if (op.kind === 'popMin' && p) {
        const r = treeRemove('avl', root, p.key, false);
        root = r.root;
        n--;
        cost += r.comparisons + r.rotations;
      }
      return { answer, cost };
    },
  };
}

function heapSet(): SetImpl {
  let h: number[] = [];
  const scan = (k: number) => {
    for (let i = 0; i < h.length; i++) if (h[i] === k) return { i, cost: i + 1 };
    return { i: -1, cost: Math.max(1, h.length) };
  };
  return {
    size: () => h.length,
    apply(op) {
      if (op.kind === 'insert') {
        const r = heapPush(h, op.key, false);
        h = r.heap;
        return { answer: true, cost: Math.max(1, r.comparisons) };
      }
      if (op.kind === 'search') {
        const s = scan(op.key);
        return { answer: s.i >= 0, cost: s.cost };
      }
      if (op.kind === 'delete') {
        const s = scan(op.key);
        if (s.i < 0) return { answer: false, cost: s.cost };
        // Move the last item into the gap, then sift it up or down to restore heap order.
        const cost = s.cost + heapFillGap(h, s.i);
        return { answer: true, cost };
      }
      if (!h.length) return { answer: null, cost: 1 };
      const answer = h[0];
      if (op.kind === 'min') return { answer, cost: 1 };
      const r = heapPop(h, false);
      h = r.heap;
      return { answer, cost: Math.max(1, r.comparisons) };
    },
  };
}

/** Remove slot i of a min-heap in place: move the last item there and sift it; returns comparisons. */
function heapFillGap(a: number[], i: number): number {
  const last = a.pop()!;
  if (i >= a.length) return 0;
  a[i] = last;
  let cmp = 0;
  let j = i;
  while (j > 0) {
    const p = (j - 1) >> 1;
    cmp++;
    if (a[p] <= a[j]) break;
    [a[p], a[j]] = [a[j], a[p]];
    j = p;
  }
  if (j !== i) return cmp;
  for (;;) {
    const l = 2 * j + 1;
    if (l >= a.length) return cmp;
    const c = l + 1 < a.length && a[l + 1] < a[l] ? l + 1 : l;
    cmp += 2;
    if (a[j] <= a[c]) return cmp;
    [a[j], a[c]] = [a[c], a[j]];
    j = c;
  }
}

export function makeImpl(name: ImplName): SetImpl {
  switch (name) {
    case 'unsorted':
      return unsortedArray();
    case 'sorted':
      return sortedArray();
    case 'list':
      return linkedList();
    case 'hash':
      return hashSet();
    case 'avl':
      return avlSet();
    default:
      return heapSet();
  }
}

/** A seeded stream: `initial` inserts, then `count` operations drawn with the given weights. */
export function makeWorkload(initial: number, count: number, weights: Partial<Record<OpKind, number>>, seed: number): WorkOp[] {
  const rng = seededRng(seed);
  const N = Math.max(0, Math.min(5000, Math.floor(initial)));
  const C = Math.max(0, Math.min(5000, Math.floor(count)));
  const range = Math.max(16, 4 * (N + C));
  const live: number[] = [];
  const ops: WorkOp[] = [];
  const used = new Set<number>();
  // Inserted keys are always new, so no structure has to check for duplicates.
  const fresh = () => {
    for (;;) {
      const k = Math.floor(rng() * range);
      if (!used.has(k)) {
        used.add(k);
        return k;
      }
    }
  };
  const any = () => Math.floor(rng() * range);
  for (let i = 0; i < N; i++) {
    const k = fresh();
    ops.push({ kind: 'insert', key: k });
    live.push(k);
  }
  const kinds = OP_KINDS.map((o) => o.value);
  const w = kinds.map((k) => Math.max(0, weights[k] ?? 0));
  const total = w.reduce((s, x) => s + x, 0);
  for (let i = 0; i < C; i++) {
    let r = rng() * (total || 1);
    let kind: OpKind = 'search';
    if (total > 0)
      for (let j = 0; j < kinds.length; j++) {
        r -= w[j];
        if (r < 0) {
          kind = kinds[j];
          break;
        }
      }
    // Searches and deletes hit a live key half the time.
    const key = kind === 'insert' ? fresh() : !live.length || rng() < 0.5 ? any() : live[Math.floor(rng() * live.length)];
    if (kind === 'insert') live.push(key);
    ops.push({ kind, key });
  }
  return ops;
}

export interface WorkloadResult {
  name: ImplName;
  total: number;
  byKind: Record<OpKind, number>;
  answers: Answer[];
}

/** Run every operation on a fresh implementation; costs are elementary steps. */
export function runWorkload(name: ImplName, ops: readonly WorkOp[]): WorkloadResult {
  const impl = makeImpl(name);
  const byKind: Record<OpKind, number> = { insert: 0, search: 0, delete: 0, min: 0, popMin: 0 };
  const answers: Answer[] = [];
  let total = 0;
  for (const op of ops) {
    const r = impl.apply(op);
    total += r.cost;
    byKind[op.kind] += r.cost;
    answers.push(r.answer);
  }
  return { name, total, byKind, answers };
}

// ---------------------------------------------------------------------------------------------
// Abstract data types: one contract, several implementations
// ---------------------------------------------------------------------------------------------

export type AdtOp = { kind: 'add'; value: number } | { kind: 'remove' };

export interface AdtImpl {
  name: string;
  /** add then remove: a stack removes the newest, a queue the oldest. */
  add(x: number): void;
  remove(): number | null;
  /** Internal state for drawing. */
  state(): { label: string; cells: (number | null)[] }[];
}

export type AdtImplName = 'stack-array' | 'stack-list' | 'queue-ring' | 'queue-two-stacks' | 'queue-broken';

export const ADT_IMPLS: readonly { value: AdtImplName; label: string; adt: 'stack' | 'queue' }[] = [
  { value: 'stack-array', label: 'Stack: array', adt: 'stack' },
  { value: 'stack-list', label: 'Stack: linked list', adt: 'stack' },
  { value: 'queue-ring', label: 'Queue: ring buffer', adt: 'queue' },
  { value: 'queue-two-stacks', label: 'Queue: two stacks', adt: 'queue' },
  { value: 'queue-broken', label: 'Queue: a buggy one', adt: 'queue' },
];

export function makeAdt(name: AdtImplName): AdtImpl {
  if (name === 'stack-array') {
    const a: number[] = [];
    return { name, add: (x) => void a.push(x), remove: () => (a.length ? a.pop()! : null), state: () => [{ label: 'array', cells: a.slice() }] };
  }
  if (name === 'stack-list') {
    type N = { v: number; next: N | null };
    let head: N | null = null;
    return {
      name,
      add: (x) => void (head = { v: x, next: head }),
      remove: () => {
        if (!head) return null;
        const v = head.v;
        head = head.next;
        return v;
      },
      state: () => {
        const cells: number[] = [];
        for (let p = head; p; p = p.next) cells.push(p.v);
        return [{ label: 'list from head', cells }];
      },
    };
  }
  if (name === 'queue-ring') {
    let slots: (number | null)[] = new Array(4).fill(null);
    let head = 0;
    let size = 0;
    return {
      name,
      add: (x) => {
        if (size === slots.length) {
          const items = Array.from({ length: size }, (_, i) => slots[(head + i) % slots.length]);
          slots = [...items, ...new Array(size).fill(null)];
          head = 0;
        }
        slots[(head + size) % slots.length] = x;
        size++;
      },
      remove: () => {
        if (!size) return null;
        const v = slots[head]!;
        slots[head] = null;
        head = (head + 1) % slots.length;
        size--;
        return v;
      },
      state: () => [{ label: `ring (front at slot ${head})`, cells: slots.slice() }],
    };
  }
  if (name === 'queue-two-stacks') {
    const inbox: number[] = [];
    const outbox: number[] = [];
    return {
      name,
      add: (x) => void inbox.push(x),
      remove: () => {
        if (!outbox.length) while (inbox.length) outbox.push(inbox.pop()!);
        return outbox.length ? outbox.pop()! : null;
      },
      state: () => [
        { label: 'in-stack', cells: inbox.slice() },
        { label: 'out-stack', cells: outbox.slice() },
      ],
    };
  }
  // A queue with a subtle bug: it refills the out-stack before it is empty, so new items jump ahead.
  const inbox: number[] = [];
  const outbox: number[] = [];
  return {
    name,
    add: (x) => void inbox.push(x),
    remove: () => {
      while (inbox.length) outbox.push(inbox.pop()!);
      return outbox.length ? outbox.pop()! : null;
    },
    state: () => [
      { label: 'in-stack', cells: inbox.slice() },
      { label: 'out-stack', cells: outbox.slice() },
    ],
  };
}

/** What the abstract type promises: the reference answer for each remove. */
export function referenceAnswers(adt: 'stack' | 'queue', ops: readonly AdtOp[]): (number | null)[] {
  const items: number[] = [];
  const out: (number | null)[] = [];
  for (const op of ops) {
    if (op.kind === 'add') items.push(op.value);
    else out.push(items.length ? (adt === 'stack' ? items.pop()! : items.shift()!) : null);
  }
  return out;
}

export function runAdt(name: AdtImplName, ops: readonly AdtOp[]): (number | null)[] {
  const impl = makeAdt(name);
  const out: (number | null)[] = [];
  for (const op of ops) {
    if (op.kind === 'add') impl.add(op.value);
    else out.push(impl.remove());
  }
  return out;
}

/**
 * Test an implementation against its contract on random sequences of growing length, returning the
 * shortest failing sequence found (or null if `trials` sequences all pass).
 */
export function findCounterexample(name: AdtImplName, trials: number, seed: number): AdtOp[] | null {
  const adt = ADT_IMPLS.find((a) => a.value === name)!.adt;
  const rng = seededRng(seed);
  for (let t = 0; t < trials; t++) {
    const len = 2 + Math.floor(t / 20);
    const ops: AdtOp[] = [];
    let next = 1;
    for (let i = 0; i < len; i++) ops.push(rng() < 0.55 ? { kind: 'add', value: next++ } : { kind: 'remove' });
    const want = referenceAnswers(adt, ops);
    const got = runAdt(name, ops);
    if (want.some((w, i) => w !== got[i])) {
      // Trim trailing operations after the first wrong answer.
      let removes = 0;
      const firstBad = want.findIndex((w, i) => w !== got[i]);
      const cut = ops.findIndex((op) => op.kind === 'remove' && removes++ === firstBad);
      return ops.slice(0, cut + 1);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Segment trees over a monoid
// ---------------------------------------------------------------------------------------------

export type CombineName = 'sum' | 'min' | 'max' | 'gcd' | 'subtract' | 'average';

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

/** Each operation with its identity (if it has one). Subtraction and averaging are not associative. */
export const COMBINES: Record<CombineName, { label: string; op: (a: number, b: number) => number; identity: number; associative: boolean }> = {
  sum: { label: 'Sum', op: (a, b) => a + b, identity: 0, associative: true },
  min: { label: 'Minimum', op: (a, b) => Math.min(a, b), identity: Infinity, associative: true },
  max: { label: 'Maximum', op: (a, b) => Math.max(a, b), identity: -Infinity, associative: true },
  gcd: { label: 'Greatest common divisor', op: gcd, identity: 0, associative: true },
  subtract: { label: 'Subtract', op: (a, b) => a - b, identity: 0, associative: false },
  average: { label: 'Average of two', op: (a, b) => (a + b) / 2, identity: NaN, associative: false },
};

/** Fold left to right: the answer the range query should give. */
export function foldRange(name: CombineName, values: readonly number[], lo: number, hi: number): number {
  const { op } = COMBINES[name];
  let acc = values[lo];
  for (let i = lo + 1; i <= hi; i++) acc = op(acc, values[i]);
  return acc;
}

export interface SegmentTree {
  n: number;
  /** Node 1 is the root; node v has children 2v and 2v + 1 and covers [lo[v], hi[v]]. */
  value: number[];
  lo: number[];
  hi: number[];
  combine: CombineName;
}

export function buildSegmentTree(name: CombineName, values: readonly number[]): SegmentTree {
  const n = values.length;
  const size = 4 * Math.max(1, n);
  const t: SegmentTree = { n, value: new Array(size).fill(NaN), lo: new Array(size).fill(-1), hi: new Array(size).fill(-1), combine: name };
  const { op } = COMBINES[name];
  const build = (v: number, l: number, r: number) => {
    t.lo[v] = l;
    t.hi[v] = r;
    if (l === r) {
      t.value[v] = values[l];
      return;
    }
    const m = (l + r) >> 1;
    build(2 * v, l, m);
    build(2 * v + 1, m + 1, r);
    t.value[v] = op(t.value[2 * v], t.value[2 * v + 1]);
  };
  if (n) build(1, 0, n - 1);
  return t;
}

/** Combine [lo, hi] from O(log n) stored nodes, left to right. Returns the nodes used and visited. */
export function segmentQuery(t: SegmentTree, lo: number, hi: number): { value: number; used: number[]; visited: number[] } {
  const { op } = COMBINES[t.combine];
  const used: number[] = [];
  const visited: number[] = [];
  const go = (v: number): void => {
    if (t.hi[v] < lo || t.lo[v] > hi || t.lo[v] < 0) return;
    visited.push(v);
    if (lo <= t.lo[v] && t.hi[v] <= hi) {
      used.push(v);
      return;
    }
    go(2 * v);
    go(2 * v + 1);
  };
  if (t.n) go(1);
  let value = NaN;
  used.forEach((v, i) => (value = i ? op(value, t.value[v]) : t.value[v]));
  return { value, used, visited };
}

/** Change one value and recompute the nodes above it: O(log n). Returns the nodes rewritten. */
export function segmentUpdate(t: SegmentTree, index: number, x: number): number[] {
  const { op } = COMBINES[t.combine];
  const path: number[] = [];
  let v = 1;
  while (t.lo[v] !== t.hi[v]) {
    path.push(v);
    v = index <= t.hi[2 * v] ? 2 * v : 2 * v + 1;
  }
  t.value[v] = x;
  path.reverse();
  for (const u of path) t.value[u] = op(t.value[2 * u], t.value[2 * u + 1]);
  return [v, ...path];
}
