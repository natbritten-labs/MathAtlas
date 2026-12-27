import { combine, homology, loopClasses, orderOf, type AbelianGroup, type ChainComplex, type Column, type LoopClasses } from './algebra';

/**
 * Shapes built from blocks, tiles, sticks and dots on a cubical grid, inside a room whose opposite walls may be glued.
 *
 * A cell is named by its midpoint in half steps, so (x, y, z) runs over 0 … 2n and the number of odd coordinates is
 * the dimension. Gluing a wall identifies cells; `canon` picks one name for each and says whether the chosen one
 * points the other way.
 */
export const ROOMS = {
  plain: 'A plain room',
  doughnut: 'Walk out, walk in',
  mirror: 'Mirror room',
  antipodal: 'Opposite points glued',
} as const;
export type RoomKind = keyof typeof ROOMS;
export type Cell = readonly [number, number, number];
export interface Room {
  n: number;
  kind: RoomKind;
}
export const dimOf = (c: Cell): number => (c[0] & 1) + (c[1] & 1) + (c[2] & 1);
export const cellKey = (n: number, c: Cell): number => (c[0] * (2 * n + 1) + c[1]) * (2 * n + 1) + c[2];
export const cellAt = (n: number, key: number): Cell => {
  const m = 2 * n + 1;
  return [Math.floor(key / (m * m)), Math.floor(key / m) % m, key % m];
};

/** The one name of a cell, with −1 if gluing turns the cell over. */
export function canon({ n, kind }: Room, c: Cell): { cell: Cell; sign: 1 | -1 } {
  const N = 2 * n;
  let [x, y, z] = c;
  if (kind === 'plain') return { cell: c, sign: 1 };
  if (kind === 'antipodal') {
    if (![x, y, z].some((v) => v === 0 || v === N)) return { cell: c, sign: 1 };
    const other: Cell = [N - x, N - y, N - z];
    return cellKey(n, other) < cellKey(n, c) ? { cell: other, sign: dimOf(c) % 2 ? -1 : 1 } : { cell: c, sign: 1 };
  }
  let sign: 1 | -1 = 1;
  if (y === N) y = 0;
  if (z === N) z = 0;
  if (x === N) {
    x = 0;
    if (kind === 'mirror') {
      if (y & 1) sign = -1;
      y = (N - y) % N;
    }
  }
  return { cell: [x, y, z], sign };
}
/** The cells on the rim of a cell, with signs. */
export function rim(room: Room, c: Cell): [Cell, number][] {
  const out: [Cell, number][] = [];
  let turn = 1;
  for (let i = 0; i < 3; i++) {
    if (!(c[i] & 1)) continue;
    for (const s of [1, -1]) {
      const f = [...c] as [number, number, number];
      f[i] += s;
      const { cell, sign } = canon(room, f);
      out.push([cell, turn * s * sign]);
    }
    turn = -turn;
  }
  return out;
}
/** All the names, in the unglued room, of one cell. */
export function names({ n, kind }: Room, c: Cell): Cell[] {
  const N = 2 * n;
  if (kind === 'plain') return [c];
  if (kind === 'antipodal') return c.some((v) => v === 0 || v === N) ? [c, [N - c[0], N - c[1], N - c[2]]] : [c];
  const xs: [number, boolean][] = c[0] === 0 ? [[0, false], [N, kind === 'mirror']] : [[c[0], false]];
  const zs = c[2] === 0 ? [0, N] : [c[2]];
  return xs.flatMap(([x, flip]) => {
    const y = flip ? (N - c[1]) % N : c[1];
    return (y === 0 ? [0, N] : [y]).flatMap((v) => zs.map((z): Cell => [x, v, z]));
  });
}
/** The cells that have a given cell on their rim, directly. */
export function above(room: Room, c: Cell): Cell[] {
  const N = 2 * room.n;
  const seen = new Set<number>();
  const out: Cell[] = [];
  for (const m of names(room, c)) for (let i = 0; i < 3; i++) if (!(m[i] & 1)) for (const s of [1, -1]) {
    const f = [...m] as [number, number, number];
    f[i] += s;
    if (f[i] < 0 || f[i] > N) continue;
    const { cell } = canon(room, f);
    const k = cellKey(room.n, cell);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(cell);
    }
  }
  return out;
}

/** A shape: the names of its cells. It always holds the rim of everything in it. */
export type Shape = ReadonlySet<number>;
export function put(room: Room, shape: Shape, cells: readonly Cell[]): Set<number> {
  const out = new Set(shape);
  const add = (c: Cell) => {
    const { cell } = canon(room, c);
    const k = cellKey(room.n, cell);
    if (out.has(k)) return;
    out.add(k);
    for (const [f] of rim(room, cell)) add(f);
  };
  cells.forEach(add);
  return out;
}
/** Takes cells away, together with everything that leans on them. With `tidy`, bits of rim that nothing needs any more go too. */
export function cut(room: Room, shape: Shape, cells: readonly Cell[], tidy = true): Set<number> {
  const out = new Set(shape);
  const loose: Cell[] = [];
  const drop = (c: Cell) => {
    const { cell } = canon(room, c);
    const k = cellKey(room.n, cell);
    if (!out.has(k)) return;
    for (const u of above(room, cell)) drop(u);
    out.delete(k);
    for (const [f] of rim(room, cell)) loose.push(f);
  };
  cells.forEach(drop);
  if (tidy) while (loose.length) {
    const c = loose.pop()!;
    const k = cellKey(room.n, c);
    if (!out.has(k) || above(room, c).some((u) => out.has(cellKey(room.n, u)))) continue;
    out.delete(k);
    for (const [f] of rim(room, c)) loose.push(f);
  }
  return out;
}

export interface ShapeComplex extends ChainComplex {
  cells: Cell[][];
  at: Map<number, number>[];
}
export function shapeComplex(room: Room, shape: Shape): ShapeComplex {
  const cells: Cell[][] = [[], [], [], []];
  const at: Map<number, number>[] = cells.map(() => new Map());
  for (const k of shape) {
    const c = cellAt(room.n, k);
    const dim = dimOf(c);
    at[dim].set(k, cells[dim].length);
    cells[dim].push(c);
  }
  const d = cells.map((list, dim): Column[] => (dim === 0 ? [] : list.map((c) => {
    const col: Column = new Map();
    for (const [f, s] of rim(room, c)) {
      const r = at[dim - 1].get(cellKey(room.n, f))!;
      const v = (col.get(r) ?? 0) + s;
      if (v) col.set(r, v);
      else col.delete(r);
    }
    return col;
  })));
  return { sizes: cells.map((l) => l.length), d, cells, at };
}

/** A closed walk along sticks: edge numbers with directions. */
export interface Loop {
  edges: [number, number][];
  /** Its place in the first homology group. */
  place: number[];
  /** 0 if no multiple of it bounds; otherwise how often one has to run it before it does. */
  order: number;
}
/**
 * The shortest loops that are independent modulo 2, found greedily: for every starting corner take the tree of
 * shortest ways and close it with each other edge. (Greedy is optimal here; Erickson and Whittlesey, 2005.)
 * A loop is kept only if it raises the rank of what is already there.
 */
export function shortestLoops(c: ChainComplex, classes: LoopClasses): Loop[] {
  const wanted = classes.rank + classes.torsion.filter((t) => t % 2 === 0).length;
  if (!wanted) return [];
  const n = c.sizes[0];
  const near: [number, number, number][][] = Array.from({ length: n }, () => []);
  const ends: [number, number][] = c.d[1].map((col, e) => {
    let [from, to] = [-1, -1];
    for (const [v, s] of col) if (s > 0) to = v;
    else from = v;
    if (from < 0 || to < 0) return [-1, -1];
    near[from].push([to, e, 1]);
    near[to].push([from, e, -1]);
    return [from, to];
  });
  // Classes modulo 2 as bit patterns: free coordinates and coordinates of even order.
  const even = [...Array.from({ length: classes.rank }, (_, i) => i), ...classes.torsion.map((t, i) => (t % 2 ? -1 : classes.rank + i)).filter((i) => i >= 0)];
  const bits = classes.places.map((p) => even.reduce((b, i, j) => b | ((Math.abs(p[i]) & 1) << j), 0));
  type Candidate = { length: number; root: number; edge: number; bits: number };
  const pool: Candidate[] = [];
  const parents: Int32Array[] = [];
  // On large shapes a sample of starting corners is enough for loops that look tight.
  const step = Math.max(1, Math.floor(n / 260));
  for (let root = 0; root < n; root += step) {
    const depth = new Int32Array(n).fill(-1);
    const via = new Int32Array(n).fill(-1);
    const sum = new Int32Array(n);
    depth[root] = 0;
    const queue = [root];
    for (let q = 0; q < queue.length; q++) for (const [w, e] of near[queue[q]]) if (depth[w] < 0) {
      depth[w] = depth[queue[q]] + 1;
      via[w] = e;
      sum[w] = sum[queue[q]] ^ bits[e];
      queue.push(w);
    }
    parents[root] = via;
    // From one root, only the shortest loop of each kind can ever be needed.
    const best = new Map<number, Candidate>();
    ends.forEach(([a, b], e) => {
      if (a < 0 || depth[a] < 0 || via[a] === e || via[b] === e) return;
      const v = sum[a] ^ sum[b] ^ bits[e];
      const length = depth[a] + depth[b] + 1;
      if (v && length < (best.get(v)?.length ?? Infinity)) best.set(v, { length, root, edge: e, bits: v });
    });
    pool.push(...best.values());
  }
  pool.sort((a, b) => a.length - b.length);
  const basis: number[] = [];
  const out: Loop[] = [];
  for (const p of pool) {
    let v = p.bits;
    for (const b of basis) v = Math.min(v, v ^ b);
    if (!v) continue;
    basis.push(v);
    basis.sort((a, b) => b - a);
    const back = (from: number): [number, number][] => {
      const way: [number, number][] = [];
      for (let u = from; u !== p.root; ) {
        const e = parents[p.root][u];
        const [a, b] = ends[e];
        way.push(b === u ? [e, 1] : [e, -1]);
        u = b === u ? a : b;
      }
      return way.reverse();
    };
    const [a, b] = ends[p.edge];
    const edges: [number, number][] = [...back(a), [p.edge, 1], ...back(b).reverse().map(([e, s]): [number, number] => [e, -s])];
    const place = combine(classes, edges.map(([e, s]) => [classes.places[e], s] as const));
    out.push({ edges, place, order: orderOf(classes, place) });
    if (out.length === wanted) break;
  }
  return out;
}

/**
 * Closed surfaces round the hollows: independent modulo 2, no smaller by adding the rim of a single block.
 * Reduces the boundary matrix of the tiles, then keeps the cycles that no set of blocks fills.
 */
export function hollows(c: ChainComplex): Set<number>[] {
  const d2 = c.d[2] ?? [];
  const reduce = (cols: Set<number>[], track: Set<number>[] | null) => {
    const byLow = new Map<number, number>();
    cols.forEach((v, j) => {
      while (v.size) {
        const low = Math.max(...v);
        const k = byLow.get(low);
        if (k === undefined) {
          byLow.set(low, j);
          break;
        }
        for (const r of cols[k]) if (!v.delete(r)) v.add(r);
        if (track) for (const r of track[k]) if (!track[j].delete(r)) track[j].add(r);
      }
    });
    return byLow;
  };
  const odd = (cols: readonly Column[]) => cols.map((m) => new Set([...m].filter(([, v]) => v % 2).map(([r]) => r)));
  const cols = odd(d2);
  const track = cols.map((_, j) => new Set([j]));
  reduce(cols, track);
  const blocks = odd(c.d[3] ?? []);
  const filled = blocks.map((b) => new Set(b));
  const lows = reduce(filled, null);
  const out: Set<number>[] = [];
  const extra = new Map<number, Set<number>>();
  cols.forEach((v, j) => {
    if (v.size) return;
    const z = new Set(track[j]);
    const rest = new Set(z);
    while (rest.size) {
      const low = Math.max(...rest);
      const by = lows.has(low) ? filled[lows.get(low)!] : extra.get(low);
      if (!by) {
        extra.set(low, new Set(rest));
        break;
      }
      for (const r of by) if (!rest.delete(r)) rest.add(r);
    }
    if (rest.size) out.push(z);
  });
  // Make each one smaller while a single block helps, then while another hollow helps.
  const flip = (z: Set<number>, by: ReadonlySet<number>, slack = 0) => {
    let change = 0;
    for (const t of by) change += z.has(t) ? -1 : 1;
    if (change >= slack) return false;
    for (const t of by) if (!z.delete(t)) z.add(t);
    return true;
  };
  for (const z of out) for (let go = true; go; ) go = blocks.some((b) => flip(z, b));
  for (let round = 0; round < 3; round++) for (const z of out) for (const y of out) if (y !== z) flip(z, y);
  for (const z of out) for (let go = true; go; ) go = blocks.some((b) => flip(z, b));
  return out.sort((a, b) => a.size - b.size);
}

export interface Findings {
  complex: ShapeComplex;
  groups: AbelianGroup[];
  loops: Loop[];
  hollows: Set<number>[];
}
export function findHoles(room: Room, shape: Shape): Findings {
  const complex = shapeComplex(room, shape);
  if (!shape.size) return { complex, groups: complex.sizes.map(() => ({ rank: 0, torsion: [] })), loops: [], hollows: [] };
  const groups = homology(complex);
  const loops = groups[1].rank + groups[1].torsion.length ? shortestLoops(complex, loopClasses(complex)) : [];
  return { complex, groups, loops, hollows: hollows(complex) };
}

// Shapes to start from

const blocks = (list: readonly (readonly [number, number, number])[]): Cell[] => list.map(([x, y, z]) => [2 * x + 1, 2 * y + 1, 2 * z + 1]);
const box = (n: number, keep: (x: number, y: number, z: number) => boolean): Cell[] => {
  const out: [number, number, number][] = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (keep(x, y, z)) out.push([x, y, z]);
  return blocks(out);
};
const floor = (n: number, z: number, keep: (x: number, y: number) => boolean = () => true): Cell[] => {
  const out: Cell[] = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (keep(x, y)) out.push([2 * x + 1, 2 * y + 1, 2 * z]);
  return out;
};
/** The room size every ready-made shape is drawn for. */
export const SIZE = 6;
export const READY: { id: string; name: string; room: RoomKind; cells: Cell[] }[] = [
  // No floor, a door in front, two windows, and above the ceiling an attic with no way in.
  { id: 'house', name: 'House with a sealed attic', room: 'plain', cells: box(6, (x, y, z) => {
    if (x > 4 || y > 4) return false;
    const wall = x % 4 === 0 || y % 4 === 0;
    if (z === 3 || z === 5) return true;
    return wall && !(y === 4 && x === 2 && z < 2) && !(x % 4 === 0 && y === 2 && z === 1);
  }) },
  { id: 'doughnut', name: 'Doughnut', room: 'plain', cells: box(6, (x, y, z) => (z === 2 || z === 3) && x > 0 && x < 6 && y > 0 && y < 6 && Math.max(Math.abs(x - 3), Math.abs(y - 3)) > 0 && !(x === 3 && y === 3)) },
  { id: 'shell', name: 'Hollow box of tiles', room: 'plain', cells: ((): Cell[] => {
    const out: Cell[] = [];
    for (let a = 1; a < 5; a++) for (let b = 1; b < 5; b++) for (const e of [2, 10]) out.push([2 * a + 1, 2 * b + 1, e], [2 * a + 1, e, 2 * b + 1], [e, 2 * a + 1, 2 * b + 1]);
    return out;
  })() },
  { id: 'cage', name: 'Cage of sticks', room: 'plain', cells: ((): Cell[] => {
    const out: Cell[] = [];
    for (const a of [2, 6, 10]) for (const b of [2, 6, 10]) for (let t = 3; t < 10; t += 2) if (a !== 6 || b !== 6) out.push([a, b, t], [a, t, b], [t, a, b]);
    return out;
  })() },
  { id: 'torus', name: 'Floor of the glued room', room: 'doughnut', cells: floor(6, 3) },
  { id: 'klein', name: 'Klein bottle', room: 'mirror', cells: floor(6, 3) },
  { id: 'projective', name: 'Projective plane', room: 'antipodal', cells: floor(6, 3) },
  { id: 'whole', name: 'The whole mirror room', room: 'mirror', cells: box(6, () => true) },
];
export const readyShape = (id: string): { room: Room; shape: Set<number> } => {
  const r = READY.find((x) => x.id === id)!;
  const room = { n: SIZE, kind: r.room };
  return { room, shape: put(room, new Set(), r.cells) };
};
