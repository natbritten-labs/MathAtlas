import { components, degrees, makeGraph, neighbours, type Edge, type Graph, type Pt } from './graph';
import { weakPoints } from './connectivity';

/**
 * Drawing graphs in the plane. The test is the one of Demoucron, Malgrange and Pertuiset (1964): draw a
 * cycle, then keep adding a path across some face, always for the piece with the fewest faces to choose
 * from. It either ends with a drawing, given by its faces, or with a piece that fits nowhere.
 */

/** Faces of a drawing of a 2-connected planar graph, each as its boundary in order, or null when there is none. */
export function facesOf2Connected(g: Graph): number[][] | null {
  const adj = neighbours(g);
  if (g.n < 3) return null;
  if (g.edges.length > 3 * g.n - 6) return null;
  const start = someCycle(adj);
  if (!start) return null;
  const drawn = new Array<boolean>(g.n).fill(false);
  const has = new Set<number>();
  const key = (a: number, b: number) => (a < b ? a * g.n + b : b * g.n + a);
  const draw = (route: readonly number[], closed: boolean) => {
    route.forEach((v, i) => {
      drawn[v] = true;
      if (i || closed) has.add(key(v, route[(i || route.length) - 1]));
    });
  };
  draw(start, true);
  let faces: number[][] = [start, [...start].reverse()];
  while (has.size < g.edges.length) {
    // Pieces: single edges between drawn vertices, and components of the rest with the vertices they hang on.
    const pieces: { ends: Set<number>; inside: Set<number>; edge?: Edge }[] = [];
    for (const [a, b] of g.edges) if (drawn[a] && drawn[b] && !has.has(key(a, b))) pieces.push({ ends: new Set([a, b]), inside: new Set(), edge: [a, b] });
    const seen = new Array<boolean>(g.n).fill(false);
    for (let s = 0; s < g.n; s++) {
      if (drawn[s] || seen[s]) continue;
      const piece = { ends: new Set<number>(), inside: new Set<number>([s]) };
      const stack = [s];
      seen[s] = true;
      while (stack.length) {
        for (const w of adj[stack.pop()!]) {
          if (drawn[w]) piece.ends.add(w);
          else if (!seen[w]) {
            seen[w] = true;
            piece.inside.add(w);
            stack.push(w);
          }
        }
      }
      pieces.push(piece);
    }
    const sets = faces.map((f) => new Set(f));
    let pick: { piece: (typeof pieces)[number]; face: number; choices: number } | null = null;
    for (const piece of pieces) {
      let face = -1;
      let choices = 0;
      sets.forEach((f, i) => {
        if ([...piece.ends].every((v) => f.has(v))) {
          face = i;
          choices++;
        }
      });
      if (!choices) return null;
      if (!pick || choices < pick.choices) pick = { piece, face, choices };
      if (choices === 1) break;
    }
    const { piece, face } = pick!;
    const route = piece.edge ? [...piece.edge] : pathThrough(adj, piece.ends, piece.inside);
    draw(route, false);
    const f = faces[face];
    const i = f.indexOf(route[0]);
    const turned = [...f.slice(i), ...f.slice(0, i)];
    const j = turned.indexOf(route[route.length - 1]);
    faces = [...faces.filter((_, k) => k !== face), [...turned.slice(0, j), ...[...route].reverse().slice(0, -1)], [...route.slice(0, -1), ...turned.slice(j)]];
  }
  return faces;
}

function someCycle(adj: readonly number[][]): number[] | null {
  const parent = new Array<number>(adj.length).fill(-2);
  const stack: [number, number][] = [[0, -1]];
  const depth = new Array<number>(adj.length).fill(0);
  while (stack.length) {
    const [v, p] = stack.pop()!;
    if (parent[v] !== -2) continue;
    parent[v] = p;
    depth[v] = p < 0 ? 0 : depth[p] + 1;
    for (const w of adj[v]) {
      if (w === p) continue;
      if (parent[w] === -2) stack.push([w, v]);
      else if (depth[w] < depth[v]) {
        const cycle = [v];
        while (cycle[cycle.length - 1] !== w) cycle.push(parent[cycle[cycle.length - 1]]);
        return cycle;
      }
    }
  }
  return null;
}

/** A path between two of the ends, through the inside of the piece. */
function pathThrough(adj: readonly number[][], ends: ReadonlySet<number>, inside: ReadonlySet<number>): number[] {
  const s = [...ends][0];
  const from = new Map<number, number>([[s, -1]]);
  const queue = [s];
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i];
    for (const w of adj[v]) {
      if (from.has(w) || (v === s && !inside.has(w)) || !(inside.has(w) || ends.has(w))) continue;
      from.set(w, v);
      if (ends.has(w)) {
        const route = [w];
        while (from.get(route[route.length - 1])! >= 0) route.push(from.get(route[route.length - 1])!);
        return route;
      }
      queue.push(w);
    }
  }
  throw new Error('pathThrough: the graph is not 2-connected');
}

/** Adds edges that keep a planar graph planar until it is connected and has no cut vertex. */
function reinforce(g: Graph): Graph {
  let h = g;
  const { of, count } = components(h);
  for (let c = 1; c < count; c++) h = makeGraph(h.n, [...h.edges, [of.indexOf(0), of.indexOf(c)]]);
  for (;;) {
    const v = weakPoints(h).cutVertices[0];
    if (v === undefined) return h;
    // Neighbours of v on two sides of it can be joined past v, side by side with it.
    const rest = components(makeGraph(h.n, h.edges.filter((e) => !e.includes(v)))).of;
    const near = neighbours(h)[v];
    h = makeGraph(h.n, [...h.edges, [near[0], near.find((w) => rest[w] !== rest[near[0]])!]]);
  }
}

export function isPlanar(g: Graph): boolean {
  if (g.n < 5) return true;
  if (g.edges.length > 3 * g.n - 6) return false;
  return facesOf2Connected(reinforce(g)) !== null;
}

/** Faces of a drawing of the graph with a few edges added, so that every face is a cycle. */
function sturdyFaces(g: Graph): { graph: Graph; faces: number[][] } | null {
  if (g.n < 3) return null;
  const graph = reinforce(g);
  const faces = facesOf2Connected(graph);
  return faces && { graph, faces };
}

/** Solves A x = b for a small dense system, both sides of `rhs` at once. */
function solve(A: number[][], rhs: number[][]): number[][] {
  const n = A.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    [rhs[c], rhs[p]] = [rhs[p], rhs[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (!f) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      for (let k = 0; k < rhs[r].length; k++) rhs[r][k] -= f * rhs[c][k];
    }
  }
  for (let c = n - 1; c >= 0; c--) {
    for (let k = 0; k < rhs[c].length; k++) {
      for (let j = c + 1; j < n; j++) rhs[c][k] -= A[c][j] * rhs[j][k];
      rhs[c][k] /= A[c][c];
    }
  }
  return rhs;
}

/** Tutte's springs (1963): the outer face is pinned to a convex shape and every other vertex settles at the average of its neighbours. */
export function springDrawing(g: Graph, outer: readonly number[], pins: readonly Pt[], weight: (a: number, b: number) => number = () => 1): Pt[] {
  const pinned = new Map(outer.map((v, i) => [v, pins[i]]));
  const free = Array.from({ length: g.n }, (_, i) => i).filter((v) => !pinned.has(v));
  const at = new Map(free.map((v, i) => [v, i]));
  const A = free.map(() => new Array<number>(free.length).fill(0));
  const b = free.map(() => [0, 0]);
  const add = (v: number, w: number) => {
    const i = at.get(v);
    if (i === undefined) return;
    const k = weight(v, w);
    A[i][i] += k;
    const j = at.get(w);
    if (j !== undefined) A[i][j] -= k;
    else {
      b[i][0] += k * pinned.get(w)![0];
      b[i][1] += k * pinned.get(w)![1];
    }
  };
  for (const [v, w] of g.edges) {
    add(v, w);
    add(w, v);
  }
  // A vertex with no edges would leave the system without an answer: it rests in the middle.
  A.forEach((r, i) => r[i] === 0 && (r[i] = 1));
  const x = solve(A, b);
  return Array.from({ length: g.n }, (_, v): Pt => pinned.get(v) ?? [x[at.get(v)!][0], x[at.get(v)!][1]]);
}

/**
 * A drawing with straight edges and no crossings, or null when the graph is not planar. Every face but the
 * outer one gets a vertex of its own joined to its corners, which makes Tutte's theorem apply; those extra
 * vertices are then dropped. A few rounds of re-weighting and then `spread` give the vertices room.
 */
export function flatDrawing(g: Graph): Pt[] | null {
  if (g.n === 0) return [];
  if (g.n < 3) return g.n === 1 ? [[0, 0]] : [[-0.6, 0], [0.6, 0]];
  const sturdy = sturdyFaces(g);
  if (!sturdy) return null;
  const { graph, faces } = sturdy;
  // The longest face goes outside.
  const outside = faces.reduce((a, f, i) => (f.length > faces[a].length ? i : a), 0);
  const outer = faces[outside];
  const pairs: number[][] = graph.edges.map((e) => [...e]);
  let n = graph.n;
  faces.forEach((f, i) => {
    if (i === outside) return;
    for (const v of f) pairs.push([v, n]);
    n++;
  });
  // A chord between two outer vertices with nothing beyond it would fold flat; stars in each face prevent it.
  const full = makeGraph(n, pairs);
  const pins = outer.map((_, i): Pt => [0.92 * Math.sin((2 * Math.PI * i) / outer.length), -0.92 * Math.cos((2 * Math.PI * i) / outer.length)]);
  let at = springDrawing(full, outer, pins);
  let good = at;
  for (let r = 0; r < 6; r++) {
    // Any positive weights give a drawing without crossings. Long springs are made stiffer.
    const w = new Map<number, number>();
    for (const [a, b] of full.edges) {
      const d = Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]);
      w.set(a * n + b, Math.min(1e5, Math.max(1e-5, d)));
    }
    at = springDrawing(full, outer, pins, (a, b) => w.get(a < b ? a * n + b : b * n + a)!);
    if (crossings(g, at).length === 0) good = at;
  }
  return spread(g, good.slice(0, g.n));
}

/**
 * The same drawing turned inside out, so that a chosen face goes round the outside. Null when that face
 * meets a vertex twice, or when the edges would not all come out straight.
 */
export function faceOutside(g: Graph, walks: readonly (readonly number[])[], chosen: number): Pt[] | null {
  const outer = walks[chosen];
  if (outer.length < 3 || new Set(outer).size < outer.length) return null;
  const pairs: number[][] = g.edges.map((e) => [...e]);
  let n = g.n;
  walks.forEach((f, i) => {
    if (i === chosen) return;
    for (const v of f) pairs.push([v, n]);
    n++;
  });
  const pins = outer.map((_, i): Pt => [0.92 * Math.sin((2 * Math.PI * i) / outer.length), -0.92 * Math.cos((2 * Math.PI * i) / outer.length)]);
  const at = springDrawing(makeGraph(n, pairs), outer, pins).slice(0, g.n);
  return crossings(g, at).length ? null : spread(g, at);
}

const fromSegment = (p: Pt, a: Pt, b: Pt) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};

/** Moves the vertices of a drawing apart, and away from edges, one small step at a time and never through an edge. */
function spread(g: Graph, start: readonly Pt[]): Pt[] {
  const at = [...start];
  const adj = neighbours(g);
  const energy = (v: number, p: Pt) => {
    let e = 0;
    for (let w = 0; w < g.n; w++) if (w !== v) e += 0.05 / (Math.hypot(p[0] - at[w][0], p[1] - at[w][1]) + 1e-9);
    for (const w of adj[v]) e += 0.6 * Math.hypot(p[0] - at[w][0], p[1] - at[w][1]) ** 2;
    for (const [a, b] of g.edges) {
      if (a !== v && b !== v) e += 0.02 / (fromSegment(p, at[a], at[b]) + 1e-9);
      else for (let w = 0; w < g.n; w++) if (w !== a && w !== b) e += 0.02 / (fromSegment(at[w], p, at[a === v ? b : a]) + 1e-9);
    }
    return e;
  };
  const clear = (v: number, p: Pt) => adj[v].every((w) => g.edges.every(([a, b]) => a === v || b === v || a === w || b === w || !segmentsMeet(p, at[w], at[a], at[b])));
  const step = new Array<number>(g.n).fill(0.2);
  for (let round = 0; round < 70; round++) {
    for (let v = 0; v < g.n; v++) {
      const now = energy(v, at[v]);
      let moved = false;
      for (let k = 0; k < 6 && !moved; k++) {
        const t = 2.399963 * (round * 6 + k) + v;
        const p: Pt = [at[v][0] + step[v] * Math.cos(t), at[v][1] + step[v] * Math.sin(t)];
        if (Math.max(Math.abs(p[0]), Math.abs(p[1])) > 0.93 || energy(v, p) >= now || !clear(v, p)) continue;
        // The way there has to be clear too, or a vertex could hop out of its face.
        if (g.edges.some(([a, b]) => a !== v && b !== v && segmentsMeet(at[v], p, at[a], at[b]))) continue;
        at[v] = p;
        moved = true;
      }
      step[v] = Math.min(0.3, Math.max(1e-4, step[v] * (moved ? 1.3 : 0.6)));
    }
  }
  return at;
}

const turn = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Whether two straight segments with no end in common meet. */
export function segmentsMeet(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const [p, q, r, s] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)];
  if (((p > 0 && q < 0) || (p < 0 && q > 0)) && ((r > 0 && s < 0) || (r < 0 && s > 0))) return true;
  const on = (o: Pt, e: Pt, x: Pt) => Math.min(o[0], e[0]) <= x[0] && x[0] <= Math.max(o[0], e[0]) && Math.min(o[1], e[1]) <= x[1] && x[1] <= Math.max(o[1], e[1]);
  return (p === 0 && on(a, b, c)) || (q === 0 && on(a, b, d)) || (r === 0 && on(c, d, a)) || (s === 0 && on(c, d, b));
}

/** Pairs of edges that cross in a drawing with straight edges. Edges that share an end count only when one lies along the other. */
export function crossings(g: Graph, at: readonly Pt[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < g.edges.length; i++) {
    const [a, b] = g.edges[i];
    for (let j = i + 1; j < g.edges.length; j++) {
      const [c, d] = g.edges[j];
      const shared = a === c || a === d ? a : b === c || b === d ? b : -1;
      if (shared < 0) {
        if (segmentsMeet(at[a], at[b], at[c], at[d])) out.push([i, j]);
        continue;
      }
      const [p, q] = [a === shared ? b : a, c === shared ? d : c];
      const [u, v, o] = [at[p], at[q], at[shared]];
      if (Math.abs(turn(o, u, v)) < 1e-12 && (u[0] - o[0]) * (v[0] - o[0]) + (u[1] - o[1]) * (v[1] - o[1]) > 0) out.push([i, j]);
    }
  }
  return out;
}

/**
 * What makes a graph impossible to draw flat: edges forming K5 or K3,3 with extra vertices along the way
 * (Kuratowski, 1930). Edges are dropped one at a time while the rest still cannot be drawn; what is left is
 * that subgraph, exactly.
 */
export function kuratowski(g: Graph): { kind: 'K5' | 'K3,3'; edges: number[]; corners: number[] } | null {
  if (isPlanar(g)) return null;
  let kept = g.edges.map((_, i) => i);
  const planarWith = (list: readonly number[]) => isPlanar(makeGraph(g.n, list.map((i) => g.edges[i])));
  for (const i of [...kept]) {
    const less = kept.filter((k) => k !== i);
    if (!planarWith(less)) kept = less;
  }
  const d = degrees({ n: g.n, edges: kept.map((i) => g.edges[i]) });
  const corners = d.flatMap((k, v) => (k > 2 ? [v] : []));
  return { kind: corners.length === 5 ? 'K5' : 'K3,3', edges: kept, corners };
}

/**
 * The faces of a drawing with straight edges and no crossings, each as the walk round it with the face on
 * one side. The outer face is the walk whose signed area has the other sign. Works component by component.
 */
export function facesOfDrawing(g: Graph, at: readonly Pt[]): { walk: number[]; outer: boolean }[] {
  const round = neighbours(g).map((l, v) => l.sort((a, b) => Math.atan2(at[a][1] - at[v][1], at[a][0] - at[v][0]) - Math.atan2(at[b][1] - at[v][1], at[b][0] - at[v][0])));
  return traceFaces(round).map((walk) => {
    let area = 0;
    walk.forEach((v, i) => {
      const w = walk[(i + 1) % walk.length];
      area += at[v][0] * at[w][1] - at[w][0] * at[v][1];
    });
    return { walk, outer: area >= -1e-12 };
  });
}

/**
 * Walk round every face, given the order of the neighbours round each vertex: arrive at a vertex and leave
 * by the neighbour that comes next after the one you came from.
 */
export function traceFaces(round: readonly (readonly number[])[]): number[][] {
  const n = round.length;
  const seen = new Set<number>();
  const faces: number[][] = [];
  for (let v = 0; v < n; v++) {
    for (const w of round[v]) {
      if (seen.has(v * n + w)) continue;
      const walk: number[] = [];
      let [a, b] = [v, w];
      while (!seen.has(a * n + b)) {
        seen.add(a * n + b);
        walk.push(a);
        const next = round[b][(round[b].indexOf(a) + 1) % round[b].length];
        [a, b] = [b, next];
      }
      faces.push(walk);
    }
  }
  return faces;
}

/** A random planar graph: a triangulation grown inside a triangle, with some edges taken out again while it stays connected. */
export function randomPlanar(n: number, edges: number, rand: () => number): Graph {
  const pairs: number[][] = [[0, 1], [1, 2], [0, 2]];
  const triangles: number[][] = [[0, 1, 2], [0, 2, 1]];
  for (let v = 3; v < n; v++) {
    const k = Math.floor(rand() * triangles.length);
    const [a, b, c] = triangles[k];
    triangles.splice(k, 1, [a, b, v], [b, c, v], [a, c, v]);
    pairs.push([a, v], [b, v], [c, v]);
  }
  let g = makeGraph(n, pairs);
  while (g.edges.length > edges) {
    const { bridges } = weakPoints(g);
    const can = g.edges.map((_, i) => i).filter((i) => !bridges.includes(i));
    if (!can.length) break;
    const drop = can[Math.floor(rand() * can.length)];
    g = { n, edges: g.edges.filter((_, i) => i !== drop) };
  }
  return g;
}

/**
 * Coins for a planar graph (Koebe, 1936): round discs, one per vertex, that touch exactly where there is an
 * edge. Works on a triangulation; other planar graphs get extra coins in their faces first. The outer three
 * coins have size one, and Thurston's iteration adjusts every other radius until the coins round it close up.
 */
export function coins(g: Graph): { at: Pt[]; r: number[]; extra: number; outer: number[] } | null {
  if (g.n < 3) return null;
  const sturdy = sturdyFaces(g);
  if (!sturdy) return null;
  let { graph, faces } = sturdy;
  const shown = graph.n;
  // A coin in every face with more than three sides. One is enough where the corners are all different.
  const triangles: number[][] = [];
  const pairs = graph.edges.map((e) => [...e]);
  let n = shown;
  for (const f of faces) {
    if (f.length === 3) triangles.push(f);
    else {
      f.forEach((v, i) => {
        pairs.push([v, n]);
        triangles.push([v, f[(i + 1) % f.length], n]);
      });
      n++;
    }
  }
  graph = makeGraph(n, pairs);
  faces = triangles;
  // The outer triangle: one that touches as many extra coins as can be, so that they are the large ones.
  const outside = triangles.reduce((best, f, i) => (Math.max(...f) > Math.max(...triangles[best]) ? i : best), 0);
  const outer = new Set(triangles[outside]);
  const inner = triangles.filter((_, i) => i !== outside);
  // The coins round each vertex, in order.
  const next: Map<number, number>[] = Array.from({ length: n }, () => new Map());
  for (const [a, b, c] of inner) {
    next[a].set(b, c);
    next[b].set(c, a);
    next[c].set(a, b);
  }
  const petals = next.map((m, v) => {
    if (outer.has(v)) return [];
    const ringOf = [m.keys().next().value!];
    while (ringOf.length < m.size) ringOf.push(m.get(ringOf[ringOf.length - 1])!);
    return ringOf;
  });
  const r = new Array<number>(n).fill(1);
  const angle = (x: number, y: number, z: number) => Math.acos(Math.max(-1, Math.min(1, ((x + y) ** 2 + (x + z) ** 2 - (y + z) ** 2) / (2 * (x + y) * (x + z)))));
  for (let round = 0; round < 4000; round++) {
    let worst = 0;
    for (let v = 0; v < n; v++) {
      const p = petals[v];
      if (!p.length) continue;
      let sum = 0;
      for (let i = 0; i < p.length; i++) sum += angle(r[v], r[p[i]], r[p[(i + 1) % p.length]]);
      worst = Math.max(worst, Math.abs(sum - 2 * Math.PI));
      // Replace the ring by equal coins with the same total angle, then solve for the middle one.
      const s = Math.sin(sum / (2 * p.length));
      const same = (s / (1 - s)) * r[v];
      const t = Math.sin(Math.PI / p.length);
      r[v] = ((1 - t) / t) * same;
    }
    if (worst < 1e-10) break;
  }
  const at: (Pt | null)[] = new Array(n).fill(null);
  const [a, b, c] = triangles[outside];
  at[a] = [0, 0];
  at[b] = [r[a] + r[b], 0];
  // Third coins are set beside two that are down, always on the same side.
  const put = (p: number, q: number, w: number, side: number) => {
    const [P, Q] = [at[p]!, at[q]!];
    const dir = Math.atan2(Q[1] - P[1], Q[0] - P[0]) + side * angle(r[p], r[q], r[w]);
    at[w] = [P[0] + (r[p] + r[w]) * Math.cos(dir), P[1] + (r[p] + r[w]) * Math.sin(dir)];
  };
  put(a, b, c, 1);
  let left = inner.length;
  for (let moved = true; moved && left; ) {
    moved = false;
    for (const f of inner) {
      for (let k = 0; k < 3; k++) {
        const [p, q, w] = [f[k], f[(k + 1) % 3], f[(k + 2) % 3]];
        if (at[p] && at[q] && !at[w]) {
          put(p, q, w, -1);
          moved = true;
          left--;
        }
      }
    }
  }
  if (at.some((p) => !p)) return null;
  return { at: at as Pt[], r, extra: n - shown, outer: triangles[outside] };
}
