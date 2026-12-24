/**
 * Approximation algorithms, the exact optima they are measured against, and
 * the first ingredient of the PCP theorem.
 *
 * Everything exact here is exponential on purpose (Held–Karp, exhaustive
 * covers, every assignment): the instances are small enough to solve, so each
 * guarantee can be checked against the true optimum. The approximation
 * algorithms are the classical polynomial-time ones:
 *  - travelling salesman in a metric: doubling a minimum spanning tree (2) and
 *    Christofides–Serdyukov (3/2);
 *  - vertex cover: both endpoints of a maximal matching (2);
 *  - MAX-3SAT: a random assignment (7/8 in expectation) and the method of
 *    conditional expectations (7/8 guaranteed);
 *  - set cover: greedy (H(k) for sets of size at most k);
 *  - knapsack: value rounding and dynamic programming (1 − ε).
 */
import type { Formula } from '@/lib/complexity/cnf';
import type { Graph } from './graphs';

export type Point = [number, number];
type Edge = [number, number];

// ---------------------------------------------------------------------------
// Travelling salesman
// ---------------------------------------------------------------------------

export function distanceMatrix(points: readonly Point[]): number[][] {
  return points.map(([x1, y1]) => points.map(([x2, y2]) => Math.hypot(x1 - x2, y1 - y2)));
}

/** Length of the closed tour that visits `tour` in order and returns to its start. */
export function tourLength(d: readonly (readonly number[])[], tour: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < tour.length; i++) total += d[tour[i]][tour[(i + 1) % tour.length]];
  return total;
}

/** Whether `tour` visits each of the n cities exactly once. */
export function isTour(n: number, tour: readonly number[]): boolean {
  if (tour.length !== n) return false;
  const seen = new Set(tour);
  return seen.size === n && tour.every((v) => Number.isInteger(v) && v >= 0 && v < n);
}

/** The optimal tour by trying every ordering of the cities after the first: (n − 1)! tours. */
export function bruteForceTsp(d: readonly (readonly number[])[]): { tour: number[]; length: number } {
  const n = d.length;
  let best = Infinity;
  let bestTour: number[] = [];
  const tour = [0];
  const used = new Array<boolean>(n).fill(false);
  used[0] = true;
  const extend = (length: number) => {
    if (length >= best) return;
    if (tour.length === n) {
      const total = length + d[tour[n - 1]][0];
      if (total < best) {
        best = total;
        bestTour = [...tour];
      }
      return;
    }
    const last = tour[tour.length - 1];
    for (let v = 1; v < n; v++) {
      if (used[v]) continue;
      used[v] = true;
      tour.push(v);
      extend(length + d[last][v]);
      tour.pop();
      used[v] = false;
    }
  };
  extend(0);
  return { tour: bestTour, length: n <= 1 ? 0 : best };
}

/**
 * Held–Karp dynamic programming over subsets, resumable so that a demo can
 * run it in slices. `table[mask · m + j]` is the shortest path that starts at
 * city 0, visits exactly the cities in `mask` (bit j is city j + 1) and ends
 * at city j + 1. Time n² 2ⁿ, against (n − 1)! for brute force.
 */
export interface HeldKarp {
  d: readonly (readonly number[])[];
  /** Cities other than the start. */
  m: number;
  table: Float64Array;
  from: Int8Array;
  /** The next subset to expand; the run is finished at `total`. */
  mask: number;
  total: number;
}

export function createHeldKarp(d: readonly (readonly number[])[]): HeldKarp {
  const m = Math.max(0, d.length - 1);
  if (m > 15) throw new Error('Held–Karp is capped at 16 cities');
  const total = 1 << m;
  const table = new Float64Array(total * Math.max(1, m)).fill(Infinity);
  const from = new Int8Array(total * Math.max(1, m)).fill(-1);
  for (let j = 0; j < m; j++) table[(1 << j) * m + j] = d[0][j + 1];
  return { d, m, table, from, mask: 1, total };
}

/** Expand up to `subsets` more subsets. Returns true while there is more to do. */
export function advanceHeldKarp(state: HeldKarp, subsets: number): boolean {
  const { d, m, table, from, total } = state;
  const stop = Math.min(total, state.mask + subsets);
  for (let mask = state.mask; mask < stop; mask++) {
    for (let j = 0; j < m; j++) {
      if (!(mask & (1 << j))) continue;
      const here = table[mask * m + j];
      if (here === Infinity) continue;
      for (let k = 0; k < m; k++) {
        if (mask & (1 << k)) continue;
        const at = (mask | (1 << k)) * m + k;
        const cost = here + d[j + 1][k + 1];
        if (cost < table[at]) {
          table[at] = cost;
          from[at] = j;
        }
      }
    }
  }
  state.mask = Math.max(state.mask, stop);
  return state.mask < total;
}

/** The optimal tour once `advanceHeldKarp` has returned false. */
export function heldKarpTour(state: HeldKarp): { tour: number[]; length: number } {
  const { d, m, table, from, total } = state;
  if (m === 0) return { tour: d.length ? [0] : [], length: 0 };
  const full = total - 1;
  let best = Infinity;
  let end = 0;
  for (let j = 0; j < m; j++) {
    const cost = table[full * m + j] + d[j + 1][0];
    if (cost < best) {
      best = cost;
      end = j;
    }
  }
  const tour: number[] = [];
  let mask = full;
  let j = end;
  while (j >= 0) {
    tour.push(j + 1);
    const previous = from[mask * m + j];
    mask &= ~(1 << j);
    j = previous;
  }
  tour.push(0);
  return { tour: tour.reverse(), length: best };
}

export function heldKarp(d: readonly (readonly number[])[]): { tour: number[]; length: number } {
  const state = createHeldKarp(d);
  while (advanceHeldKarp(state, 1 << 12));
  return heldKarpTour(state);
}

/** A minimum spanning tree by Prim's algorithm, as edges [parent, child] in the order they were added. */
export function minimumSpanningTree(d: readonly (readonly number[])[]): Edge[] {
  const n = d.length;
  const edges: Edge[] = [];
  if (n === 0) return edges;
  const inTree = new Array<boolean>(n).fill(false);
  const cost = new Array<number>(n).fill(Infinity);
  const parent = new Array<number>(n).fill(-1);
  cost[0] = 0;
  for (let round = 0; round < n; round++) {
    let v = -1;
    for (let u = 0; u < n; u++) if (!inTree[u] && (v < 0 || cost[u] < cost[v])) v = u;
    inTree[v] = true;
    if (parent[v] >= 0) edges.push([parent[v], v]);
    for (let u = 0; u < n; u++) {
      if (!inTree[u] && d[v][u] < cost[u]) {
        cost[u] = d[v][u];
        parent[u] = v;
      }
    }
  }
  return edges;
}

export function edgesLength(d: readonly (readonly number[])[], edges: readonly Edge[]): number {
  return edges.reduce((total, [u, v]) => total + d[u][v], 0);
}

/** The vertices that an odd number of the given edges touch. There is always an even number of them. */
export function oddDegreeVertices(n: number, edges: readonly Edge[]): number[] {
  const degree = new Array<number>(n).fill(0);
  for (const [u, v] of edges) {
    degree[u]++;
    degree[v]++;
  }
  return degree.flatMap((deg, v) => (deg % 2 === 1 ? [v] : []));
}

/**
 * A minimum-weight perfect matching on an even number of vertices, exactly,
 * by dynamic programming over subsets (at most 16 vertices). Christofides'
 * algorithm uses Edmonds' polynomial-time matching algorithm here; on a dozen
 * points the exponential method gives the same matching.
 */
export function minWeightPerfectMatching(d: readonly (readonly number[])[], vertices: readonly number[]): Edge[] {
  const k = vertices.length;
  if (k % 2 === 1) throw new Error('A perfect matching needs an even number of vertices');
  if (k > 16) throw new Error('Exact matching is capped at 16 vertices');
  const size = 1 << k;
  const best = new Float64Array(size).fill(Infinity);
  const partner = new Int8Array(size).fill(-1);
  best[0] = 0;
  for (let mask = 1; mask < size; mask++) {
    const i = 31 - Math.clz32(mask & -mask);
    for (let j = i + 1; j < k; j++) {
      if (!(mask & (1 << j))) continue;
      const rest = mask & ~(1 << i) & ~(1 << j);
      const cost = best[rest] + d[vertices[i]][vertices[j]];
      if (cost < best[mask]) {
        best[mask] = cost;
        partner[mask] = j;
      }
    }
  }
  const matching: Edge[] = [];
  let mask = size - 1;
  while (mask) {
    const i = 31 - Math.clz32(mask & -mask);
    const j = partner[mask];
    matching.push([vertices[i], vertices[j]]);
    mask &= ~(1 << i) & ~(1 << j);
  }
  return matching;
}

/**
 * A closed walk from `start` that uses every edge exactly once (Hierholzer).
 * Needs a connected multigraph in which every degree is even.
 */
export function eulerCircuit(n: number, edges: readonly Edge[], start = 0): number[] {
  const incident: Array<Array<{ to: number; id: number }>> = Array.from({ length: n }, () => []);
  edges.forEach(([u, v], id) => {
    incident[u].push({ to: v, id });
    incident[v].push({ to: u, id });
  });
  const used = new Array<boolean>(edges.length).fill(false);
  const next = new Array<number>(n).fill(0);
  const stack = [start];
  const walk: number[] = [];
  while (stack.length) {
    const v = stack[stack.length - 1];
    while (next[v] < incident[v].length && used[incident[v][next[v]].id]) next[v]++;
    if (next[v] === incident[v].length) {
      walk.push(v);
      stack.pop();
    } else {
      const { to, id } = incident[v][next[v]];
      used[id] = true;
      stack.push(to);
    }
  }
  return walk.reverse();
}

/** Skip every vertex already visited: in a metric this never lengthens the walk. */
export function shortcut(walk: readonly number[]): number[] {
  const seen = new Set<number>();
  const tour: number[] = [];
  for (const v of walk) {
    if (seen.has(v)) continue;
    seen.add(v);
    tour.push(v);
  }
  return tour;
}

export interface TourConstruction {
  tree: Edge[];
  /** Christofides only: the odd-degree vertices of the tree and the matching added on them. */
  odd: number[];
  matching: Edge[];
  /** The Euler walk over the doubled tree, or over the tree plus the matching. */
  walk: number[];
  tour: number[];
}

/** Double every edge of a minimum spanning tree, walk the result, short-cut. At most 2 × optimal in a metric. */
export function doubleTreeTour(d: readonly (readonly number[])[]): TourConstruction {
  const tree = minimumSpanningTree(d);
  const walk = d.length ? eulerCircuit(d.length, [...tree, ...tree]) : [];
  return { tree, odd: [], matching: [], walk, tour: shortcut(walk) };
}

/** Christofides–Serdyukov: tree plus a minimum matching on its odd vertices. At most 1.5 × optimal in a metric. */
export function christofidesTour(d: readonly (readonly number[])[]): TourConstruction {
  const tree = minimumSpanningTree(d);
  const odd = oddDegreeVertices(d.length, tree);
  const matching = minWeightPerfectMatching(d, odd);
  const walk = d.length ? eulerCircuit(d.length, [...tree, ...matching]) : [];
  return { tree, odd, matching, walk, tour: shortcut(walk) };
}

/**
 * Eleven points on which the two heuristics do badly: a zigzag, nudged by a
 * random search that maximised both ratios (about 1.59 for the doubled tree
 * and 1.34 for Christofides). The guarantees 2 and 3/2 are only approached as
 * the number of cities grows.
 */
export const TSP_HARD_CASE: Point[] = [
  [0.1, 0.56],
  [0.15, 0.41],
  [0.25, 0.52],
  [0.32, 0.36],
  [0.4, 0.51],
  [0.5, 0.36],
  [0.57, 0.49],
  [0.65, 0.31],
  [0.72, 0.5],
  [0.79, 0.36],
  [0.88, 0.5],
];

// ---------------------------------------------------------------------------
// Vertex cover
// ---------------------------------------------------------------------------

/** A maximal matching: scan the edges in order and keep each one that touches no edge kept so far. */
function maximalMatching(g: Graph): Edge[] {
  const taken = new Array<boolean>(g.n).fill(false);
  const matching: Edge[] = [];
  for (const [u, v] of g.edges) {
    if (taken[u] || taken[v]) continue;
    taken[u] = true;
    taken[v] = true;
    matching.push([u, v]);
  }
  return matching;
}

/**
 * Both endpoints of every edge of a maximal matching. It is a cover because
 * an uncovered edge could have been added to the matching, and it is at most
 * twice the optimum because any cover needs a different vertex for each
 * matching edge.
 */
export function matchingVertexCover(g: Graph): { matching: Edge[]; cover: number[] } {
  const matching = maximalMatching(g);
  return { matching, cover: matching.flat().sort((a, b) => a - b) };
}

// ---------------------------------------------------------------------------
// MAX-3SAT
// ---------------------------------------------------------------------------

/** Clauses satisfied by the assignment whose bit v − 1 is the value of variable v. */
export function countSatisfied(formula: Formula, bits: number): number {
  let count = 0;
  for (const clause of formula.clauses) {
    for (const lit of clause) {
      const value = (bits >> (Math.abs(lit) - 1)) & 1;
      if ((lit > 0) === (value === 1)) {
        count++;
        break;
      }
    }
  }
  return count;
}

/** The most clauses any assignment satisfies, by trying all 2ⁿ (n ≤ 20). */
export function maxSatisfiable(formula: Formula): { best: number; bits: number } {
  if (formula.n > 20) throw new Error('Exhaustive MAX-SAT is capped at 20 variables');
  let best = -1;
  let bestBits = 0;
  for (let bits = 0; bits < 1 << formula.n; bits++) {
    const count = countSatisfied(formula, bits);
    if (count > best) {
      best = count;
      bestBits = bits;
    }
  }
  return { best, bits: bestBits };
}

/**
 * The expected number of satisfied clauses when the variables in `fixed`
 * (index v − 1; null = not yet fixed) keep their values and the rest are set
 * by independent fair coins. A clause with u distinct undecided variables and
 * no literal already true fails with probability 2⁻ᵘ.
 */
export function expectedSatisfied(formula: Formula, fixed: ReadonlyArray<boolean | null>): number {
  let expected = 0;
  for (const clause of formula.clauses) {
    let satisfied = false;
    const open = new Map<number, boolean>();
    for (const lit of clause) {
      const v = Math.abs(lit);
      const value = fixed[v - 1];
      if (value === null || value === undefined) {
        if (open.has(v) && open.get(v) !== lit > 0) satisfied = true;
        open.set(v, lit > 0);
      } else if (value === lit > 0) satisfied = true;
    }
    expected += satisfied ? 1 : 1 - 2 ** -open.size;
  }
  return expected;
}

export interface DerandomisationStep {
  variable: number;
  ifTrue: number;
  ifFalse: number;
  value: boolean;
  /** The conditional expectation after this choice: never less than before it. */
  expected: number;
}

/**
 * The method of conditional expectations (Johnson, 1974): fix the variables
 * one at a time, each to whichever value keeps the expected count at least as
 * high. The final count is at least the starting expectation.
 */
export function derandomise(formula: Formula): { bits: number; start: number; steps: DerandomisationStep[] } {
  const fixed: Array<boolean | null> = new Array(formula.n).fill(null);
  const start = expectedSatisfied(formula, fixed);
  const steps: DerandomisationStep[] = [];
  let bits = 0;
  for (let v = 1; v <= formula.n; v++) {
    fixed[v - 1] = true;
    const ifTrue = expectedSatisfied(formula, fixed);
    fixed[v - 1] = false;
    const ifFalse = expectedSatisfied(formula, fixed);
    const value = ifTrue >= ifFalse;
    fixed[v - 1] = value;
    if (value) bits |= 1 << (v - 1);
    steps.push({ variable: v, ifTrue, ifFalse, value, expected: Math.max(ifTrue, ifFalse) });
  }
  return { bits, start, steps };
}

/** histogram[c] = how many of `samples` uniformly random assignments satisfy exactly c clauses. */
export function randomAssignmentHistogram(formula: Formula, samples: number, rng: () => number): number[] {
  const histogram = new Array<number>(formula.clauses.length + 1).fill(0);
  for (let s = 0; s < samples; s++) {
    let bits = 0;
    for (let v = 0; v < formula.n; v++) if (rng() < 0.5) bits |= 1 << v;
    histogram[countSatisfied(formula, bits)]++;
  }
  return histogram;
}

/**
 * All eight sign patterns on each of `blocks` disjoint triples of variables.
 * Every assignment falsifies exactly one clause per block, so 7/8 is the best
 * possible and the guarantee is met with equality.
 */
export function sevenEighthsFormula(blocks: number): Formula {
  const clauses: number[][] = [];
  for (let b = 0; b < blocks; b++) {
    for (let signs = 0; signs < 8; signs++) {
      clauses.push([0, 1, 2].map((i) => (signs & (1 << i) ? -(3 * b + i + 1) : 3 * b + i + 1)));
    }
  }
  return { n: 3 * blocks, clauses };
}

// ---------------------------------------------------------------------------
// Set cover
// ---------------------------------------------------------------------------

/** Sets over the universe {0, …, universe − 1}, each a bitmask (universe ≤ 30). */
export interface SetSystem {
  universe: number;
  sets: number[];
}

const popcount = (x: number): number => {
  let v = x - ((x >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};

const fullMask = (universe: number) => (1 << universe) - 1;

export function isSetCover(system: SetSystem, chosen: readonly number[]): boolean {
  return chosen.reduce((union, i) => union | system.sets[i], 0) === fullMask(system.universe);
}

/**
 * Greedy set cover: keep taking the set that covers the most elements not yet
 * covered (the first such set on ties). Returns the chosen sets in order; the
 * result is a cover whenever the sets cover the universe at all.
 */
export function greedySetCover(system: SetSystem): number[] {
  const chosen: number[] = [];
  let uncovered = fullMask(system.universe);
  while (uncovered) {
    let best = -1;
    let gain = 0;
    system.sets.forEach((set, i) => {
      const covers = popcount(set & uncovered);
      if (covers > gain) {
        gain = covers;
        best = i;
      }
    });
    if (best < 0) break;
    chosen.push(best);
    uncovered &= ~system.sets[best];
  }
  return chosen;
}

/** A smallest cover, by trying every family of sets (at most 20 sets), or null if there is none. */
export function minSetCover(system: SetSystem): number[] | null {
  const m = system.sets.length;
  if (m > 20) throw new Error('Exhaustive set cover is capped at 20 sets');
  const full = fullMask(system.universe);
  let best = -1;
  let bestSize = m + 1;
  for (let family = 0; family < 1 << m; family++) {
    const size = popcount(family);
    if (size >= bestSize) continue;
    let union = 0;
    for (let i = 0; i < m; i++) if (family & (1 << i)) union |= system.sets[i];
    if (union === full) {
      best = family;
      bestSize = size;
    }
  }
  if (best < 0) return null;
  return Array.from({ length: m }, (_, i) => i).filter((i) => best & (1 << i));
}

/** The harmonic number H(k) = 1 + 1/2 + … + 1/k, about ln k + 0.577. */
export function harmonic(k: number): number {
  let total = 0;
  for (let i = 1; i <= k; i++) total += 1 / i;
  return total;
}

export function largestSetSize(system: SetSystem): number {
  return system.sets.reduce((largest, set) => Math.max(largest, popcount(set)), 0);
}

/** `count` random sets, each element in each set with probability p, patched so every element is covered. */
export function randomSetSystem(universe: number, count: number, p: number, rng: () => number): SetSystem {
  const sets = Array.from({ length: count }, () => {
    let set = 0;
    for (let e = 0; e < universe; e++) if (rng() < p) set |= 1 << e;
    return set;
  });
  for (let e = 0; e < universe; e++) {
    if (!sets.some((set) => set & (1 << e))) sets[Math.floor(rng() * count)] |= 1 << e;
  }
  return { universe, sets };
}

/**
 * The classical trap for greedy: two rows of 2ᵏ − 1 elements, each row one
 * set, and k column blocks of 2, 4, …, 2ᵏ elements split evenly between the
 * rows. Every block is one element bigger than what is left of a row, so
 * greedy takes all k blocks where the two rows would do.
 */
export function greedyTrapSystem(k: number): SetSystem {
  const perRow = (1 << k) - 1;
  if (2 * perRow > 30) throw new Error('The trap is capped at k = 4');
  const rowA = (1 << perRow) - 1;
  const rowB = rowA << perRow;
  const blocks: number[] = [];
  for (let i = k - 1; i >= 0; i--) {
    const columns = ((1 << (1 << i)) - 1) << ((1 << i) - 1);
    blocks.push(columns | (columns << perRow));
  }
  return { universe: 2 * perRow, sets: [...blocks, rowA, rowB] };
}

// ---------------------------------------------------------------------------
// Knapsack
// ---------------------------------------------------------------------------

export interface Item {
  value: number;
  weight: number;
}

interface Packing {
  value: number;
  weight: number;
  chosen: number[];
  /** Cells of the dynamic-programming table that were filled. */
  cells: number;
}

const pack = (items: readonly Item[], chosen: number[], cells: number): Packing => ({
  value: chosen.reduce((total, i) => total + items[i].value, 0),
  weight: chosen.reduce((total, i) => total + items[i].weight, 0),
  chosen,
  cells,
});

/**
 * The best packing whose scaled values are `scaled`: for each total scaled
 * value, the least weight that achieves it. The table has one row per item
 * and one column per achievable total.
 */
function packByValue(items: readonly Item[], capacity: number, scaled: readonly number[]): Packing {
  const total = scaled.reduce((sum, v) => sum + v, 0);
  const least = new Float64Array(total + 1).fill(Infinity);
  least[0] = 0;
  const took: Uint8Array[] = [];
  items.forEach((item, i) => {
    const row = new Uint8Array(total + 1);
    for (let s = total; s >= scaled[i]; s--) {
      const weight = least[s - scaled[i]] + item.weight;
      if (weight < least[s] && weight <= capacity) {
        least[s] = weight;
        row[s] = 1;
      }
    }
    took.push(row);
  });
  let s = total;
  while (least[s] === Infinity) s--;
  const chosen: number[] = [];
  for (let i = items.length - 1; i >= 0; i--) {
    if (took[i][s]) {
      chosen.push(i);
      s -= scaled[i];
    }
  }
  return pack(items, chosen.reverse(), items.length * (total + 1));
}

/** The true optimum: the same dynamic programme on the unrounded (integer) values. */
export function knapsackExact(items: readonly Item[], capacity: number): Packing {
  return packByValue(
    items,
    capacity,
    items.map((item) => item.value),
  );
}

/**
 * The fully polynomial approximation scheme (Ibarra and Kim, 1975, in its
 * textbook form): divide every value by K = ε · vmax / n, round down, and
 * solve the rounded instance exactly. Rounding loses less than K per item,
 * at most ε · vmax ≤ ε · optimum in all, and the table has about n³/ε cells.
 */
export function knapsackScheme(items: readonly Item[], capacity: number, epsilon: number): Packing & { unit: number } {
  const fits = items.map((item) => item.weight <= capacity);
  const largest = items.reduce((max, item, i) => (fits[i] ? Math.max(max, item.value) : max), 0);
  const count = fits.filter(Boolean).length;
  if (largest === 0 || count === 0) return { ...pack(items, [], 0), unit: 1 };
  const unit = (epsilon * largest) / count;
  const scaled = items.map((item, i) => (fits[i] ? Math.floor(item.value / unit) : 0));
  return { ...packByValue(items, capacity, scaled), unit };
}

/**
 * A knapsack instance with integer values up to `maxValue`: one item of the
 * full value and the rest skewed towards small values, weights roughly
 * proportional to value, and a capacity of 30% of the total weight. The many
 * small items are what coarse rounding loses sight of.
 */
export function randomKnapsack(count: number, maxValue: number, rng: () => number): { items: Item[]; capacity: number } {
  const items = Array.from({ length: count }, (_, i) => {
    const value = Math.max(1, Math.round(maxValue * (i === 0 ? 1 : rng() ** 3)));
    const weight = Math.max(1, Math.round((value / maxValue) * 200 * (0.6 + 0.8 * rng())));
    return { value, weight };
  });
  const capacity = Math.max(1, Math.round(0.3 * items.reduce((total, item) => total + item.weight, 0)));
  return { items, capacity };
}

// ---------------------------------------------------------------------------
// General TSP: the Sahni–Gonzalez gap
// ---------------------------------------------------------------------------

/** Distances for the gap argument: 1 between adjacent vertices of the graph, M between the rest. */
export function gapTspDistances(g: Graph, M: number): number[][] {
  const d = Array.from({ length: g.n }, (_, u) => Array.from({ length: g.n }, (_, v) => (u === v ? 0 : M)));
  for (const [u, v] of g.edges) {
    d[u][v] = 1;
    d[v][u] = 1;
  }
  return d;
}

/** The cheapest possible tour when the graph has no Hamiltonian cycle: at least one non-edge is used. */
export function gapTspFloor(n: number, M: number): number {
  return n - 1 + M;
}

/**
 * Whether an algorithm that always returns a tour within a factor `ratio` of
 * optimal would decide Hamiltonian cycle on n vertices: with a cycle it must
 * return cost at most ratio · n, and without one nothing costs less than
 * n − 1 + M.
 */
export function gapTspDecides(n: number, M: number, ratio: number): boolean {
  return ratio * n < gapTspFloor(n, M);
}

// ---------------------------------------------------------------------------
// Known ratios and hardness thresholds
// ---------------------------------------------------------------------------

interface Bound {
  /**
   * How far from trivial (0) to exact (1): the guaranteed fraction of the
   * optimum for a maximisation problem, optimum ÷ guaranteed cost for a
   * minimisation problem.
   */
  quality: number;
  /** The ratio as it is usually written. */
  ratio: string;
  source: string;
}

export interface Threshold {
  id: string;
  name: string;
  goal: 'minimise' | 'maximise';
  family: 'scheme' | 'constant' | 'logarithmic' | 'polynomial' | 'none';
  /** The best ratio a known polynomial-time algorithm guarantees. */
  algorithm: Bound;
  /** Doing better than this is NP-hard (so impossible in polynomial time unless P = NP). */
  hardness: Bound;
  /** A stronger hardness result from the 2026 Lean proof of the Unique Games Conjecture and its companions, not yet refereed. */
  leanChecked?: Bound;
  /** The ratio grows with the input size, so its place on the bar is schematic. */
  growsWithSize?: boolean;
  note: string;
}

export const THRESHOLDS: Threshold[] = [
  {
    id: 'knapsack',
    name: 'Knapsack',
    goal: 'maximise',
    family: 'scheme',
    algorithm: {
      quality: 1,
      ratio: '1 − ε for every ε > 0',
      source: 'A fully polynomial approximation scheme: Oscar Ibarra and Chul Kim, 1975. Time polynomial in n and 1/ε.',
    },
    hardness: { quality: 1, ratio: 'exact', source: 'Only the exact optimum is NP-hard (Karp, 1972).' },
    note: 'As easy as an NP-hard problem can be: any accuracy short of perfect can be bought with polynomial time.',
  },
  {
    id: 'euclidean-tsp',
    name: 'Travelling salesman, points in the plane',
    goal: 'minimise',
    family: 'scheme',
    algorithm: {
      quality: 1,
      ratio: '1 + ε for every ε > 0',
      source: 'A polynomial-time approximation scheme: Sanjeev Arora, 1996, and independently Joseph Mitchell. The exponent grows as ε shrinks.',
    },
    hardness: { quality: 1, ratio: 'exact', source: 'Only the exact optimum is known to be NP-hard.' },
    note: 'Straight-line distances in the plane are special: a scheme exists, though its running time depends badly on ε.',
  },
  {
    id: 'metric-tsp',
    name: 'Travelling salesman, any metric',
    goal: 'minimise',
    family: 'constant',
    algorithm: {
      quality: 2 / 3,
      ratio: '3/2 (minus a tiny constant)',
      source:
        'Nicos Christofides, 1976, and independently Anatoliy Serdyukov: 3/2. Anna Karlin, Nathan Klein and Shayan Oveis Gharan, 2020: slightly below 3/2, by a constant of about 10^−36.',
    },
    hardness: {
      quality: 122 / 123,
      ratio: '123/122',
      source: 'Marek Karpinski, Michael Lampis and Richard Schmied, 2013.',
    },
    note: 'A wide unexplained gap: nobody knows where between about 1.008 and 1.5 the truth lies.',
  },
  {
    id: 'general-tsp',
    name: 'Travelling salesman, arbitrary distances',
    goal: 'minimise',
    family: 'none',
    algorithm: { quality: 0, ratio: 'nothing', source: 'No polynomial-time algorithm with any guarantee is known.' },
    hardness: {
      quality: 0,
      ratio: 'any constant factor',
      source: 'Sartaj Sahni and Teofilo Gonzalez, 1976: a guarantee of any constant factor would decide Hamiltonian cycle. Run the argument below.',
    },
    note: 'Without the triangle inequality nothing can be promised at all, unless P = NP.',
  },
  {
    id: 'vertex-cover',
    name: 'Vertex cover',
    goal: 'minimise',
    family: 'constant',
    algorithm: { quality: 1 / 2, ratio: '2', source: 'Both endpoints of a maximal matching; known since the 1970s.' },
    hardness: {
      quality: 1 / Math.SQRT2,
      ratio: '√2 ≈ 1.414',
      source: 'Irit Dinur and Shmuel Safra, 2005: about 1.36. Subhash Khot, Dor Minzer and Safra, 2018: √2.',
    },
    leanChecked: {
      quality: 1 / 2,
      ratio: '2 − ε',
      source: 'OpenAI, October 2026. Subhash Khot and Oded Regev derived it from the Unique Games Conjecture in 2008.',
    },
    note: 'If the 2026 Lean proof stands, the simple factor-2 algorithm is optimal, unless P = NP. The best refereed hardness result stops at √2.',
  },
  {
    id: 'max-3sat',
    name: 'MAX-3SAT',
    goal: 'maximise',
    family: 'constant',
    algorithm: {
      quality: 7 / 8,
      ratio: '7/8',
      source: 'A random assignment, derandomised by David Johnson, 1974 (clauses with three distinct variables).',
    },
    hardness: { quality: 7 / 8, ratio: '7/8 + ε', source: 'Johan Håstad, 2001.' },
    note: 'A tight threshold: flipping coins is the best possible polynomial-time algorithm, unless P = NP.',
  },
  {
    id: 'max-cut',
    name: 'Max Cut',
    goal: 'maximise',
    family: 'constant',
    algorithm: {
      quality: 0.87856,
      ratio: '0.878…',
      source: 'Michel Goemans and David Williamson, 1995, by semidefinite programming.',
    },
    hardness: { quality: 16 / 17, ratio: '16/17 ≈ 0.941', source: 'Johan Håstad, 2001.' },
    leanChecked: {
      quality: 0.87856,
      ratio: '0.878…',
      source: 'OpenAI, October 2026. Subhash Khot, Guy Kindler, Elchanan Mossel and Ryan O’Donnell derived it from the Unique Games Conjecture.',
    },
    note: 'If the 2026 Lean proof stands, the Goemans–Williamson constant is exactly right, unless P = NP. The best refereed hardness result stops at 16/17.',
  },
  {
    id: 'set-cover',
    name: 'Set cover',
    goal: 'minimise',
    family: 'logarithmic',
    algorithm: { quality: 0.16, ratio: 'ln n', source: 'The greedy algorithm: Johnson, 1974; Lovász, 1975; Chvátal, 1979.' },
    hardness: {
      quality: 0.16,
      ratio: '(1 − ε) ln n',
      source: 'Uriel Feige, 1998, under an assumption slightly stronger than P ≠ NP. Irit Dinur and David Steurer, 2014, assuming only P ≠ NP.',
    },
    growsWithSize: true,
    note: 'Tight, and the ratio grows with the input: greedy is the best possible, and no constant factor is achievable.',
  },
  {
    id: 'clique',
    name: 'Clique',
    goal: 'maximise',
    family: 'polynomial',
    algorithm: {
      quality: 0.03,
      ratio: 'about n',
      source: 'A single vertex is a clique within a factor n of the largest; the best known algorithms improve on that only by factors logarithmic in n.',
    },
    hardness: {
      quality: 0.03,
      ratio: 'n^(1−ε) for every ε > 0',
      source: 'Johan Håstad, 1999, under a randomised assumption. David Zuckerman, 2006, assuming only P ≠ NP.',
    },
    growsWithSize: true,
    note: 'Essentially nothing better than the trivial answer is possible.',
  },
];

// ---------------------------------------------------------------------------
// Linearity testing (Blum, Luby and Rubinfeld)
// ---------------------------------------------------------------------------

/** A Boolean function on n bits as its table: table[x] ∈ {0, 1} for x = 0 … 2ⁿ − 1. */
export type BitTable = Uint8Array;

const parity = (x: number) => popcount(x) & 1;

/** The linear function x ↦ XOR of the bits of x selected by `subset`. */
export function linearFunction(n: number, subset: number): BitTable {
  return Uint8Array.from({ length: 1 << n }, (_, x) => parity(x & subset));
}

/** One run of the test: read three cells and accept when f(x) ⊕ f(y) = f(x ⊕ y). */
export function linearityTestAccepts(f: BitTable, x: number, y: number): boolean {
  return (f[x] ^ f[y]) === f[x ^ y];
}

/** The exact probability that one run rejects, over all pairs (x, y). */
export function rejectionProbability(f: BitTable): number {
  let rejected = 0;
  for (let x = 0; x < f.length; x++) for (let y = 0; y < f.length; y++) if (!linearityTestAccepts(f, x, y)) rejected++;
  return rejected / (f.length * f.length);
}

/**
 * The Fourier coefficients f̂(S) = average over x of (−1)^(f(x) + S·x), by the
 * fast Walsh–Hadamard transform. f̂(S) = 1 − 2 · (distance from f to the
 * linear function of S), and the squares add up to 1.
 */
export function fourierCoefficients(f: BitTable): number[] {
  const a: number[] = Array.from(f, (bit) => (bit ? -1 : 1));
  for (let half = 1; half < a.length; half <<= 1) {
    for (let i = 0; i < a.length; i += half << 1) {
      for (let j = i; j < i + half; j++) {
        const u = a[j];
        const v = a[j + half];
        a[j] = u + v;
        a[j + half] = u - v;
      }
    }
  }
  return a.map((sum) => sum / f.length);
}

/** The nearest linear function and the fraction of cells on which f differs from it. */
export function nearestLinear(f: BitTable): { subset: number; distance: number } {
  const coefficients = fourierCoefficients(f);
  let subset = 0;
  for (let s = 1; s < coefficients.length; s++) if (coefficients[s] > coefficients[subset]) subset = s;
  return { subset, distance: (1 - coefficients[subset]) / 2 };
}

/** The rejection probability from the Fourier side: ½ − ½ Σ f̂(S)³. */
export function rejectionFromFourier(f: BitTable): number {
  return 0.5 - 0.5 * fourierCoefficients(f).reduce((total, c) => total + c ** 3, 0);
}

/** Flip `count` distinct cells of f chosen at random. */
export function corruptCells(f: BitTable, count: number, rng: () => number): BitTable {
  const out = Uint8Array.from(f);
  const cells = Array.from(out, (_, i) => i);
  for (let i = 0; i < Math.min(count, cells.length); i++) {
    const j = i + Math.floor(rng() * (cells.length - i));
    [cells[i], cells[j]] = [cells[j], cells[i]];
    out[cells[i]] ^= 1;
  }
  return out;
}

/** The chance that k independent runs all accept, when one run rejects with probability `rejection`. */
export function survivalProbability(rejection: number, k: number): number {
  return (1 - rejection) ** k;
}

/**
 * The gap argument. A reduction sends true statements to formulas in which
 * every clause can be satisfied and false ones to formulas in which at most a
 * fraction `soundness` can. An algorithm that always finds at least `ratio`
 * of the best possible tells the two apart exactly when ratio > soundness.
 */
export function gapSeparates(ratio: number, soundness: number): boolean {
  return ratio > soundness;
}
