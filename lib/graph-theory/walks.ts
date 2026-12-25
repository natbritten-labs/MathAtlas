import { bits, degrees, masks, neighbours, type Graph } from './graph';
import { eigen } from './spectral';

/** Random walks and bottlenecks. */

/** One step of a lazy walk, which stays put half the time: where a walker with these chances is next. */
export function lazyStep(adj: readonly (readonly number[])[], p: ArrayLike<number>): Float64Array {
  const q = new Float64Array(adj.length);
  for (let v = 0; v < adj.length; v++) {
    q[v] += adj[v].length ? p[v] / 2 : p[v];
    for (const w of adj[v]) q[w] += p[v] / (2 * adj[v].length);
  }
  return q;
}

/** Where a walk settles in the long run: each vertex in proportion to its degree. */
export function settled(g: Graph): number[] {
  const total = 2 * g.edges.length;
  return degrees(g).map((d) => (total ? d / total : 1 / g.n));
}

/** Half the total difference: the most that two sets of chances can disagree on any event. */
export const farApart = (p: ArrayLike<number>, q: ArrayLike<number>) => Array.from(p).reduce((s, v, i) => s + Math.abs(v - q[i]), 0) / 2;

/** Eigenvalues of the walk's matrix I − D^(−1/2) A D^(−1/2), rising from 0, with its second eigenvector rescaled to the vertices. */
export function normalisedSpectrum(g: Graph): { values: number[]; second: number[] } {
  const d = degrees(g).map((x) => Math.max(1, x));
  const M = Array.from({ length: g.n }, (_, i) => Array.from({ length: g.n }, (_, j): number => (i === j ? 1 : 0)));
  for (const [a, b] of g.edges) M[a][b] = M[b][a] = -1 / Math.sqrt(d[a] * d[b]);
  const { values, vectors } = eigen(M);
  return { values, second: (vectors[1] ?? []).map((v, i) => v / Math.sqrt(d[i])) };
}

/** Edges leaving a set over the smaller of the two totals of degrees: small when the set is easy to cut off. */
export function conductance(g: Graph, inside: readonly boolean[]): { leaving: number; ratio: number } {
  const d = degrees(g);
  let leaving = 0;
  for (const [a, b] of g.edges) if (inside[a] !== inside[b]) leaving++;
  const one = d.reduce((s, x, v) => s + (inside[v] ? x : 0), 0);
  const smaller = Math.min(one, 2 * g.edges.length - one);
  return { leaving, ratio: smaller ? leaving / smaller : Infinity };
}

/** The best cut among those that split the vertices by the second eigenvector. */
export function sweepCut(g: Graph): { inside: boolean[]; ratio: number } {
  const { second } = normalisedSpectrum(g);
  const order = [...second.keys()].sort((a, b) => second[a] - second[b]);
  const inside = new Array<boolean>(g.n).fill(false);
  let best = { inside: [...inside], ratio: Infinity };
  for (const v of order.slice(0, -1)) {
    inside[v] = true;
    const { ratio } = conductance(g, inside);
    if (ratio < best.ratio - 1e-12) best = { inside: [...inside], ratio };
  }
  return best;
}

/** The worst bottleneck of all, by trying every set, for at most 20 vertices. */
export function worstBottleneck(g: Graph): { inside: boolean[]; ratio: number } {
  if (g.n > 20) throw new Error('worstBottleneck: at most 20 vertices');
  const adj = masks(g);
  const d = degrees(g);
  const total = 2 * g.edges.length;
  let best = 0;
  let least = Infinity;
  let [set, volume, leaving] = [0, 0, 0];
  // Gray code order: one vertex changes sides at a time. The last vertex stays outside.
  for (let k = 1; k < 1 << Math.max(0, g.n - 1); k++) {
    const v = 31 - Math.clz32(k & -k);
    const within = bits(adj[v] & set);
    const by = d[v] - 2 * within;
    if ((set >> v) & 1) {
      leaving -= by;
      volume -= d[v];
    } else {
      leaving += by;
      volume += d[v];
    }
    set ^= 1 << v;
    const smaller = Math.min(volume, total - volume);
    if (smaller > 0 && leaving / smaller < least) {
      least = leaving / smaller;
      best = set;
    }
  }
  return { inside: Array.from({ length: g.n }, (_, v) => ((best >> v) & 1) === 1), ratio: least };
}
