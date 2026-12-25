import { neighbours, type Graph } from './graph';

/** When two graphs are the same up to the names of their vertices, and quick tests that sometimes tell them apart. */

/**
 * Colour refinement, for several graphs side by side: vertices start alike, and in each round two stay alike
 * only if they were and see the same colours. Returns every round, ending when nothing splits further.
 */
export function refine(graphs: readonly Graph[], start?: readonly (readonly number[])[]): number[][][] {
  const adjs = graphs.map(neighbours);
  let colour = graphs.map((g, k) => (start ? [...start[k]] : new Array<number>(g.n).fill(0)));
  const rounds = [colour];
  for (;;) {
    const words = adjs.map((adj, k) => adj.map((l, v) => `${colour[k][v]}:${l.map((w) => colour[k][w]).sort((a, b) => a - b).join()}`));
    const names = new Map([...new Set(words.flat())].sort((a, b) => parseInt(a) - parseInt(b) || (a < b ? -1 : 1)).map((w, i) => [w, i]));
    const next = words.map((ws) => ws.map((w) => names.get(w)!));
    if (names.size === new Set(colour.flat()).size) return rounds;
    colour = next;
    rounds.push(colour);
  }
}

export const tally = (colour: readonly number[]) => {
  const t = new Map<number, number>();
  for (const c of colour) t.set(c, (t.get(c) ?? 0) + 1);
  return t;
};
export const sameTally = (a: readonly number[], b: readonly number[]) => {
  const [s, t] = [tally(a), tally(b)];
  return s.size === t.size && [...s].every(([c, k]) => t.get(c) === k);
};

/** The test of Weisfeiler and Leman (1968) on pairs of vertices: whether it tells two graphs apart. */
export function pairsTellApart(g: Graph, h: Graph): boolean {
  if (g.n !== h.n) return true;
  const n = g.n;
  let colour = [g, h].map((x) => {
    const c = new Array<number>(n * n).fill(0);
    for (let v = 0; v < n; v++) c[v * n + v] = 1;
    for (const [a, b] of x.edges) c[a * n + b] = c[b * n + a] = 2;
    return c;
  });
  for (let kinds = 0; ; ) {
    const words = colour.map((c) => c.map((old, ab) => {
      const [a, b] = [Math.floor(ab / n), ab % n];
      return `${old}|${Array.from({ length: n }, (_, w) => c[a * n + w] * n * n + c[w * n + b]).sort((x, y) => x - y).join()}`;
    }));
    const names = new Map([...new Set(words.flat())].map((w, i) => [w, i]));
    colour = words.map((ws) => ws.map((w) => names.get(w)!));
    if (!sameTally(colour[0], colour[1])) return true;
    if (names.size === kinds) return false;
    kinds = names.size;
  }
}

/** A renaming of the vertices of g that turns it into h, sending `fixed[i]` to `images[i]`, or null. The answer is exact. */
export function isomorphism(g: Graph, h: Graph, fixed: readonly number[] = [], images: readonly number[] = []): number[] | null {
  if (g.n !== h.n || g.edges.length !== h.edges.length) return null;
  const n = g.n;
  const has = [g, h].map((x) => {
    const m = new Uint8Array(n * n);
    for (const [a, b] of x.edges) m[a * n + b] = m[b * n + a] = 1;
    return m;
  });
  const go = (from: readonly number[], to: readonly number[]): number[] | null => {
    const start = [g, h].map(() => new Array<number>(n).fill(0));
    from.forEach((v, i) => (start[0][v] = i + 1));
    to.forEach((v, i) => (start[1][v] = i + 1));
    const rounds = refine([g, h], start);
    const [c, d] = rounds[rounds.length - 1];
    if (!sameTally(c, d)) return null;
    const sizes = tally(c);
    // Split the smallest class that still holds a choice.
    let v = -1;
    for (let w = 0; w < n; w++) if (sizes.get(c[w])! > 1 && (v < 0 || sizes.get(c[w])! < sizes.get(c[v])!)) v = w;
    if (v < 0) {
      const map = c.map((x) => d.indexOf(x));
      for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) if (has[0][a * n + b] !== has[1][map[a] * n + map[b]]) return null;
      return map;
    }
    for (let w = 0; w < n; w++) {
      if (d[w] !== c[v]) continue;
      const found = go([...from, v], [...to, w]);
      if (found) return found;
    }
    return null;
  };
  return go(fixed, images);
}

/**
 * The symmetries of a graph: how many there are, which vertices can be carried to which, and a few that
 * generate all of them. Only those that leave the vertices in `fixed` in place count. Vertices are pinned one after another; the number of places each can still go to
 * multiply up to the size of the group.
 */
export function symmetries(g: Graph, fixed: readonly number[] = []): { order: bigint; orbits: number[]; generators: number[][] } {
  const generators: number[][] = [];
  const orbits = Array.from({ length: g.n }, (_, i) => i);
  const find = (v: number): number => (orbits[v] === v ? v : find(orbits[v]));
  let order = BigInt(1);
  const pinned: number[] = [...fixed];
  for (let v = 0; v < g.n; v++) {
    if (fixed.includes(v)) continue;
    let images = 1;
    for (let w = 0; w < g.n; w++) {
      if (w === v || pinned.includes(w)) continue;
      const map = isomorphism(g, g, [...pinned, v], [...pinned, w]);
      if (!map) continue;
      images++;
      const joins = map.some((to, from) => find(to) !== find(from));
      if (joins || generators.length < 4) generators.push(map);
      map.forEach((to, from) => (orbits[find(from)] = find(to)));
    }
    order *= BigInt(images);
    pinned.push(v);
  }
  return { order, orbits: orbits.map((_, v) => find(v)), generators };
}
