/**
 * Unknotting by crossing changes, on a given diagram.
 *
 * The unknotting number u(K) is the fewest crossing changes that turn K into the unknot, taken over
 * every diagram of K. On one fixed diagram the fewest changes can only be an upper bound: the
 * standard diagram of 10_8, for example, needs three changes although u(10_8) = 2 (Bleiler 1984,
 * Nakanishi 1983).
 *
 * Two upper bounds on one diagram:
 *  - `descendingChanges`: walk once round the knot from a base point and make every crossing an
 *    over-crossing the first time it is met. The result is a descending diagram, which is the unknot
 *    (each strand lies above everything met later, so the curve can be lifted into a helix that
 *    unwinds). Either those changes or the complementary ones (the ascending diagram) work, so at
 *    most half the crossings need changing.
 *  - `fewestChanges`: try every set of k crossings for k = 0, 1, 2, … in turn. By the bound above,
 *    the search always succeeds by k = ⌊n/2⌋, so it is finite; it is capped by a budget of sets tried.
 *
 * Testing for the unknot uses the Jones polynomial: V(t) = 1. That is a proof here, not a guess,
 * because crossing changes never add crossings and Tuzun and Sikora (arXiv 2003.06724) checked that
 * no nontrivial knot with up to 24 crossings has V(t) = 1. `UNKNOT_TEST_LIMIT` keeps callers inside
 * that range.
 */
import { jones } from './bracket';
import { type Diagram, componentCount, edgeEnds, switchCrossings, components } from './diagram';
import type { Laurent } from './poly';

/** Largest diagram for which V(t) = 1 is known to mean the unknot (Tuzun–Sikora: no knot up to 24 crossings). */
export const UNKNOT_TEST_LIMIT = 24;

const isOne = (p: Laurent) => p.c.length === 1 && p.low === 0 && p.c[0] === 1;

/** Whether a knot diagram (at most 24 crossings) is the unknot, by V(t) = 1. */
export function isUnknotDiagram(d: Diagram): boolean {
  if (componentCount(d) !== 1) throw new Error('Only knots (one component) can be tested for the unknot.');
  if (d.x.length === 0) return true;
  if (d.x.length > UNKNOT_TEST_LIMIT) throw new Error(`The Jones test for the unknot is only proved for diagrams up to ${UNKNOT_TEST_LIMIT} crossings.`);
  return isOne(jones(d));
}

/**
 * Crossings to change to make the diagram descending or ascending from the base point at the start
 * of its first edge, whichever needs fewer. Always an unknotting set, of size at most ⌊n/2⌋.
 */
export function descendingChanges(d: Diagram): number[] {
  if (componentCount(d) !== 1) throw new Error('Descending diagrams are defined here for knots only.');
  if (d.x.length === 0) return [];
  const { head } = edgeEnds(d);
  const seen = new Set<number>();
  const under: number[] = []; // first met as the under-strand: change these to descend
  const over: number[] = [];
  for (const e of components(d)[0]) {
    const [i, p] = head.get(e)!;
    if (seen.has(i)) continue;
    seen.add(i);
    (p === 0 ? under : over).push(i);
  }
  return (under.length <= over.length ? under : over).sort((a, b) => a - b);
}

export interface ChangeSearch {
  /** The first unknotting set found among the smallest size, or null if the budget ran out first. */
  changes: number[] | null;
  /** Every set of fewer crossings than this has been tried and fails. */
  ruledOutBelow: number;
  /** Sets of crossings tried. */
  tried: number;
  /** True when the search stopped because of the budget rather than by finding an answer. */
  capped: boolean;
}

/** Number of k-element subsets of n things (exact for the sizes used here). */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) r = (r * (n - i + 1)) / i;
  return Math.round(r);
}

/**
 * The fewest crossing changes that unknot this diagram, by trying every set of k crossings for
 * k = 0, 1, 2, … . `budget` caps the number of sets tried; `maxSize` stops after that size.
 */
export function fewestChanges(d: Diagram, { budget = 20000, maxSize = Infinity }: { budget?: number; maxSize?: number } = {}): ChangeSearch {
  if (componentCount(d) !== 1) throw new Error('Only knots (one component) can be unknotted.');
  const n = d.x.length;
  if (n > UNKNOT_TEST_LIMIT) throw new Error(`Diagrams over ${UNKNOT_TEST_LIMIT} crossings are beyond the proved unknot test.`);
  let tried = 0;
  const top = Math.min(maxSize, Math.floor(n / 2));
  for (let k = 0; k <= top; k++) {
    const idx = Array.from({ length: k }, (_, i) => i);
    for (;;) {
      if (tried >= budget) return { changes: null, ruledOutBelow: k, tried, capped: true };
      tried++;
      if (isUnknotDiagram(switchCrossings(d, idx))) return { changes: idx.slice(), ruledOutBelow: k, tried, capped: false };
      let i = k - 1;
      while (i >= 0 && idx[i] === n - k + i) i--;
      if (i < 0) break;
      idx[i]++;
      for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
    }
  }
  return { changes: null, ruledOutBelow: top + 1, tried, capped: false };
}

/** A table value for u, which KnotInfo sometimes gives only as bounds [low, high]. */
export type UValue = number | readonly [number, number];

export const uLow = (u: UValue) => (typeof u === 'number' ? u : u[0]);
export const uHigh = (u: UValue) => (typeof u === 'number' ? u : u[1]);

/** "3", or "2–3" for a range. */
export const formatU = (u: UValue) => (typeof u === 'number' ? String(u) : `${u[0]}–${u[1]}`);

export interface LowerBounds {
  /** |σ|/2 (Murasugi 1965). */
  signature: number;
  /** |τ| (Ozsváth–Szabó 2003). */
  tau: number;
  /** |s|/2 (Rasmussen 2010). */
  rasmussen: number;
}

/** The best of the chosen lower bounds on u (each is in fact a lower bound on the 4-genus, which is at most u). */
export function bestLowerBound(b: LowerBounds, use: { signature: boolean; tau: boolean; rasmussen: boolean }): number {
  return Math.max(0, use.signature ? b.signature : 0, use.tau ? b.tau : 0, use.rasmussen ? b.rasmussen : 0);
}
