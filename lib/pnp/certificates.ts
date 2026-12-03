/**
 * Certificates and the machines that check them.
 *
 * NP is the class of problems whose yes-answers have short evidence that a
 * fast verifier accepts. This file holds the verifiers themselves (each one
 * reports every check it makes, so the work can be counted and animated), the
 * sizes of the spaces a searcher has to look through, resumable exhaustive
 * searches that count the candidates they examine, the computation tree of a
 * nondeterministic Turing machine, Pratt certificates of primality, and the
 * pigeonhole formulas whose unsatisfiability a DPLL search can only certify
 * with a very large tree.
 */
import { mulberry32, satisfiedCount, type Assignment, type Clause, type Formula } from '../complexity/cnf';
import { PETERSEN, adjacencyMasks, makeGraph, maxClique, randomGraph, randomPermutation, type Graph } from './graphs';
import {
  BLANK,
  applyTransition,
  initialConfiguration,
  isHalted,
  machine,
  options,
  type Configuration,
  type TuringMachine,
} from './turing';

// ---------------------------------------------------------------------------
// Verifiers that show their work
// ---------------------------------------------------------------------------

/** One thing the verifier looked at. */
interface Check {
  text: string;
  ok: boolean;
  /** Vertices to highlight while this check is shown. */
  vertices: number[];
  /** The edge (or missing edge) this check is about, if any. */
  edge: [number, number] | null;
}

/** The verifier stops at its first failed check, so only the last check can have ok = false. */
export interface Verdict {
  accepted: boolean;
  checks: Check[];
}

/** Vertices are shown as letters: 0 is A, 1 is B, and so on. */
export function vertexName(v: number): string {
  return String.fromCharCode(65 + v);
}

function verdict(checks: Check[]): Verdict {
  return { accepted: checks.length > 0 && checks.every((c) => c.ok), checks };
}

/**
 * Check a proposed Hamiltonian cycle: every vertex once, each consecutive
 * pair joined, and the last joined back to the first. At most 2n + 1 checks.
 */
export function verifyTour(g: Graph, tour: readonly number[]): Verdict {
  const adj = adjacencyMasks(g);
  const checks: Check[] = [];
  let seen = 0;
  for (let i = 0; i < tour.length; i++) {
    const v = tour[i];
    const fresh = Number.isInteger(v) && v >= 0 && v < g.n && !(seen & (1 << v));
    checks.push({
      text: fresh ? `${vertexName(v)} has not been visited before` : `${vertexName(v)} is visited twice`,
      ok: fresh,
      vertices: [v],
      edge: null,
    });
    if (!fresh) return verdict(checks);
    seen |= 1 << v;
    if (i > 0) {
      const u = tour[i - 1];
      const joined = (adj[u] & (1 << v)) !== 0;
      checks.push({
        text: joined ? `${vertexName(u)}–${vertexName(v)} is an edge` : `${vertexName(u)}–${vertexName(v)} is not an edge`,
        ok: joined,
        vertices: [u, v],
        edge: [u, v],
      });
      if (!joined) return verdict(checks);
    }
  }
  const complete = tour.length === g.n && g.n >= 3;
  checks.push({
    text: complete ? `all ${g.n} vertices are on the tour` : `the tour lists ${tour.length} of the ${g.n} vertices`,
    ok: complete,
    vertices: [...tour],
    edge: null,
  });
  if (!complete) return verdict(checks);
  const last = tour[tour.length - 1];
  const closes = (adj[last] & (1 << tour[0])) !== 0;
  checks.push({
    text: closes
      ? `${vertexName(last)}–${vertexName(tour[0])} is an edge, closing the tour`
      : `${vertexName(last)}–${vertexName(tour[0])} is not an edge, so the tour does not close`,
    ok: closes,
    vertices: [last, tour[0]],
    edge: [last, tour[0]],
  });
  return verdict(checks);
}

/**
 * Check a proposed colouring with k colours (−1 means uncoloured): every
 * vertex has a colour, and every edge joins two different colours. At most
 * n + m checks for n vertices and m edges.
 */
export function verifyColouring(g: Graph, colours: readonly number[], k = 3): Verdict {
  const checks: Check[] = [];
  for (let v = 0; v < g.n; v++) {
    const c = colours[v];
    const ok = Number.isInteger(c) && c >= 0 && c < k;
    checks.push({
      text: ok ? `${vertexName(v)} has one of the ${k} colours` : `${vertexName(v)} has no colour`,
      ok,
      vertices: [v],
      edge: null,
    });
    if (!ok) return verdict(checks);
  }
  for (const [u, v] of g.edges) {
    const ok = colours[u] !== colours[v];
    checks.push({
      text: ok
        ? `${vertexName(u)} and ${vertexName(v)} are joined and differ`
        : `${vertexName(u)} and ${vertexName(v)} are joined and have the same colour`,
      ok,
      vertices: [u, v],
      edge: [u, v],
    });
    if (!ok) return verdict(checks);
  }
  return verdict(checks);
}

/**
 * Check a proposed clique of size k: the right number of distinct vertices,
 * and every pair of them joined. At most 1 + k(k − 1)/2 checks.
 */
export function verifyClique(g: Graph, vertices: readonly number[], k: number): Verdict {
  const adj = adjacencyMasks(g);
  const checks: Check[] = [];
  const distinct = new Set(vertices).size === vertices.length && vertices.every((v) => v >= 0 && v < g.n);
  const sized = distinct && vertices.length === k;
  checks.push({
    text: sized ? `${k} different vertices are named` : `${vertices.length} vertices are named, not ${k}`,
    ok: sized,
    vertices: [...vertices],
    edge: null,
  });
  if (!sized) return verdict(checks);
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const u = vertices[i];
      const v = vertices[j];
      const joined = (adj[u] & (1 << v)) !== 0;
      checks.push({
        text: joined ? `${vertexName(u)}–${vertexName(v)} is an edge` : `${vertexName(u)}–${vertexName(v)} is not an edge`,
        ok: joined,
        vertices: [u, v],
        edge: [u, v],
      });
      if (!joined) return verdict(checks);
    }
  }
  return verdict(checks);
}

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

/** Check a proposed proper factor d of N: 1 < d < N, and d divides N. Two checks, one division. */
export function verifyFactor(n: bigint, d: bigint): Verdict {
  const checks: Check[] = [];
  const proper = d > ONE && d < n;
  checks.push({
    text: proper ? `${d} lies strictly between 1 and N` : `${d} does not lie strictly between 1 and N`,
    ok: proper,
    vertices: [],
    edge: null,
  });
  if (!proper) return verdict(checks);
  const q = n / d;
  const r = n % d;
  checks.push({
    text: r === ZERO ? `N ÷ ${d} = ${q} exactly` : `N ÷ ${d} leaves remainder ${r}`,
    ok: r === ZERO,
    vertices: [],
    edge: null,
  });
  return verdict(checks);
}

export type BenchProblem = 'tour' | 'colouring' | 'clique' | 'composite';

/** The most checks each verifier can make: n vertices, m edges, target size k. */
export function verifierBound(problem: BenchProblem, size: { n: number; m: number; k: number }): number {
  if (problem === 'tour') return 2 * size.n + 1;
  if (problem === 'colouring') return size.n + size.m;
  if (problem === 'clique') return 1 + (size.k * (size.k - 1)) / 2;
  return 2;
}

// ---------------------------------------------------------------------------
// How many candidates there are to choose from
// ---------------------------------------------------------------------------

/** Tours through n labelled vertices, counted up to starting point and direction: (n − 1)!/2. */
export function tourCount(n: number): bigint {
  if (n < 3) return ZERO;
  let f = ONE;
  for (let i = 2; i < n; i++) f *= BigInt(i);
  return f / TWO;
}

/** Ways to give each of n vertices one of k colours: kⁿ. */
export function colouringCount(n: number, k = 3): bigint {
  return BigInt(k) ** BigInt(n);
}

/** Subsets of size k out of n: the binomial coefficient C(n, k). */
export function subsetCount(n: number, k: number): bigint {
  if (k < 0 || k > n) return ZERO;
  let c = ONE;
  for (let i = 1; i <= k; i++) c = (c * BigInt(n - k + i)) / BigInt(i);
  return c;
}

/** The integer part of √n. */
export function integerSqrt(n: bigint): bigint {
  if (n < TWO) return n < ZERO ? ZERO : n;
  let x = BigInt(1) << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const y = (x + n / x) / TWO;
    if (y >= x) return x;
    x = y;
  }
}

/** Trial divisors 2, 3, …, ⌊√N⌋: if N is composite one of them divides it. */
export function trialDivisorCount(n: bigint): bigint {
  const r = integerSqrt(n);
  return r > ONE ? r - ONE : ZERO;
}

/** log₁₀ of a non-negative integer of any size (0 for 0 and 1). */
export function log10Big(x: bigint): number {
  if (x <= ONE) return 0;
  const s = x.toString();
  return s.length - 1 + Math.log10(Number(s.slice(0, 15)) / 10 ** (Math.min(15, s.length) - 1));
}

// ---------------------------------------------------------------------------
// Exhaustive searches that can be paused, and that count what they examine
// ---------------------------------------------------------------------------

/**
 * A search generator yields once for every candidate it examines (the number
 * yielded is the candidate's depth: how many choices it fixes), and returns
 * the certificate it found, or null when the whole space is exhausted.
 */
type SearchSteps<T> = Generator<number, T | null, void>;

/** Drives a search generator in slices and keeps count. */
export class Search<T> {
  examined = 0;
  done = false;
  found: T | null = null;
  /** profile[d] is how many candidates of depth d were examined. */
  profile: number[] = [];

  constructor(private readonly steps: SearchSteps<T>) {}

  /** Examine up to `limit` more candidates. */
  advance(limit = Infinity): this {
    for (let i = 0; i < limit && !this.done; i++) {
      const r = this.steps.next();
      if (r.done) {
        this.done = true;
        this.found = r.value;
      } else {
        this.examined++;
        this.profile[r.value] = (this.profile[r.value] ?? 0) + 1;
      }
    }
    return this;
  }
}

/**
 * Backtracking search for a Hamiltonian cycle from vertex 0: extend the
 * partial tour along an edge to an unvisited vertex, back up at a dead end.
 * Each extension is one candidate examined.
 */
export function* searchTour(g: Graph): SearchSteps<number[]> {
  const n = g.n;
  if (n < 3) return null;
  const adj = adjacencyMasks(g);
  const path = [0];
  const pending = [adj[0]];
  let used = 1;
  while (path.length > 0) {
    const top = path.length - 1;
    const candidates = pending[top] & ~used;
    if (!candidates) {
      used &= ~(1 << (path.pop() as number));
      pending.pop();
      continue;
    }
    const v = 31 - Math.clz32(candidates & -candidates);
    pending[top] &= ~(1 << v);
    yield path.length + 1;
    path.push(v);
    used |= 1 << v;
    pending.push(adj[v]);
    if (path.length === n && adj[v] & 1) return [...path];
  }
  return null;
}

/**
 * Backtracking search for a proper colouring with k colours, vertex by
 * vertex. Each colour tried on a vertex is one candidate examined.
 */
export function* searchColouring(g: Graph, k = 3): SearchSteps<number[]> {
  const n = g.n;
  if (n === 0) return [];
  const adj = adjacencyMasks(g);
  const colours = new Array<number>(n).fill(-1);
  let v = 0;
  while (v >= 0) {
    let placed = false;
    for (let c = colours[v] + 1; c < k; c++) {
      yield v + 1;
      let clash = false;
      for (let u = 0; u < v; u++) if (adj[v] & (1 << u) && colours[u] === c) clash = true;
      if (!clash) {
        colours[v] = c;
        placed = true;
        break;
      }
    }
    if (!placed) {
      colours[v] = -1;
      v--;
      continue;
    }
    if (v === n - 1) return [...colours];
    v++;
  }
  return null;
}

/** Try every subset of k vertices in dictionary order. Each subset is one candidate examined. */
export function* searchClique(g: Graph, k: number): SearchSteps<number[]> {
  const n = g.n;
  if (k > n) return null;
  if (k <= 0) return [];
  const adj = adjacencyMasks(g);
  const idx = Array.from({ length: k }, (_, i) => i);
  for (;;) {
    yield k;
    let mask = 0;
    for (const v of idx) mask |= 1 << v;
    if (idx.every((v) => (adj[v] | (1 << v)) === (adj[v] | mask))) return [...idx];
    let i = k - 1;
    while (i >= 0 && idx[i] === n - k + i) i--;
    if (i < 0) return null;
    idx[i]++;
    for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
  }
}

/** Trial division: 2, 3, 4, … up to √N. Each divisor tried is one candidate examined. */
export function* searchFactor(n: bigint): SearchSteps<bigint> {
  for (let d = TWO; d * d <= n; d += ONE) {
    yield 1;
    if (n % d === ZERO) return d;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Instances for the verifier's bench
// ---------------------------------------------------------------------------

export interface GraphInstance {
  graph: Graph;
  /** How to draw it: around a circle, or one of the two named graphs' usual pictures. */
  layout: 'circle' | 'petersen' | 'grotzsch';
  /** Clique size asked for (unused by the other problems). */
  k: number;
  name: string;
}

/**
 * The Grötzsch graph: 11 vertices, 20 edges, no triangle, and yet no proper
 * colouring with three colours. Vertices 0–4 form a 5-cycle, vertex 5 + i is
 * joined to the two neighbours of i, and vertex 10 to all of 5–9.
 */
const GROTZSCH: Graph = makeGraph(11, [
  ...Array.from({ length: 5 }, (_, i) => [i, (i + 1) % 5] as [number, number]),
  ...Array.from({ length: 5 }, (_, i) => [5 + i, (i + 1) % 5] as [number, number]),
  ...Array.from({ length: 5 }, (_, i) => [5 + i, (i + 4) % 5] as [number, number]),
  ...Array.from({ length: 5 }, (_, i) => [5 + i, 10] as [number, number]),
]);

/** Instance number `index` of the Hamiltonian cycle problem. Number 1 is the Petersen graph. */
export function tourInstance(index: number): GraphInstance {
  if (index === 1) return { graph: PETERSEN, layout: 'petersen', k: 0, name: 'The Petersen graph' };
  const rng = mulberry32(7100 + index);
  const n = 10 + (index % 3);
  if (index % 4 === 3) {
    return { graph: randomGraph(n, 0.27, rng), layout: 'circle', k: 0, name: 'A random graph with nothing planted in it' };
  }
  const order = randomPermutation(n, rng);
  const edges: Array<[number, number]> = order.map((v, i) => [v, order[(i + 1) % n]]);
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (rng() < 0.1) edges.push([u, v]);
  return { graph: makeGraph(n, edges), layout: 'circle', k: 0, name: 'A graph with a tour hidden in it' };
}

/** Instance number `index` of 3-colouring. Number 1 is the Grötzsch graph. */
export function colouringInstance(index: number): GraphInstance {
  if (index === 1) return { graph: GROTZSCH, layout: 'grotzsch', k: 3, name: 'The Grötzsch graph' };
  const rng = mulberry32(7300 + index);
  if (index % 4 === 3) {
    return { graph: randomGraph(11, 0.42, rng), layout: 'circle', k: 3, name: 'A random graph with nothing planted in it' };
  }
  const n = 12;
  const group = randomPermutation(n, rng).map((v) => v % 3);
  const edges: Array<[number, number]> = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (group[u] !== group[v] && rng() < 0.45) edges.push([u, v]);
  return { graph: makeGraph(n, edges), layout: 'circle', k: 3, name: 'A graph with a 3-colouring hidden in it' };
}

/**
 * Instance number `index` of Clique: a random graph on 12 vertices, asking
 * for the largest clique size it has (even index) or one more (odd index).
 */
export function cliqueInstance(index: number): GraphInstance {
  const rng = mulberry32(7500 + index);
  const graph = randomGraph(12, 0.5, rng);
  const largest = maxClique(graph).length;
  const k = index % 2 === 0 ? largest : largest + 1;
  return { graph, layout: 'circle', k, name: `A random graph: is there a clique of size ${k}?` };
}

export interface NumberInstance {
  n: bigint;
  /** How the number is usually written, when it has a name. */
  label: string | null;
  /** A proper factor, or null if the number is prime (a no-instance of "is N composite?"). */
  factor: bigint | null;
}

/** Numbers for the Composite problem, from four digits to thirty-nine. */
export const NUMBER_INSTANCES: readonly NumberInstance[] = [
  { n: BigInt(8633), label: null, factor: BigInt(89) },
  { n: BigInt(1000001), label: '10^6 + 1', factor: BigInt(101) },
  { n: BigInt('4294967297'), label: '2^32 + 1', factor: BigInt(641) },
  { n: BigInt('2305843009213693951'), label: '2^61 − 1', factor: null },
  { n: BigInt('147573952589676412927'), label: '2^67 − 1', factor: BigInt('193707721') },
  { n: BigInt('853973422267356708801755307227067758023'), label: null, factor: BigInt('27182818284590452387') },
];

// ---------------------------------------------------------------------------
// The computation tree of a nondeterministic machine
// ---------------------------------------------------------------------------

export interface TreeNode {
  /** Position in the tree's node list, which is depth-first order. */
  id: number;
  parent: number;
  /** Which of the parent's options led here (0 for the root). */
  choice: number;
  depth: number;
  config: Configuration;
  children: number[];
  status: 'accept' | 'reject' | 'running';
  /** Horizontal position: leaves are numbered left to right, parents sit above the middle of their children. */
  x: number;
}

export interface ComputationTree {
  /** Nodes in the order a depth-first, leftmost-first simulation visits them. */
  nodes: TreeNode[];
  leaves: number[];
  acceptingLeaves: number[];
  depth: number;
  /** True if the node budget ran out, in which case some branches are cut short. */
  truncated: boolean;
}

/** Every configuration the machine could reach on this input, arranged by the choices that lead to it. */
export function computationTree(m: TuringMachine, input: string, maxNodes = 6000): ComputationTree {
  const nodes: TreeNode[] = [];
  const leaves: number[] = [];
  const acceptingLeaves: number[] = [];
  let depth = 0;
  let truncated = false;
  const grow = (config: Configuration, parent: number, choice: number, d: number): number => {
    const id = nodes.length;
    const node: TreeNode = {
      id,
      parent,
      choice,
      depth: d,
      config,
      children: [],
      status: config.state === m.accept ? 'accept' : config.state === m.reject ? 'reject' : 'running',
      x: 0,
    };
    nodes.push(node);
    depth = Math.max(depth, d);
    if (!isHalted(m, config)) {
      const opts = options(m, config);
      for (let i = 0; i < opts.length; i++) {
        if (nodes.length >= maxNodes) {
          truncated = true;
          break;
        }
        node.children.push(grow(applyTransition(config, opts[i]), id, i, d + 1));
      }
    }
    if (node.children.length === 0) {
      node.x = leaves.length;
      leaves.push(id);
      if (node.status === 'accept') acceptingLeaves.push(id);
    } else {
      node.x = (nodes[node.children[0]].x + nodes[node.children[node.children.length - 1]].x) / 2;
    }
    return id;
  };
  grow(initialConfiguration(m, input), -1, 0, 0);
  return { nodes, leaves, acceptingLeaves, depth, truncated };
}

/** The choices that lead from the root to a node: one option number per step. */
export function choicesTo(tree: ComputationTree, id: number): number[] {
  const out: number[] = [];
  for (let node = tree.nodes[id]; node.parent >= 0; node = tree.nodes[node.parent]) out.push(node.choice);
  return out.reverse();
}

/** The nodes from the root down to a node, inclusive. */
export function pathTo(tree: ComputationTree, id: number): number[] {
  const out: number[] = [];
  for (let at = id; at >= 0; at = tree.nodes[at].parent) out.push(at);
  return out.reverse();
}

/**
 * The deterministic check of a certificate: follow the listed choices, one
 * per step, with no guessing. Accepts only if they lead to the accept state.
 */
export function replayChoices(
  m: TuringMachine,
  input: string,
  choices: readonly number[],
): { accepted: boolean; configs: Configuration[] } {
  const configs = [initialConfiguration(m, input)];
  for (const choice of choices) {
    const config = configs[configs.length - 1];
    const opts = options(m, config);
    if (choice < 0 || choice >= opts.length) break;
    configs.push(applyTransition(config, opts[choice]));
  }
  return { accepted: configs[configs.length - 1].state === m.accept, configs };
}

/**
 * How many configurations a deterministic simulation visits if it explores
 * the tree branch after branch, leftmost first, and stops at the first accept.
 */
export function visitedByDepthFirst(tree: ComputationTree): number {
  return tree.acceptingLeaves.length > 0 ? tree.acceptingLeaves[0] + 1 : tree.nodes.length;
}

/** How many nodes sit at each depth: the number of branches alive after that many steps. */
export function widthByDepth(tree: ComputationTree): number[] {
  const out = new Array<number>(tree.depth + 1).fill(0);
  for (const node of tree.nodes) out[node.depth]++;
  return out;
}

/** The strip that the exact-cover machine's pieces have to cover has this many cells. */
export const COVER_CELLS = 4;

/**
 * The pieces, as tape symbols: the hexadecimal digit of the set of cells a
 * piece covers, leftmost cell most significant ("c" = 1100 covers the two
 * left-hand cells).
 */
export const COVER_PIECES = '123456789abcdef';

/** The cells a piece covers, left to right. */
export function pieceCells(symbol: string): boolean[] {
  const mask = parseInt(symbol, 16);
  return Array.from({ length: COVER_CELLS }, (_, i) => (mask & (1 << (COVER_CELLS - 1 - i))) !== 0);
}

function coverState(mask: number): string {
  return `cover${mask.toString(2).padStart(COVER_CELLS, '0')}`;
}

/**
 * A machine that branches at every step. Its input is a row of pieces; at
 * each one it guesses "skip" (option 0) or "take" (option 1), remembering in
 * its state which cells the taken pieces cover. It accepts if the pieces it
 * took cover every cell exactly once: an exact cover. A branch that takes two
 * overlapping pieces enters the state "clash" and can no longer accept, but
 * still makes a choice at every remaining piece, so an input of n pieces has
 * exactly 2ⁿ branches, one for each subset.
 */
export const EXACT_COVER: TuringMachine = (() => {
  const full = (1 << COVER_CELLS) - 1;
  const spec: Record<string, Record<string, string | string[]>> = {};
  for (let mask = 0; mask <= full; mask++) {
    const bySymbol: Record<string, string | string[]> = {};
    for (const symbol of COVER_PIECES) {
      const piece = parseInt(symbol, 16);
      bySymbol[symbol] = [
        `${symbol} R ${coverState(mask)}`,
        `${symbol} R ${mask & piece ? 'clash' : coverState(mask | piece)}`,
      ];
    }
    if (mask === full) bySymbol[BLANK] = `${BLANK} S accept`;
    spec[coverState(mask)] = bySymbol;
  }
  spec.clash = {};
  for (const symbol of COVER_PIECES) spec.clash[symbol] = [`${symbol} R clash`, `${symbol} R clash`];
  return machine(
    'Guess an exact cover',
    'Accepts a row of pieces if some of them cover every cell exactly once. It guesses which.',
    [...COVER_PIECES],
    coverState(0),
    spec,
  );
})();

// ---------------------------------------------------------------------------
// Pratt certificates: short proofs that a number is prime
// ---------------------------------------------------------------------------

/** The smallest prime factor of n ≥ 2 by trial division. Meant for n up to about 10¹³. */
export function smallestFactor(n: number): number {
  if (n % 2 === 0) return 2;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return d;
  return n;
}

export function isPrime(n: number): boolean {
  return Number.isInteger(n) && n >= 2 && smallestFactor(n) === n;
}

/** The prime factorisation of n ≥ 2, smallest prime first. */
export function factorise(n: number): Array<{ q: number; e: number }> {
  const out: Array<{ q: number; e: number }> = [];
  let rest = n;
  while (rest > 1) {
    const q = smallestFactor(rest);
    let e = 0;
    while (rest % q === 0) {
      rest /= q;
      e++;
    }
    out.push({ q, e });
  }
  return out;
}

/**
 * b^e mod m by repeated squaring, with the number of modular multiplications
 * it used: one squaring per binary digit of e and one more for each digit
 * that is 1, so at most twice the number of binary digits.
 */
export function modPow(b: number, e: number, m: number): { value: number; multiplications: number } {
  const mod = BigInt(m);
  const base = BigInt(b) % mod;
  let result = ONE % mod;
  let multiplications = 0;
  for (const bit of e.toString(2)) {
    result = (result * result) % mod;
    multiplications++;
    if (bit === '1') {
      result = (result * base) % mod;
      multiplications++;
    }
  }
  return { value: Number(result), multiplications };
}

/**
 * A certificate that p is prime. It claims: g has order exactly p − 1 modulo
 * p, which only a prime allows; here is the factorisation of p − 1 needed to
 * check that; and here, recursively, are certificates for the primes in it.
 * The prime 2 needs no certificate.
 */
export interface PrattCertificate {
  p: number;
  /** The witness: a number whose powers run through every non-zero residue modulo p. */
  g: number;
  factors: Array<{ q: number; e: number; certificate: PrattCertificate | null }>;
}

/** Build a certificate for an odd prime p (with the smallest witness), or null if p is not an odd prime. */
export function prattCertificate(p: number): PrattCertificate | null {
  if (!isPrime(p) || p === 2) return null;
  const factors = factorise(p - 1);
  for (let g = 2; g < p; g++) {
    if (factors.every(({ q }) => modPow(g, (p - 1) / q, p).value !== 1)) {
      return { p, g, factors: factors.map(({ q, e }) => ({ q, e, certificate: q === 2 ? null : prattCertificate(q) })) };
    }
  }
  return null;
}

export interface PrattNodeReport {
  /** Position in the report list, which is the order the verifier works in (a node, then its subtrees). */
  id: number;
  parent: number;
  depth: number;
  certificate: PrattCertificate;
  /** Whether this node's own checks pass (its subtrees are reported separately). */
  ok: boolean;
  /** Multiplications and comparisons spent on this node alone. */
  steps: number;
  checks: Array<{ text: string; ok: boolean }>;
}

export interface PrattVerdict {
  accepted: boolean;
  steps: number;
  nodes: PrattNodeReport[];
}

/**
 * Verify a Pratt certificate without trusting any part of it. At each node:
 * 1 < g < p; the listed prime powers multiply to p − 1; g^(p − 1) = 1 mod p;
 * g^((p − 1)/q) ≠ 1 mod p for each listed q; and each q is 2 or carries a
 * certificate of its own. Steps are multiplications plus one for the range
 * check: at most 8L² in total for a prime of L binary digits.
 */
export function verifyPratt(root: PrattCertificate): PrattVerdict {
  const nodes: PrattNodeReport[] = [];
  const visit = (c: PrattCertificate, parent: number, depth: number) => {
    const report: PrattNodeReport = { id: nodes.length, parent, depth, certificate: c, ok: true, steps: 0, checks: [] };
    nodes.push(report);
    const note = (text: string, ok: boolean) => {
      report.checks.push({ text, ok });
      if (!ok) report.ok = false;
    };
    const { p, g } = c;
    report.steps++;
    const sane = Number.isSafeInteger(p) && Number.isSafeInteger(g) && p > 2 && g > 1 && g < p;
    note(sane ? `1 < ${g} < ${p}` : `the witness ${g} is not strictly between 1 and ${p}`, sane);
    if (!sane) return;
    let product = BigInt(1);
    for (const { q, e } of c.factors) {
      for (let i = 0; i < e; i++) {
        product *= BigInt(q);
        report.steps++;
      }
    }
    const factored = product === BigInt(p - 1) && c.factors.length > 0;
    const shown = c.factors.map(({ q, e }) => (e > 1 ? `${q}^${e}` : `${q}`)).join(' × ');
    note(factored ? `${shown} = ${p - 1}` : `${shown} is not ${p - 1}`, factored);
    if (!factored) return;
    const fermat = modPow(g, p - 1, p);
    report.steps += fermat.multiplications;
    note(`${g}^${p - 1} mod ${p} = ${fermat.value}${fermat.value === 1 ? '' : ', not 1'}`, fermat.value === 1);
    for (const { q } of c.factors) {
      const power = modPow(g, (p - 1) / q, p);
      report.steps += power.multiplications;
      note(
        `${g}^(${p - 1}/${q}) mod ${p} = ${power.value}${power.value === 1 ? ', so its order is too small' : ' ≠ 1'}`,
        power.value !== 1,
      );
    }
    for (const { q, certificate } of c.factors) {
      if (q === 2) continue;
      if (!certificate || certificate.p !== q) note(`no certificate is given for ${q}`, false);
      else visit(certificate, report.id, depth + 1);
    }
  };
  visit(root, -1, 0);
  return { accepted: nodes.every((n) => n.ok), steps: nodes.reduce((s, n) => s + n.steps, 0), nodes };
}

/** The bound proved for verifyPratt: 8L² steps for a prime of L binary digits. */
export function prattStepBound(p: number): number {
  const bits = p.toString(2).length;
  return 8 * bits * bits;
}

// ---------------------------------------------------------------------------
// Pigeonhole formulas and the size of a DPLL refutation
// ---------------------------------------------------------------------------

/** The variable "pigeon i sits in hole j" (both counted from 0) in the formula for n holes. */
export function pigeonVariable(n: number, pigeon: number, hole: number): number {
  return pigeon * n + hole + 1;
}

/**
 * The pigeonhole formula for n holes and n + 1 pigeons: every pigeon sits in
 * some hole, and no hole holds two pigeons. It has (n + 1)n variables and
 * (n + 1) + n·C(n + 1, 2) clauses, and no satisfying assignment.
 */
export function pigeonhole(n: number): Formula {
  const clauses: Clause[] = [];
  for (let i = 0; i <= n; i++) clauses.push(Array.from({ length: n }, (_, j) => pigeonVariable(n, i, j)));
  for (let j = 0; j < n; j++) {
    for (let a = 0; a <= n; a++) {
      for (let b = a + 1; b <= n; b++) clauses.push([-pigeonVariable(n, a, j), -pigeonVariable(n, b, j)]);
    }
  }
  return { n: (n + 1) * n, clauses };
}

export interface Placement {
  /** Pigeons sitting in no hole. */
  unplaced: number[];
  /** Holes with two or more pigeons. */
  crowded: number[];
  /** Clauses of the pigeonhole formula this placement satisfies, out of `clauses`. */
  satisfied: number;
  clauses: number;
}

/** Score a hand placement: holes[i] is the hole of pigeon i, or −1 if it has none. */
export function scorePlacement(n: number, holes: readonly number[]): Placement {
  const formula = pigeonhole(n);
  const assignment: Assignment = new Array<boolean>(formula.n + 1).fill(false);
  const occupancy = new Array<number>(n).fill(0);
  const unplaced: number[] = [];
  for (let i = 0; i <= n; i++) {
    const h = holes[i] ?? -1;
    if (h >= 0 && h < n) {
      assignment[pigeonVariable(n, i, h)] = true;
      occupancy[h]++;
    } else unplaced.push(i);
  }
  return {
    unplaced,
    crowded: occupancy.flatMap((count, hole) => (count > 1 ? [hole] : [])),
    satisfied: satisfiedCount(formula, assignment),
    clauses: formula.clauses.length,
  };
}

/**
 * A DPLL search that can be run a few nodes at a time. It is the solver of
 * lib/complexity/dpll.ts (unit propagation, then branch on the literal that
 * occurs most often in the shortest open clauses) written as a generator, and
 * it makes exactly the same branching decisions. On an unsatisfiable formula
 * the finished search tree is a refutation: a proof that no assignment works.
 */
export class DpllRun {
  /** Branching decisions made so far: the size of the search tree. */
  nodes = 0;
  /** Dead ends reached: branches closed by a falsified clause. */
  conflicts = 0;
  done = false;
  satisfiable = false;
  private readonly steps: Generator<void, boolean, void>;

  constructor(formula: Formula) {
    this.steps = this.search(formula.clauses, new Int8Array(formula.n + 1));
  }

  /** Make up to `limit` more branching decisions. */
  advance(limit = Infinity): this {
    for (let i = 0; i < limit && !this.done; i++) {
      const r = this.steps.next();
      if (r.done) {
        this.done = true;
        this.satisfiable = r.value;
      }
    }
    return this;
  }

  private *search(clauses: Clause[], values: Int8Array): Generator<void, boolean, void> {
    const trail: number[] = [];
    const undo = () => {
      for (const v of trail) values[v] = 0;
    };
    if (!propagate(clauses, values, trail)) {
      this.conflicts++;
      undo();
      return false;
    }
    const lit = chooseLiteral(clauses, values);
    if (lit === null) return true;
    const v = Math.abs(lit);
    for (const sign of [1, -1]) {
      this.nodes++;
      yield;
      values[v] = (lit > 0 ? 1 : -1) * sign;
      if (yield* this.search(clauses, values)) return true;
      values[v] = 0;
    }
    undo();
    return false;
  }
}

/** The open literals of a clause, or 'sat' if some literal is already true. */
function openLiterals(clause: Clause, values: Int8Array): 'sat' | number[] {
  const open: number[] = [];
  for (const lit of clause) {
    const value = lit > 0 ? values[lit] : -values[-lit];
    if (value === 1) return 'sat';
    if (value === 0) open.push(lit);
  }
  return open;
}

/** Unit propagation to a fixed point; false on a falsified clause. Assigned variables go on the trail. */
function propagate(clauses: Clause[], values: Int8Array, trail: number[]): boolean {
  let changed = true;
  while (changed) {
    changed = false;
    for (const clause of clauses) {
      const open = openLiterals(clause, values);
      if (open === 'sat') continue;
      if (open.length === 0) return false;
      if (open.length === 1) {
        values[Math.abs(open[0])] = open[0] > 0 ? 1 : -1;
        trail.push(Math.abs(open[0]));
        changed = true;
      }
    }
  }
  return true;
}

/** The literal occurring most often in the shortest open clauses; null if every clause is satisfied. */
function chooseLiteral(clauses: Clause[], values: Int8Array): number | null {
  let shortest = Infinity;
  const score = new Map<number, number>();
  for (const clause of clauses) {
    const open = openLiterals(clause, values);
    if (open === 'sat') continue;
    if (open.length < shortest) {
      shortest = open.length;
      score.clear();
    }
    if (open.length === shortest) for (const lit of open) score.set(lit, (score.get(lit) ?? 0) + 1);
  }
  if (score.size === 0) return null;
  let best = 0;
  let bestScore = -1;
  for (const [lit, s] of score) {
    if (s > bestScore || (s === bestScore && Math.abs(lit) < Math.abs(best))) {
      best = lit;
      bestScore = s;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Small helpers for the "no" side
// ---------------------------------------------------------------------------

/** The graph with one vertex removed; the vertices after it move down by one. */
export function deleteVertex(g: Graph, v: number): Graph {
  const shift = (u: number) => (u > v ? u - 1 : u);
  return makeGraph(
    g.n - 1,
    g.edges.filter(([a, b]) => a !== v && b !== v).map(([a, b]) => [shift(a), shift(b)] as [number, number]),
  );
}
