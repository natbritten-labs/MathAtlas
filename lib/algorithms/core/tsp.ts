/**
 * The travelling salesman problem on points in the plane: exact answers by brute force over all
 * tours and by the Held–Karp dynamic program, and three fast heuristics with known behaviour:
 * nearest neighbour, 2-opt improvement, and the doubled minimum spanning tree (at most twice the
 * optimum when distances obey the triangle inequality).
 */
import { kruskal, type Point } from './mst';
import type { Edge } from './graph';

export const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

export function tourLength(points: readonly Point[], tour: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < tour.length; i++) s += distance(points[tour[i]], points[tour[(i + 1) % tour.length]]);
  return s;
}

/** (n − 1)!/2: the number of different round trips through n ≥ 3 cities. */
export function distinctTours(n: number): number {
  if (n < 3) return 1;
  let f = 1;
  for (let k = 2; k < n; k++) f *= k;
  return f / 2;
}

/**
 * A resumable brute-force search. City 0 is fixed first; the remaining cities run through every
 * permutation in lexicographic order (Narayana's next-permutation), and each tour is checked once
 * per direction. `advance` checks up to `budget` more tours.
 */
export interface BruteState {
  perm: number[];
  checked: number;
  best: number[];
  bestLength: number;
  done: boolean;
}

export function startBrute(n: number): BruteState {
  const perm = Array.from({ length: Math.max(0, n - 1) }, (_, i) => i + 1);
  return { perm, checked: 0, best: [0, ...perm], bestLength: Infinity, done: n < 2 };
}

function nextPermutation(a: number[]): boolean {
  let i = a.length - 2;
  while (i >= 0 && a[i] >= a[i + 1]) i--;
  if (i < 0) return false;
  let j = a.length - 1;
  while (a[j] <= a[i]) j--;
  [a[i], a[j]] = [a[j], a[i]];
  for (let l = i + 1, r = a.length - 1; l < r; l++, r--) [a[l], a[r]] = [a[r], a[l]];
  return true;
}

export function advanceBrute(points: readonly Point[], state: BruteState, budget: number): BruteState {
  if (state.done) return state;
  const perm = state.perm.slice();
  let { checked, best, bestLength } = state;
  for (let k = 0; k < budget; k++) {
    const tour = [0, ...perm];
    const len = tourLength(points, tour);
    checked++;
    if (len < bestLength - 1e-12) {
      bestLength = len;
      best = tour;
    }
    if (!nextPermutation(perm)) return { perm, checked, best, bestLength: points.length < 2 ? 0 : bestLength, done: true };
  }
  return { perm, checked, best, bestLength, done: false };
}

/** Optimal tour by brute force in one go (n ≤ 10). */
export function bruteForceTour(points: readonly Point[]): { tour: number[]; length: number; checked: number } {
  if (points.length > 10) throw new Error('brute force is limited to 10 cities');
  const s = advanceBrute(points, startBrute(points.length), Infinity);
  return { tour: s.best, length: points.length < 2 ? 0 : s.bestLength, checked: s.checked };
}

/**
 * Held–Karp (1962): the shortest path from city 0 through each subset S ending at j, built up by
 * subset size, in O(2ⁿ n²) time instead of (n − 1)!. Limited to 16 cities.
 */
export function heldKarp(points: readonly Point[]): { tour: number[]; length: number; states: number } {
  const n = points.length;
  if (n > 16) throw new Error('Held–Karp is limited to 16 cities here');
  if (n <= 1) return { tour: n ? [0] : [], length: 0, states: 0 };
  const m = n - 1;
  const size = 1 << m;
  const D = (i: number, j: number) => distance(points[i], points[j]);
  const cost = new Float64Array(size * m).fill(Infinity);
  const from = new Int8Array(size * m).fill(-1);
  for (let j = 0; j < m; j++) cost[(1 << j) * m + j] = D(0, j + 1);
  let states = m;
  for (let S = 1; S < size; S++) {
    for (let j = 0; j < m; j++) {
      if (!(S & (1 << j))) continue;
      const prev = S ^ (1 << j);
      if (!prev) continue;
      states++;
      let best = Infinity;
      let arg = -1;
      for (let k = 0; k < m; k++) {
        if (!(prev & (1 << k))) continue;
        const c = cost[prev * m + k] + D(k + 1, j + 1);
        if (c < best) {
          best = c;
          arg = k;
        }
      }
      cost[S * m + j] = best;
      from[S * m + j] = arg;
    }
  }
  let length = Infinity;
  let last = -1;
  for (let j = 0; j < m; j++) {
    const c = cost[(size - 1) * m + j] + D(j + 1, 0);
    if (c < length) {
      length = c;
      last = j;
    }
  }
  const tour: number[] = [];
  let S = size - 1;
  for (let j = last; j >= 0; ) {
    tour.push(j + 1);
    const k = from[S * m + j];
    S ^= 1 << j;
    j = k;
  }
  tour.push(0);
  return { tour: tour.reverse(), length, states };
}

/** Nearest neighbour: from city `start`, always go to the closest unvisited city. */
export function nearestNeighbourTour(points: readonly Point[], start = 0): number[] {
  const n = points.length;
  if (!n) return [];
  const seen = new Array<boolean>(n).fill(false);
  const tour = [start];
  seen[start] = true;
  for (let step = 1; step < n; step++) {
    const cur = points[tour[tour.length - 1]];
    let best = -1;
    let bd = Infinity;
    for (let j = 0; j < n; j++) {
      if (seen[j]) continue;
      const d = distance(cur, points[j]);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    seen[best] = true;
    tour.push(best);
  }
  return tour;
}

/**
 * 2-opt: while some pair of edges can be swapped for a shorter pair (reversing the stretch between
 * them), do it. Ends at a tour with no crossing edges. Returns the tour and the swaps made.
 */
export function twoOpt(points: readonly Point[], start: readonly number[], maxSwaps = 10_000): { tour: number[]; swaps: number } {
  const t = start.slice();
  const n = t.length;
  let swaps = 0;
  let improved = n >= 4;
  while (improved && swaps < maxSwaps) {
    improved = false;
    for (let i = 0; i < n - 1 && !improved; i++) {
      for (let j = i + 2; j < n && !improved; j++) {
        if (i === 0 && j === n - 1) continue;
        const a = points[t[i]];
        const b = points[t[i + 1]];
        const c = points[t[j]];
        const d = points[t[(j + 1) % n]];
        if (distance(a, c) + distance(b, d) < distance(a, b) + distance(c, d) - 1e-12) {
          for (let l = i + 1, r = j; l < r; l++, r--) [t[l], t[r]] = [t[r], t[l]];
          swaps++;
          improved = true;
        }
      }
    }
  }
  return { tour: t, swaps };
}

/**
 * Double-tree heuristic: build a minimum spanning tree, walk round it depth-first, and skip cities
 * already visited. By the triangle inequality the tour is at most twice the tree's weight, and the
 * tree weighs less than the best tour, so this is within a factor 2 of optimal.
 */
export function doubleTreeTour(points: readonly Point[]): { tour: number[]; treeLength: number; treeEdges: [number, number][] } {
  const n = points.length;
  const edges: Edge[] = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) edges.push({ u, v, w: distance(points[u], points[v]) });
  const { tree, weight } = kruskal(n, edges);
  const adj: number[][] = Array.from({ length: n }, () => []);
  const treeEdges: [number, number][] = tree.map((k) => [edges[k].u, edges[k].v]);
  for (const [u, v] of treeEdges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  adj.forEach((l) => l.sort((a, b) => a - b));
  const tour: number[] = [];
  const seen = new Array<boolean>(n).fill(false);
  const stack = n ? [0] : [];
  while (stack.length) {
    const u = stack.pop()!;
    if (seen[u]) continue;
    seen[u] = true;
    tour.push(u);
    for (let k = adj[u].length - 1; k >= 0; k--) if (!seen[adj[u][k]]) stack.push(adj[u][k]);
  }
  return { tour, treeLength: weight, treeEdges };
}
