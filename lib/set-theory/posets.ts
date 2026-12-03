/**
 * Partial orders on small finite sets, for the "Orders" lesson of the Set Theory module.
 *
 * A poset on {0, …, n − 1} is a Relation `r` from relations.ts with r[a][b] meaning a ≤ b. Several
 * functions here also accept a bare "must come before" graph (r[a][b] for a before b, loops ignored),
 * which need not be transitive and may even contain a cycle: linear extensions, their count, and the
 * Kahn step (`available`) only look at the strict part a ≠ b, so they work on either.
 *
 * Contents: a Hasse layout (levels, then barycentre sweeps to reduce crossings), all linear extensions
 * and their number, a longest chain, a maximum antichain and a minimum chain cover (Dilworth, by
 * bipartite matching), meets and joins, the standard examples (divisors of n, subsets of a k-set, words
 * under "is a prefix of"), and a "make a poset" helper that reports a cycle when there is one.
 */
import { allSubsets, members } from './finite';
import { divisibility, hasseEdges, hasseLevels, relationFrom, transitiveClosure, type Relation } from './relations';

/** A poset with names for its elements (and, for the number examples, their values). */
export interface NamedPoset {
  names: string[];
  leq: boolean[][];
}

// ---------------------------------------------------------------------------------------------
// Examples

/** The positive divisors of n, in increasing order (empty for n < 1). */
export function divisors(n: number): number[] {
  if (!Number.isInteger(n) || n < 1) return [];
  const out: number[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
  return out;
}

/** The divisors of n ordered by divisibility. */
export function divisorPoset(n: number): NamedPoset & { values: number[] } {
  const values = divisors(n);
  return { names: values.map(String), values, leq: divisibility(values) };
}

/** Numbers ordered by divisibility (duplicates and non-positive numbers removed, sorted). */
export function divisibilityPoset(numbers: readonly number[]): NamedPoset & { values: number[] } {
  const values = Array.from(new Set(numbers.filter((x) => Number.isInteger(x) && x >= 1))).sort((a, b) => a - b);
  return { names: values.map(String), values, leq: divisibility(values) };
}

const LETTERS = 'abcdefgh';

/** The short name of a subset of {a, b, c, d}: "ac", or "∅". */
export const subsetName = (mask: number): string => (mask === 0 ? '∅' : members(mask).map((i) => LETTERS[i]).join(''));

/** The subsets of a k-set ordered by inclusion (k ≤ 4 keeps the picture readable; allowed up to 6). */
export function subsetPoset(k: number): NamedPoset & { masks: number[] } {
  if (!Number.isInteger(k) || k < 0 || k > 6) throw new RangeError('subsetPoset needs 0 ≤ k ≤ 6');
  const masks = allSubsets(k);
  return { names: masks.map(subsetName), masks, leq: relationFrom(masks.length, (i, j) => (masks[i] & ~masks[j]) === 0) };
}

/** Words ordered by "is a prefix of" (duplicates removed, sorted by length then alphabetically). The empty word is named ε. */
export function prefixPoset(words: readonly string[]): NamedPoset & { words: string[] } {
  const ws = Array.from(new Set(words)).sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
  return { names: ws.map((w) => (w === '' ? 'ε' : w)), words: ws, leq: relationFrom(ws.length, (i, j) => ws[j].startsWith(ws[i])) };
}

/**
 * Getting dressed: which clothes must go on before which (a version of the classic example in
 * Cormen, Leiserson, Rivest and Stein's "Introduction to Algorithms", without the watch).
 */
export function gettingDressed(): NamedPoset {
  const names = ['underwear', 'socks', 'trousers', 'shirt', 'belt', 'tie', 'jacket', 'shoes'];
  const before: [number, number][] = [
    [0, 2], // underwear before trousers
    [2, 7], // trousers before shoes
    [1, 7], // socks before shoes
    [2, 4], // trousers before belt
    [3, 4], // shirt before belt
    [3, 5], // shirt before tie
    [5, 6], // tie before jacket
    [4, 6], // belt before jacket
  ];
  return { names, leq: makePoset(names.length, before).leq! };
}

/** The chain 0 < 1 < … < n − 1. */
export const chainPoset = (n: number): boolean[][] => relationFrom(n, (a, b) => a <= b);

/** The antichain on n elements: only a ≤ a. */
export const antichainPoset = (n: number): boolean[][] => relationFrom(n, (a, b) => a === b);

// ---------------------------------------------------------------------------------------------
// Making a poset from "before" pairs

/** A directed cycle among the pairs (a ≠ b), as [a, b, …] with each before the next and the last before a; null if none. */
export function findCycle(n: number, before: readonly (readonly [number, number])[]): number[] | null {
  const next: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of before) if (a !== b && a >= 0 && b >= 0 && a < n && b < n) next[a].push(b);
  next.forEach((xs) => xs.sort((p, q) => p - q));
  const colour = new Array<number>(n).fill(0); // 0 unseen, 1 on the stack, 2 finished
  const stack: number[] = [];
  const visit = (v: number): number[] | null => {
    colour[v] = 1;
    stack.push(v);
    for (const w of next[v]) {
      if (colour[w] === 1) return stack.slice(stack.indexOf(w));
      if (colour[w] === 0) {
        const found = visit(w);
        if (found) return found;
      }
    }
    stack.pop();
    colour[v] = 2;
    return null;
  };
  for (let v = 0; v < n; v++) {
    if (colour[v] !== 0) continue;
    const found = visit(v);
    if (found) return found;
  }
  return null;
}

/**
 * The smallest partial order on n elements in which each pair [a, b] has a ≤ b: the reflexive,
 * transitive closure. If the pairs contain a cycle (a before b before … before a) no partial order
 * exists and the cycle is returned instead.
 */
export function makePoset(n: number, before: readonly (readonly [number, number])[]): { leq: boolean[][]; cycle: null } | { leq: null; cycle: number[] } {
  const cycle = findCycle(n, before);
  if (cycle) return { leq: null, cycle };
  const r = relationFrom(n, (a, b) => a === b);
  for (const [a, b] of before) r[a][b] = true;
  return { leq: transitiveClosure(r), cycle: null };
}

// ---------------------------------------------------------------------------------------------
// Linear extensions (topological sorts)

const strictPredecessors = (r: Relation): number[] =>
  r.map((_, b) => {
    let mask = 0;
    for (let a = 0; a < r.length; a++) if (a !== b && r[a][b]) mask |= 1 << a;
    return mask;
  });

/**
 * The elements Kahn's algorithm may place next, given those already placed (in order): every element
 * not yet placed whose predecessors (a with r[a][b], a ≠ b) have all been placed. Increasing order.
 */
export function available(r: Relation, placed: readonly number[]): number[] {
  const done = new Set(placed);
  const out: number[] = [];
  for (let b = 0; b < r.length; b++) {
    if (done.has(b)) continue;
    let free = true;
    for (let a = 0; a < r.length && free; a++) if (a !== b && r[a][b] && !done.has(a)) free = false;
    if (free) out.push(b);
  }
  return out;
}

/** Is `order` a list of all n elements with every a before b whenever r[a][b] (a ≠ b)? */
export function isLinearExtension(r: Relation, order: readonly number[]): boolean {
  const n = r.length;
  if (order.length !== n) return false;
  const pos = new Array<number>(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const x = order[i];
    if (!Number.isInteger(x) || x < 0 || x >= n || pos[x] !== -1) return false;
    pos[x] = i;
  }
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && r[a][b] && pos[a] > pos[b]) return false;
  return true;
}

/** Largest n for which every linear extension is listed. 8! = 40 320 orders at most. */
const MAX_LIST = 8;
/** Largest n for which linear extensions are counted (a pass over the 2ⁿ down-sets). */
const MAX_COUNT = 16;

/**
 * Every linear extension, in lexicographic order (Kahn's algorithm with backtracking, trying the
 * available elements smallest first). Empty when there is a cycle; null when n > MAX_LIST.
 */
export function linearExtensions(r: Relation): number[][] | null {
  const n = r.length;
  if (n > MAX_LIST) return null;
  const pred = strictPredecessors(r);
  const out: number[][] = [];
  const order: number[] = [];
  const rec = (used: number) => {
    if (order.length === n) {
      out.push(order.slice());
      return;
    }
    for (let b = 0; b < n; b++) {
      if (used & (1 << b) || (pred[b] & ~used) !== 0) continue;
      order.push(b);
      rec(used | (1 << b));
      order.pop();
    }
  };
  rec(0);
  return out;
}

/**
 * The number of linear extensions, counted over the down-sets: f(S ∪ {b}) gains f(S) whenever every
 * predecessor of b is in S. Exact for n ≤ MAX_COUNT (16! < 2⁵³); null beyond. 0 when there is a cycle.
 */
export function countLinearExtensions(r: Relation): number | null {
  const n = r.length;
  if (n > MAX_COUNT) return null;
  const pred = strictPredecessors(r);
  const full = (1 << n) - 1;
  const f = new Float64Array(full + 1);
  f[0] = 1;
  for (let s = 0; s <= full; s++) {
    if (f[s] === 0) continue;
    for (let b = 0; b < n; b++) if (!(s & (1 << b)) && (pred[b] & ~s) === 0) f[s | (1 << b)] += f[s];
  }
  return f[full];
}

// ---------------------------------------------------------------------------------------------
// Chains, antichains and Dilworth's theorem

/** A longest chain of a poset, listed from the bottom up (ties broken towards smaller elements). Empty for n = 0. */
export function longestChain(r: Relation): number[] {
  const n = r.length;
  if (n === 0) return [];
  const levels = hasseLevels(r);
  if (!levels) throw new RangeError('longestChain needs a partial order');
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => levels[a] - levels[b] || a - b);
  const len = new Array<number>(n).fill(1);
  const prev = new Array<number>(n).fill(-1);
  for (const b of order)
    for (const a of order) {
      if (a === b || !r[a][b]) continue;
      if (len[a] + 1 > len[b]) {
        len[b] = len[a] + 1;
        prev[b] = a;
      }
    }
  let top = 0;
  for (let b = 1; b < n; b++) if (len[b] > len[top]) top = b;
  const chain: number[] = [];
  for (let x = top; x !== -1; x = prev[x]) chain.push(x);
  return chain.reverse();
}

/** Is every pair in `xs` comparable (a chain), or no two distinct ones comparable (an antichain)? */
export const isChain = (r: Relation, xs: readonly number[]): boolean => xs.every((a) => xs.every((b) => r[a][b] || r[b][a]));
export const isAntichain = (r: Relation, xs: readonly number[]): boolean => xs.every((a) => xs.every((b) => a === b || (!r[a][b] && !r[b][a])));

/**
 * Dilworth's theorem, computed: a maximum antichain and a cover of the poset by the same number of
 * chains. Each element x is split into a left copy and a right copy, with an edge xL → yR whenever
 * x < y; a maximum matching (Kuhn's augmenting paths, smallest first) joins the elements into
 * chains, n − |M| of them, and König's theorem turns the matching into a minimum vertex cover whose
 * untouched elements form an antichain of the same size.
 */
export function dilworth(r: Relation): { antichain: number[]; chains: number[][] } {
  const n = r.length;
  const less = (a: number, b: number) => a !== b && r[a][b];
  const matchR = new Array<number>(n).fill(-1); // right copy y is matched to left copy matchR[y]
  const matchL = new Array<number>(n).fill(-1);
  const augment = (x: number, seen: boolean[]): boolean => {
    for (let y = 0; y < n; y++) {
      if (!less(x, y) || seen[y]) continue;
      seen[y] = true;
      if (matchR[y] === -1 || augment(matchR[y], seen)) {
        matchR[y] = x;
        matchL[x] = y;
        return true;
      }
    }
    return false;
  };
  for (let x = 0; x < n; x++) augment(x, new Array<boolean>(n).fill(false));

  // Chains: follow x → matchL[x] from every element that is nobody's successor.
  const chains: number[][] = [];
  for (let x = 0; x < n; x++) {
    if (matchR[x] !== -1) continue;
    const chain: number[] = [];
    for (let y = x; y !== -1; y = matchL[y]) chain.push(y);
    chains.push(chain);
  }

  // König: Z = vertices reachable from unmatched left vertices by alternating paths.
  const zL = new Array<boolean>(n).fill(false);
  const zR = new Array<boolean>(n).fill(false);
  const queue: number[] = [];
  for (let x = 0; x < n; x++)
    if (matchL[x] === -1) {
      zL[x] = true;
      queue.push(x);
    }
  while (queue.length) {
    const x = queue.shift()!;
    for (let y = 0; y < n; y++) {
      if (!less(x, y) || zR[y] || matchL[x] === y) continue;
      zR[y] = true;
      const back = matchR[y];
      if (back !== -1 && !zL[back]) {
        zL[back] = true;
        queue.push(back);
      }
    }
  }
  // Minimum vertex cover = (L ∖ Z) ∪ (R ∩ Z); the elements with neither copy in it are an antichain.
  const antichain: number[] = [];
  for (let x = 0; x < n; x++) if (zL[x] && !zR[x]) antichain.push(x);
  return { antichain, chains };
}

// ---------------------------------------------------------------------------------------------
// Meets and joins

/**
 * The join (least upper bound) of a and b, or with kind 'meet' the meet (greatest lower bound).
 * `value` is null when there is none; then `candidates` lists the minimal upper bounds (maximal lower
 * bounds), which is empty when a and b have no upper (lower) bound at all.
 */
export function bound(r: Relation, a: number, b: number, kind: 'join' | 'meet'): { value: number | null; candidates: number[] } {
  const n = r.length;
  const up = kind === 'join';
  const above = (x: number, y: number) => (up ? r[x][y] : r[y][x]); // "y is on the far side of x"
  const bounds: number[] = [];
  for (let c = 0; c < n; c++) if (above(a, c) && above(b, c)) bounds.push(c);
  // Minimal (for joins) bounds: no other bound strictly nearer.
  const candidates = bounds.filter((c) => !bounds.some((d) => d !== c && above(d, c)));
  const value = candidates.length === 1 && bounds.every((d) => above(candidates[0], d)) ? candidates[0] : null;
  return { value, candidates };
}

// ---------------------------------------------------------------------------------------------
// Drawing the Hasse diagram

export interface HasseLayout {
  /** Level of each element: the length of the longest chain below it. */
  level: number[];
  /** The elements on each level, left to right. */
  rows: number[][];
  /** Horizontal position of each element in (0, 1); each row is spread evenly and centred. */
  x: number[];
  /** The covering pairs [a, b] (a ⋖ b), the edges of the diagram. */
  edges: [number, number][];
}

const segmentsCross = (p1: [number, number], p2: [number, number], q1: [number, number], q2: [number, number]): boolean => {
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  const eps = 1e-12;
  return ((d1 > eps && d2 < -eps) || (d1 < -eps && d2 > eps)) && ((d3 > eps && d4 < -eps) || (d3 < -eps && d4 > eps));
};

/** The number of pairs of edges that cross in a drawing (edges sharing an endpoint are not counted). */
export function edgeCrossings(level: readonly number[], x: readonly number[], edges: readonly (readonly [number, number])[]): number {
  let count = 0;
  for (let i = 0; i < edges.length; i++)
    for (let j = i + 1; j < edges.length; j++) {
      const [a, b] = edges[i];
      const [c, d] = edges[j];
      if (a === c || a === d || b === c || b === d) continue;
      if (segmentsCross([x[a], level[a]], [x[b], level[b]], [x[c], level[c]], [x[d], level[d]])) count++;
    }
  return count;
}

const spread = (rows: readonly number[][], n: number): number[] => {
  const x = new Array<number>(n).fill(0.5);
  for (const row of rows) row.forEach((e, i) => (x[e] = (i + 0.5) / row.length));
  return x;
};

/**
 * A Hasse layout: elements on levels by `hasseLevels`, each level ordered to reduce crossings by
 * alternating barycentre sweeps (upwards using the neighbours below, downwards using those above),
 * keeping the arrangement with the fewest crossings seen. Deterministic: ties keep the previous order.
 * Null if r is not a partial order.
 */
export function hasseLayout(r: Relation, sweeps = 6): HasseLayout | null {
  const n = r.length;
  const level = hasseLevels(r);
  const edges = hasseEdges(r);
  if (!level || !edges) return null;
  const height = n === 0 ? 0 : Math.max(...level) + 1;
  const rows: number[][] = Array.from({ length: height }, () => []);
  for (let e = 0; e < n; e++) rows[level[e]].push(e);
  const below: number[][] = Array.from({ length: n }, () => []);
  const above: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    below[b].push(a);
    above[a].push(b);
  }
  let x = spread(rows, n);
  let best = { rows: rows.map((row) => row.slice()), crossings: edgeCrossings(level, x, edges) };
  const reorder = (k: number, nbrs: number[][]) => {
    const keyed = rows[k].map((e, i) => {
      const ns = nbrs[e];
      const bary = ns.length ? ns.reduce((s, m) => s + x[m], 0) / ns.length : x[e];
      return { e, bary, i };
    });
    keyed.sort((p, q) => p.bary - q.bary || p.i - q.i);
    rows[k] = keyed.map((o) => o.e);
    x = spread(rows, n);
  };
  for (let s = 0; s < sweeps && best.crossings > 0; s++) {
    if (s % 2 === 0) for (let k = 1; k < height; k++) reorder(k, below);
    else for (let k = height - 2; k >= 0; k--) reorder(k, above);
    const c = edgeCrossings(level, x, edges);
    if (c < best.crossings) best = { rows: rows.map((row) => row.slice()), crossings: c };
  }
  return { level, rows: best.rows, x: spread(best.rows, n), edges };
}
