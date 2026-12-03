/**
 * What the Exponential Time Hypothesis rules out: a small graph of reductions
 * from 3-SAT, with the size blow-up of each reduction, the lower bound it
 * transfers under ETH, and the best known algorithm for comparison.
 *
 * Layout coordinates (col, row) are for the flow diagram; columns run left to
 * right from 3-SAT.
 */

export type Blowup = 'sparsification' | 'linear' | 'quadratic' | 'parameterized';

export const BLOWUPS: readonly Blowup[] = ['sparsification', 'linear', 'quadratic', 'parameterized'];

export const BLOWUP_LABEL: Record<Blowup, string> = {
  sparsification: '2^(εn) branches',
  linear: 'linear',
  quadratic: 'quadratic',
  parameterized: 'k·3^(N/k)',
};

/**
 * The shape of the bounds for the mini chart:
 *  - exp:    time 2^(r·N); the lower bound is 2^(δN) for an unknown δ > 0
 *  - sqrt:   time 2^(r·√N); the lower bound is 2^(δ√N)
 *  - kexp:   time n^(r·k) (the chart plots the exponent of n against k); the
 *            lower bound rules out n^(o(k))
 */
type BoundShape = 'exp' | 'sqrt' | 'kexp';

export interface Problem {
  id: string;
  name: string;
  /** The size parameter the bounds are stated in. */
  size: string;
  /** The lower bound under ETH, in words with exponents. */
  lower: string;
  /** True for 3-SAT itself: its lower bound *is* ETH, not derived from it. */
  isHypothesis?: boolean;
  /**
   * True if this lower bound is equivalent to ETH (so it is false, not unknown, if ETH fails):
   * 3-SAT itself, and the problems Impagliazzo, Paturi & Zane (2001) showed SNP-complete under
   * subexponential reductions — 3-Colouring, Independent Set, Clique, Vertex Cover.
   */
  ethEquivalent?: boolean;
  upper: string;
  upperRef: string;
  /** How close the lower and upper bounds are. */
  tightness: string;
  shape: BoundShape;
  /** Rate of the best upper bound in the chart's units (see BoundShape). */
  upperRate: number;
  /** True if `upperRate` is illustrative (the constant is not a specific published value). */
  upperRateSchematic?: boolean;
  col: number;
  row: number;
}

export interface Reduction {
  from: string;
  to: string;
  blowup: Blowup;
  detail: string;
}

const log2 = Math.log2;

export const PROBLEMS: Problem[] = [
  {
    id: '3sat',
    name: '3-SAT',
    size: 'n variables',
    lower: 'no 2^(o(n)) algorithm — this is ETH itself',
    isHypothesis: true,
    ethEquivalent: true,
    upper: 'O(1.307ⁿ)',
    upperRef: 'PPSZ (Paturi, Pudlák, Saks & Zane 2005; Hertli 2011), refined slightly since',
    tightness: 'Exponential in n either way; the best base is unknown.',
    shape: 'exp',
    upperRate: 2 * Math.LN2 - 1,
    col: 0,
    row: 2.5,
  },
  {
    id: '3sat-sparse',
    name: '3-SAT, m = O(n)',
    size: 'n variables and m clauses',
    lower: 'no 2^(o(n + m)) algorithm',
    ethEquivalent: true,
    upper: 'O(1.307ⁿ)',
    upperRef: 'the same algorithms as for general 3-SAT',
    tightness: 'Equivalent to ETH, by the sparsification lemma: the hypothesis may be stated in m as well as n.',
    shape: 'exp',
    upperRate: 2 * Math.LN2 - 1,
    col: 1,
    row: 2.5,
  },
  {
    id: '3col',
    ethEquivalent: true,
    name: '3-Colouring',
    size: 'N vertices',
    lower: 'no 2^(o(N)) algorithm',
    upper: 'O(1.3289ᴺ)',
    upperRef: 'Beigel & Eppstein 2005',
    tightness: 'Tight up to the base of the exponential.',
    shape: 'exp',
    upperRate: log2(1.3289),
    col: 2,
    row: 0.5,
  },
  {
    id: 'indset',
    ethEquivalent: true,
    name: 'Independent Set',
    size: 'N vertices',
    lower: 'no 2^(o(N)) algorithm',
    upper: 'about 1.2ᴺ',
    upperRef: 'branching algorithms, from O(2^(N/3)) by Tarjan & Trojanowski 1977 to about 1.2ᴺ today',
    tightness: 'Tight up to the base of the exponential.',
    shape: 'exp',
    upperRate: log2(1.2),
    col: 2,
    row: 2.5,
  },
  {
    id: 'hamcycle',
    name: 'Hamiltonian Cycle',
    size: 'N vertices',
    lower: 'no 2^(o(N)) algorithm',
    upper: 'O*(1.657ᴺ) for undirected graphs',
    upperRef: 'Björklund 2010; O*(2ᴺ) by dynamic programming (Bellman; Held & Karp 1962)',
    tightness: 'Tight up to the base of the exponential.',
    shape: 'exp',
    upperRate: log2(1.657),
    col: 2,
    row: 4,
  },
  {
    id: 'subsetsum',
    name: 'Subset Sum',
    size: 'n numbers',
    lower: 'no 2^(o(n)) algorithm',
    upper: 'O*(2^(n/2))',
    upperRef: 'meet in the middle, Horowitz & Sahni 1974',
    tightness:
      'Tight up to the base. (Pseudo-polynomial dynamic programming is no contradiction: the numbers built by the reduction have O(n) digits.)',
    shape: 'exp',
    upperRate: 0.5,
    col: 2,
    row: 5,
  },
  {
    id: 'planar-3col',
    name: 'Planar 3-Colouring',
    size: 'N vertices',
    lower: 'no 2^(o(√N)) algorithm',
    upper: '2^(O(√N))',
    upperRef: 'planar separator theorem, Lipton & Tarjan 1979/1980',
    tightness: 'Tight: the “square-root phenomenon” — both bounds are exponential in √N.',
    shape: 'sqrt',
    upperRate: 3,
    upperRateSchematic: true,
    col: 3,
    row: 0,
  },
  {
    id: 'k-clique',
    name: 'k-Clique',
    size: 'n vertices, parameter k',
    lower: 'no f(k)·n^(o(k)) algorithm (Chen, Huang, Kanj & Xia 2006)',
    upper: 'O(n^(ωk/3))',
    upperRef: 'Nešetřil & Poljak 1985, with ω < 2.372 the matrix multiplication exponent; brute force is n^k',
    tightness: 'Tight in the order of the exponent: k must appear linearly in it.',
    shape: 'kexp',
    upperRate: 2.372 / 3,
    col: 3,
    row: 1,
  },
  {
    id: 'clique',
    ethEquivalent: true,
    name: 'Clique',
    size: 'N vertices',
    lower: 'no 2^(o(N)) algorithm',
    upper: 'about 1.2ᴺ',
    upperRef: 'as for Independent Set, on the complement graph',
    tightness: 'Tight up to the base of the exponential.',
    shape: 'exp',
    upperRate: log2(1.2),
    col: 3,
    row: 2,
  },
  {
    id: 'vc',
    ethEquivalent: true,
    name: 'Vertex Cover',
    size: 'N vertices',
    lower: 'no 2^(o(N)) algorithm',
    upper: 'about 1.2ᴺ',
    upperRef: 'as for Independent Set: the complement of a vertex cover is an independent set',
    tightness: 'Tight up to the base of the exponential.',
    shape: 'exp',
    upperRate: log2(1.2),
    col: 3,
    row: 3,
  },
  {
    id: 'planar-is',
    name: 'Planar Ind. Set / VC',
    size: 'N vertices',
    lower: 'no 2^(o(√N)) algorithm',
    upper: '2^(O(√N))',
    upperRef: 'planar separator theorem, Lipton & Tarjan 1979/1980',
    tightness: 'Tight: the “square-root phenomenon” — both bounds are exponential in √N.',
    shape: 'sqrt',
    upperRate: 3,
    upperRateSchematic: true,
    col: 3,
    row: 4.25,
  },
  {
    id: 'domset',
    name: 'Dominating Set',
    size: 'N vertices',
    lower: 'no 2^(o(N)) algorithm',
    upper: 'about 1.5ᴺ',
    upperRef: 'measure-and-conquer branching (Fomin, Grandoni & Kratsch and successors)',
    tightness: 'Tight up to the base of the exponential.',
    shape: 'exp',
    upperRate: log2(1.5),
    upperRateSchematic: true,
    col: 4,
    row: 3,
  },
];

export const REDUCTIONS: Reduction[] = [
  {
    from: '3sat',
    to: '3sat-sparse',
    blowup: 'sparsification',
    detail:
      'The sparsification lemma: for any ε > 0, one formula on n variables becomes at most 2^(εn) formulas, each with m = O(n) clauses. A 2^(o(m)) algorithm on each would solve the original in 2^(εn + o(n)) for every ε.',
  },
  {
    from: '3sat-sparse',
    to: '3col',
    blowup: 'linear',
    detail: 'Gadgets: a palette triangle, a pair of vertices per variable and an OR gadget per clause — O(n + m) vertices.',
  },
  {
    from: '3sat-sparse',
    to: 'indset',
    blowup: 'linear',
    detail: 'A triangle per clause and an edge between every x and ¬x: 3m vertices, and an independent set of size m exactly when the formula is satisfiable.',
  },
  {
    from: '3sat-sparse',
    to: 'hamcycle',
    blowup: 'linear',
    detail: 'The classical gadget reduction: a path gadget per variable, traversed one way for true and the other for false, and a vertex per clause — O(n + m) vertices.',
  },
  {
    from: '3sat-sparse',
    to: 'subsetsum',
    blowup: 'linear',
    detail: 'Two numbers per variable and two slack numbers per clause, written in base 10 with a digit per variable and per clause — O(n + m) numbers.',
  },
  {
    from: 'indset',
    to: 'clique',
    blowup: 'linear',
    detail: 'Take the complement graph: same N vertices, and independent sets become cliques.',
  },
  {
    from: 'indset',
    to: 'vc',
    blowup: 'linear',
    detail: 'The same graph: S is independent exactly when the other vertices touch every edge, so independent sets of size s are covers of size N − s.',
  },
  {
    from: 'vc',
    to: 'domset',
    blowup: 'linear',
    detail: 'Add a new vertex for each edge, joined to both its ends: N + M vertices. The graphs coming from sparsified 3-SAT can be taken to have O(n) edges, so the size stays linear.',
  },
  {
    from: '3col',
    to: 'planar-3col',
    blowup: 'quadratic',
    detail: 'Draw the graph in the plane and replace each crossing by a constant-size crossover gadget. A drawing of a graph with O(N) edges can have Θ(N²) crossings: N vertices become O(N²).',
  },
  {
    from: 'indset',
    to: 'planar-is',
    blowup: 'quadratic',
    detail: 'Crossover gadgets again: N vertices become O(N²), so a 2^(o(√N)) algorithm for the planar problem would give 2^(o(N)) for the general one.',
  },
  {
    from: '3col',
    to: 'k-clique',
    blowup: 'parameterized',
    detail: 'Split the N vertices into k groups. Make a vertex for each proper colouring of each group (at most 3^(N/k) per group) and join compatible ones: k-cliques are exactly 3-colourings. With n = k·3^(N/k), an n^(o(k)) algorithm would colour in 2^(o(N)).',
  },
];

export function getProblem(id: string): Problem | undefined {
  return PROBLEMS.find((p) => p.id === id);
}

/** All problems with a reduction path from `id`'s ancestors to `id`, including the edges used. */
export function ancestry(id: string): { problems: Set<string>; edges: Set<number> } {
  const problems = new Set<string>([id]);
  const edges = new Set<number>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    REDUCTIONS.forEach((r, i) => {
      if (r.to !== cur) return;
      edges.add(i);
      if (!problems.has(r.from)) {
        problems.add(r.from);
        stack.push(r.from);
      }
    });
  }
  return { problems, edges };
}

/** The total blow-up along the path from 3-SAT: the worst step decides the shape of the bound. */
export function worstBlowup(id: string): Blowup | null {
  const { edges } = ancestry(id);
  const order: Blowup[] = ['sparsification', 'linear', 'quadratic', 'parameterized'];
  let worst = -1;
  for (const i of edges) worst = Math.max(worst, order.indexOf(REDUCTIONS[i].blowup));
  return worst < 0 ? null : order[worst];
}
