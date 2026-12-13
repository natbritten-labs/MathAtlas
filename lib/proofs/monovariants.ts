/**
 * Two processes that must stop, each with a whole-number quantity that strictly falls at every
 * step (a monovariant):
 *  - sorting by swapping neighbours that are out of order: each swap removes exactly one
 *    inversion, so any order of swaps finishes after exactly inv(π) of them;
 *  - splitting a group in two when everyone has at most three rivals: moving anyone with two or
 *    more rivals on their own side lowers the number of rival pairs sharing a side, so the moves
 *    run out and everyone ends with at most one rival on their side.
 */
import { seededRandom } from '@/lib/topology/plane-curves';

/** Pairs i < j with a[i] > a[j]. */
export function inversionCount(a: readonly number[]): number {
  let count = 0;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) count++;
  return count;
}

/** Swap positions i and i + 1 if they are out of order; otherwise unchanged. */
export function swapIfInverted(a: readonly number[], i: number): number[] {
  const next = [...a];
  if (i >= 0 && i + 1 < a.length && a[i] > a[i + 1]) [next[i], next[i + 1]] = [next[i + 1], next[i]];
  return next;
}

export type Rivalry = readonly [number, number];

/**
 * A seeded graph on n vertices in which every vertex has at most three rivals: random pairs are
 * added while both ends have room.
 */
export function rivalryGraph(n: number, seed: number): Rivalry[] {
  const rand = seededRandom(seed);
  const deg = new Array<number>(n).fill(0);
  const edges: Rivalry[] = [];
  const has = new Set<string>();
  for (let tries = 0; tries < 12 * n; tries++) {
    const a = Math.floor(rand() * n);
    const b = Math.floor(rand() * n);
    if (a === b || deg[a] >= 3 || deg[b] >= 3) continue;
    const k = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (has.has(k)) continue;
    has.add(k);
    edges.push([Math.min(a, b), Math.max(a, b)]);
    deg[a]++;
    deg[b]++;
  }
  return edges;
}

/** Rivals of v on v's own side. */
export function rivalsOnSide(v: number, side: readonly number[], edges: readonly Rivalry[]): number {
  let count = 0;
  for (const [a, b] of edges) if ((a === v && side[b] === side[v]) || (b === v && side[a] === side[v])) count++;
  return count;
}

/** The monovariant: rival pairs on the same side. */
export function sameSidePairs(side: readonly number[], edges: readonly Rivalry[]): number {
  return edges.filter(([a, b]) => side[a] === side[b]).length;
}

/** Vertices with two or more rivals on their own side: the ones allowed to move. */
export function unhappy(side: readonly number[], edges: readonly Rivalry[]): number[] {
  return side.map((_, v) => v).filter((v) => rivalsOnSide(v, side, edges) >= 2);
}

export function moveAcross(side: readonly number[], v: number): number[] {
  return side.map((s, i) => (i === v ? 1 - s : s));
}
