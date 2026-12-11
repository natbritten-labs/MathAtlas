/**
 * Topologies on a finite set X = {0, …, n − 1}, n ≤ 4.
 *
 * A subset of X is a bitmask (bit i set when point i is in it). A family of subsets is a bitmask
 * over the 2ⁿ subsets: bit m is set when subset m belongs to the family. For n ≤ 4 that is at most
 * 16 bits, so every family of subsets of a four-point set is a number below 65 536.
 *
 * On a finite set the axioms reduce to: ∅ and X are open, and the union and intersection of any two
 * open sets are open (arbitrary unions of finitely many sets follow by induction).
 *
 * Known counts recomputed by the tests:
 *  - topologies on n labelled points, n = 0…4: 1, 1, 4, 29, 355 (OEIS A000798);
 *  - up to homeomorphism (relabelling the points): 1, 1, 3, 9, 33 (OEIS A001930);
 *  - T₀ topologies on n labelled points: 1, 1, 3, 19, 219, the labelled partial orders (OEIS A001035).
 */

const MAX_POINTS = 4;
export const POINT_NAMES = ['a', 'b', 'c', 'd'];

export type Subset = number;
export type Family = number;

export const full = (n: number): Subset => (1 << n) - 1;
export const has = (family: Family, set: Subset) => ((family >> set) & 1) === 1;
const withSet = (family: Family, set: Subset): Family => family | (1 << set);
export const toggleSet = (family: Family, set: Subset): Family => family ^ (1 << set);

export function setsOf(family: Family, n: number): Subset[] {
  const out: Subset[] = [];
  for (let m = 0; m < 1 << n; m++) if (has(family, m)) out.push(m);
  return out;
}

export function familyOf(sets: Subset[]): Family {
  return sets.reduce((f, s) => withSet(f, s), 0);
}

export const popcount = (x: number) => {
  let c = 0;
  for (let y = x; y; y &= y - 1) c++;
  return c;
};

/** All subsets of n points, smallest first. */
export function subsetsBySize(n: number): Subset[] {
  return Array.from({ length: 1 << n }, (_, m) => m).sort((a, b) => popcount(a) - popcount(b) || a - b);
}

/** "{a, c}" for a subset. */
export function setName(set: Subset, n: number): string {
  if (set === 0) return '∅';
  const names: string[] = [];
  for (let i = 0; i < n; i++) if (set & (1 << i)) names.push(POINT_NAMES[i]);
  return `{${names.join(', ')}}`;
}

export type Failure =
  | { kind: 'empty' }
  | { kind: 'whole' }
  | { kind: 'union'; a: Subset; b: Subset; result: Subset }
  | { kind: 'intersection'; a: Subset; b: Subset; result: Subset };

/** The first axiom the family breaks, with a witness, or null if it is a topology. */
export function firstFailure(family: Family, n: number): Failure | null {
  if (!has(family, 0)) return { kind: 'empty' };
  if (!has(family, full(n))) return { kind: 'whole' };
  const sets = setsOf(family, n);
  for (const a of sets)
    for (const b of sets) {
      if (b <= a) continue;
      if (!has(family, a | b)) return { kind: 'union', a, b, result: a | b };
      if (!has(family, a & b)) return { kind: 'intersection', a, b, result: a & b };
    }
  return null;
}

export const isTopology = (family: Family, n: number) => firstFailure(family, n) === null;

/** The smallest topology containing the family: add ∅, X, then unions and intersections until stable. */
export function closeUp(family: Family, n: number): Family {
  let f = withSet(withSet(family, 0), full(n));
  for (;;) {
    let next = f;
    const sets = setsOf(f, n);
    for (const a of sets) for (const b of sets) next = withSet(withSet(next, a | b), a & b);
    if (next === f) return f;
    f = next;
  }
}

const cache = new Map<number, Family[]>();

/** Every topology on n labelled points, n ≤ 4, in increasing order of family bitmask. */
export function allTopologies(n: number): Family[] {
  if (n < 0 || n > MAX_POINTS) throw new Error(`n must be between 0 and ${MAX_POINTS}`);
  const hit = cache.get(n);
  if (hit) return hit;
  const out: Family[] = [];
  const total = 1 << n;
  // ∅ and X are always in; choose freely among the other 2ⁿ − 2 subsets.
  const free: Subset[] = [];
  for (let m = 1; m < total - 1; m++) free.push(m);
  const base = withSet(withSet(0, 0), full(n));
  for (let choice = 0; choice < 1 << free.length; choice++) {
    let f = base;
    for (let k = 0; k < free.length; k++) if (choice & (1 << k)) f = withSet(f, free[k]);
    if (isTopology(f, n)) out.push(f);
  }
  out.sort((a, b) => a - b);
  cache.set(n, out);
  return out;
}

function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  for (const p of permutations(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}

const mapSet = (set: Subset, perm: number[]) => {
  let out = 0;
  for (let i = 0; i < perm.length; i++) if (set & (1 << i)) out |= 1 << perm[i];
  return out;
};

/** The family after relabelling point i as perm[i]. */
function relabel(family: Family, perm: number[], n: number): Family {
  return setsOf(family, n).reduce((f, s) => withSet(f, mapSet(s, perm)), 0);
}

/** The least relabelling of a family: equal for two topologies exactly when they are homeomorphic. */
export function canonical(family: Family, n: number): Family {
  let best = family;
  for (const p of permutations(n)) best = Math.min(best, relabel(family, p, n));
  return best;
}

export interface TopologyClass {
  /** The canonical representative. */
  representative: Family;
  /** How many labelled topologies are homeomorphic to it. */
  labelledCount: number;
}

const classCache = new Map<number, TopologyClass[]>();

/** The topologies on n points up to homeomorphism, ordered by number of open sets, then bitmask. */
export function topologyClasses(n: number): TopologyClass[] {
  const hit = classCache.get(n);
  if (hit) return hit;
  const groups = new Map<Family, number>();
  for (const f of allTopologies(n)) {
    const c = canonical(f, n);
    groups.set(c, (groups.get(c) ?? 0) + 1);
  }
  const out = [...groups].map(([representative, labelledCount]) => ({ representative, labelledCount }));
  out.sort((a, b) => popcount(a.representative) - popcount(b.representative) || a.representative - b.representative);
  classCache.set(n, out);
  return out;
}

/** Interior of A: the union of the open sets inside A. */
export function interior(family: Family, n: number, a: Subset): Subset {
  return setsOf(family, n).reduce((acc, u) => ((u & ~a) === 0 ? acc | u : acc), 0);
}

/** Closure of A: the complement of the interior of the complement. */
export function closure(family: Family, n: number, a: Subset): Subset {
  return full(n) & ~interior(family, n, full(n) & ~a);
}

export function boundary(family: Family, n: number, a: Subset): Subset {
  return closure(family, n, a) & ~interior(family, n, a);
}

/** The smallest open set containing point x (the intersection of all open sets containing it). */
export function minimalNeighbourhood(family: Family, n: number, x: number): Subset {
  return setsOf(family, n).reduce((acc, u) => (u & (1 << x) ? acc & u : acc), full(n));
}

/** T₀: any two points are told apart by some open set containing one and not the other. */
export function isT0(family: Family, n: number): boolean {
  for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) if (minimalNeighbourhood(family, n, x) & (1 << y) && minimalNeighbourhood(family, n, y) & (1 << x)) return false;
  return true;
}

/** T₁: each point has an open set missing any other given point (on a finite set: discrete). */
export function isT1(family: Family, n: number): boolean {
  for (let x = 0; x < n; x++) if (minimalNeighbourhood(family, n, x) !== 1 << x) return false;
  return true;
}

/** Hausdorff: any two points have disjoint open neighbourhoods. */
export function isHausdorff(family: Family, n: number): boolean {
  for (let x = 0; x < n; x++)
    for (let y = x + 1; y < n; y++) if (minimalNeighbourhood(family, n, x) & minimalNeighbourhood(family, n, y)) return false;
  return true;
}

export function isConnected(family: Family, n: number): boolean {
  if (n === 0) return true;
  // A clopen set other than ∅ and X disconnects the space.
  for (const u of setsOf(family, n)) if (u !== 0 && u !== full(n) && has(family, full(n) & ~u)) return false;
  return true;
}

/**
 * The specialisation order: x ≤ y when x lies in the closure of {y}, equivalently when every open
 * set containing x contains y. Returned as the covering pairs [x, y] of its Hasse diagram (with
 * points that cannot be told apart collapsed into one class, listed by their least member).
 */
export function specialisationCovers(family: Family, n: number): [number, number][] {
  const leq = (x: number, y: number) => (minimalNeighbourhood(family, n, x) & (1 << y)) !== 0;
  const reps: number[] = [];
  for (let x = 0; x < n; x++) if (!reps.some((r) => leq(r, x) && leq(x, r))) reps.push(x);
  const lt = (x: number, y: number) => leq(x, y) && !leq(y, x);
  const out: [number, number][] = [];
  for (const x of reps) for (const y of reps) if (lt(x, y) && !reps.some((z) => lt(x, z) && lt(z, y))) out.push([x, y]);
  return out;
}

/** The points identified with x (in the closure of each other's singletons), including x. */
export function indistinguishable(family: Family, n: number, x: number): Subset {
  let out = 0;
  for (let y = 0; y < n; y++) if (minimalNeighbourhood(family, n, x) & (1 << y) && minimalNeighbourhood(family, n, y) & (1 << x)) out |= 1 << y;
  return out;
}

/** A continuous map check: f maps point i of X to f[i] in Y; every open V of Y must have open preimage. */
export function preimage(f: number[], v: Subset): Subset {
  return f.reduce((acc, image, i) => (v & (1 << image) ? acc | (1 << i) : acc), 0);
}

/** The first open set of Y whose preimage is not open in X, or null if f is continuous. */
export function firstDiscontinuity(f: number[], fx: Family, fy: Family, ny: number): Subset | null {
  for (const v of setsOf(fy, ny)) if (!has(fx, preimage(f, v))) return v;
  return null;
}

const isContinuous = (f: number[], fx: Family, fy: Family, ny: number) => firstDiscontinuity(f, fx, fy, ny) === null;

/** Count the continuous maps X → Y among all |Y|^|X| maps. */
export function countContinuous(fx: Family, nx: number, fy: Family, ny: number): { continuous: number; total: number } {
  const total = ny ** nx;
  let continuous = 0;
  const f = new Array(nx).fill(0);
  for (let code = 0; code < total; code++) {
    let c = code;
    for (let i = 0; i < nx; i++) {
      f[i] = c % ny;
      c = Math.floor(c / ny);
    }
    if (isContinuous(f, fx, fy, ny)) continuous++;
  }
  return { continuous, total };
}

/** Is f a homeomorphism: a bijection, continuous, with continuous inverse? */
export function isHomeomorphism(f: number[], fx: Family, nx: number, fy: Family, ny: number): boolean {
  if (nx !== ny || new Set(f).size !== nx) return false;
  if (!isContinuous(f, fx, fy, ny)) return false;
  const inv = new Array(nx);
  f.forEach((y, x) => (inv[y] = x));
  return isContinuous(inv, fy, fx, nx);
}

/** Named topologies used as presets. */
export function discrete(n: number): Family {
  let f = 0;
  for (let m = 0; m < 1 << n; m++) f = withSet(f, m);
  return f;
}
export const indiscrete = (n: number): Family => withSet(withSet(0, 0), full(n));
/** The nested (right-order) topology: ∅, {a}, {a, b}, …, X. */
export function nested(n: number): Family {
  let f = withSet(0, 0);
  for (let k = 1; k <= n; k++) f = withSet(f, (1 << k) - 1);
  return f;
}
