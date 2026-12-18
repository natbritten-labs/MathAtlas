/**
 * A singly linked list kept in an explicit pool of memory cells, so the demos can draw where each
 * node lives and which pointer an operation rewrites; Floyd's and Brent's cycle detection on any
 * sequence x → f(x); and a cost model comparing a linked list with an array when inserting in the
 * middle, counted in cache misses on the How Computers Work cache simulator.
 */
import { Cache, type CacheConfig } from '@/lib/computers/cache';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';

export interface ListNode {
  value: number;
  /** Index of the next node in the pool, or −1 for the end of the list. */
  next: number;
}

export interface LinkedList {
  pool: (ListNode | null)[];
  head: number;
}

export interface ListOpResult {
  list: LinkedList;
  /** Pool cells visited, in order, walking from the head. */
  walk: number[];
  /** Pool cell whose pointer was rewritten (−1 for the head pointer). */
  rewired: number | null;
  /** Pool cell allocated or freed. */
  cell: number | null;
  ok: boolean;
}

/** A list holding `values` in order, with nodes scattered over a pool of `poolSize` cells (seeded). */
export function makeList(values: readonly number[], poolSize: number, seed: number): LinkedList {
  const size = Math.max(values.length, Math.floor(poolSize));
  const cells = shuffled(
    Array.from({ length: size }, (_, i) => i),
    seededRng(seed),
  ).slice(0, values.length);
  const pool: (ListNode | null)[] = new Array(size).fill(null);
  values.forEach((v, i) => {
    pool[cells[i]] = { value: v, next: i + 1 < values.length ? cells[i + 1] : -1 };
  });
  return { pool, head: values.length ? cells[0] : -1 };
}

/** The values in list order, following pointers (stops after pool.length steps, in case of a cycle). */
export function listValues(list: LinkedList): number[] {
  const out: number[] = [];
  let p = list.head;
  for (let steps = 0; p >= 0 && steps <= list.pool.length; steps++) {
    out.push(list.pool[p]!.value);
    p = list.pool[p]!.next;
  }
  return out;
}

function clone(list: LinkedList): LinkedList {
  return { head: list.head, pool: list.pool.map((n) => (n ? { ...n } : null)) };
}

/** Walk to position `index` (0 = head), returning the cells visited. */
function walkTo(list: LinkedList, index: number): number[] {
  const walk: number[] = [];
  let p = list.head;
  for (let i = 0; i < index && p >= 0; i++) {
    walk.push(p);
    p = list.pool[p]!.next;
  }
  return walk;
}

/** Insert `value` so it becomes the node at position `index`, in the first free cell at or after `preferredCell`. */
export function insertAt(list: LinkedList, index: number, value: number, preferredCell = 0): ListOpResult {
  const len = listValues(list).length;
  if (index < 0 || index > len) return { list, walk: [], rewired: null, cell: null, ok: false };
  const free = list.pool.findIndex((n, i) => n === null && i >= preferredCell);
  const cell = free >= 0 ? free : list.pool.indexOf(null);
  if (cell < 0) return { list, walk: [], rewired: null, cell: null, ok: false };
  const out = clone(list);
  const walk = walkTo(out, index);
  if (index === 0) {
    out.pool[cell] = { value, next: out.head };
    out.head = cell;
    return { list: out, walk, rewired: -1, cell, ok: true };
  }
  const prev = walk[walk.length - 1];
  out.pool[cell] = { value, next: out.pool[prev]!.next };
  out.pool[prev]!.next = cell;
  return { list: out, walk, rewired: prev, cell, ok: true };
}

/** Delete the node at position `index`, freeing its cell. */
export function deleteAt(list: LinkedList, index: number): ListOpResult {
  const len = listValues(list).length;
  if (index < 0 || index >= len) return { list, walk: [], rewired: null, cell: null, ok: false };
  const out = clone(list);
  const walk = walkTo(out, index);
  if (index === 0) {
    const cell = out.head;
    out.head = out.pool[cell]!.next;
    out.pool[cell] = null;
    return { list: out, walk, rewired: -1, cell, ok: true };
  }
  const prev = walk[walk.length - 1];
  const cell = out.pool[prev]!.next;
  out.pool[prev]!.next = out.pool[cell]!.next;
  out.pool[cell] = null;
  return { list: out, walk, rewired: prev, cell, ok: true };
}

/** Reverse the list in place by turning every pointer round: n pointer writes, no copying. */
export function reverse(list: LinkedList): LinkedList {
  const out = clone(list);
  let prev = -1;
  let p = out.head;
  for (let steps = 0; p >= 0 && steps <= out.pool.length; steps++) {
    const next = out.pool[p]!.next;
    out.pool[p]!.next = prev;
    prev = p;
    p = next;
  }
  out.head = prev;
  return out;
}

// ---------------------------------------------------------------------------------------------
// Cycle detection
// ---------------------------------------------------------------------------------------------

export interface FloydStep {
  tortoise: number;
  hare: number;
  phase: 'meet' | 'find-start' | 'measure';
}

export interface CycleResult {
  /** Steps before the cycle begins (the tail length μ). */
  mu: number;
  /** Length of the cycle λ. */
  lambda: number;
  /** Evaluations of f made by the method. */
  evaluations: number;
  steps: FloydStep[];
}

/**
 * Floyd's tortoise and hare on x₀, f(x₀), f(f(x₀)), …: the hare moves two steps for each of the
 * tortoise's one until they meet inside the cycle; then a pointer from x₀ and one from the meeting
 * point, moving together, meet exactly at the cycle's start; then one lap measures its length.
 * Uses O(1) memory. `f` must map the finite set it is given into itself.
 */
export function floyd(f: (x: number) => number, x0: number, maxSteps = 1_000_000): CycleResult {
  const steps: FloydStep[] = [];
  const record = steps.length < 4000;
  let evaluations = 0;
  const F = (x: number) => {
    evaluations++;
    return f(x);
  };
  let t = F(x0);
  let h = F(F(x0));
  if (record) steps.push({ tortoise: t, hare: h, phase: 'meet' });
  let guard = 0;
  while (t !== h && guard++ < maxSteps) {
    t = F(t);
    h = F(F(h));
    if (steps.length < 4000) steps.push({ tortoise: t, hare: h, phase: 'meet' });
  }
  let mu = 0;
  t = x0;
  while (t !== h && guard++ < maxSteps) {
    t = F(t);
    h = F(h);
    mu++;
    if (steps.length < 4000) steps.push({ tortoise: t, hare: h, phase: 'find-start' });
  }
  let lambda = 1;
  h = F(t);
  if (steps.length < 4000) steps.push({ tortoise: t, hare: h, phase: 'measure' });
  while (t !== h && guard++ < maxSteps) {
    h = F(h);
    lambda++;
    if (steps.length < 4000) steps.push({ tortoise: t, hare: h, phase: 'measure' });
  }
  return { mu, lambda, evaluations, steps };
}

/** Brent's (1980) method: a teleporting tortoise jumps to the hare at each power of two. Same answer, fewer evaluations. */
export function brent(f: (x: number) => number, x0: number, maxSteps = 1_000_000): Omit<CycleResult, 'steps'> {
  let evaluations = 0;
  const F = (x: number) => {
    evaluations++;
    return f(x);
  };
  let power = 1;
  let lambda = 1;
  let t = x0;
  let h = F(x0);
  let guard = 0;
  while (t !== h && guard++ < maxSteps) {
    if (power === lambda) {
      t = h;
      power *= 2;
      lambda = 0;
    }
    h = F(h);
    lambda++;
  }
  let mu = 0;
  t = x0;
  h = x0;
  for (let i = 0; i < lambda; i++) h = F(h);
  while (t !== h && guard++ < maxSteps) {
    t = F(t);
    h = F(h);
    mu++;
  }
  return { mu, lambda, evaluations };
}

/** The tail and cycle lengths by brute force, remembering every value seen. For checking. */
export function cycleByMemory(f: (x: number) => number, x0: number, maxSteps = 1_000_000): { mu: number; lambda: number } {
  const seen = new Map<number, number>();
  let x = x0;
  for (let i = 0; i <= maxSteps; i++) {
    const first = seen.get(x);
    if (first !== undefined) return { mu: first, lambda: i - first };
    seen.set(x, i);
    x = f(x);
  }
  return { mu: NaN, lambda: NaN };
}

/** A "rho": a tail of length mu leading into a cycle of length lambda, as a successor array on mu + lambda nodes. */
export function rhoShape(mu: number, lambda: number): number[] {
  const m = Math.max(0, Math.floor(mu));
  const l = Math.max(1, Math.floor(lambda));
  const n = m + l;
  return Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : m));
}

// ---------------------------------------------------------------------------------------------
// Array against linked list, counted in cache misses
// ---------------------------------------------------------------------------------------------

export const DEMO_CACHE: CacheConfig = { sets: 64, ways: 4, blockSize: 64, policy: 'LRU' };
/** Cycles charged per access in the cost model: a hit in cache, a miss to main memory. */
export const HIT_CYCLES = 1;
export const MISS_CYCLES = 100;

export interface InsertCost {
  /** Memory reads and writes. */
  accesses: number;
  misses: number;
  cycles: number;
}

/**
 * The cost of inserting at position k of n 8-byte elements. The array shifts the n − k elements
 * after k one place right (a read and a write each, moving through memory in order). The list
 * walks k nodes from the head, each a 16-byte node at a random address (as after many inserts and
 * deletes), then writes two pointers. Both run on a cold cache.
 */
export function insertCost(kind: 'array' | 'list', n: number, k: number, seed = 3): InsertCost {
  const N = Math.max(1, Math.min(200_000, Math.floor(n)));
  const K = Math.max(0, Math.min(N, Math.floor(k)));
  const cache = new Cache(DEMO_CACHE, seed);
  let accesses = 0;
  const touch = (address: number) => {
    accesses++;
    cache.access(address);
  };
  if (kind === 'array') {
    for (let i = N - 1; i >= K; i--) {
      touch(i * 8);
      touch((i + 1) * 8);
    }
    touch(K * 8);
  } else {
    const order = shuffled(
      Array.from({ length: N }, (_, i) => i),
      seededRng(seed),
    );
    for (let i = 0; i < K; i++) touch(order[i] * 16);
    touch(N * 16);
    touch((K > 0 ? order[K - 1] : N + 1) * 16);
  }
  return { accesses, misses: cache.misses, cycles: cache.hits * HIT_CYCLES + cache.misses * MISS_CYCLES };
}
