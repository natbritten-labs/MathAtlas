/**
 * Searching for narrow admissible k-tuples by a greedy sieve.
 *
 * Take an interval of integers [s, s + W]. For each prime p ≤ k in turn, delete the residue class
 * mod p that holds the fewest surviving numbers. What survives misses a class mod every p ≤ k, and a
 * set of k numbers cannot cover every class of a prime p > k, so any k survivors form an admissible
 * tuple. Slide the interval (the shift s matters a great deal) and keep the narrowest run of k
 * consecutive survivors. This is the “greedy” family of methods that Polymath8 used; it gives an
 * upper bound for H(k), the true minimum, which was found by exhaustive search (Engelsma, k ≤ 342).
 */
import { primesUpTo } from '@/lib/abc/factor';
import { isAdmissible } from './admissible';

export interface GreedyResult {
  tuple: number[];
  width: number;
  shift: number;
}

/** One greedy sieve of [s, s + W]; returns the narrowest admissible run of k survivors, or null. */
export function greedyWindow(k: number, s: number, W: number): GreedyResult | null {
  if (k < 1) return null;
  if (k === 1) return { tuple: [0], width: 0, shift: s };
  let alive: number[] = [];
  for (let n = s; n <= s + W; n++) alive.push(n);
  for (const p of primesUpTo(k)) {
    const counts = new Array<number>(p).fill(0);
    for (const n of alive) counts[((n % p) + p) % p]++;
    let best = 0;
    for (let r = 1; r < p; r++) if (counts[r] < counts[best]) best = r;
    alive = alive.filter((n) => ((n % p) + p) % p !== best);
    if (alive.length < k) return null;
  }
  let bestI = -1;
  let bestW = Infinity;
  for (let i = 0; i + k - 1 < alive.length; i++) {
    const w = alive[i + k - 1] - alive[i];
    if (w < bestW) {
      bestW = w;
      bestI = i;
    }
  }
  if (bestI < 0) return null;
  const base = alive[bestI];
  return { tuple: alive.slice(bestI, bestI + k).map((n) => n - base), width: bestW, shift: s };
}

/** A window long enough to leave k survivors: about k log k, generously. */
export function defaultWindow(k: number): number {
  return Math.max(12, Math.ceil(2.2 * k * Math.log(Math.max(3, k)) + 20));
}

export interface TupleSearch {
  k: number;
  W: number;
  /** Shifts run from −W to +W. */
  nextShift: number;
  lastShift: number;
  best: GreedyResult | null;
  tried: number;
  done: boolean;
}

export function createTupleSearch(k: number, W = defaultWindow(k)): TupleSearch {
  const kk = Math.max(1, Math.min(400, Math.floor(k)));
  const w = Math.max(4, Math.floor(W));
  return { k: kk, W: w, nextShift: -w, lastShift: w, best: null, tried: 0, done: false };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Try shifts for about `budgetMs`; true while there are more to try. */
export function stepTupleSearch(t: TupleSearch, budgetMs: number): boolean {
  if (t.done) return false;
  const t0 = now();
  while (t.nextShift <= t.lastShift) {
    const r = greedyWindow(t.k, t.nextShift, t.W);
    t.nextShift++;
    t.tried++;
    if (r && (!t.best || r.width < t.best.width)) t.best = r;
    if (now() - t0 > budgetMs) break;
  }
  if (t.nextShift > t.lastShift) t.done = true;
  return !t.done;
}

/** Run a whole search (tests). The result is re-checked for admissibility. */
export function searchNarrowTuple(k: number, W?: number): GreedyResult | null {
  const t = createTupleSearch(k, W);
  while (stepTupleSearch(t, 1e9));
  if (t.best && !isAdmissible(t.best.tuple)) throw new Error('greedy search produced an inadmissible tuple');
  return t.best;
}
