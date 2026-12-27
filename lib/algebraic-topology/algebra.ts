import { formatAbelian, type AbelianGroup } from '@/lib/poincare/groups';

/**
 * Exact integer linear algebra for homology.
 *
 * Conventions, the same in the whole module: a chain complex has groups C₀, C₁, …, and `d[k]` holds the
 * boundary map from C_k to C_{k−1} as sparse columns, one for each k-cell. The boundary of an ordered simplex
 * is the alternating sum of its faces, starting with + for the face without the first corner.
 */
export type Column = Map<number, number>;
export interface ChainComplex {
  /** The number of cells in each dimension. */
  sizes: number[];
  /** d[k] has one column for each k-cell. d[0] is empty. */
  d: Column[][];
}
export type { AbelianGroup };
export const groupName = (g: AbelianGroup): string => formatAbelian(g);

const safe = (v: number): number => {
  if (!Number.isSafeInteger(v)) throw new RangeError('This matrix grew too large for exact arithmetic');
  return v;
};
/** Adds k times column b to column a, in place. */
export function addTo(a: Column, b: Column, k: number): void {
  for (const [r, v] of b) {
    const s = safe((a.get(r) ?? 0) + k * v);
    if (s) a.set(r, s);
    else a.delete(r);
  }
}

export interface Smith {
  /** The diagonal: positive numbers, each dividing the next. */
  diagonal: number[];
  /** left · M · right is the diagonal matrix. Both are invertible over the integers. */
  left: number[][];
  right: number[][];
}
const unitMatrix = (n: number): number[][] => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

/** The Smith normal form of a small dense integer matrix, with the changes of basis on both sides. */
export function smith(m: readonly (readonly number[])[], columns = m[0]?.length ?? 0): Smith {
  const a = m.map((r) => r.slice());
  const rows = a.length;
  const left = unitMatrix(rows);
  const right = unitMatrix(columns);
  const addRow = (to: number, from: number, k: number) => {
    for (let j = 0; j < columns; j++) a[to][j] = safe(a[to][j] + k * a[from][j]);
    for (let j = 0; j < rows; j++) left[to][j] = safe(left[to][j] + k * left[from][j]);
  };
  const addCol = (to: number, from: number, k: number) => {
    for (const r of a) r[to] = safe(r[to] + k * r[from]);
    for (const r of right) r[to] = safe(r[to] + k * r[from]);
  };
  const diagonal: number[] = [];
  for (let t = 0; t < rows && t < columns; t++) {
    for (;;) {
      let [best, pi, pj] = [Infinity, -1, -1];
      for (let i = t; i < rows; i++) for (let j = t; j < columns; j++) {
        const v = Math.abs(a[i][j]);
        if (v && v < best) [best, pi, pj] = [v, i, j];
      }
      if (pi < 0) return { diagonal, left, right };
      [a[t], a[pi]] = [a[pi], a[t]];
      [left[t], left[pi]] = [left[pi], left[t]];
      for (const r of [...a, ...right]) [r[t], r[pj]] = [r[pj], r[t]];
      let clean = true;
      for (let i = t + 1; i < rows; i++) if (a[i][t]) {
        addRow(i, t, -Math.round(a[i][t] / a[t][t]));
        if (a[i][t]) clean = false;
      }
      for (let j = t + 1; j < columns; j++) if (a[t][j]) {
        addCol(j, t, -Math.round(a[t][j] / a[t][t]));
        if (a[t][j]) clean = false;
      }
      if (!clean) continue;
      // The corner has to divide everything that is left; if it does not, mix in a row where it fails.
      const bad = a.findIndex((r, i) => i > t && r.some((v, j) => j > t && v % a[t][t] !== 0));
      if (bad < 0) break;
      addRow(t, bad, 1);
    }
    if (a[t][t] < 0) {
      for (let j = 0; j < columns; j++) a[t][j] = 0 - a[t][j];
      for (let j = 0; j < rows; j++) left[t][j] = 0 - left[t][j];
    }
    diagonal.push(a[t][t]);
  }
  return { diagonal, left, right };
}

/**
 * Clears a sparse matrix with pivots equal to 1 or −1, which loses nothing over the integers, until none is left.
 * `rowsOut` receives each removed row with what it equals in terms of the others, modulo the columns.
 */
function clearUnits(columns: readonly Column[], onPivot?: (row: number, rest: Column) => void): { rank: number; rest: Column[] } {
  const cols = columns.map((c) => new Map(c));
  const inRow = new Map<number, Set<number>>();
  cols.forEach((c, j) => c.forEach((_, r) => {
    let s = inRow.get(r);
    if (!s) inRow.set(r, (s = new Set()));
    s.add(j);
  }));
  const alive = new Set(cols.map((_, j) => j).filter((j) => cols[j].size > 0));
  let rank = 0;
  for (let again = true; again; ) {
    again = false;
    for (const j of [...alive].sort((x, y) => cols[x].size - cols[y].size)) {
      const c = cols[j];
      if (!alive.has(j)) continue;
      let [pivot, few] = [-1, Infinity];
      for (const [r, v] of c) {
        const n = inRow.get(r)!.size;
        if ((v === 1 || v === -1) && n < few) [pivot, few] = [r, n];
      }
      if (pivot < 0) continue;
      const p = c.get(pivot)!;
      for (const k of [...inRow.get(pivot)!]) {
        if (k === j) continue;
        const f = -cols[k].get(pivot)! * p;
        for (const [r, v] of c) {
          const s = safe((cols[k].get(r) ?? 0) + f * v);
          if (s) {
            cols[k].set(r, s);
            inRow.get(r)!.add(k);
          } else {
            cols[k].delete(r);
            inRow.get(r)!.delete(k);
          }
        }
        if (!cols[k].size) alive.delete(k);
      }
      if (onPivot) {
        const rest: Column = new Map();
        for (const [r, v] of c) if (r !== pivot) rest.set(r, -v * p);
        onPivot(pivot, rest);
      }
      for (const r of c.keys()) inRow.get(r)!.delete(j);
      alive.delete(j);
      rank++;
      again = true;
    }
  }
  return { rank, rest: [...alive].map((j) => cols[j]) };
}
/** Rank over the rationals, and the invariant factors larger than 1. */
export function invariants(columns: readonly Column[]): { rank: number; torsion: number[] } {
  const { rank, rest } = clearUnits(columns);
  const rows = [...new Set(rest.flatMap((c) => [...c.keys()]))];
  if (!rows.length) return { rank, torsion: [] };
  const { diagonal } = smith(rows.map((r) => rest.map((c) => c.get(r) ?? 0)));
  return { rank: rank + diagonal.length, torsion: diagonal.filter((v) => v > 1) };
}
/** Rank modulo a prime. */
export function rankModulo(columns: readonly Column[], p: number): number {
  const inverse = (v: number) => {
    let r = 1;
    for (let i = 0; i < p - 2; i++) r = (r * v) % p;
    return r;
  };
  const byLow = new Map<number, Column>();
  let rank = 0;
  for (const c of columns) {
    const v: Column = new Map();
    for (const [r, x] of c) if (((x % p) + p) % p) v.set(r, ((x % p) + p) % p);
    while (v.size) {
      const low = Math.max(...v.keys());
      const old = byLow.get(low);
      if (!old) {
        byLow.set(low, v);
        rank++;
        break;
      }
      const f = (p - (v.get(low)! * inverse(old.get(low)!)) % p) % p;
      for (const [r, x] of old) {
        const s = ((v.get(r) ?? 0) + f * x) % p;
        if (s) v.set(r, s);
        else v.delete(r);
      }
    }
  }
  return rank;
}

/** The integer homology groups of a chain complex, one for each dimension. */
export function homology(c: ChainComplex): AbelianGroup[] {
  const maps = c.sizes.map((_, k) => (k > 0 && c.d[k]?.length ? invariants(c.d[k]) : { rank: 0, torsion: [] }));
  return c.sizes.map((n, k) => ({ rank: n - maps[k].rank - (maps[k + 1]?.rank ?? 0), torsion: maps[k + 1]?.torsion ?? [] }));
}
/** Betti numbers with coefficients in the field of p elements, straight from ranks. */
export function bettiModulo(c: ChainComplex, p: number): number[] {
  const ranks = c.sizes.map((_, k) => (k > 0 && c.d[k]?.length ? rankModulo(c.d[k], p) : 0));
  return c.sizes.map((n, k) => n - ranks[k] - (ranks[k + 1] ?? 0));
}
export const eulerOf = (sizes: readonly number[]): number => sizes.reduce((s, n, k) => s + (k % 2 ? -n : n), 0);
/** The square of the boundary map, which has to vanish. */
export function boundarySquaredIsZero(c: ChainComplex): boolean {
  for (let k = 2; k < c.sizes.length; k++) for (const col of c.d[k] ?? []) {
    const sum: Column = new Map();
    for (const [r, v] of col) addTo(sum, c.d[k - 1][r], v);
    if (sum.size) return false;
  }
  return true;
}
/** The boundary of a chain. */
export function boundary(c: ChainComplex, k: number, chain: Column): Column {
  const out: Column = new Map();
  for (const [cell, v] of chain) addTo(out, c.d[k][cell], v);
  return out;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** Puts cyclic summands of any orders into the standard form, each order dividing the next. */
export function standard(rank: number, orders: readonly number[]): AbelianGroup {
  const v = orders.filter((o) => o > 1);
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    const g = gcd(v[i], v[j]);
    [v[i], v[j]] = [g, (v[i] / g) * v[j]];
  }
  return { rank, torsion: v.filter((o) => o > 1) };
}
/** Homology with coefficients in ℤ/m, from the integer groups by the universal coefficient theorem. */
export function withCoefficients(groups: readonly AbelianGroup[], m: number): AbelianGroup[] {
  return groups.map((g, k) => standard(0, [
    ...new Array<number>(g.rank).fill(m),
    ...g.torsion.map((t) => gcd(t, m)),
    ...(groups[k - 1]?.torsion ?? []).map((t) => gcd(t, m)),
  ]));
}
/** Integer cohomology groups from the homology groups: free parts stay, torsion moves up by one. */
export const cohomologyFrom = (groups: readonly AbelianGroup[]): AbelianGroup[] => groups.map((g, k) => ({ rank: g.rank, torsion: groups[k - 1]?.torsion ?? [] }));
/** The dual complex: the same matrices, transposed. Entry k of the result is made from the cells of dimension top − k. */
export function dualComplex(c: ChainComplex): ChainComplex {
  const top = c.sizes.length - 1;
  const d: Column[][] = c.sizes.map(() => []);
  for (let k = 1; k <= top; k++) {
    // The transpose of d[k] goes from cells of dimension k − 1 to cells of dimension k.
    const cols: Column[] = Array.from({ length: c.sizes[k - 1] }, () => new Map());
    (c.d[k] ?? []).forEach((col, j) => col.forEach((v, r) => cols[r].set(j, v)));
    d[top - k + 1] = cols;
  }
  return { sizes: c.sizes.slice().reverse(), d };
}

/**
 * A finitely generated abelian group given by generators and relations, with the place of every generator in it.
 * `places[i]` lists first the coordinates in the free part, then those in the cyclic parts, each reduced.
 */
export interface Quotient extends AbelianGroup {
  places: number[][];
}
export function quotient(n: number, relations: readonly Column[]): Quotient {
  const gone: [number, Column][] = [];
  const { rest } = clearUnits(relations, (row, equals) => gone.push([row, equals]));
  const removed = new Set(gone.map(([r]) => r));
  const left = Array.from({ length: n }, (_, i) => i).filter((i) => !removed.has(i));
  const touched = left.filter((i) => rest.some((c) => c.has(i)));
  const free = left.filter((i) => !touched.includes(i));
  const s = smith(touched.map((r) => rest.map((c) => c.get(r) ?? 0)), rest.length);
  const cyclic = s.diagonal.map((v, i) => [v, i] as const).filter(([v]) => v > 1);
  const loose = touched.map((_, i) => i).slice(s.diagonal.length);
  const rank = free.length + loose.length;
  const torsion = cyclic.map(([v]) => v);
  const places: number[][] = new Array(n);
  const settle = (v: number[]) => v.map((x, i) => (i < rank ? x + 0 : (((x % torsion[i - rank]) + torsion[i - rank]) % torsion[i - rank])));
  free.forEach((i, at) => {
    places[i] = new Array<number>(rank + torsion.length).fill(0);
    places[i][at] = 1;
  });
  touched.forEach((i, col) => {
    places[i] = settle([...free.map(() => 0), ...loose.map((r) => s.left[r][col]), ...cyclic.map(([, r]) => s.left[r][col])]);
  });
  for (let k = gone.length - 1; k >= 0; k--) {
    const v = new Array<number>(rank + torsion.length).fill(0);
    for (const [r, x] of gone[k][1]) places[r].forEach((y, i) => (v[i] = safe(v[i] + x * y)));
    places[gone[k][0]] = settle(v);
  }
  return { rank, torsion, places };
}
/** Adds places of a quotient, with weights. */
export function combine(q: AbelianGroup, parts: Iterable<readonly [readonly number[], number]>): number[] {
  const v = new Array<number>(q.rank + q.torsion.length).fill(0);
  for (const [place, k] of parts) place.forEach((x, i) => (v[i] += k * x));
  return v.map((x, i) => (i < q.rank ? x + 0 : ((x % q.torsion[i - q.rank]) + q.torsion[i - q.rank]) % q.torsion[i - q.rank]));
}
/** The order of an element: 0 when no multiple of it vanishes. */
export function orderOf(q: AbelianGroup, v: readonly number[]): number {
  if (v.slice(0, q.rank).some((x) => x !== 0)) return 0;
  return q.torsion.reduce((o, t, i) => {
    const own = t / gcd(t, v[q.rank + i]);
    return (o / gcd(o, own)) * own;
  }, 1);
}

/** The first homology group with a place for every edge; edges of the spanning forest sit at zero. */
export type LoopClasses = Quotient;
export function loopClasses(c: ChainComplex): LoopClasses {
  const parent = Array.from({ length: c.sizes[0] }, (_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const inTree: Column[] = [];
  (c.d[1] ?? []).forEach((col, e) => {
    const ends = [...col.keys()];
    if (ends.length < 2) return;
    const [a, b] = [find(ends[0]), find(ends[1])];
    if (a !== b) {
      parent[a] = b;
      inTree.push(new Map([[e, 1]]));
    }
  });
  return quotient(c.sizes[1] ?? 0, [...inTree, ...(c.d[2] ?? [])]);
}

// Ways to make new complexes from old ones

/** The product of two complexes. The cell (i, j) of dimension a + b has boundary (∂i, j) + (−1)^a (i, ∂j). */
export function product(x: ChainComplex, y: ChainComplex): ChainComplex {
  const top = x.sizes.length + y.sizes.length - 2;
  const start = new Map<string, number>();
  const sizes = new Array<number>(top + 1).fill(0);
  for (let k = 0; k <= top; k++) for (let a = 0; a <= k; a++) {
    const n = (x.sizes[a] ?? 0) * (y.sizes[k - a] ?? 0);
    start.set(`${a},${k - a}`, sizes[k]);
    sizes[k] += n;
  }
  const at = (a: number, i: number, b: number, j: number) => start.get(`${a},${b}`)! + i * y.sizes[b] + j;
  const d: Column[][] = sizes.map(() => []);
  for (let k = 0; k <= top; k++) for (let a = 0; a <= k; a++) {
    const b = k - a;
    for (let i = 0; i < (x.sizes[a] ?? 0); i++) for (let j = 0; j < (y.sizes[b] ?? 0); j++) {
      const col: Column = new Map();
      if (a > 0) for (const [r, v] of x.d[a][i]) col.set(at(a - 1, r, b, j), v);
      if (b > 0) for (const [r, v] of y.d[b][j]) col.set(at(a, i, b - 1, r), a % 2 ? -v : v);
      if (k > 0) d[k].push(col);
    }
  }
  return { sizes, d };
}
/** Two complexes with a single point each, joined at those points. */
export function wedge(x: ChainComplex, y: ChainComplex): ChainComplex {
  const top = Math.max(x.sizes.length, y.sizes.length);
  const sizes = Array.from({ length: top }, (_, k) => (k ? (x.sizes[k] ?? 0) + (y.sizes[k] ?? 0) : 1));
  const d = sizes.map((_, k): Column[] => {
    if (k === 0) return [];
    if (k === 1) return Array.from({ length: sizes[1] }, () => new Map());
    const shift = x.sizes[k - 1] ?? 0;
    return [...(x.d[k] ?? []), ...(y.d[k] ?? []).map((c): Column => new Map([...c].map(([r, v]) => [r + shift, v])))];
  });
  return { sizes, d };
}
/** The suspension of a complex with one point: every other cell moves up by one dimension. */
export function suspend(x: ChainComplex): ChainComplex {
  const sizes = [1, 0, ...x.sizes.slice(1)];
  const d: Column[][] = sizes.map((_, k) => (k < 2 ? [] : k === 2 ? Array.from({ length: x.sizes[1] ?? 0 }, () => new Map()) : (x.d[k - 1] ?? []).map((c): Column => new Map([...c].map(([r, v]) => [r, 0 - v])))));
  return { sizes, d };
}
/** One point, one circle for each letter, and one disc glued along each word. */
export function wordComplex(letters: number, words: readonly (readonly number[])[]): ChainComplex {
  const col = (w: readonly number[]): Column => {
    const c: Column = new Map();
    for (const x of w) addTo(c, new Map([[Math.abs(x) - 1, 1]]), Math.sign(x));
    return c;
  };
  return { sizes: words.length ? [1, letters, words.length] : [1, letters], d: [[], Array.from({ length: letters }, () => new Map()), ...(words.length ? [words.map(col)] : [])] };
}
/** The lens space with fundamental group ℤ/p, with one cell in each dimension. Its groups do not depend on q. */
export const lensComplex = (p: number): ChainComplex => ({ sizes: [1, 1, 1, 1], d: [[], [new Map()], [new Map([[0, p]])], [new Map()]] });
/** Real projective space of dimension n: one cell in each dimension, with boundary maps 0, 2, 0, 2, … */
export const projectiveComplex = (n: number): ChainComplex => ({ sizes: new Array<number>(n + 1).fill(1), d: Array.from({ length: n + 1 }, (_, k) => (k === 0 ? [] : [k % 2 ? new Map() : new Map([[0, 2]])])) });
export const sphereComplex = (n: number): ChainComplex => ({ sizes: Array.from({ length: n + 1 }, (_, k) => (k === 0 || k === n ? 1 : 0)), d: Array.from({ length: n + 1 }, (_, k) => (k > 0 && k === n ? [new Map()] : [])) });
