import { boundary, combine, homology, loopClasses, orderOf, smith, type AbelianGroup, type ChainComplex, type Column, type LoopClasses } from './algebra';

/**
 * Shapes built from blocks, tiles, sticks and dots on a cubical grid, inside a room whose opposite walls may be glued.
 *
 * A cell is named by its midpoint in half steps, so (x, y, z) runs over 0 … 2n and the number of odd coordinates is
 * the dimension. Gluing a wall identifies cells; `canon` picks one name for each and says whether the chosen one
 * points the other way.
 */
/** Plain walls, opposite walls glued straight, one pair glued through a mirror, or all glued to the opposite point. */
export type RoomKind = 'plain' | 'doughnut' | 'mirror' | 'antipodal';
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
function rim(room: Room, c: Cell): [Cell, number][] {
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

interface ShapeComplex extends ChainComplex {
  cells: Cell[][];
  at: Map<number, number>[];
}
function shapeComplex(room: Room, shape: Shape): ShapeComplex {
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
/** Whether whole-number vectors are part of a basis of the lattice: independent, and not a multiple of anything finer. */
const primitive = (rows: readonly (readonly number[])[]): boolean => {
  const { diagonal } = smith(rows);
  return diagonal.length === rows.length && diagonal.every((v) => v === 1);
};
/** How many generators a finite group still needs once some of its elements count as nothing. */
const needed = (torsion: readonly number[], gone: readonly (readonly number[])[]): number => {
  const { diagonal } = smith([...torsion.map((t, i) => torsion.map((_, j) => (i === j ? t : 0))), ...gone], torsion.length);
  return diagonal.filter((v) => v > 1).length;
};
/**
 * Short loops that generate the first homology group: one for each free generator, and one that vanishes when run
 * several times for each cyclic part. Candidates come from shortest ways: for every starting corner take the tree of
 * shortest ways and close it with each other edge (as Erickson and Whittlesey do, 2005). They are tried in order of
 * length, and a loop is kept only if those kept so far can still be completed to a full set of generators.
 */
export function shortestLoops(c: ChainComplex, classes: LoopClasses): Loop[] {
  const { rank, torsion } = classes;
  if (!rank && !torsion.length) return [];
  const n = c.sizes[0];
  const width = rank + torsion.length;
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
  type Candidate = { length: number; root: number; edge: number; place: number[]; minus?: Candidate };
  const pool: Candidate[] = [];
  /** Loops with one starting corner and equal free parts: run one, and the other backwards, and only torsion is left. */
  const spare: Candidate[] = [];
  const parents: Int32Array[] = [];
  const tidy = (v: number[]) => v.map((x, i) => (i < rank ? x + 0 : ((x % torsion[i - rank]) + torsion[i - rank]) % torsion[i - rank]));
  // On large shapes a sample of starting corners is enough for loops that look tight.
  const step = Math.max(1, Math.floor(n / 260));
  const rootOf = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) if (rootOf[i] < 0) {
    rootOf[i] = i;
    const queue = [i];
    for (let q = 0; q < queue.length; q++) for (const [w] of near[queue[q]]) if (rootOf[w] < 0) {
      rootOf[w] = i;
      queue.push(w);
    }
  }
  for (let root = 0; root < n; root++) {
    // Every piece has to be started from at least once.
    if (root % step && rootOf[root] !== root) continue;
    const depth = new Int32Array(n).fill(-1);
    const via = new Int32Array(n).fill(-1);
    const sum = new Int32Array(n * width);
    depth[root] = 0;
    const queue = [root];
    for (let q = 0; q < queue.length; q++) for (const [w, e, s] of near[queue[q]]) if (depth[w] < 0) {
      depth[w] = depth[queue[q]] + 1;
      via[w] = e;
      for (let i = 0; i < width; i++) sum[w * width + i] = sum[queue[q] * width + i] + s * classes.places[e][i];
      queue.push(w);
    }
    parents[root] = via;
    // From one root, only the shortest loop of each class can ever be needed.
    const best = new Map<string, Candidate>();
    ends.forEach(([a, b], e) => {
      if (a < 0 || depth[a] < 0 || via[a] === e || via[b] === e) return;
      let some = false;
      const place = classes.places[e].map((x, i) => {
        const v = sum[a * width + i] + x - sum[b * width + i];
        if (i < rank ? v : v % torsion[i - rank]) some = true;
        return v;
      });
      if (!some) return;
      const key = tidy(place).join();
      const length = depth[a] + depth[b] + 1;
      if (length < (best.get(key)?.length ?? Infinity)) best.set(key, { length, root, edge: e, place: tidy(place) });
    });
    pool.push(...best.values());
    if (!torsion.length) continue;
    const byFree = new Map<string, Candidate>();
    for (const p of [...best.values()].sort((x, y) => x.length - y.length)) {
      const free = p.place.slice(0, rank);
      if (!free.some(Boolean)) continue;
      const other = byFree.get(free.join());
      if (!other) byFree.set(free.join(), p);
      else spare.push({ ...p, length: p.length + other.length, place: tidy(p.place.map((v, i) => v - other.place[i])), minus: other });
    }
  }
  const shorter = (a: Candidate, b: Candidate) => a.length - b.length;
  const kept: Candidate[] = [];
  const basis: number[] = [];
  const frees: number[][] = [];
  for (const p of pool.sort(shorter)) {
    if (frees.length === rank) break;
    const free = p.place.slice(0, rank);
    // A quick test modulo 2 before the exact one.
    let v = free.reduce((b, x, i) => (i < 31 ? b | ((Math.abs(x) & 1) << i) : b), 0);
    for (const b of basis) if ((v ^ b) >>> 0 < v >>> 0) v ^= b;
    if (rank <= 31 && !v) continue;
    if (!primitive([...frees, free])) continue;
    basis.push(v);
    basis.sort((a, b) => (b >>> 0) - (a >>> 0));
    frees.push(free);
    kept.push(p);
  }
  const gone: number[][] = [];
  for (const p of torsion.length ? [...pool, ...spare].filter((x) => x.place.slice(0, rank).every((v) => v === 0)).sort(shorter) : []) {
    if (gone.length === torsion.length) break;
    const t = p.place.slice(rank);
    if (needed(torsion, [...gone, t]) >= torsion.length - gone.length) continue;
    gone.push(t);
    kept.push(p);
  }
  const walk = (p: Candidate): [number, number][] => {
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
    const turned = (w: [number, number][]) => w.reverse().map(([e, s]): [number, number] => [e, -s]);
    const [a, b] = ends[p.edge];
    const way: [number, number][] = [...back(a), [p.edge, 1], ...turned(back(b))];
    return p.minus ? [...way, ...turned(walk({ ...p.minus, minus: undefined }))] : way;
  };
  return kept.map((p) => {
    const edges = walk(p);
    const place = combine(classes, edges.map(([e, s]) => [classes.places[e], s] as const));
    return { edges, place, order: orderOf(classes, place) };
  });
}

/**
 * Closed surfaces round the hollows, as sets of tiles. They are sought modulo 3, where a surface with a twist does not
 * close up, and each is kept only if it closes with whole numbers too. None gets smaller by adding the rim of a block.
 */
function hollows(c: ChainComplex, wanted: number): Set<number>[] {
  if (!wanted) return [];
  const mod3 = (v: number) => ((v % 3) + 3) % 3;
  const add = (to: Map<number, number>, from: ReadonlyMap<number, number>, k: number) => {
    for (const [r, v] of from) {
      const s = mod3((to.get(r) ?? 0) + k * v);
      if (s) to.set(r, s);
      else to.delete(r);
    }
  };
  const small = (cols: readonly Column[]) => cols.map((m) => new Map([...m].map(([r, v]): [number, number] => [r, mod3(v)]).filter(([, v]) => v)));
  // The factor that clears v's entry with w's: −v/w, and 1/w = w modulo 3.
  const factor = (v: number, w: number) => mod3(-v * w);
  const reduce = (cols: Map<number, number>[], track: Map<number, number>[] | null) => {
    const byLow = new Map<number, number>();
    cols.forEach((v, j) => {
      while (v.size) {
        const low = Math.max(...v.keys());
        const k = byLow.get(low);
        if (k === undefined) {
          byLow.set(low, j);
          break;
        }
        const f = factor(v.get(low)!, cols[k].get(low)!);
        add(v, cols[k], f);
        if (track) add(track[j], track[k], f);
      }
    });
    return byLow;
  };
  const cols = small(c.d[2] ?? []);
  const track = cols.map((_, j) => new Map([[j, 1]]));
  reduce(cols, track);
  const blocks = small(c.d[3] ?? []);
  const filled = blocks.map((b) => new Map(b));
  const lows = reduce(filled, null);
  const out: Map<number, number>[] = [];
  const extra = new Map<number, Map<number, number>>();
  cols.forEach((v, j) => {
    if (v.size) return;
    const rest = new Map(track[j]);
    while (rest.size) {
      const low = Math.max(...rest.keys());
      const by = lows.has(low) ? filled[lows.get(low)!] : extra.get(low);
      if (!by) {
        extra.set(low, new Map(rest));
        out.push(new Map(track[j]));
        break;
      }
      add(rest, by, factor(rest.get(low)!, by.get(low)!));
    }
  });
  // Make each one smaller while a single block helps, then while another hollow helps.
  const flip = (z: Map<number, number>, by: ReadonlyMap<number, number>) => {
    for (const k of [1, 2]) {
      let change = 0;
      for (const [t, v] of by) change += (mod3((z.get(t) ?? 0) + k * v) ? 1 : 0) - (z.has(t) ? 1 : 0);
      if (change >= 0) continue;
      add(z, by, k);
      return true;
    }
    return false;
  };
  const tighten = () => { for (const z of out) for (let go = true; go; ) go = blocks.some((b) => flip(z, b)); };
  tighten();
  for (let round = 0; round < 3; round++) for (const z of out) for (const y of out) if (y !== z) flip(z, y);
  tighten();
  const closed = out.filter((z) => boundary(c, 2, new Map([...z].map(([t, v]) => [t, v === 2 ? -1 : 1]))).size === 0);
  return closed.sort((a, b) => a.size - b.size).slice(0, wanted).map((z) => new Set(z.keys()));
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
  return { complex, groups, loops, hollows: hollows(complex, groups[2].rank) };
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
