/**
 * Between and beyond NP: three small engines.
 *
 *  1. Graph isomorphism: colour refinement (1-dimensional Weisfeiler–Leman)
 *     run on two graphs at once, and an individualisation–refinement search
 *     that backtracks where refinement alone is blind.
 *  2. Quantified Boolean formulas as two-player games, with a depth-first
 *     evaluator that counts the nodes it visits and the depth of its stack.
 *  3. Complexity classes, proved inclusions and separations as data, and a
 *     closure routine that works out what a hypothesis would force.
 */

import { isSatisfied, randomKCnf, subscript, type Assignment, type Formula } from '@/lib/complexity/cnf';
import {
  PETERSEN,
  adjacencyMasks,
  cycleGraph,
  findIsomorphism,
  makeGraph,
  permuteGraph,
  randomGraph,
  randomPermutation,
  type Graph,
  type Rng,
} from './graphs';

// ---------------------------------------------------------------------------
// 1. Colour refinement and individualisation–refinement
// ---------------------------------------------------------------------------

function neighbourLists(g: Graph): number[][] {
  const out: number[][] = Array.from({ length: g.n }, () => []);
  for (const [u, v] of g.edges) {
    out[u].push(v);
    out[v].push(u);
  }
  return out;
}

function compareSignatures(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) return a.length - b.length;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

export interface Refinement {
  /** rounds[r][i][v] is the colour of vertex v of graph i after r rounds. The last round is stable. */
  rounds: number[][][];
  /** How many colours are in use after each round, across all the graphs together. */
  classes: number[];
}

/**
 * Colour refinement on several graphs at once, so that their colours can be
 * compared. Each round recolours every vertex by (its colour, the multiset of
 * its neighbours' colours) and stops when no class splits. Colour names depend
 * only on the structure, never on how the vertices happen to be numbered: a
 * class that splits keeps its name for the part with the smallest signature
 * and the other parts take fresh names in a fixed order.
 */
export function refine(graphs: readonly Graph[], initial?: ReadonlyArray<readonly number[]>): Refinement {
  const adj = graphs.map(neighbourLists);
  // Canonical names for the starting colours.
  const start = initial ?? graphs.map((g) => new Array<number>(g.n).fill(0));
  const distinct = [...new Set(start.flat())].sort((a, b) => a - b);
  let colours = start.map((row) => row.map((c) => distinct.indexOf(c)));
  let count = distinct.length;
  const rounds = [colours];
  const classes = [count];
  for (;;) {
    const signatures = colours.map((row, i) =>
      row.map((_, v) => adj[i][v].map((w) => row[w]).sort((a, b) => a - b)),
    );
    // For each old colour, the distinct signatures found inside it, in order.
    const byColour: number[][][] = Array.from({ length: count }, () => []);
    colours.forEach((row, i) =>
      row.forEach((c, v) => {
        const sig = signatures[i][v];
        if (!byColour[c].some((s) => compareSignatures(s, sig) === 0)) byColour[c].push(sig);
      }),
    );
    let next = count;
    const names: number[][] = byColour.map((sigs, c) => {
      sigs.sort(compareSignatures);
      return sigs.map((_, k) => (k === 0 ? c : next++));
    });
    if (next === count) break;
    colours = colours.map((row, i) =>
      row.map((c, v) => names[c][byColour[c].findIndex((s) => compareSignatures(s, signatures[i][v]) === 0)]),
    );
    count = next;
    rounds.push(colours);
    classes.push(count);
  }
  return { rounds, classes };
}

/** How many vertices have each colour 0 … classes − 1. */
export function colourHistogram(colours: readonly number[], classes: number): number[] {
  const out = new Array<number>(classes).fill(0);
  for (const c of colours) out[c]++;
  return out;
}

/**
 * What refinement can say about two graphs:
 *  - 'different': the colour histograms differ, so no isomorphism exists;
 *  - 'matched': every vertex has its own colour and the colours agree, so
 *    matching equal colours is an isomorphism;
 *  - 'undecided': the histograms agree but some colour is shared.
 */
type RefinementVerdict = 'different' | 'matched' | 'undecided';

export interface Comparison {
  refinement: Refinement;
  verdict: RefinementVerdict;
  /** The first round at which the two histograms differ, if they ever do. */
  splitRound: number | null;
  /** For 'matched': map[u] is the vertex of h with the colour of vertex u of g. */
  map: number[] | null;
}

export function compareByRefinement(g: Graph, h: Graph, initial?: [readonly number[], readonly number[]]): Comparison {
  const refinement = refine([g, h], initial);
  let splitRound: number | null = null;
  refinement.rounds.forEach(([a, b], r) => {
    if (splitRound !== null) return;
    const ha = colourHistogram(a, refinement.classes[r]);
    const hb = colourHistogram(b, refinement.classes[r]);
    if (ha.some((x, c) => x !== hb[c])) splitRound = r;
  });
  if (splitRound !== null) return { refinement, verdict: 'different', splitRound, map: null };
  const [a, b] = refinement.rounds[refinement.rounds.length - 1];
  if (new Set(a).size !== g.n) return { refinement, verdict: 'undecided', splitRound, map: null };
  return { refinement, verdict: 'matched', splitRound, map: a.map((c) => b.indexOf(c)) };
}

export interface SearchNode {
  depth: number;
  /** The pairs (u in g, v in h) individualised on the way to this node. */
  pairs: Array<[number, number]>;
  comparison: Comparison;
  /** For an undecided node: the vertex of g that is individualised next. */
  branchVertex: number | null;
}

export interface IsomorphismSearch {
  /** An isomorphism from g to h (map[u] is a vertex of h), or null if there is none. */
  map: number[] | null;
  /** Every node of the search tree, in the order visited; nodes[0] is plain refinement. */
  nodes: SearchNode[];
}

/**
 * Individualisation–refinement. Refine; if the histograms differ, give up on
 * this branch; if every colour is unique, read off the isomorphism. Otherwise
 * take a vertex u of g in the smallest shared colour class, and for each
 * vertex v of h with that colour in turn give u and v a new colour of their
 * own and recurse. Any isomorphism that respects the colours so far must send
 * u to one of those v, so the search is complete.
 */
export function searchIsomorphism(g: Graph, h: Graph): IsomorphismSearch {
  const nodes: SearchNode[] = [];
  const visit = (pairs: Array<[number, number]>): number[] | null => {
    const startG = new Array<number>(g.n).fill(0);
    const startH = new Array<number>(h.n).fill(0);
    pairs.forEach(([u, v], i) => {
      startG[u] = i + 1;
      startH[v] = i + 1;
    });
    const comparison = compareByRefinement(g, h, [startG, startH]);
    const node: SearchNode = { depth: pairs.length, pairs, comparison, branchVertex: null };
    nodes.push(node);
    if (comparison.verdict === 'different') return null;
    if (comparison.verdict === 'matched') return comparison.map;
    const { rounds, classes } = comparison.refinement;
    const [a, b] = rounds[rounds.length - 1];
    const sizes = colourHistogram(a, classes[classes.length - 1]);
    let cell = -1;
    sizes.forEach((size, c) => {
      if (size > 1 && (cell < 0 || size < sizes[cell])) cell = c;
    });
    const u = a.indexOf(cell);
    node.branchVertex = u;
    for (let v = 0; v < h.n; v++) {
      if (b[v] !== cell) continue;
      const found = visit([...pairs, [u, v]]);
      if (found) return found;
    }
    return null;
  };
  return { map: visit([]), nodes };
}

/**
 * Apply random degree-preserving switches: pick edges a–b and c–d on four
 * distinct vertices and, if a–c and b–d are both absent, replace the pair by
 * them. Every vertex keeps its degree.
 */
export function switchEdges(g: Graph, rng: Rng, attempts: number): Graph {
  const edges = g.edges.map(([u, v]) => [u, v] as [number, number]);
  const key = (u: number, v: number) => (u < v ? u * g.n + v : v * g.n + u);
  const present = new Set(edges.map(([u, v]) => key(u, v)));
  if (edges.length < 2) return g;
  for (let t = 0; t < attempts; t++) {
    const i = Math.floor(rng() * edges.length);
    const j = Math.floor(rng() * edges.length);
    const [a, b] = edges[i];
    const [c, d] = rng() < 0.5 ? edges[j] : [edges[j][1], edges[j][0]];
    if (i === j || new Set([a, b, c, d]).size < 4) continue;
    if (present.has(key(a, c)) || present.has(key(b, d))) continue;
    present.delete(key(a, b));
    present.delete(key(c, d));
    present.add(key(a, c));
    present.add(key(b, d));
    edges[i] = [a, c];
    edges[j] = [b, d];
  }
  return makeGraph(g.n, edges);
}

/** A random d-regular graph on n vertices (n·d even, d < n): a circulant graph, thoroughly switched. */
export function randomRegularGraph(n: number, d: number, rng: Rng): Graph {
  const edges: Array<[number, number]> = [];
  for (let v = 0; v < n; v++) {
    for (let k = 1; k <= Math.floor(d / 2); k++) edges.push([v, (v + k) % n]);
    if (d % 2 === 1 && v < n / 2) edges.push([v, v + n / 2]);
  }
  return switchEdges(makeGraph(n, edges), rng, 20 * edges.length);
}

/** The cube: vertices are 3-bit numbers, joined when they differ in one bit. */
export const CUBE: Graph = makeGraph(
  8,
  Array.from({ length: 8 }, (_, v) => [1, 2, 4].map((bit) => [v, v ^ bit] as [number, number])).flat(),
);

/** The Wagner graph: an octagon with its four long diagonals. 3-regular, like the cube, but not the cube. */
export const WAGNER: Graph = makeGraph(8, [
  ...cycleGraph(8).edges,
  [0, 4], [1, 5], [2, 6], [3, 7],
]);

/** The pentagonal prism: two pentagons joined by five rungs. 3-regular on 10 vertices, like the Petersen graph. */
export const PRISM: Graph = makeGraph(10, [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
  [5, 6], [6, 7], [7, 8], [8, 9], [9, 5],
  [0, 5], [1, 6], [2, 7], [3, 8], [4, 9],
]);

/** Two triangles side by side: 2-regular on 6 vertices, like the hexagon. */
export const TWO_TRIANGLES: Graph = makeGraph(6, [
  [0, 1], [1, 2], [2, 0],
  [3, 4], [4, 5], [5, 3],
]);

export type PairKind = 'copy' | 'degrees' | 'hexagon' | 'cubic' | 'petersen' | 'petersen-copy';
export type PairLayout = 'ring' | 'petersen' | 'prism' | 'cube' | 'triangles';

export interface GraphPair {
  g: Graph;
  h: Graph;
  layouts: [PairLayout, PairLayout];
  /** Whether the two are isomorphic (from the exhaustive solver), for checking the demo's verdicts. */
  isomorphic: boolean;
}

/** The pairs of graphs the Graph Isomorphism demo offers. `index` 0 is the default; others are seeded variations. */
export function graphPair(kind: PairKind, index: number, rng: Rng): GraphPair {
  const pair = (g: Graph, h: Graph, layouts: [PairLayout, PairLayout]): GraphPair => ({
    g,
    h,
    layouts,
    isomorphic: findIsomorphism(g, h) !== null,
  });
  if (kind === 'hexagon') return pair(cycleGraph(6), TWO_TRIANGLES, ['ring', 'triangles']);
  if (kind === 'petersen-copy') {
    return pair(PETERSEN, permuteGraph(PETERSEN, randomPermutation(10, rng)), ['petersen', 'ring']);
  }
  if (kind === 'copy') {
    for (;;) {
      const g = randomGraph(10, 0.4, rng);
      const h = permuteGraph(g, randomPermutation(10, rng));
      // The default instance is one that refinement settles on its own; the rest are whatever comes.
      if (index > 0 || compareByRefinement(g, h).verdict === 'matched') return pair(g, h, ['ring', 'ring']);
    }
  }
  if (kind === 'degrees') {
    for (;;) {
      const g = randomGraph(9, 0.4, rng);
      const h = permuteGraph(switchEdges(g, rng, 12), randomPermutation(9, rng));
      if (!findIsomorphism(g, h)) return pair(g, h, ['ring', 'ring']);
    }
  }
  if (kind === 'cubic' && index === 0) return pair(CUBE, WAGNER, ['cube', 'ring']);
  if (kind === 'petersen' && index === 0) return pair(PETERSEN, PRISM, ['petersen', 'prism']);
  for (;;) {
    const g = kind === 'petersen' ? PETERSEN : randomRegularGraph(10, 3, rng);
    const h = randomRegularGraph(10, 3, rng);
    if (!findIsomorphism(g, h)) return pair(g, h, [kind === 'petersen' ? 'petersen' : 'ring', 'ring']);
  }
}

/** Whether every vertex has the same degree. */
export function isRegular(g: Graph): boolean {
  const adj = adjacencyMasks(g);
  const degree = (mask: number) => {
    let c = 0;
    for (let m = mask; m; m &= m - 1) c++;
    return c;
  };
  return adj.every((mask) => degree(mask) === degree(adj[0]));
}

// ---------------------------------------------------------------------------
// 2. Quantified Boolean formulas as games
// ---------------------------------------------------------------------------

/** 'E' is ∃ (the player who wants the formula true); 'A' is ∀ (who wants it false). */
export type Quantifier = 'E' | 'A';

export interface Qbf {
  /** prefix[i] quantifies variable i + 1; the variables are chosen in the order x₁, x₂, … */
  prefix: Quantifier[];
  formula: Formula;
}

/** How many blocks of like quantifiers the prefix has (alternations + 1). */
export function prefixBlocks(prefix: readonly Quantifier[]): number {
  return prefix.reduce((blocks, q, i) => blocks + (i === 0 || q !== prefix[i - 1] ? 1 : 0), 0);
}

/** A prefix on n variables with the given number of alternations, in blocks as even as possible. */
export function alternatingPrefix(n: number, alternations: number, first: Quantifier): Quantifier[] {
  const blocks = Math.max(1, Math.min(n, alternations + 1));
  const other: Quantifier = first === 'E' ? 'A' : 'E';
  return Array.from({ length: n }, (_, i) => (Math.floor((i * blocks) / n) % 2 === 0 ? first : other));
}

export interface PrefixClass {
  blocks: number;
  /** Σ if the prefix starts with ∃, Π if it starts with ∀. */
  side: 'Σ' | 'Π';
  /** NP, co-NP, Σ₂, Π₂, Σ₃, … */
  name: string;
}

/**
 * The level of the polynomial hierarchy whose complete problem is "is this
 * sentence true?" for sentences with this shape of prefix around an arbitrary
 * Boolean formula.
 */
export function classifyPrefix(prefix: readonly Quantifier[]): PrefixClass {
  const blocks = prefixBlocks(prefix);
  const side = prefix[0] === 'A' ? 'Π' : 'Σ';
  const name = blocks === 1 ? (side === 'Σ' ? 'NP' : 'co-NP') : `${side}${subscript(blocks)}`;
  return { blocks, side, name };
}

function toAssignment(values: readonly boolean[]): Assignment {
  return [false, ...values];
}

/** With x₁ … x_k already set to `values`, does the ∃-player win under perfect play by both sides? */
export function gameValue(qbf: Qbf, values: readonly boolean[] = []): boolean {
  const k = values.length;
  if (k === qbf.formula.n) return isSatisfied(qbf.formula, toAssignment(values));
  const whenFalse = gameValue(qbf, [...values, false]);
  if (qbf.prefix[k] === 'E') return whenFalse || gameValue(qbf, [...values, true]);
  return whenFalse && gameValue(qbf, [...values, true]);
}

/**
 * The perfect player's move for the next variable: a winning value if the
 * player to move has one (`winning`), and otherwise false, since nothing helps.
 */
export function bestMove(qbf: Qbf, values: readonly boolean[]): { move: boolean; winning: boolean } {
  const exists = qbf.prefix[values.length] === 'E';
  for (const move of [false, true]) {
    if (gameValue(qbf, [...values, move]) === exists) return { move, winning: true };
  }
  return { move: false, winning: false };
}

export const NODE_UNVISITED = 0;
export const NODE_ACTIVE = 1;
export const NODE_TRUE = 2;
export const NODE_FALSE = 3;

interface Frame {
  index: number;
  tried: number;
  value: boolean;
  resolved: boolean;
}

/**
 * Depth-first evaluation of the game tree, one node per step. The tree has a
 * level for each variable: an ∃ level is an OR of its two children, a ∀ level
 * an AND, and a leaf is the formula under a complete assignment. Nodes are
 * numbered like a heap: the root is 1 and node i has children 2i (the
 * variable false) and 2i + 1 (true).
 *
 * With `shortCircuit`, an OR stops at its first true child and an AND at its
 * first false one. Without it every one of the 2ⁿ⁺¹ − 1 nodes is visited.
 * Either way the stack never holds more than one node per level.
 */
export class QbfSearch {
  readonly n: number;
  /** status[i] for heap index i: unvisited, active (on the stack), true or false. */
  readonly status: Uint8Array;
  nodes = 0;
  maxDepth = 0;
  done = false;
  value: boolean | null = null;
  private frames: Frame[] = [];

  constructor(
    readonly qbf: Qbf,
    readonly shortCircuit = true,
  ) {
    this.n = qbf.formula.n;
    this.status = new Uint8Array(2 ** (this.n + 1));
  }

  /** Heap indices of the nodes on the stack, root first. */
  get stack(): number[] {
    return this.frames.map((f) => f.index);
  }

  /** How many variables are set at the node being worked on: the depth of the stack. */
  get depth(): number {
    return Math.max(0, this.frames.length - 1);
  }

  private enter(index: number) {
    const depth = this.frames.length;
    const frame: Frame = { index, tried: 0, value: this.qbf.prefix[depth] === 'A', resolved: false };
    if (depth === this.n) {
      const values = Array.from({ length: this.n }, (_, i) => ((index >> (this.n - 1 - i)) & 1) === 1);
      frame.value = isSatisfied(this.qbf.formula, toAssignment(values));
      frame.resolved = true;
    }
    this.frames.push(frame);
    this.status[index] = frame.resolved ? (frame.value ? NODE_TRUE : NODE_FALSE) : NODE_ACTIVE;
    this.nodes++;
    this.maxDepth = Math.max(this.maxDepth, depth);
  }

  /** Visit one more node. Returns false once the root has its value. */
  step(): boolean {
    if (this.done) return false;
    if (this.nodes === 0) {
      this.enter(1);
      return true;
    }
    while (this.frames.length > 0) {
      const top = this.frames[this.frames.length - 1];
      if (!top.resolved) {
        this.enter(2 * top.index + top.tried++);
        return true;
      }
      this.frames.pop();
      const parent = this.frames[this.frames.length - 1];
      if (!parent) {
        this.value = top.value;
        break;
      }
      const exists = this.qbf.prefix[this.frames.length - 1] === 'E';
      parent.value = exists ? parent.value || top.value : parent.value && top.value;
      const decided = this.shortCircuit && parent.value === exists;
      if (decided || parent.tried === 2) {
        parent.resolved = true;
        this.status[parent.index] = parent.value ? NODE_TRUE : NODE_FALSE;
      }
    }
    this.done = true;
    return false;
  }

  /** Run to the end. */
  finish(): this {
    while (this.step());
    return this;
  }
}

export function evaluateQbf(qbf: Qbf, shortCircuit = true): { value: boolean; nodes: number; maxDepth: number } {
  const search = new QbfSearch(qbf, shortCircuit).finish();
  return { value: search.value === true, nodes: search.nodes, maxDepth: search.maxDepth };
}

/**
 * A random game for the demo: a random 3-CNF on n variables under the given
 * prefix. A coin decides which player should be able to win, and formulas are
 * redrawn until one comes out that way (left alone, random formulas mostly
 * favour one side), so over many draws each side wins about half the games.
 */
export function randomQbf(prefix: readonly Quantifier[], clauses: number, rng: Rng): Qbf {
  const wanted = rng() < 0.5;
  for (let attempt = 0; ; attempt++) {
    const qbf: Qbf = { prefix: [...prefix], formula: randomKCnf(prefix.length, clauses, 3, rng) };
    if (attempt >= 200 || gameValue(qbf) === wanted) return qbf;
  }
}

// ---------------------------------------------------------------------------
// 3. The zoo: classes, what is proved about them, and what hypotheses force
// ---------------------------------------------------------------------------

export type ClassId =
  | 'L' | 'NL' | 'P' | 'RP' | 'NPcoNP' | 'NP' | 'coNP' | 'BPP' | 'BQP'
  | 'Sigma2' | 'Pi2' | 'PH' | 'PSPACE' | 'EXP' | 'NEXP' | 'EXPSPACE';

export interface ComplexityClass {
  id: ClassId;
  name: string;
  definition: string;
  /** A problem that lives there. */
  example: string;
  /** What is known and not known about it. */
  known: string;
  /** The class of complements, where the zoo has it; a class closed under complement is its own. */
  complement: ClassId | null;
}

export const CLASSES: ComplexityClass[] = [
  {
    id: 'L',
    name: 'L',
    definition: 'Problems solvable with memory logarithmic in the input: a fixed number of pointers into it.',
    example: 'Are two vertices of an undirected graph connected? (Reingold, 2005.)',
    known: 'L ⊆ NL ⊆ P. Neither inclusion is known to be strict, though L ≠ PSPACE is proved.',
    complement: 'L',
  },
  {
    id: 'NL',
    name: 'NL',
    definition: 'Logarithmic memory, with guessing allowed.',
    example: 'Reachability in a directed graph: is there a path from s to t? It is NL-complete.',
    known:
      'Closed under complement (Immerman and Szelepcsényi, 1987). NL ≠ PSPACE by Savitch’s theorem and the space hierarchy theorem; whether NL = P is open.',
    complement: 'NL',
  },
  {
    id: 'P',
    name: 'P',
    definition: 'Problems solvable in polynomial time.',
    example: 'Linear programming (Khachiyan, 1979) and testing whether a number is prime (Agrawal, Kayal and Saxena, 2002).',
    known: 'P ≠ EXP by the time hierarchy theorem. Whether P equals NP, or even PSPACE, is open.',
    complement: 'P',
  },
  {
    id: 'RP',
    name: 'RP',
    definition:
      'Polynomial time with random coins and one-sided error: a yes is always right, and a yes-instance gets a yes at least half the time.',
    example: 'Is this arithmetic expression not identically zero? Try a random point.',
    known: 'P ⊆ RP ⊆ NP and RP ⊆ BPP. Widely conjectured to equal P; not proved.',
    complement: null,
  },
  {
    id: 'NPcoNP',
    name: 'NP ∩ co-NP',
    definition: 'Problems where both the yes answers and the no answers have short checkable certificates.',
    example: 'Factoring as a decision: does N have a factor below k? Either way, the prime factorisation is the certificate.',
    known: 'Contains P. A problem here cannot be NP-complete unless NP = co-NP. Whether it equals P is open.',
    complement: 'NPcoNP',
  },
  {
    id: 'NP',
    name: 'NP',
    definition: 'Problems whose yes answers have certificates checkable in polynomial time.',
    example: '3-SAT, which is NP-complete: a satisfying assignment is the certificate.',
    known: 'NP ≠ NEXP by the nondeterministic time hierarchy theorem. NP versus P, co-NP, PSPACE and EXP: all open.',
    complement: 'coNP',
  },
  {
    id: 'coNP',
    name: 'co-NP',
    definition: 'Problems whose no answers have certificates checkable in polynomial time.',
    example: 'Is this formula unsatisfiable? A satisfying assignment refutes it; nothing short is known to confirm it.',
    known: 'Equal to NP if P = NP. Most researchers believe NP ≠ co-NP, which would imply P ≠ NP.',
    complement: 'NP',
  },
  {
    id: 'BPP',
    name: 'BPP',
    definition: 'Polynomial time with random coins, right with probability at least 2/3 on every input.',
    example: 'Polynomial identity testing: are two arithmetic expressions the same polynomial?',
    known:
      'BPP ⊆ Σ₂ ∩ Π₂ (Sipser, Gács and Lautemann, 1983). Widely conjectured to equal P. Its relation to NP is unknown in both directions.',
    complement: 'BPP',
  },
  {
    id: 'BQP',
    name: 'BQP',
    definition: 'Polynomial time on a quantum computer, right with probability at least 2/3.',
    example: 'Factoring integers (Shor, 1994).',
    known:
      'BPP ⊆ BQP ⊆ PSPACE (Bernstein and Vazirani, 1993). Not known to contain NP, and not believed to; not known to be contained in NP or in PH either.',
    complement: 'BQP',
  },
  {
    id: 'Sigma2',
    name: 'Σ₂',
    definition: 'Questions of the form “there is an x such that for every y …”, with a polynomial-time check inside.',
    example: 'Circuit minimisation: is there a smaller circuit that agrees with this one on every input?',
    known: 'Contains NP and co-NP. Equal to NP if NP = co-NP, and to Π₂ only if the hierarchy collapses to this level.',
    complement: 'Pi2',
  },
  {
    id: 'Pi2',
    name: 'Π₂',
    definition: 'Questions of the form “for every x there is a y such that …”, with a polynomial-time check inside.',
    example: 'Does every setting of the first block of variables leave a formula satisfiable?',
    known: 'The complements of the problems in Σ₂. Contains NP and co-NP.',
    complement: 'Sigma2',
  },
  {
    id: 'PH',
    name: 'PH',
    definition: 'The polynomial hierarchy: any fixed number of alternating quantifiers around a polynomial-time check.',
    example: 'Every level has its own complete problem: quantified formulas with that many alternations.',
    known:
      'PH ⊆ PSPACE. If two consecutive levels coincide, every higher level falls to them. Most researchers believe it has infinitely many distinct levels; none are proved distinct.',
    complement: 'PH',
  },
  {
    id: 'PSPACE',
    name: 'PSPACE',
    definition: 'Problems solvable with polynomial memory, in any amount of time.',
    example: 'TQBF, which is PSPACE-complete: is this fully quantified Boolean formula true?',
    known:
      'Guessing adds nothing (Savitch, 1970), and PSPACE = IP (Shamir, 1990). NL ≠ PSPACE ≠ EXPSPACE; P versus PSPACE is open.',
    complement: 'PSPACE',
  },
  {
    id: 'EXP',
    name: 'EXP',
    definition: 'Problems solvable in exponential time, 2 to a polynomial in the input size.',
    example: 'Generalised chess on an n × n board, which is EXP-complete (Fraenkel and Lichtenstein, 1981).',
    known: 'P ≠ EXP is proved, so an EXP-complete problem is provably not in P. PSPACE versus EXP is open.',
    complement: 'EXP',
  },
  {
    id: 'NEXP',
    name: 'NEXP',
    definition: 'Problems whose yes answers have exponentially long certificates checkable in exponential time.',
    example: 'Colouring a graph so large that it is described by a small circuit instead of a list of edges.',
    known: 'NP ≠ NEXP is proved. EXP versus NEXP is open, and P = NP would force EXP = NEXP.',
    complement: null,
  },
  {
    id: 'EXPSPACE',
    name: 'EXPSPACE',
    definition: 'Problems solvable with exponential memory.',
    example: 'Do two regular expressions with a squaring operator describe the same language? (Meyer and Stockmeyer, 1972.)',
    known: 'PSPACE ≠ EXPSPACE by the space hierarchy theorem. NEXP versus EXPSPACE is open.',
    complement: 'EXPSPACE',
  },
];

export interface Inclusion {
  sub: ClassId;
  sup: ClassId;
  reason: string;
}

/** Proved inclusions, one per line of the diagram. Not one of them is known to be strict. */
export const INCLUSIONS: Inclusion[] = [
  { sub: 'L', sup: 'NL', reason: 'a machine that never guesses is a guessing machine' },
  { sub: 'NL', sup: 'P', reason: 'a log-space machine has polynomially many configurations; search them' },
  { sub: 'P', sup: 'RP', reason: 'an algorithm may ignore its coins' },
  { sub: 'P', sup: 'NPcoNP', reason: 'an algorithm needs no certificate for either answer' },
  { sub: 'RP', sup: 'NP', reason: 'coins that lead to yes are a certificate' },
  { sub: 'RP', sup: 'BPP', reason: 'run twice to push one-sided error below 1/3' },
  { sub: 'NPcoNP', sup: 'NP', reason: 'by definition' },
  { sub: 'NPcoNP', sup: 'coNP', reason: 'by definition' },
  { sub: 'BPP', sup: 'BQP', reason: 'a quantum computer can toss coins (Bernstein and Vazirani, 1993)' },
  { sub: 'BPP', sup: 'Sigma2', reason: 'Sipser–Gács–Lautemann theorem (1983)' },
  { sub: 'BPP', sup: 'Pi2', reason: 'Sipser–Gács–Lautemann theorem (1983)' },
  { sub: 'NP', sup: 'Sigma2', reason: 'an ∃∀ question may ignore its ∀' },
  { sub: 'NP', sup: 'Pi2', reason: 'a ∀∃ question may ignore its ∀' },
  { sub: 'coNP', sup: 'Sigma2', reason: 'an ∃∀ question may ignore its ∃' },
  { sub: 'coNP', sup: 'Pi2', reason: 'a ∀∃ question may ignore its ∃' },
  { sub: 'Sigma2', sup: 'PH', reason: 'the second level of the hierarchy' },
  { sub: 'Pi2', sup: 'PH', reason: 'the second level of the hierarchy' },
  { sub: 'PH', sup: 'PSPACE', reason: 'try every value of every quantified variable, reusing the memory' },
  { sub: 'BQP', sup: 'PSPACE', reason: 'sum the amplitudes one path at a time (Bernstein and Vazirani, 1993)' },
  { sub: 'PSPACE', sup: 'EXP', reason: 'polynomial memory has only exponentially many configurations' },
  { sub: 'EXP', sup: 'NEXP', reason: 'a machine that never guesses is a guessing machine' },
  { sub: 'NEXP', sup: 'EXPSPACE', reason: 'try every certificate, reusing the memory' },
];

export interface Separation {
  smaller: ClassId;
  larger: ClassId;
  theorem: string;
}

/** Every proved separation between classes of the zoo. All come from hierarchy theorems. */
export const SEPARATIONS: Separation[] = [
  {
    smaller: 'P',
    larger: 'EXP',
    theorem: 'the time hierarchy theorem (Hartmanis and Stearns, 1965): more time solves strictly more problems',
  },
  {
    smaller: 'NL',
    larger: 'PSPACE',
    theorem:
      'Savitch’s theorem (1970) puts NL inside space log² n, and the space hierarchy theorem (Stearns, Hartmanis and Lewis, 1965) puts that strictly inside PSPACE',
  },
  {
    smaller: 'NP',
    larger: 'NEXP',
    theorem: 'the nondeterministic time hierarchy theorem (Cook, 1972)',
  },
  {
    smaller: 'PSPACE',
    larger: 'EXPSPACE',
    theorem: 'the space hierarchy theorem (Stearns, Hartmanis and Lewis, 1965): more memory solves strictly more problems',
  },
];

type Statement = [sub: ClassId, sup: ClassId];

export interface Rule {
  id: string;
  /** If every premise (sub ⊆ sup) holds … */
  premises: Statement[];
  /** … then so does every conclusion. */
  conclusions: Statement[];
  theorem: string;
}

/** Theorems of the form "if these inclusions hold, so do those". */
export const RULES: Rule[] = [
  {
    id: 'collapse-1',
    premises: [['coNP', 'NP']],
    conclusions: [['PH', 'NP']],
    theorem:
      'collapse of the hierarchy at level 1: if NP = co-NP, an ∃∀ question can be rewritten as an ∃ question, and so on up every level',
  },
  {
    id: 'collapse-2',
    premises: [['Pi2', 'Sigma2']],
    conclusions: [['PH', 'Sigma2']],
    theorem: 'collapse of the hierarchy at level 2: if Σ₂ = Π₂, every higher level falls to Σ₂',
  },
  {
    id: 'karp-lipton',
    premises: [['NP', 'BPP']],
    conclusions: [['PH', 'Sigma2']],
    theorem:
      'BPP has polynomial-size circuits (Adleman, 1978), and if NP has them the hierarchy collapses to its second level (Karp and Lipton, 1980)',
  },
  {
    id: 'ko',
    premises: [['NP', 'BPP']],
    conclusions: [['NP', 'RP']],
    theorem: 'if NP ⊆ BPP then NP = RP (Ko, 1982): two-sided error can be traded for one-sided using self-reducibility',
  },
  {
    id: 'padding',
    premises: [['NP', 'P']],
    conclusions: [['NEXP', 'EXP']],
    theorem: 'padding: blow an input up to exponential length and a polynomial-time algorithm for NP becomes an exponential-time one for NEXP',
  },
];

export type HypothesisId =
  | 'P=NP' | 'NP=coNP' | 'P=PSPACE' | 'NP⊆BPP' | 'P=BPP' | 'NP⊆BQP' | 'L=P' | 'P=EXP';

export interface Hypothesis {
  id: HypothesisId;
  label: string;
  /** The inclusions the hypothesis adds (the reverse directions are already proved). */
  statements: Statement[];
  /** How the hypothesis is regarded. */
  standing: string;
}

export const HYPOTHESES: Hypothesis[] = [
  { id: 'P=NP', label: 'P = NP', statements: [['NP', 'P']], standing: 'Open. Most researchers believe it is false.' },
  { id: 'NP=coNP', label: 'NP = co-NP', statements: [['NP', 'coNP'], ['coNP', 'NP']], standing: 'Open. Most researchers believe it is false.' },
  { id: 'P=PSPACE', label: 'P = PSPACE', statements: [['PSPACE', 'P']], standing: 'Open, astonishingly. Believed false.' },
  { id: 'NP⊆BPP', label: 'NP ⊆ BPP', statements: [['NP', 'BPP']], standing: 'Open. Believed false: it would collapse the hierarchy.' },
  { id: 'P=BPP', label: 'P = BPP', statements: [['BPP', 'P']], standing: 'Open. Most researchers believe it is true.' },
  { id: 'NP⊆BQP', label: 'NP ⊆ BQP', statements: [['NP', 'BQP']], standing: 'Open. Not believed: no quantum algorithm is known for any NP-complete problem.' },
  { id: 'L=P', label: 'L = P', statements: [['P', 'L']], standing: 'Open. Believed false.' },
  { id: 'P=EXP', label: 'P = EXP', statements: [['EXP', 'P']], standing: 'Refuted by the time hierarchy theorem.' },
];

export interface Fact {
  sub: ClassId;
  sup: ClassId;
  source: 'proved' | 'hypothesis' | 'theorem' | 'complement' | 'definition';
  reason: string;
}

export interface Closure {
  /** Whether sub ⊆ sup follows from what is proved plus the hypotheses. */
  includes: (sub: ClassId, sup: ClassId) => boolean;
  /** Classes forced to be equal, grouped; a class on its own is a group of one. */
  groups: ClassId[][];
  /** The new inclusions the engine had to derive by a theorem or by complementing, in the order found. */
  derived: Fact[];
  /** A shortest chain of direct facts from sub up to sup, or null if sub ⊆ sup does not follow. */
  explain: (sub: ClassId, sup: ClassId) => Fact[] | null;
  /** The first proved separation the hypotheses would violate, with the chain that violates it. */
  contradiction: { separation: Separation; chain: Fact[] } | null;
}

export function className(id: ClassId): string {
  return CLASSES.find((c) => c.id === id)?.name ?? id;
}

/**
 * Everything that follows from the proved inclusions, the given hypotheses
 * and the rules: take the transitive closure, complement both sides of an
 * inclusion wherever the zoo has the complements, put whatever lies in both
 * NP and co-NP into their intersection, apply each theorem whose premises now
 * hold, and repeat until nothing new appears.
 */
export function closeUnder(hypotheses: readonly HypothesisId[]): Closure {
  const ids = CLASSES.map((c) => c.id);
  const at = new Map(ids.map((id, i) => [id, i]));
  const co = new Map(CLASSES.map((c) => [c.id, c.complement]));
  const size = ids.length;
  const reach: boolean[][] = ids.map((_, i) => ids.map((__, j) => i === j));
  const facts: Fact[] = [];
  const derived: Fact[] = [];
  const holds = (sub: ClassId, sup: ClassId) => reach[at.get(sub)!][at.get(sup)!];

  const add = (fact: Fact) => {
    facts.push(fact);
    const a = at.get(fact.sub)!;
    const b = at.get(fact.sup)!;
    // Everything below sub now sits below everything above sup.
    for (let i = 0; i < size; i++) {
      if (!reach[i][a]) continue;
      for (let j = 0; j < size; j++) if (reach[b][j]) reach[i][j] = true;
    }
  };

  for (const inc of INCLUSIONS) add({ ...inc, source: 'proved' });
  for (const id of hypotheses) {
    const hypothesis = HYPOTHESES.find((h) => h.id === id);
    if (!hypothesis) continue;
    for (const [sub, sup] of hypothesis.statements) {
      add({ sub, sup, source: 'hypothesis', reason: `the hypothesis ${hypothesis.label}` });
    }
  }

  for (let changed = true; changed; ) {
    changed = false;
    for (const fact of [...facts]) {
      const sub = co.get(fact.sub);
      const sup = co.get(fact.sup);
      if (!sub || !sup || holds(sub, sup)) continue;
      const next: Fact = {
        sub,
        sup,
        source: 'complement',
        reason: `complementing both sides of ${className(fact.sub)} ⊆ ${className(fact.sup)}`,
      };
      add(next);
      derived.push(next);
      changed = true;
    }
    // NP ∩ co-NP is an intersection: whatever sits inside both NP and co-NP sits inside it.
    for (const id of ids) {
      if (!holds(id, 'NP') || !holds(id, 'coNP') || holds(id, 'NPcoNP')) continue;
      const next: Fact = {
        sub: id,
        sup: 'NPcoNP',
        source: 'definition',
        reason: `${className(id)} is now inside both NP and co-NP`,
      };
      add(next);
      derived.push(next);
      changed = true;
    }
    for (const rule of RULES) {
      if (!rule.premises.every(([sub, sup]) => holds(sub, sup))) continue;
      for (const [sub, sup] of rule.conclusions) {
        if (holds(sub, sup)) continue;
        const next: Fact = { sub, sup, source: 'theorem', reason: rule.theorem };
        add(next);
        derived.push(next);
        changed = true;
      }
    }
  }

  const explain = (sub: ClassId, sup: ClassId): Fact[] | null => {
    if (!holds(sub, sup)) return null;
    const via = new Map<ClassId, Fact | null>([[sub, null]]);
    const queue: ClassId[] = [sub];
    while (queue.length > 0 && !via.has(sup)) {
      const here = queue.shift()!;
      for (const fact of facts) {
        if (fact.sub !== here || via.has(fact.sup)) continue;
        via.set(fact.sup, fact);
        queue.push(fact.sup);
      }
    }
    const chain: Fact[] = [];
    for (let fact = via.get(sup) ?? null; fact; fact = via.get(fact.sub) ?? null) chain.unshift(fact);
    return chain;
  };

  const groups: ClassId[][] = [];
  for (const id of ids) {
    const group = groups.find((members) => holds(id, members[0]) && holds(members[0], id));
    if (group) group.push(id);
    else groups.push([id]);
  }

  const broken = SEPARATIONS.find((s) => holds(s.larger, s.smaller));
  const contradiction = broken ? { separation: broken, chain: explain(broken.larger, broken.smaller) ?? [] } : null;

  return { includes: holds, groups, derived, explain, contradiction };
}
