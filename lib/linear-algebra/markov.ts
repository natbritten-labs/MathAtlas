/**
 * Markov chains and PageRank.
 *
 * A Markov chain on n states is a column-stochastic matrix M: entry M[i][j] is the probability of
 * moving from state j to state i, so every column is a probability distribution (non-negative,
 * summing to 1). A distribution p over the states moves to Mp in one step. A steady state is a
 * distribution with Mπ = π, an eigenvector for the eigenvalue 1.
 *
 * PageRank is the steady state of a random surfer on a directed graph: from page j the surfer follows
 * one of j's out-links (chosen in proportion to the link weights) with probability d, and with
 * probability 1 − d jumps to a page chosen uniformly at random. A page with no out-links (dangling)
 * always jumps. As a matrix this is the Google matrix G = dS + (1 − d)/n·J, where S is the link
 * matrix with dangling columns replaced by 1/n and J is the all-ones matrix.
 */
import { matVec, solve, type Matrix, type Vec } from './dense';
import { eigenvalues, powerIteration, type Complex } from './decompositions';
import type { Rng } from '@/lib/crypto/random';

/** A directed link from `from` to `to` (state indices), weight 1 unless given. */
export interface Edge {
  from: number;
  to: number;
  weight?: number;
}

/** A directed graph with a name for each node. */
export interface Graph {
  n: number;
  labels: string[];
  edges: Edge[];
}

function validEdges(n: number, edges: readonly Edge[]): Edge[] {
  return edges.filter(
    (e) =>
      Number.isInteger(e.from) &&
      Number.isInteger(e.to) &&
      e.from >= 0 &&
      e.from < n &&
      e.to >= 0 &&
      e.to < n &&
      (e.weight ?? 1) > 0 &&
      Number.isFinite(e.weight ?? 1),
  );
}

/** Total out-weight of each node. */
function outWeights(n: number, edges: readonly Edge[]): number[] {
  const out = new Array<number>(n).fill(0);
  for (const e of validEdges(n, edges)) out[e.from] += e.weight ?? 1;
  return out;
}

/** Nodes with no out-links. */
export function danglingNodes(n: number, edges: readonly Edge[]): number[] {
  const out = outWeights(n, edges);
  return out.map((w, i) => (w > 0 ? -1 : i)).filter((i) => i >= 0);
}

/**
 * The link matrix: column j spreads node j's probability over its out-links in proportion to their
 * weights. Columns of dangling nodes are left as zeros (use `googleMatrix` to fix them).
 */
export function transitionMatrix(n: number, edges: readonly Edge[]): Matrix {
  const out = outWeights(n, edges);
  const m: Matrix = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const e of validEdges(n, edges)) m[e.to][e.from] += (e.weight ?? 1) / out[e.from];
  return m;
}

/**
 * The Google matrix G = d·S + (1 − d)/n·J, where S is the link matrix with each dangling column
 * replaced by the uniform column 1/n. d = 1 gives S itself (no damping). d is clamped to [0, 1].
 */
export function googleMatrix(n: number, edges: readonly Edge[], d: number): Matrix {
  if (n === 0) return [];
  const damping = Math.min(1, Math.max(0, Number.isFinite(d) ? d : 0));
  const m = transitionMatrix(n, edges);
  const dangling = new Set(danglingNodes(n, edges));
  const jump = (1 - damping) / n;
  return m.map((row) => row.map((x, j) => damping * (dangling.has(j) ? 1 / n : x) + jump));
}

/** True when every entry is ≥ 0 and every column sums to 1 (within tol). */
export function isColumnStochastic(m: Matrix, tol = 1e-12): boolean {
  const n = m.length;
  if (n === 0) return false;
  for (let j = 0; j < (m[0]?.length ?? 0); j++) {
    let s = 0;
    for (let i = 0; i < n; i++) {
      if (!(m[i][j] >= -tol)) return false;
      s += m[i][j];
    }
    if (Math.abs(s - 1) > tol) return false;
  }
  return true;
}

/** The sum of absolute differences, the L1 distance between two distributions. */
export function l1(a: Vec, b: Vec): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - (b[i] ?? 0));
  return s;
}

/** The uniform distribution on n states. */
export function uniform(n: number): Vec {
  return new Array<number>(n).fill(n > 0 ? 1 / n : 0);
}

/** All the probability on one state. */
export function pointMass(n: number, i: number): Vec {
  const p = new Array<number>(n).fill(0);
  if (i >= 0 && i < n) p[i] = 1;
  return p;
}

/**
 * The exact steady state: solve (M − I)π = 0 together with π₁ + … + πₙ = 1, by replacing the last
 * equation of (M − I)π = 0 (which is redundant, since the rows of M − I add up to zero) with the sum
 * condition. Returns null when there is no unique steady state (the chain splits into separate closed
 * parts), or when M is not square.
 */
export function steadyState(m: Matrix): Vec | null {
  const n = m.length;
  if (n === 0 || m.some((r) => r.length !== n)) return null;
  const a = m.map((row, i) => row.map((x, j) => x - (i === j ? 1 : 0)));
  a[n - 1] = new Array<number>(n).fill(1);
  const b = pointMass(n, n - 1);
  const pi = solve(a, b, 1e-11);
  if (!pi || pi.some((x) => !Number.isFinite(x))) return null;
  // Clean rounding dust: tiny negatives to 0, then renormalise.
  const clean = pi.map((x) => (Math.abs(x) < 1e-14 ? 0 : x));
  const s = clean.reduce((t, x) => t + x, 0);
  return clean.map((x) => x / s);
}

/** p₀, Mp₀, M²p₀, …, Mᵏp₀ (k = steps), each rescaled to sum 1 (power iteration). */
export function iterate(m: Matrix, p0: Vec, steps: number): Vec[] {
  return powerIteration(m, p0, Math.max(0, Math.floor(steps)), true).map((s) => s.vector);
}

export interface PowerRun {
  /** p₀, p₁, … up to the step where the change first fell below tol (or maxSteps). */
  vectors: Vec[];
  /** changes[k] = |pₖ₊₁ − pₖ|₁, so changes.length = vectors.length − 1. */
  changes: number[];
  converged: boolean;
}

/**
 * Power iteration until the L1 change per step falls below tol, in chunks so that a fast chain stops
 * early and a slow one stops at maxSteps.
 */
export function runToConvergence(m: Matrix, p0: Vec, tol: number, maxSteps: number): PowerRun {
  const vectors: Vec[] = [iterate(m, p0, 0)[0]];
  const changes: number[] = [];
  const chunk = 64;
  while (changes.length < maxSteps) {
    const take = Math.min(chunk, maxSteps - changes.length);
    const next = iterate(m, vectors[vectors.length - 1], take);
    for (let k = 1; k < next.length; k++) {
      const change = l1(next[k], vectors[vectors.length - 1]);
      vectors.push(next[k]);
      changes.push(change);
      if (change < tol) return { vectors, changes, converged: true };
    }
  }
  return { vectors, changes, converged: false };
}

/** The L1 distance from each iterate pₖ (k = 0 … steps) to a target distribution. */
export function errorHistory(m: Matrix, p0: Vec, target: Vec, steps: number): number[] {
  return iterate(m, p0, steps).map((p) => l1(p, target));
}

/**
 * The convergence rate actually seen: the average factor by which the error shrinks per step, over
 * the last stretch of iterations before the error reaches rounding level (1e−13). Returns null if
 * there are too few usable points.
 */
export function measuredRate(errors: readonly number[], window = 20): number | null {
  let last = -1;
  for (let k = 0; k < errors.length; k++) if (errors[k] > 1e-13 && Number.isFinite(errors[k])) last = k;
  if (last < 2) return null;
  const first = Math.max(1, last - window);
  if (last - first < 2 || !(errors[first] > 0)) return null;
  const rate = Math.pow(errors[last] / errors[first], 1 / (last - first));
  return Number.isFinite(rate) ? rate : null;
}

export interface Spectrum {
  /** All eigenvalues, sorted by modulus (largest first), with the one closest to 1 first of all. */
  values: Complex[];
  /** |λ₂|: the largest modulus once one eigenvalue 1 is set aside. 0 for a 1 × 1 chain. */
  second: number;
}

const modulus = (c: Complex) => Math.hypot(c.re, c.im);

/**
 * Eigenvalues of a small stochastic matrix (n ≤ 6), with |λ₂|, the size of the second-largest,
 * which sets the speed of convergence: the error after k steps shrinks like |λ₂|ᵏ.
 */
export function spectrum(m: Matrix): Spectrum | null {
  const n = m.length;
  if (n === 0 || n > 6) return null;
  const raw = eigenvalues(m).map((c) => ({
    re: Math.abs(c.re) < 1e-12 ? 0 : c.re,
    im: Math.abs(c.im) < 1e-12 ? 0 : c.im,
  }));
  if (raw.some((c) => !Number.isFinite(c.re) || !Number.isFinite(c.im))) return null;
  let one = 0;
  raw.forEach((c, i) => {
    if (Math.hypot(c.re - 1, c.im) < Math.hypot(raw[one].re - 1, raw[one].im)) one = i;
  });
  const rest = raw.filter((_, i) => i !== one).sort((a, b) => modulus(b) - modulus(a) || b.re - a.re || b.im - a.im);
  // Moduli within rounding of 1 are exactly 1 (a cycle's roots of unity, a second closed part).
  const second = rest.length === 0 ? 0 : modulus(rest[0]);
  return { values: [raw[one], ...rest], second: Math.abs(second - 1) < 1e-9 ? 1 : second };
}

/** Pick the next state from state j: row i with probability M[i][j]. */
export function sampleNext(m: Matrix, j: number, rng: Rng): number {
  const n = m.length;
  let u = rng();
  for (let i = 0; i < n; i++) {
    u -= m[i][j];
    if (u < 0) return i;
  }
  // Rounding left a sliver: return the last state with positive probability.
  for (let i = n - 1; i >= 0; i--) if (m[i][j] > 0) return i;
  return j;
}

/** Walk the chain for `steps` steps from `start` and count the visits to each state (the start included). */
export function simulateVisits(m: Matrix, start: number, steps: number, rng: Rng): number[] {
  const counts = new Array<number>(m.length).fill(0);
  let s = start;
  counts[s]++;
  for (let k = 0; k < steps; k++) {
    s = sampleNext(m, s, rng);
    counts[s]++;
  }
  return counts;
}

/** Each node's out-links, as lists of target indices (repeated links kept, so weights count). */
export function outLinks(n: number, edges: readonly Edge[]): number[][] {
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const e of validEdges(n, edges)) out[e.from].push(e.to);
  return out;
}

/**
 * One move of the random surfer on page j: with probability d follow one of j's out-links chosen
 * uniformly, otherwise (or always, from a page with no out-links) jump to a page chosen uniformly.
 * This samples exactly column j of the Google matrix of an unweighted graph; `jumped` says which
 * kind of move it was.
 */
export function surferStep(links: readonly (readonly number[])[], d: number, j: number, rng: Rng): { next: number; jumped: boolean } {
  const n = links.length;
  const out = links[j] ?? [];
  if (out.length > 0 && rng() < d) return { next: out[Math.min(out.length - 1, Math.floor(rng() * out.length))], jumped: false };
  return { next: Math.min(n - 1, Math.floor(rng() * n)), jumped: true };
}

/**
 * Set entry i of a probability column to v (clamped to [0, 1]) and rescale the others in proportion
 * so the column still sums to 1. If the others are all zero, they share 1 − v equally.
 */
export function setColumnEntry(column: Vec, i: number, v: number): Vec {
  const n = column.length;
  if (i < 0 || i >= n) return column.slice();
  if (n === 1) return [1];
  const value = Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
  const others = column.map((x, k) => (k === i ? 0 : Math.max(0, x)));
  const rest = others.reduce((t, x) => t + x, 0);
  const left = 1 - value;
  const out = others.map((x, k) => (k === i ? value : rest > 1e-12 ? (x / rest) * left : left / (n - 1)));
  // Put the rounding remainder on the largest other entry so the sum is 1 to the last bit.
  let big = i === 0 ? 1 : 0;
  out.forEach((x, k) => {
    if (k !== i && x > out[big]) big = k;
  });
  const sum = out.reduce((t, x) => t + x, 0);
  out[big] = Math.max(0, out[big] + (1 - sum));
  return out;
}

/** M p: one step of the chain. */
export function step(m: Matrix, p: Vec): Vec {
  return matVec(m, p) ?? p.slice();
}

/**
 * The atlas graph: one node per module, one edge per "See also" link between two modules that are
 * both present. Nodes are kept in the order given.
 */
export function atlasGraph(
  nodes: readonly { id: string; title: string }[],
  links: readonly { source: string; target: string }[],
): Graph {
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const seen = new Set<string>();
  const edges: Edge[] = [];
  for (const l of links) {
    const from = index.get(l.source);
    const to = index.get(l.target);
    if (from === undefined || to === undefined || from === to) continue;
    const key = `${from}>${to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push({ from, to });
  }
  return { n: nodes.length, labels: nodes.map((node) => node.title), edges };
}
