import { components, neighbours, type Edge, type Graph } from './graph';
import { determinant } from './trees';

/** Pairing off the vertices of a graph along its edges. */

/** The largest pairing between two sides, and, when someone on the first side is left over, a set of them who know too few people between them (Hall, 1935). */
export function matchSides(knows: readonly (readonly number[])[], right: number): { mate: number[]; back: number[]; size: number; stuck: { left: number[]; right: number[] } | null } {
  const mate = new Array<number>(knows.length).fill(-1);
  const back = new Array<number>(right).fill(-1);
  const reach = (s: number) => {
    const seen = new Map<number, number>();
    const queue = [s];
    for (let i = 0; i < queue.length; i++) {
      for (const w of knows[queue[i]]) {
        if (seen.has(w)) continue;
        seen.set(w, queue[i]);
        if (back[w] < 0) return { end: w, seen, queue };
        queue.push(back[w]);
      }
    }
    return { end: -1, seen, queue };
  };
  let stuck: { left: number[]; right: number[] } | null = null;
  for (let s = 0; s < knows.length; s++) {
    const { end, seen, queue } = reach(s);
    if (end < 0) {
      stuck ??= { left: [...queue].sort((a, b) => a - b), right: [...seen.keys()].sort((a, b) => a - b) };
      continue;
    }
    for (let w = end; w >= 0; ) {
      const v = seen.get(w)!;
      const old = mate[v];
      mate[v] = w;
      back[w] = v;
      w = old;
    }
  }
  return { mate, back, size: mate.filter((m) => m >= 0).length, stuck };
}

/** One stage of a search for a longer pairing: what was looked at, and the odd rings shrunk on the way. */
export interface Growth {
  path: number[] | null;
  /** Every odd ring that was shrunk to a point, in order. */
  blossoms: number[][];
}

/**
 * Looks from the unpaired vertices for a path that alternates between edges outside and inside the pairing
 * and ends at another unpaired vertex, shrinking odd rings as they are met (Edmonds, 1965).
 */
export function alternatingPath(g: Graph, mate: readonly number[]): Growth {
  const adj = neighbours(g);
  const blossoms: number[][] = [];
  for (let root = 0; root < g.n; root++) {
    if (mate[root] >= 0) continue;
    const used = new Array<boolean>(g.n).fill(false);
    const parent = new Array<number>(g.n).fill(-1);
    const base = Array.from({ length: g.n }, (_, i) => i);
    used[root] = true;
    const queue = [root];
    const lca = (a: number, b: number) => {
      const seen = new Set<number>();
      for (let v = a; ; v = parent[mate[v]]) {
        v = base[v];
        seen.add(v);
        if (mate[v] < 0) break;
      }
      for (let v = b; ; v = parent[mate[v]]) {
        v = base[v];
        if (seen.has(v)) return v;
      }
    };
    for (let i = 0; i < queue.length; i++) {
      const v = queue[i];
      for (const w of adj[v]) {
        if (base[v] === base[w] || mate[v] === w) continue;
        if (w === root || (mate[w] >= 0 && parent[mate[w]] >= 0)) {
          const top = lca(v, w);
          const inside = new Set<number>([top]);
          const mark = (x: number, child: number) => {
            while (base[x] !== top) {
              inside.add(base[x]);
              inside.add(base[mate[x]]);
              parent[x] = child;
              child = mate[x];
              x = parent[mate[x]];
            }
          };
          mark(v, w);
          mark(w, v);
          const members: number[] = [];
          for (let x = 0; x < g.n; x++) {
            if (!inside.has(base[x])) continue;
            members.push(x);
            base[x] = top;
            if (!used[x]) {
              used[x] = true;
              queue.push(x);
            }
          }
          blossoms.push(members);
        } else if (parent[w] < 0) {
          parent[w] = v;
          if (mate[w] < 0) {
            const path = [w];
            for (let x = w; ; ) {
              const p = parent[x];
              path.push(p);
              if (mate[p] < 0) return { path, blossoms };
              path.push(mate[p]);
              x = mate[p];
            }
          }
          used[mate[w]] = true;
          queue.push(mate[w]);
        }
      }
    }
  }
  return { path: null, blossoms };
}

export function flipPath(mate: readonly number[], path: readonly number[]): number[] {
  const next = [...mate];
  for (let i = 0; i + 1 < path.length; i += 2) {
    next[path[i]] = path[i + 1];
    next[path[i + 1]] = path[i];
  }
  return next;
}

/** The largest pairing in any graph. */
export function maxMatching(g: Graph, begun?: readonly number[]): { mate: number[]; size: number } {
  let mate = begun ? [...begun] : new Array<number>(g.n).fill(-1);
  for (let { path } = alternatingPath(g, mate); path; { path } = alternatingPath(g, mate)) mate = flipPath(mate, path);
  return { mate, size: mate.filter((m) => m >= 0).length / 2 };
}

/**
 * Why no pairing is larger (Tutte and Berge): delete these vertices, and more pieces with an odd number of
 * vertices are left than were deleted. At least `short` vertices then stay single in every pairing.
 */
export function berge(g: Graph): { removed: number[]; odd: number[][]; short: number } {
  const size = maxMatching(g).size;
  // The vertices that some largest pairing leaves out; those next to them are the ones to delete (Gallai, Edmonds).
  const loose = Array.from({ length: g.n }, (_, v) => maxMatching({ n: g.n, edges: g.edges.filter((e) => !e.includes(v)) }).size === size);
  const adj = neighbours(g);
  const removed = Array.from({ length: g.n }, (_, v) => v).filter((v) => !loose[v] && adj[v].some((w) => loose[w]));
  const rest = components({ n: g.n, edges: g.edges.filter((e) => !e.some((v) => removed.includes(v))) });
  const groups: number[][] = rest.sizes.map(() => []);
  rest.of.forEach((c, v) => !removed.includes(v) && groups[c].push(v));
  const odd = groups.filter((s) => s.length % 2 === 1);
  return { removed, odd, short: odd.length - removed.length };
}

/** The squares of a board of a given width that dominoes may cover, joined where they share a side. */
export function boardGraph(w: number, open: readonly boolean[]): { cells: number[]; graph: Graph } {
  const cells = open.flatMap((o, i) => (o ? [i] : []));
  const at = new Map(cells.map((c, i) => [c, i]));
  const edges: Edge[] = [];
  for (const c of cells) {
    if (c % w < w - 1 && open[c + 1]) edges.push([at.get(c)!, at.get(c + 1)!]);
    if (open[c + w]) edges.push([at.get(c)!, at.get(c + w)!]);
  }
  return { cells, graph: { n: cells.length, edges } };
}

/**
 * How many ways dominoes can cover a board, one row at a time over all shapes of the edge. Works for boards
 * with holes too. (Kasteleyn's determinant, below, needs every hole to have a sign of its own.)
 */
export function countTilings(w: number, open: readonly boolean[]): bigint {
  const h = open.length / w;
  let ways = new Map<number, bigint>([[0, BigInt(1)]]);
  // Bit k of the shape says whether the k-th of the next w squares is already covered.
  for (let i = 0; i < w * h; i++) {
    const next = new Map<number, bigint>();
    const add = (shape: number, n: bigint) => next.set(shape, (next.get(shape) ?? BigInt(0)) + n);
    for (const [shape, n] of ways) {
      const covered = shape & 1;
      const rest = shape >> 1;
      if (!open[i]) {
        if (!covered) add(rest, n);
        continue;
      }
      if (covered) {
        add(rest, n);
        continue;
      }
      if (i + w < w * h && open[i + w]) add(rest | (1 << (w - 1)), n);
      if (i % w < w - 1 && open[i + 1] && !(rest & 1)) add(rest | 1, n);
    }
    ways = next;
  }
  return ways.get(0) ?? BigInt(0);
}

/** A covering of a board by dominoes with every one equally likely, as pairs of squares; null when there is none. */
export function randomTiling(w: number, open: readonly boolean[], rand: () => number): [number, number][] | null {
  const left = [...open];
  let total = countTilings(w, left);
  if (!total) return null;
  const out: [number, number][] = [];
  for (let i = 0; i < left.length; i++) {
    if (!left[i]) continue;
    left[i] = false;
    let j = i + 1;
    let ways = BigInt(0);
    const beside = i % w < w - 1 && left[j];
    if (beside) {
      left[j] = false;
      ways = countTilings(w, left);
    }
    // Lying flat gets its share of all the coverings, and standing up the rest.
    if (!(rand() * Number(total) < Number(ways))) {
      if (beside) left[j] = true;
      j = i + w;
      left[j] = false;
      ways = total - ways;
    }
    out.push([i, j]);
    total = ways;
  }
  return out;
}

/** Kasteleyn's determinant (1961) for a full board: dark squares against light, across +1, down with a sign that alternates by column. */
export function kasteleyn(w: number, h: number): bigint {
  if ((w * h) % 2) return BigInt(0);
  const dark: number[] = [];
  const light: number[] = [];
  for (let i = 0; i < w * h; i++) (((i % w) + Math.floor(i / w)) % 2 ? light : dark).push(i);
  const m = dark.map((a) =>
    light.map((b) => {
      const same = Math.floor(a / w) === Math.floor(b / w);
      if (same && Math.abs(a - b) === 1) return BigInt(1);
      return Math.abs(a - b) === w ? BigInt((a % w) % 2 ? -1 : 1) : BigInt(0);
    }),
  );
  const d = determinant(m);
  return d < BigInt(0) ? -d : d;
}
