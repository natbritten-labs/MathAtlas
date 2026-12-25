import { bits, makeGraph, masks, type Graph } from './graph';

/** Shrinking graphs to smaller ones, and cutting them into tree-like pieces. */

/** Merges the ends of an edge into one vertex, which keeps the lower number; later vertices move down one place. */
export function contract(g: Graph, a: number, b: number): Graph {
  const [low, high] = a < b ? [a, b] : [b, a];
  const to = (v: number) => (v === high ? low : v > high ? v - 1 : v);
  return makeGraph(g.n - 1, g.edges.map((e) => e.map(to)));
}

/** Whether h, with a few vertices, sits inside g as it stands, up to names and leaving out what is not needed. Returns where its vertices go. */
export function findInside(g: Graph, h: Graph): number[] | null {
  const [G, H] = [masks(g), masks(h)];
  const at: number[] = [];
  const go = (used: number): boolean => {
    const v = at.length;
    if (v === h.n) return true;
    for (let w = 0; w < g.n; w++) {
      if ((used >> w) & 1 || bits(G[w]) < bits(H[v])) continue;
      if (at.some((x, u) => (H[v] >> u) & 1 && !((G[w] >> x) & 1))) continue;
      at.push(w);
      if (go(used | (1 << w))) return true;
      at.pop();
    }
    return false;
  };
  return go(0) ? at : null;
}

/**
 * Whether deleting and contracting can turn g into h, exactly, for g of at most 11 vertices. Returns for each
 * vertex of h the connected set of vertices of g that shrinks to it.
 */
export function findMinor(g: Graph, h: Graph): number[][] | null {
  if (g.n > 11) throw new Error('findMinor: at most 11 vertices');
  // Sets of vertices are kept as bits. Each way of merging is met once: its key gives every vertex the least of its set.
  const near = masks(g);
  const need = masks(h).map(bits);
  const H = masks(h);
  const seen = new Set<number>();
  const at: number[] = [];
  const place = (rows: readonly number[], used: number): boolean => {
    const v = at.length;
    if (v === h.n) return true;
    for (let w = 0; w < rows.length; w++) {
      if ((used >> w) & 1 || bits(rows[w]) < need[v]) continue;
      if (at.some((x, u) => (H[v] >> u) & 1 && !((rows[w] >> x) & 1))) continue;
      at.push(w);
      if (place(rows, used | (1 << w))) return true;
      at.pop();
    }
    return false;
  };
  const go = (sets: readonly number[]): number[][] | null => {
    if (sets.length < h.n) return null;
    let key = 0;
    for (let v = 0; v < g.n; v++) key = key * 12 + sets.findIndex((s) => (s >> v) & 1);
    if (seen.has(key)) return null;
    seen.add(key);
    const rows = sets.map((s, i) => {
      let reach = 0;
      for (let v = 0; v < g.n; v++) if ((s >> v) & 1) reach |= near[v];
      return sets.reduce((row, t, j) => (j !== i && t & reach ? row | (1 << j) : row), 0);
    });
    if (rows.reduce((sum, r) => sum + bits(r), 0) < 2 * h.edges.length) return null;
    at.length = 0;
    if (place(rows, 0)) return at.map((i) => Array.from({ length: g.n }, (_, v) => v).filter((v) => (sets[i] >> v) & 1));
    if (sets.length === h.n) return null;
    for (let a = 0; a < sets.length; a++) {
      for (let b = a + 1; b < sets.length; b++) {
        if (!((rows[a] >> b) & 1)) continue;
        // Sets stay in the order of their least vertices, so equal mergings have equal keys.
        const found = go(sets.map((s, i) => (i === a ? s | sets[b] : s)).filter((_, i) => i !== b));
        if (found) return found;
      }
    }
    return null;
  };
  return go(Array.from({ length: g.n }, (_, i) => 1 << i));
}

/**
 * The treewidth and an order of elimination that attains it, by the subset method of Bodlaender and others
 * (2012), for at most 16 vertices. Removing a vertex joins all its remaining neighbours to one another; the
 * width is the most neighbours that any vertex has when it goes.
 */
export function treewidth(g: Graph): { width: number; order: number[] } {
  const n = g.n;
  if (n > 16) throw new Error('treewidth: at most 16 vertices');
  if (!n) return { width: -1, order: [] };
  const adj = masks(g);
  /** Neighbours of v outside the set s once s has gone: those reached through s. */
  const after = (s: number, v: number) => {
    let seen = 1 << v;
    let border = adj[v];
    for (;;) {
      const go = border & s & ~seen;
      if (!go) return bits(border & ~s & ~(1 << v));
      const w = 31 - Math.clz32(go);
      seen |= 1 << w;
      border |= adj[w];
    }
  };
  const best = new Int8Array(1 << n).fill(-1);
  const last = new Int8Array(1 << n);
  for (let s = 1; s < 1 << n; s++) {
    let least = 99;
    for (let v = 0; v < n; v++) {
      if (!((s >> v) & 1)) continue;
      const before = s ^ (1 << v);
      if (best[before] >= least) continue;
      const w = Math.max(best[before], after(before, v));
      if (w < least) {
        least = w;
        last[s] = v;
      }
    }
    best[s] = least;
  }
  const order: number[] = [];
  for (let s = (1 << n) - 1; s; s ^= 1 << last[s]) order.push(last[s]);
  return { width: best[(1 << n) - 1], order: order.reverse() };
}

/** Bags of vertices joined as a tree, from an order of elimination, with bags inside a neighbouring bag dropped. */
export function treeOfBags(g: Graph, order: readonly number[]): { bags: number[][]; links: [number, number][] } {
  const adj = Array.from({ length: g.n }, () => new Set<number>());
  for (const [a, b] of g.edges) {
    adj[a].add(b);
    adj[b].add(a);
  }
  const when = new Array<number>(g.n);
  order.forEach((v, i) => (when[v] = i));
  const bags = order.map((v) => {
    const later = [...adj[v]].filter((w) => when[w] > when[v]);
    for (const a of later) for (const b of later) if (a !== b) adj[a].add(b);
    return [v, ...later];
  });
  // Each bag hangs on the bag of the member that goes next.
  let links = bags.flatMap(([, ...later], i): [number, number][] => (later.length ? [[i, Math.min(...later.map((w) => when[w]))]] : i < g.n - 1 ? [[i, i + 1]] : []));
  const alive = bags.map(() => true);
  for (let done = false; !done; ) {
    done = true;
    for (const [i, j] of links) {
      const [small, big] = bags[i].every((v) => bags[j].includes(v)) ? [i, j] : bags[j].every((v) => bags[i].includes(v)) ? [j, i] : [-1, -1];
      if (small < 0) continue;
      alive[small] = false;
      links = links.flatMap(([a, b]): [number, number][] => {
        const [x, y] = [a === small ? big : a, b === small ? big : b];
        return x === y ? [] : [[x, y]];
      });
      done = false;
      break;
    }
  }
  const names = new Map(alive.flatMap((a, i) => (a ? [i] : [])).map((i, k) => [i, k]));
  return { bags: bags.filter((_, i) => alive[i]).map((b) => [...b].sort((x, y) => x - y)), links: links.map(([a, b]) => [names.get(a)!, names.get(b)!]) };
}

/** The vertices that the robber can reach from v when the given vertices are watched. */
export function territory(adj: readonly number[], v: number, watched: number): number {
  let area = 1 << v;
  for (let front = area; front; ) {
    const w = 31 - Math.clz32(front);
    front ^= 1 << w;
    const more = adj[w] & ~watched & ~area;
    area |= more;
    front |= more;
  }
  return area;
}

/**
 * Cops in helicopters against a fast robber who sees them coming (Seymour and Thomas, 1993). Works out, for a
 * number of cops, every position from which the robber can stay free for ever, and with it a best reply.
 * The cops win exactly when they outnumber the treewidth.
 */
export function pursuit(g: Graph, cops: number): { safe: (watched: number, area: number) => boolean; flee: (area: number, before: number, after: number) => number[] } {
  if (g.n > 14) throw new Error('pursuit: at most 14 vertices');
  const adj = masks(g);
  const full = (1 << g.n) - 1;
  const sets: number[] = [];
  for (let s = 0; s <= full; s++) if (bits(s) <= cops) sets.push(s);
  const areas = new Map<number, number[]>();
  for (const s of sets) {
    const list: number[] = [];
    for (let left = full & ~s; left; ) {
      const a = territory(adj, 31 - Math.clz32(left), s);
      list.push(a);
      left &= ~a;
    }
    areas.set(s, list);
  }
  const safe = new Set<number>();
  const key = (s: number, a: number) => s * 16384 + a;
  for (const [s, list] of areas) for (const a of list) safe.add(key(s, a));
  // While the cops fly, only those who stay on the ground bar the way.
  const after = (area: number, before: number, next: number) => {
    const v = 31 - Math.clz32(area);
    const reach = territory(adj, v, before & next);
    return areas.get(next)!.filter((a) => a & reach);
  };
  // Moving one cop at a time is enough for the cops, so only such moves need checking.
  for (let changed = true; changed; ) {
    changed = false;
    for (const [s, list] of areas) {
      for (const a of list) {
        if (!safe.has(key(s, a))) continue;
        let caught = false;
        for (let v = 0; v < g.n && !caught; v++) {
          const next = s ^ (1 << v);
          if (bits(next) > cops) continue;
          caught = after(a, s, next).every((b) => !safe.has(key(next, b)));
        }
        if (caught) {
          safe.delete(key(s, a));
          changed = true;
        }
      }
    }
  }
  return { safe: (s, a) => safe.has(key(s, a)), flee: after };
}
