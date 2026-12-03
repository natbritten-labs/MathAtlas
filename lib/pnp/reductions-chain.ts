/**
 * The web of reductions, as code.
 *
 *  1. 3-SAT → Vertex Cover → Subset Sum: the two textbook gadget
 *     constructions, with maps that carry a solution forwards along the chain
 *     and backwards again, and an exhaustive search for each of the three
 *     problems so that a "no" can be confirmed in every world.
 *  2. Karp's 21 problems (1972) as a tree of reductions, with tiny solved
 *     instances of several of them.
 *  3. Search from decision: finding a satisfying assignment, and a largest
 *     clique, using nothing but a yes/no oracle whose calls are counted.
 *
 * Formulas follow lib/complexity/cnf.ts: variables are 1..n, a literal is ±v,
 * and an assignment is a boolean array indexed from 1.
 */
import {
  assignmentFromIndex,
  isSatisfied,
  literalValue,
  mulberry32,
  plantedKCnf,
  randomKCnf,
  type Assignment,
  type Formula,
} from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';
import {
  adjacencyMasks,
  chromaticNumber,
  findColouring,
  findHamiltonianPath,
  makeGraph,
  maxClique,
  minVertexCover,
  randomGraph,
  type Graph,
} from './graphs';

// ---------------------------------------------------------------------------
// 3-SAT → Vertex Cover
// ---------------------------------------------------------------------------

/** What a vertex of the cover graph stands for. */
export type VertexRole =
  | { kind: 'literal'; variable: number; positive: boolean }
  | { kind: 'corner'; clause: number; position: number; literal: number };

/** What an edge of the cover graph stands for. */
export type EdgeRole =
  | { kind: 'variable'; variable: number }
  | { kind: 'triangle'; clause: number }
  | { kind: 'link'; clause: number; position: number };

export interface CoverInstance {
  graph: Graph;
  /** The cover size asked for: n + 2m. */
  k: number;
  vertexRoles: VertexRole[];
  /** Parallel to graph.edges. */
  edgeRoles: EdgeRole[];
}

/** The vertex standing for a literal: x_v is 2(v − 1), ¬x_v is 2(v − 1) + 1. */
export function literalVertex(literal: number): number {
  return 2 * (Math.abs(literal) - 1) + (literal > 0 ? 0 : 1);
}

/** The vertex for position 0, 1 or 2 of clause j (counted from 0) in a formula with n variables. */
export function cornerVertex(n: number, clause: number, position: number): number {
  return 2 * n + 3 * clause + position;
}

/**
 * The textbook reduction. Each variable becomes an edge joining its two
 * literals; each clause becomes a triangle; each triangle corner is joined to
 * the literal it names. The formula is satisfiable exactly when the graph has
 * a vertex cover of size n + 2m: a cover needs one end of every variable edge
 * and two corners of every triangle, and that is already n + 2m, so the
 * corner left out of each triangle must have its link covered from the other
 * end, by a literal that the cover has chosen to be true.
 *
 * Every clause must have exactly three literals (repeats are allowed).
 */
export function satToVertexCover(formula: Formula): CoverInstance {
  const { n, clauses } = formula;
  const vertexRoles: VertexRole[] = [];
  const edges: Array<[number, number]> = [];
  const edgeRoles: EdgeRole[] = [];
  for (let v = 1; v <= n; v++) {
    vertexRoles.push({ kind: 'literal', variable: v, positive: true }, { kind: 'literal', variable: v, positive: false });
    edges.push([literalVertex(v), literalVertex(-v)]);
    edgeRoles.push({ kind: 'variable', variable: v });
  }
  clauses.forEach((clause, j) => {
    if (clause.length !== 3) throw new Error('every clause needs exactly three literals');
    clause.forEach((literal, position) => {
      if (literal === 0 || Math.abs(literal) > n) throw new Error(`literal ${literal} is out of range`);
      vertexRoles.push({ kind: 'corner', clause: j, position, literal });
    });
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      edges.push([cornerVertex(n, j, a), cornerVertex(n, j, b)]);
      edgeRoles.push({ kind: 'triangle', clause: j });
    }
    clause.forEach((literal, position) => {
      edges.push([literalVertex(literal), cornerVertex(n, j, position)]);
      edgeRoles.push({ kind: 'link', clause: j, position });
    });
  });
  return { graph: { n: 2 * n + 3 * clauses.length, edges }, k: n + 2 * clauses.length, vertexRoles, edgeRoles };
}

/**
 * Forwards: a satisfying assignment becomes a cover of size n + 2m. Take the
 * true literal of every variable, and in every triangle leave out the first
 * corner whose literal is true and take the other two.
 */
export function assignmentToCover(formula: Formula, assignment: Assignment): number[] {
  const cover: number[] = [];
  for (let v = 1; v <= formula.n; v++) cover.push(literalVertex(assignment[v] ? v : -v));
  formula.clauses.forEach((clause, j) => {
    const spare = clause.findIndex((literal) => literalValue(literal, assignment));
    if (spare < 0) throw new Error(`the assignment does not satisfy clause ${j + 1}`);
    for (let position = 0; position < 3; position++) {
      if (position !== spare) cover.push(cornerVertex(formula.n, j, position));
    }
  });
  return cover;
}

/**
 * Backwards: read an assignment off a set of vertices. A variable is true
 * when its positive literal vertex is chosen. If the set is a cover of size
 * n + 2m, the assignment satisfies the formula.
 */
export function coverToAssignment(formula: Formula, cover: readonly number[]): Assignment {
  const chosen = new Set(cover);
  const assignment: Assignment = [false];
  for (let v = 1; v <= formula.n; v++) assignment.push(chosen.has(literalVertex(v)));
  return assignment;
}

// ---------------------------------------------------------------------------
// Vertex Cover → Subset Sum
// ---------------------------------------------------------------------------

interface SumNumber {
  /** Most significant first: digits[0] is the counting digit, digits[1 + e] belongs to edge e. */
  digits: number[];
  value: bigint;
  source: { kind: 'vertex'; vertex: number } | { kind: 'slack'; edge: number };
}

export interface SubsetSumInstance {
  /** Vertex numbers first (number v is vertex v), then one slack number per edge (number n + e). */
  numbers: SumNumber[];
  target: { digits: number[]; value: bigint };
}

const FOUR = BigInt(4);

/** The value of a digit string in base 4. The leading entry may exceed 3; it simply counts. */
export function base4Value(digits: readonly number[]): bigint {
  let value = BigInt(0);
  for (const d of digits) value = value * FOUR + BigInt(d);
  return value;
}

/**
 * The textbook reduction. Number the edges. Each vertex becomes a number
 * written in base 4: a leading 1, then a 1 in the digit of every edge it
 * touches. Each edge also gets a slack number that is a single 1 in its own
 * digit. The target is k followed by all 2s.
 *
 * A column holds at most three 1s (two ends and a slack), so in base 4
 * nothing ever carries and the sum can be read one digit at a time: an edge
 * column reaches 2 exactly when at least one end is chosen (the slack makes
 * up the difference), and the leading column counts the vertices chosen.
 */
export function vertexCoverToSubsetSum(g: Graph, k: number): SubsetSumInstance {
  const width = g.edges.length + 1;
  const make = (digits: number[], source: SumNumber['source']): SumNumber => ({ digits, value: base4Value(digits), source });
  const numbers: SumNumber[] = [];
  for (let v = 0; v < g.n; v++) {
    const digits = new Array<number>(width).fill(0);
    digits[0] = 1;
    g.edges.forEach(([a, b], e) => {
      if (a === v || b === v) digits[1 + e] = 1;
    });
    numbers.push(make(digits, { kind: 'vertex', vertex: v }));
  }
  g.edges.forEach((_, e) => {
    const digits = new Array<number>(width).fill(0);
    digits[1 + e] = 1;
    numbers.push(make(digits, { kind: 'slack', edge: e }));
  });
  const targetDigits = [k, ...new Array<number>(g.edges.length).fill(2)];
  return { numbers, target: { digits: targetDigits, value: base4Value(targetDigits) } };
}

/** Column by column, how many of the chosen numbers have a 1 there (no carrying). */
export function columnSums(instance: SubsetSumInstance, subset: readonly number[]): number[] {
  const sums = new Array<number>(instance.target.digits.length).fill(0);
  for (const i of subset) instance.numbers[i].digits.forEach((d, c) => (sums[c] += d));
  return sums;
}

/** The sum of the chosen numbers, as an exact integer. */
export function subsetTotal(instance: SubsetSumInstance, subset: readonly number[]): bigint {
  let total = BigInt(0);
  for (const i of subset) total += instance.numbers[i].value;
  return total;
}

/** Forwards: the cover's own numbers, plus the slack number of every edge the cover touches only once. */
export function coverToSubset(g: Graph, cover: readonly number[]): number[] {
  const chosen = new Set(cover);
  const subset = [...chosen].sort((a, b) => a - b);
  g.edges.forEach(([a, b], e) => {
    if (chosen.has(a) !== chosen.has(b)) subset.push(g.n + e);
  });
  return subset;
}

/** Backwards: the vertices whose numbers were chosen. */
export function subsetToCover(g: Graph, subset: readonly number[]): number[] {
  return subset.filter((i) => i < g.n).sort((a, b) => a - b);
}

/** How large the instance is at each stop of the chain, for a formula with n variables and m clauses. */
export function chainSizes(n: number, m: number) {
  const vertices = 2 * n + 3 * m;
  const edges = n + 6 * m;
  return { literals: 3 * m, vertices, edges, k: n + 2 * m, numbers: vertices + edges, digits: edges + 1 };
}

// ---------------------------------------------------------------------------
// Exhaustive search in each world
// ---------------------------------------------------------------------------

/**
 * Each search yields once per candidate or partial candidate it examines and
 * returns a solution, or null once the whole space has been ruled out. Drive
 * them with `Search` from lib/pnp/certificates.ts.
 */
type Steps<T> = Generator<number, T | null, void>;

/** World A: try all 2ⁿ assignments in counting order. */
export function* searchAssignments(formula: Formula): Steps<Assignment> {
  for (let index = 0; index < 2 ** formula.n; index++) {
    yield formula.n;
    const assignment = assignmentFromIndex(formula.n, index);
    if (isSatisfied(formula, assignment)) return assignment;
  }
  return null;
}

/**
 * World B: a vertex cover of exactly k vertices, by deciding the vertices in
 * order. A branch is abandoned as soon as it leaves an edge with neither end
 * chosen, uses more than k vertices, or can no longer reach k.
 */
export function* searchCover(g: Graph, k: number): Steps<number[]> {
  const n = g.n;
  const adj = adjacencyMasks(g);
  // state[v]: 0 untried, 1 in the cover, 2 left out.
  const state = new Int8Array(n + 1);
  let chosen = 0;
  let size = 0;
  let v = 0;
  for (;;) {
    if (v === n) {
      if (size === k) return Array.from({ length: n }, (_, i) => i).filter((i) => chosen & (1 << i));
      v--;
    } else if (state[v] === 0) {
      state[v] = 1;
      if (size + 1 <= k) {
        yield v + 1;
        chosen |= 1 << v;
        size++;
        v++;
        continue;
      }
    }
    if (v < 0) return null;
    if (state[v] === 1) {
      if (chosen & (1 << v)) {
        chosen &= ~(1 << v);
        size--;
      }
      state[v] = 2;
      const earlier = adj[v] & ((1 << v) - 1);
      if ((earlier & ~chosen) === 0 && size + (n - v - 1) >= k) {
        yield v + 1;
        v++;
        if (v < n) state[v] = 0;
        continue;
      }
    }
    // Both options for v are spent: back up.
    state[v] = 0;
    v--;
    if (v < 0) return null;
  }
}

/**
 * World C: a subset with exactly the target sum, by deciding the numbers in
 * order. Because no column can carry, a branch is abandoned as soon as some
 * column has overshot its target digit or can no longer reach it.
 */
export function* searchSubsetSum(instance: SubsetSumInstance): Steps<number[]> {
  const { numbers, target } = instance;
  const count = numbers.length;
  const sparse = numbers.map((x) => x.digits.flatMap((d, c) => (d ? [[c, d] as const] : [])));
  const partial = new Int32Array(target.digits.length);
  const remaining = new Int32Array(target.digits.length);
  for (const entries of sparse) for (const [c, d] of entries) remaining[c] += d;
  if (target.digits.some((t, c) => remaining[c] < t)) return null;
  const state = new Int8Array(count + 1);
  let i = 0;
  for (;;) {
    if (i === count) return Array.from({ length: count }, (_, j) => j).filter((j) => state[j] === 1);
    if (state[i] === 0) {
      // Take number i: no column may overshoot.
      state[i] = 1;
      for (const [c, d] of sparse[i]) {
        partial[c] += d;
        remaining[c] -= d;
      }
      if (sparse[i].every(([c]) => partial[c] <= target.digits[c])) {
        yield i + 1;
        i++;
        state[i] = 0;
        continue;
      }
    }
    if (state[i] === 1) {
      // Leave number i out instead: every column must still be reachable.
      state[i] = 2;
      for (const [c, d] of sparse[i]) partial[c] -= d;
      if (sparse[i].every(([c]) => partial[c] + remaining[c] >= target.digits[c])) {
        yield i + 1;
        i++;
        state[i] = 0;
        continue;
      }
    }
    // Both options for number i are spent: restore it and back up.
    for (;;) {
      for (const [c, d] of sparse[i]) remaining[c] += d;
      state[i] = 0;
      i--;
      if (i < 0) return null;
      if (state[i] === 1) break;
      // state[i] === 2: it was left out, and that failed too.
    }
  }
}

/** A random 3-CNF for the chain demo: m clauses, each on three different variables. */
export function chainFormula(n: number, m: number, seed: number): Formula {
  return randomKCnf(n, m, 3, mulberry32(seed));
}

/** All eight clauses on x₁, x₂, x₃: each assignment falsifies exactly one, so the formula is unsatisfiable. */
export function allEightClauses(): Formula {
  const clauses: number[][] = [];
  for (let mask = 0; mask < 8; mask++) clauses.push([1, 2, 3].map((v) => (mask & (1 << (3 - v)) ? -v : v)));
  return { n: 3, clauses };
}

// ---------------------------------------------------------------------------
// Karp's 21 problems
// ---------------------------------------------------------------------------

export interface KarpProblem {
  id: string;
  /** The name in Karp's paper, lightly modernised. */
  name: string;
  /** A shorter label for a crowded diagram. */
  short: string;
  /** A common present-day name, where it differs. */
  alias?: string;
  statement: string;
  /** The problem Karp reduced to this one; null for the root. */
  parent: string | null;
  /** Whether `tinyInstance` can build and solve a small example. */
  live: boolean;
}

/** The tree of "Reducibility Among Combinatorial Problems" (Karp, 1972), in the paper's order. */
export const KARP_PROBLEMS: readonly KarpProblem[] = [
  {
    id: 'satisfiability', name: 'Satisfiability', short: 'Satisfiability', parent: null, live: true,
    statement: 'Given a list of clauses, each an OR of variables and negated variables, can the variables be set true or false so that every clause holds?',
  },
  {
    id: 'integer-programming', name: '0–1 Integer Programming', short: '0–1 Integer Prog.', parent: 'satisfiability', live: false,
    statement: 'Given a system of linear equations with integer coefficients, is there a solution in which every variable is 0 or 1?',
  },
  {
    id: 'clique', name: 'Clique', short: 'Clique', parent: 'satisfiability', live: true,
    statement: 'Given a graph and a number k, are there k vertices that are all joined to one another?',
  },
  {
    id: 'set-packing', name: 'Set Packing', short: 'Set Packing', parent: 'clique', live: false,
    statement: 'Given a family of sets and a number k, are there k of the sets no two of which share an element?',
  },
  {
    id: 'node-cover', name: 'Node Cover', short: 'Node Cover', alias: 'Vertex Cover', parent: 'clique', live: true,
    statement: 'Given a graph and a number k, are there k or fewer vertices that between them touch every edge?',
  },
  {
    id: 'set-covering', name: 'Set Covering', short: 'Set Covering', alias: 'Set Cover', parent: 'node-cover', live: true,
    statement: 'Given a family of sets and a number k, do some k or fewer of the sets already contain every element that appears in the family?',
  },
  {
    id: 'feedback-node-set', name: 'Feedback Node Set', short: 'Feedback Node Set', alias: 'Feedback Vertex Set', parent: 'node-cover', live: false,
    statement: 'Given a directed graph and a number k, are there k or fewer vertices whose removal breaks every directed cycle?',
  },
  {
    id: 'feedback-arc-set', name: 'Feedback Arc Set', short: 'Feedback Arc Set', parent: 'node-cover', live: false,
    statement: 'Given a directed graph and a number k, are there k or fewer arcs whose removal breaks every directed cycle?',
  },
  {
    id: 'directed-hamilton-circuit', name: 'Directed Hamiltonian Circuit', short: 'Directed Ham. Circuit', parent: 'node-cover', live: false,
    statement: 'Given a directed graph, is there a round trip that follows the arrows and visits every vertex exactly once?',
  },
  {
    id: 'undirected-hamilton-circuit', name: 'Undirected Hamiltonian Circuit', short: 'Undirected Ham. Circuit', alias: 'Hamiltonian Cycle', parent: 'directed-hamilton-circuit', live: true,
    statement: 'Given a graph, is there a round trip along its edges that visits every vertex exactly once?',
  },
  {
    id: 'three-sat', name: 'Satisfiability with at most 3 literals per clause', short: '3-SAT', alias: '3-SAT', parent: 'satisfiability', live: true,
    statement: 'The satisfiability question again, with the promise that no clause has more than three literals.',
  },
  {
    id: 'chromatic-number', name: 'Chromatic Number', short: 'Chromatic Number', alias: 'Graph Colouring', parent: 'three-sat', live: true,
    statement: 'Given a graph and a number k, can the vertices be coloured with k colours so that joined vertices always differ?',
  },
  {
    id: 'clique-cover', name: 'Clique Cover', short: 'Clique Cover', parent: 'chromatic-number', live: false,
    statement: 'Given a graph and a number k, can the vertices be divided into k or fewer groups, each of which is a clique?',
  },
  {
    id: 'exact-cover', name: 'Exact Cover', short: 'Exact Cover', parent: 'chromatic-number', live: true,
    statement: 'Given a family of sets, can some of them be chosen so that every element lies in exactly one chosen set?',
  },
  {
    id: 'hitting-set', name: 'Hitting Set', short: 'Hitting Set', parent: 'exact-cover', live: true,
    statement: 'Given a family of sets, is there a set of elements that meets every set in the family in exactly one element?',
  },
  {
    id: 'steiner-tree', name: 'Steiner Tree', short: 'Steiner Tree', parent: 'exact-cover', live: false,
    statement: 'Given a graph with weighted edges, some marked vertices and a budget, is there a tree within budget that connects all the marked vertices?',
  },
  {
    id: 'three-dimensional-matching', name: '3-Dimensional Matching', short: '3-D Matching', parent: 'exact-cover', live: false,
    statement: 'Given a list of triples drawn from a set of n items, can n of the triples be chosen so that no two agree in any position?',
  },
  {
    id: 'knapsack', name: 'Knapsack', short: 'Knapsack', alias: 'Subset Sum', parent: 'exact-cover', live: true,
    statement: 'Given a list of whole numbers and a target, do some of the numbers add up to exactly the target?',
  },
  {
    id: 'job-sequencing', name: 'Job Sequencing', short: 'Job Sequencing', parent: 'knapsack', live: false,
    statement: 'Given jobs with running times, deadlines and penalties for lateness, can one machine run them in an order whose total penalty stays within a budget?',
  },
  {
    id: 'partition', name: 'Partition', short: 'Partition', parent: 'knapsack', live: true,
    statement: 'Given a list of whole numbers, can it be split into two groups with the same sum?',
  },
  {
    id: 'max-cut', name: 'Max Cut', short: 'Max Cut', parent: 'partition', live: true,
    statement: 'Given a graph with weighted edges and a number W, can the vertices be split into two sides so that the edges crossing between them weigh at least W?',
  },
];

/** The chain of reductions from Satisfiability down to a problem, as ids, root first. */
export function karpPath(id: string): string[] {
  const path: string[] = [];
  for (let at = KARP_PROBLEMS.find((p) => p.id === id); at; at = KARP_PROBLEMS.find((p) => p.id === at!.parent)) {
    path.unshift(at.id);
  }
  return path;
}

// ---------------------------------------------------------------------------
// Tiny instances, solved by brute force
// ---------------------------------------------------------------------------

/** A largest cut with unit weights: one side as a vertex list, and the number of edges crossing. */
export function maxCut(g: Graph): { side: number[]; size: number } {
  let best = 0;
  let bestSize = 0;
  // Vertex n − 1 stays on the far side, which halves the work without losing a cut.
  for (let mask = 0; mask < 2 ** Math.max(0, g.n - 1); mask++) {
    let size = 0;
    for (const [u, v] of g.edges) if (((mask >> u) & 1) !== ((mask >> v) & 1)) size++;
    if (size > bestSize) {
      best = mask;
      bestSize = size;
    }
  }
  return { side: Array.from({ length: g.n }, (_, i) => i).filter((i) => best & (1 << i)), size: bestSize };
}

function setMasks(sets: readonly number[][]): number[] {
  return sets.map((s) => s.reduce((mask, x) => mask | (1 << x), 0));
}

function indices(mask: number): number[] {
  const out: number[] = [];
  for (let i = 0; mask >> i; i++) if (mask & (1 << i)) out.push(i);
  return out;
}

function popcount(mask: number): number {
  let c = 0;
  for (let x = mask; x; x &= x - 1) c++;
  return c;
}

/** Fewest sets whose union is the union of the whole family (indices into `sets`). */
export function minSetCover(sets: readonly number[][]): number[] {
  const masks = setMasks(sets);
  const all = masks.reduce((a, b) => a | b, 0);
  let best = 2 ** sets.length - 1;
  for (let pick = 0; pick < 2 ** sets.length; pick++) {
    if (popcount(pick) >= popcount(best)) continue;
    let union = 0;
    for (let i = 0; i < sets.length; i++) if (pick & (1 << i)) union |= masks[i];
    if (union === all) best = pick;
  }
  return indices(best);
}

/** Sets that are pairwise disjoint and together contain every element of the family, or null. */
export function exactCover(sets: readonly number[][]): number[] | null {
  const masks = setMasks(sets);
  const all = masks.reduce((a, b) => a | b, 0);
  for (let pick = 0; pick < 2 ** sets.length; pick++) {
    let union = 0;
    let disjoint = true;
    for (let i = 0; i < sets.length && disjoint; i++) {
      if (!(pick & (1 << i))) continue;
      if (union & masks[i]) disjoint = false;
      union |= masks[i];
    }
    if (disjoint && union === all) return indices(pick);
  }
  return null;
}

/** Karp's Hitting Set: elements of 0..universe − 1 meeting every set exactly once, or null. */
export function exactHittingSet(universe: number, sets: readonly number[][]): number[] | null {
  const masks = setMasks(sets);
  for (let pick = 0; pick < 2 ** universe; pick++) {
    if (masks.every((mask) => popcount(mask & pick) === 1)) return indices(pick);
  }
  return null;
}

/** Indices of numbers adding up to exactly the target, or null. */
export function subsetWithSum(numbers: readonly number[], target: number): number[] | null {
  for (let pick = 0; pick < 2 ** numbers.length; pick++) {
    let sum = 0;
    for (let i = 0; i < numbers.length; i++) if (pick & (1 << i)) sum += numbers[i];
    if (sum === target) return indices(pick);
  }
  return null;
}

export type TinyInstance =
  | { kind: 'formula'; formula: Formula; assignment: Assignment | null }
  /** A clique or a node cover: the chosen vertices. */
  | { kind: 'vertices'; graph: Graph; chosen: number[] }
  | { kind: 'colouring'; graph: Graph; colours: number[]; k: number }
  | { kind: 'circuit'; graph: Graph; cycle: number[] | null }
  | { kind: 'cut'; graph: Graph; side: number[]; size: number }
  /** `pick` says whether `chosen` lists sets (by index) or elements. */
  | { kind: 'sets'; universe: number; sets: number[][]; pick: 'sets' | 'elements'; chosen: number[] | null }
  | { kind: 'numbers'; numbers: number[]; target: number; chosen: number[] | null };

function randomSets(universe: number, count: number, rng: () => number): number[][] {
  const sets: number[][] = [];
  while (sets.length < count) {
    const s = Array.from({ length: universe }, (_, i) => i).filter(() => rng() < 0.4);
    if (s.length >= 2 && s.length <= 4) sets.push(s);
  }
  return sets;
}

/** A random division of 0..universe − 1 into `parts` non-empty blocks. */
function randomBlocks(universe: number, parts: number, rng: () => number): number[][] {
  for (;;) {
    const blocks: number[][] = Array.from({ length: parts }, () => []);
    for (let x = 0; x < universe; x++) blocks[Math.floor(rng() * parts)].push(x);
    if (blocks.every((b) => b.length > 0)) return blocks;
  }
}

function shuffled<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A small instance of one of Karp's problems together with its answer, found
 * by exhaustive search. The same id and seed always give the same instance.
 * Returns null for the problems that have no live example.
 */
export function tinyInstance(id: string, seed: number): TinyInstance | null {
  const rng = mulberry32(seed * 7919 + id.length * 104729 + 17);
  switch (id) {
    case 'satisfiability': {
      // Clauses of mixed length, one to four literals.
      const clauses = Array.from({ length: 6 }, () => randomKCnf(5, 1, 1 + Math.floor(rng() * 4), rng).clauses[0]);
      const formula = { n: 5, clauses };
      return { kind: 'formula', formula, assignment: dpll(formula).solution };
    }
    case 'three-sat': {
      const formula = randomKCnf(5, 7 + (seed % 3) * 7, 3, rng);
      return { kind: 'formula', formula, assignment: dpll(formula).solution };
    }
    case 'clique': {
      const graph = randomGraph(7, 0.55, rng);
      return { kind: 'vertices', graph, chosen: maxClique(graph) };
    }
    case 'node-cover': {
      const graph = randomGraph(7, 0.4, rng);
      return { kind: 'vertices', graph, chosen: minVertexCover(graph) };
    }
    case 'chromatic-number': {
      const graph = randomGraph(7, 0.5, rng);
      const k = chromaticNumber(graph);
      return { kind: 'colouring', graph, colours: findColouring(graph, k) ?? [], k };
    }
    case 'undirected-hamilton-circuit': {
      // Alternate between graphs built around a hidden circuit and sparse random ones.
      let graph = randomGraph(7, seed % 2 === 0 ? 0.2 : 0.38, rng);
      if (seed % 2 === 0) {
        const order = shuffled([0, 1, 2, 3, 4, 5, 6], rng);
        graph = makeGraph(7, [...graph.edges, ...order.map((v, i) => [v, order[(i + 1) % 7]] as [number, number])]);
      }
      return { kind: 'circuit', graph, cycle: findHamiltonianPath(graph, true) };
    }
    case 'max-cut': {
      const graph = randomGraph(7, 0.5, rng);
      return { kind: 'cut', graph, ...maxCut(graph) };
    }
    case 'set-covering': {
      const sets = randomSets(7, 6, rng);
      return { kind: 'sets', universe: 7, sets, pick: 'sets', chosen: minSetCover(sets) };
    }
    case 'exact-cover': {
      // Hide a partition among decoys, except every third seed, which is left to chance.
      const hidden = seed % 3 === 2 ? randomSets(7, 2, rng) : randomBlocks(7, 3, rng);
      const sets = shuffled([...hidden, ...randomSets(7, 3, rng)], rng);
      return { kind: 'sets', universe: 7, sets, pick: 'sets', chosen: exactCover(sets) };
    }
    case 'hitting-set': {
      // Sets built to meet a hidden set of elements once each, except every third seed.
      const hidden = Array.from({ length: 7 }, (_, i) => i).filter(() => rng() < 0.4);
      let sets = randomSets(7, 5, rng);
      if (seed % 3 !== 2 && hidden.length > 0) {
        sets = sets.map((s) => {
          const others = s.filter((x) => !hidden.includes(x));
          return [...others.slice(0, 3), hidden[Math.floor(rng() * hidden.length)]].sort((a, b) => a - b);
        });
      }
      return { kind: 'sets', universe: 7, sets, pick: 'elements', chosen: exactHittingSet(7, sets) };
    }
    case 'knapsack': {
      const numbers = Array.from({ length: 7 }, () => 3 + Math.floor(rng() * 28));
      // Aim at the sum of a hidden selection, except every third seed, which gets an arbitrary target.
      const hidden = numbers.filter(() => rng() < 0.45).reduce((a, b) => a + b, 0);
      const target = seed % 3 === 2 || hidden === 0 ? 20 + Math.floor(rng() * 40) : hidden;
      return { kind: 'numbers', numbers, target, chosen: subsetWithSum(numbers, target) };
    }
    case 'partition': {
      const numbers = Array.from({ length: 6 }, () => 2 + Math.floor(rng() * 18));
      const side = numbers.filter(() => rng() < 0.5).reduce((a, b) => a + b, 0);
      const rest = numbers.reduce((a, b) => a + b, 0) - side;
      // A seventh number that balances a hidden split, except every third seed.
      const gap = Math.abs(side - rest);
      numbers.push(seed % 3 === 2 || gap === 0 || gap > 25 ? 1 + Math.floor(rng() * 19) : gap);
      const total = numbers.reduce((a, b) => a + b, 0);
      return { kind: 'numbers', numbers, target: total / 2, chosen: total % 2 === 0 ? subsetWithSum(numbers, total / 2) : null };
    }
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Search from decision
// ---------------------------------------------------------------------------

/** A yes/no oracle: it answers the decision question and nothing more. */
export type Oracle<Q> = (query: Q) => boolean;

/** The same oracle, except that it gives the wrong answer to question number `lieAt` (counted from 0). */
export function lyingOracle<Q>(oracle: Oracle<Q>, lieAt: number | null): Oracle<Q> {
  let asked = 0;
  return (query) => {
    const answer = oracle(query);
    return asked++ === lieAt ? !answer : answer;
  };
}

/** The honest satisfiability oracle: a complete solver with its answer reduced to one bit. */
export function satOracle(formula: Formula): boolean {
  return dpll(formula).satisfiable;
}

/** The formula with some literals forced true, written as extra one-literal clauses. */
export function withUnits(formula: Formula, units: readonly number[]): Formula {
  return { n: formula.n, clauses: [...formula.clauses, ...units.map((literal) => [literal])] };
}

export interface SatQuestion {
  /** The literals forced true in this question; the last one is the value being tried. */
  units: number[];
  answer: boolean;
}

/**
 * Find a satisfying assignment by asking only "is this satisfiable?". Ask
 * about the formula; then, one variable at a time, ask whether it is still
 * satisfiable with that variable true. If yes, keep it true; if no, it must
 * be false. That is n + 1 questions, or 1 if the first answer is no.
 */
export function findAssignment(
  formula: Formula,
  oracle: Oracle<Formula>,
): { assignment: Assignment | null; questions: SatQuestion[] } {
  const questions: SatQuestion[] = [{ units: [], answer: oracle(formula) }];
  if (!questions[0].answer) return { assignment: null, questions };
  const fixed: number[] = [];
  for (let v = 1; v <= formula.n; v++) {
    const units = [...fixed, v];
    const answer = oracle(withUnits(formula, units));
    questions.push({ units, answer });
    fixed.push(answer ? v : -v);
  }
  return { assignment: [false, ...fixed.map((literal) => literal > 0)], questions };
}

export interface CliqueQuery {
  graph: Graph;
  k: number;
}

/** The honest clique oracle: "is there a clique of at least k vertices?" */
export function cliqueOracle({ graph, k }: CliqueQuery): boolean {
  return maxClique(graph).length >= k;
}

/** The graph on the listed vertices only, renumbered 0, 1, 2, … in the order given. */
export function inducedSubgraph(g: Graph, vertices: readonly number[]): Graph {
  const index = new Map(vertices.map((v, i) => [v, i]));
  const edges: Array<[number, number]> = [];
  for (const [u, v] of g.edges) {
    const a = index.get(u);
    const b = index.get(v);
    if (a !== undefined && b !== undefined) edges.push([a, b]);
  }
  return makeGraph(vertices.length, edges);
}

export interface CliqueQuestion {
  phase: 'size' | 'delete';
  /** The vertices of the graph asked about. */
  vertices: number[];
  k: number;
  /** In the delete phase, the vertex whose removal is being tried. */
  removed: number | null;
  answer: boolean;
}

/**
 * Find a largest clique by asking only "is there a clique of size at least
 * k?". First a binary search on k finds the size, in at most ⌈log₂(n + 1)⌉
 * questions. Then each vertex in turn is deleted and the question repeated:
 * if a clique of that size survives, the vertex was not needed and stays
 * deleted; otherwise it is put back. What remains is a largest clique.
 */
export function findMaxClique(
  g: Graph,
  oracle: Oracle<CliqueQuery>,
): { clique: number[]; size: number; questions: CliqueQuestion[] } {
  const questions: CliqueQuestion[] = [];
  const everyone = Array.from({ length: g.n }, (_, i) => i);
  let lo = 0;
  let hi = g.n;
  while (lo < hi) {
    const k = Math.ceil((lo + hi) / 2);
    const answer = oracle({ graph: g, k });
    questions.push({ phase: 'size', vertices: everyone, k, removed: null, answer });
    if (answer) lo = k;
    else hi = k - 1;
  }
  let alive = everyone;
  for (const v of everyone) {
    if (alive.length <= lo) break;
    const without = alive.filter((u) => u !== v);
    const answer = oracle({ graph: inducedSubgraph(g, without), k: lo });
    questions.push({ phase: 'delete', vertices: without, k: lo, removed: v, answer });
    if (answer) alive = without;
  }
  return { clique: alive, size: lo, questions };
}

/** The most questions `findMaxClique` can ask on n vertices. */
export function cliqueQuestionBound(n: number): number {
  return Math.ceil(Math.log2(n + 1)) + n;
}

/** A satisfiable 3-CNF with n variables and few solutions, for the search-from-decision demo. */
export function hiddenAssignmentFormula(n: number, seed: number): Formula {
  return plantedKCnf(n, 6 * n, 3, mulberry32(seed * 31 + n)).formula;
}
