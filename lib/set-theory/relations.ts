/**
 * Relations on finite sets, for the Set Theory demos.
 *
 * A relation R from A = {0, …, n − 1} to B = {0, …, m − 1} is a subset of the Cartesian product
 * A × B, stored as a boolean grid: `r[a][b]` is true when a R b. A relation on one set is the case
 * A = B. This file checks the properties the demos toggle (reflexive, symmetric, antisymmetric,
 * transitive), builds closures, turns equivalence relations into partitions and back, and draws the
 * covering relation of a partial order (its Hasse diagram) and a topological order.
 */

export type Relation = readonly (readonly boolean[])[];

/** The empty relation from an n-set to an m-set. */
export function emptyRelation(n: number, m = n): boolean[][] {
  return Array.from({ length: n }, () => new Array<boolean>(m).fill(false));
}

/** A relation from a list of pairs [a, b]. */
export function fromPairs(n: number, m: number, pairs: readonly (readonly [number, number])[]): boolean[][] {
  const r = emptyRelation(n, m);
  for (const [a, b] of pairs) {
    if (a < 0 || a >= n || b < 0 || b >= m) throw new RangeError(`pair (${a}, ${b}) is outside the product`);
    r[a][b] = true;
  }
  return r;
}

/** The relation { (a, b) : test(a, b) } on {0, …, n − 1} (or into {0, …, m − 1}). */
export function relationFrom(n: number, test: (a: number, b: number) => boolean, m = n): boolean[][] {
  return Array.from({ length: n }, (_, a) => Array.from({ length: m }, (_, b) => test(a, b)));
}

const square = (r: Relation): boolean => r.every((row) => row.length === r.length);

export interface PropertyCheck {
  holds: boolean;
  /** A pair or triple that breaks the property, or null when it holds. */
  witness: number[] | null;
}

export function reflexive(r: Relation): PropertyCheck {
  if (!square(r)) return { holds: false, witness: null };
  for (let a = 0; a < r.length; a++) if (!r[a][a]) return { holds: false, witness: [a] };
  return { holds: true, witness: null };
}

export function symmetric(r: Relation): PropertyCheck {
  if (!square(r)) return { holds: false, witness: null };
  for (let a = 0; a < r.length; a++) for (let b = 0; b < r.length; b++) if (r[a][b] && !r[b][a]) return { holds: false, witness: [a, b] };
  return { holds: true, witness: null };
}

export function antisymmetric(r: Relation): PropertyCheck {
  if (!square(r)) return { holds: false, witness: null };
  for (let a = 0; a < r.length; a++) for (let b = a + 1; b < r.length; b++) if (r[a][b] && r[b][a]) return { holds: false, witness: [a, b] };
  return { holds: true, witness: null };
}

/** Transitive: a R b and b R c imply a R c. The witness is a triple [a, b, c] with a R b, b R c, not a R c. */
export function transitive(r: Relation): PropertyCheck {
  if (!square(r)) return { holds: false, witness: null };
  const n = r.length;
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      if (!r[a][b]) continue;
      for (let c = 0; c < n; c++) if (r[b][c] && !r[a][c]) return { holds: false, witness: [a, b, c] };
    }
  return { holds: true, witness: null };
}

export const isEquivalence = (r: Relation): boolean => reflexive(r).holds && symmetric(r).holds && transitive(r).holds;
export const isPartialOrder = (r: Relation): boolean => reflexive(r).holds && antisymmetric(r).holds && transitive(r).holds;

/** Total (connex): every two elements are comparable. */
export function isTotal(r: Relation): boolean {
  if (!square(r)) return false;
  for (let a = 0; a < r.length; a++) for (let b = 0; b < r.length; b++) if (!r[a][b] && !r[b][a]) return false;
  return true;
}

/** The relation is the graph of a function: each a relates to exactly one b. */
export function isFunctionGraph(r: Relation): boolean {
  return r.every((row) => row.filter(Boolean).length === 1);
}

/** The function a relation is the graph of, or null. */
export function asFunction(r: Relation): number[] | null {
  if (!isFunctionGraph(r)) return null;
  return r.map((row) => row.indexOf(true));
}

export const reflexiveClosure = (r: Relation): boolean[][] => r.map((row, a) => row.map((x, b) => x || a === b));
export const symmetricClosure = (r: Relation): boolean[][] => r.map((row, a) => row.map((x, b) => x || r[b][a]));

/** Transitive closure by Warshall's algorithm. */
export function transitiveClosure(r: Relation): boolean[][] {
  const n = r.length;
  const t = r.map((row) => row.slice());
  for (let k = 0; k < n; k++) for (let a = 0; a < n; a++) if (t[a][k]) for (let b = 0; b < n; b++) if (t[k][b]) t[a][b] = true;
  return t;
}

/** The smallest equivalence relation containing r. */
export const equivalenceClosure = (r: Relation): boolean[][] => transitiveClosure(symmetricClosure(reflexiveClosure(r)));

/** The classes of an equivalence relation, each sorted, ordered by smallest member; null if r is not one. */
export function equivalenceClasses(r: Relation): number[][] | null {
  if (!isEquivalence(r)) return null;
  const n = r.length;
  const done = new Array<boolean>(n).fill(false);
  const out: number[][] = [];
  for (let a = 0; a < n; a++) {
    if (done[a]) continue;
    const cls: number[] = [];
    for (let b = 0; b < n; b++)
      if (r[a][b]) {
        cls.push(b);
        done[b] = true;
      }
    out.push(cls);
  }
  return out;
}

/** The equivalence relation whose classes are the given blocks (which must partition {0, …, n − 1}). */
export function relationFromPartition(n: number, blocks: readonly (readonly number[])[]): boolean[][] {
  const label = new Array<number>(n).fill(-1);
  blocks.forEach((blk, i) =>
    blk.forEach((x) => {
      if (x < 0 || x >= n || label[x] !== -1) throw new RangeError('blocks must partition the set');
      label[x] = i;
    }),
  );
  if (label.some((l) => l === -1)) throw new RangeError('blocks must cover the set');
  return relationFrom(n, (a, b) => label[a] === label[b]);
}

/**
 * Every partition of {0, …, n − 1} as restricted growth strings: p[i] is the block of i, p[0] = 0
 * and p[i] ≤ 1 + max(p[0…i−1]). There are Bell(n) of them. Limited to n ≤ 10 (115 975).
 */
export function allPartitions(n: number): number[][] {
  if (n > 10) throw new RangeError('allPartitions is limited to n ≤ 10');
  if (n === 0) return [[]];
  const out: number[][] = [];
  const p = new Array<number>(n).fill(0);
  const rec = (i: number, max: number): void => {
    if (i === n) {
      out.push(p.slice());
      return;
    }
    for (let b = 0; b <= max + 1; b++) {
      p[i] = b;
      rec(i + 1, Math.max(max, b));
    }
  };
  rec(1, 0);
  return out;
}

/** Blocks from a restricted growth string. */
export function blocksOf(p: readonly number[]): number[][] {
  const out: number[][] = [];
  p.forEach((b, i) => {
    (out[b] ??= []).push(i);
  });
  return out;
}

/**
 * The covering relation of a partial order (a ⋖ b when a < b with nothing strictly between): the edges
 * of its Hasse diagram, as pairs [a, b]. Null if r is not a partial order.
 */
export function hasseEdges(r: Relation): [number, number][] | null {
  if (!isPartialOrder(r)) return null;
  const n = r.length;
  const out: [number, number][] = [];
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      if (a === b || !r[a][b]) continue;
      let covered = true;
      for (let c = 0; c < n && covered; c++) if (c !== a && c !== b && r[a][c] && r[c][b]) covered = false;
      if (covered) out.push([a, b]);
    }
  return out;
}

/** Hasse levels: level of a is the length of the longest chain below it (minimal elements are level 0). */
export function hasseLevels(r: Relation): number[] | null {
  const edges = hasseEdges(r);
  if (!edges) return null;
  const order = topologicalOrder(r);
  if (!order) return null;
  const level = new Array<number>(r.length).fill(0);
  for (const b of order) for (const [a, c] of edges) if (c === b) level[b] = Math.max(level[b], level[a] + 1);
  return level;
}

/** Minimal and maximal elements of a partial order, and the least and greatest (null if none). */
export function extremes(r: Relation): { minimal: number[]; maximal: number[]; least: number | null; greatest: number | null } | null {
  if (!isPartialOrder(r)) return null;
  const n = r.length;
  const minimal: number[] = [];
  const maximal: number[] = [];
  let least: number | null = null;
  let greatest: number | null = null;
  for (let a = 0; a < n; a++) {
    let isMin = true;
    let isMax = true;
    let below = true;
    let above = true;
    for (let b = 0; b < n; b++) {
      if (b === a) continue;
      if (r[b][a]) isMin = false;
      if (r[a][b]) isMax = false;
      if (!r[a][b]) below = false;
      if (!r[b][a]) above = false;
    }
    if (isMin) minimal.push(a);
    if (isMax) maximal.push(a);
    if (below) least = a;
    if (above) greatest = a;
  }
  return { minimal, maximal, least, greatest };
}

/**
 * A topological order (a linear extension) of a relation with no cycles apart from loops: every a
 * with a R b comes before b. Kahn's algorithm, always taking the smallest available element, so the
 * answer is deterministic. Null if there is a cycle of length ≥ 2.
 */
export function topologicalOrder(r: Relation): number[] | null {
  const n = r.length;
  const indeg = new Array<number>(n).fill(0);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && r[a][b]) indeg[b]++;
  const out: number[] = [];
  const used = new Array<boolean>(n).fill(false);
  for (let step = 0; step < n; step++) {
    let pick = -1;
    for (let a = 0; a < n; a++)
      if (!used[a] && indeg[a] === 0) {
        pick = a;
        break;
      }
    if (pick < 0) return null;
    used[pick] = true;
    out.push(pick);
    for (let b = 0; b < n; b++) if (b !== pick && r[pick][b]) indeg[b]--;
  }
  return out;
}

/** Divisibility on a list of positive integers: a | b. */
export function divisibility(values: readonly number[]): boolean[][] {
  return relationFrom(values.length, (i, j) => values[j] % values[i] === 0);
}

/** Inclusion on a list of subsets given as bitmasks: A ⊆ B. */
export function inclusion(masks: readonly number[]): boolean[][] {
  return relationFrom(masks.length, (i, j) => (masks[i] & ~masks[j]) === 0);
}
