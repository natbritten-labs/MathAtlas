/**
 * Closed triangulated surfaces as lists of triangles, with the moves that change a triangulation
 * without changing the surface (subdivide a triangle, split an edge, flip an edge) and the
 * connected sum, which does change it. V − E + F is recomputed after every move.
 */

type Tri = [number, number, number];

export interface Triangulation {
  /** Vertex ids are 0 … n − 1. */
  n: number;
  tris: Tri[];
}

export const MAX_TRIANGLES = 240;

const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);

export function edgesOf(t: Triangulation): [number, number][] {
  const seen = new Map<string, [number, number]>();
  for (const [a, b, c] of t.tris) {
    for (const [x, y] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = key(x, y);
      if (!seen.has(k)) seen.set(k, x < y ? [x, y] : [y, x]);
    }
  }
  return [...seen.values()];
}

/** Triangles around each edge. */
function edgeTris(t: Triangulation): Map<string, number[]> {
  const m = new Map<string, number[]>();
  t.tris.forEach(([a, b, c], i) => {
    for (const [x, y] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = key(x, y);
      const list = m.get(k) ?? [];
      list.push(i);
      m.set(k, list);
    }
  });
  return m;
}

export function counts(t: Triangulation) {
  const used = new Set(t.tris.flat());
  const V = used.size;
  const E = edgesOf(t).length;
  const F = t.tris.length;
  return { V, E, F, chi: V - E + F };
}

/**
 * Is this a closed surface? Every edge in exactly two triangles, no repeated triangle, and the
 * triangles round each vertex forming a single cycle.
 */
export function isClosedSurface(t: Triangulation): boolean {
  const triKeys = new Set<string>();
  for (const tri of t.tris) {
    if (new Set(tri).size < 3) return false;
    const k = tri.slice().sort((x, y) => x - y).join(',');
    if (triKeys.has(k)) return false;
    triKeys.add(k);
  }
  for (const list of edgeTris(t).values()) if (list.length !== 2) return false;
  // Vertex links: the edges opposite v in its triangles must form one cycle.
  const link = new Map<number, [number, number][]>();
  for (const [a, b, c] of t.tris) {
    for (const [v, x, y] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]) {
      const l = link.get(v) ?? [];
      l.push([x, y]);
      link.set(v, l);
    }
  }
  for (const edges of link.values()) {
    const adj = new Map<number, number[]>();
    for (const [x, y] of edges) {
      adj.set(x, [...(adj.get(x) ?? []), y]);
      adj.set(y, [...(adj.get(y) ?? []), x]);
    }
    if ([...adj.values()].some((l) => l.length !== 2)) return false;
    // Connected?
    const start = edges[0][0];
    const seen = new Set([start]);
    const stack = [start];
    while (stack.length) {
      for (const w of adj.get(stack.pop()!)!) {
        if (seen.has(w)) continue;
        seen.add(w);
        stack.push(w);
      }
    }
    if (seen.size !== adj.size) return false;
  }
  return true;
}

/** Orient the triangles consistently if possible (each shared edge used in opposite directions). */
export function isOrientable(t: Triangulation): boolean {
  const sign = new Array<number>(t.tris.length).fill(0);
  const et = edgeTris(t);
  // Direction of edge x→y in triangle i, given its sign: +1 if x→y appears in its cyclic order.
  const dir = (i: number, x: number, y: number) => {
    const [a, b, c] = t.tris[i];
    const fwd = (a === x && b === y) || (b === x && c === y) || (c === x && a === y);
    return fwd ? 1 : -1;
  };
  for (let s = 0; s < t.tris.length; s++) {
    if (sign[s]) continue;
    sign[s] = 1;
    const queue = [s];
    while (queue.length) {
      const i = queue.shift()!;
      const [a, b, c] = t.tris[i];
      for (const [x, y] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        for (const j of et.get(key(x, y)) ?? []) {
          if (j === i) continue;
          // Need sign[i]·dir(i) = −sign[j]·dir(j).
          const need = -(sign[i] * dir(i, x, y)) * dir(j, x, y);
          if (!sign[j]) {
            sign[j] = need;
            queue.push(j);
          } else if (sign[j] !== need) return false;
        }
      }
    }
  }
  return true;
}

export function isConnected(t: Triangulation): boolean {
  if (!t.tris.length) return false;
  const et = edgeTris(t);
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const i = stack.pop()!;
    const [a, b, c] = t.tris[i];
    for (const [x, y] of [
      [a, b],
      [b, c],
      [c, a],
    ])
      for (const j of et.get(key(x, y)) ?? []) {
        if (seen.has(j)) continue;
        seen.add(j);
        stack.push(j);
      }
  }
  return seen.size === t.tris.length;
}

/** Name of a closed connected surface. */
export function surfaceName(chi: number, orientable: boolean): string {
  if (orientable) {
    const g = (2 - chi) / 2;
    return g === 0 ? 'sphere' : g === 1 ? 'torus' : `genus ${g} surface (${g} tori joined)`;
  }
  const k = 2 - chi;
  return k === 1 ? 'projective plane' : k === 2 ? 'Klein bottle' : `${k} projective planes joined`;
}

/** The boundary of a tetrahedron. */
export const SPHERE: Triangulation = { n: 4, tris: [[0, 1, 2], [0, 3, 1], [1, 3, 2], [2, 3, 0]] };

/** The seven-vertex torus (Császár's polyhedron of 1949 realises it in space): triangles {i, i+1, i+3} and {i, i+2, i+3} mod 7. */
export const TORUS: Triangulation = {
  n: 7,
  tris: Array.from({ length: 7 }, (_, i) => [
    [i, (i + 1) % 7, (i + 3) % 7] as Tri,
    [i, (i + 3) % 7, (i + 2) % 7] as Tri,
  ]).flat(),
};

/** The six-vertex projective plane: half an icosahedron, opposite points identified. */
export const PROJECTIVE: Triangulation = {
  n: 6,
  tris: [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 4],
    [0, 4, 5],
    [0, 5, 1],
    [1, 2, 4],
    [2, 3, 5],
    [3, 4, 1],
    [4, 5, 2],
    [5, 1, 3],
  ],
};

/** Add a vertex inside triangle i: one triangle becomes three. V+1, E+3, F+2. */
export function subdivideTriangle(t: Triangulation, i: number): Triangulation {
  const [a, b, c] = t.tris[i];
  const v = t.n;
  const tris = t.tris.filter((_, k) => k !== i);
  tris.push([a, b, v], [b, c, v], [c, a, v]);
  return { n: t.n + 1, tris };
}

/** Add a vertex in the middle of edge (a, b): its two triangles become four. V+1, E+3, F+2. */
export function splitEdge(t: Triangulation, a: number, b: number): Triangulation {
  const v = t.n;
  const tris: Tri[] = [];
  for (const tri of t.tris) {
    const ia = tri.indexOf(a);
    const ib = tri.indexOf(b);
    if (ia < 0 || ib < 0) {
      tris.push(tri);
      continue;
    }
    // Replace the triangle by two, each keeping its orientation.
    const t1 = tri.slice() as Tri;
    t1[ib] = v;
    const t2 = tri.slice() as Tri;
    t2[ia] = v;
    tris.push(t1, t2);
  }
  return { n: t.n + 1, tris };
}

/**
 * Flip edge (a, b): the two triangles a b c and b a d become c d a and d c b. Not allowed when c
 * and d are already joined (the result would not be a triangulation) or a or b would be left with
 * only two triangles. Returns null when the flip is not allowed.
 */
export function flipEdge(t: Triangulation, a: number, b: number): Triangulation | null {
  const around = t.tris.map((tri, i) => ({ tri, i })).filter(({ tri }) => tri.includes(a) && tri.includes(b));
  if (around.length !== 2) return null;
  const third = (tri: Tri) => tri.find((x) => x !== a && x !== b)!;
  const c = third(around[0].tri);
  const d = third(around[1].tri);
  if (c === d) return null;
  if (edgesOf(t).some(([x, y]) => (x === c && y === d) || (x === d && y === c))) return null;
  const degree = (v: number) => t.tris.filter((tri) => tri.includes(v)).length;
  if (degree(a) <= 3 || degree(b) <= 3) return null;
  // Keep orientation: in triangle 0, find the order a→b or b→a.
  const [p, q, r] = around[0].tri;
  const fwd = (p === a && q === b) || (q === a && r === b) || (r === a && p === b);
  const [x, y] = fwd ? [a, b] : [b, a];
  // Triangle 0 is x y c (cyclically); triangle 1 is y x d. New: x d c and y c d.
  const tris = t.tris.filter((_, k) => k !== around[0].i && k !== around[1].i);
  tris.push([x, d, c], [y, c, d]);
  return { n: t.n, tris };
}

/**
 * Connected sum: remove a triangle from each surface and glue the two triangular holes together.
 * V = V₁ + V₂ − 3, E = E₁ + E₂ − 3, F = F₁ + F₂ − 2, so χ = χ₁ + χ₂ − 2. If both surfaces are
 * orientable the holes are glued so that the result is too.
 */
export function connectedSum(s: Triangulation, t: Triangulation, i = 0, j = 0): Triangulation {
  const [a, b, c] = s.tris[i];
  const [x, y, z] = t.tris[j];
  const attempt = (map: Map<number, number>) => {
    let next = s.n;
    const relabel = new Map<number, number>();
    for (let v = 0; v < t.n; v++) relabel.set(v, map.has(v) ? map.get(v)! : next++);
    const tris: Tri[] = [...s.tris.filter((_, k) => k !== i), ...t.tris.filter((_, k) => k !== j).map((tri) => tri.map((v) => relabel.get(v)!) as Tri)];
    return { n: next, tris };
  };
  // Reversed: x→a, y→c, z→b makes the boundaries run opposite ways, keeping orientations.
  const reversed = attempt(
    new Map([
      [x, a],
      [y, c],
      [z, b],
    ]),
  );
  if (!(isOrientable(s) && isOrientable(t)) || isOrientable(reversed)) return reversed;
  return attempt(
    new Map([
      [x, a],
      [y, b],
      [z, c],
    ]),
  );
}

/** Drop unused vertex ids so they run 0 … n − 1. */
export function compact(t: Triangulation): Triangulation {
  const used = [...new Set(t.tris.flat())].sort((p, q) => p - q);
  const map = new Map(used.map((v, k) => [v, k]));
  return { n: used.length, tris: t.tris.map((tri) => tri.map((v) => map.get(v)!) as Tri) };
}

/**
 * A spring layout of the vertex–edge graph, for drawing: deterministic, warm-started from `prev`
 * where given, and capped at a fixed number of iterations.
 */
export function layout(t: Triangulation, prev: Map<number, [number, number]> = new Map(), iterations = 160): Map<number, [number, number]> {
  const verts = [...new Set(t.tris.flat())].sort((p, q) => p - q);
  const edges = edgesOf(t);
  const nbrs = new Map<number, number[]>();
  for (const [p, q] of edges) {
    nbrs.set(p, [...(nbrs.get(p) ?? []), q]);
    nbrs.set(q, [...(nbrs.get(q) ?? []), p]);
  }
  const pos = new Map<number, [number, number]>();
  verts.forEach((v, k) => {
    const old = prev.get(v);
    if (old) pos.set(v, [old[0], old[1]]);
    else {
      // New vertices start at the middle of their placed neighbours, nudged by their id.
      const placed = (nbrs.get(v) ?? []).map((w) => prev.get(w)).filter((p): p is [number, number] => !!p);
      if (placed.length) {
        const cx = placed.reduce((s, p) => s + p[0], 0) / placed.length;
        const cy = placed.reduce((s, p) => s + p[1], 0) / placed.length;
        pos.set(v, [cx + 0.02 * Math.cos(v * 2.4), cy + 0.02 * Math.sin(v * 2.4)]);
      } else {
        const a = (2 * Math.PI * k) / verts.length;
        pos.set(v, [0.8 * Math.cos(a), 0.8 * Math.sin(a)]);
      }
    }
  });
  const n = verts.length;
  const ideal = 1.6 / Math.sqrt(Math.max(n, 1));
  for (let it = 0; it < iterations; it++) {
    const step = 0.08 * (1 - it / iterations) + 0.005;
    const force = new Map<number, [number, number]>(verts.map((v) => [v, [0, 0]]));
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const A = pos.get(verts[p])!;
        const B = pos.get(verts[q])!;
        let dx = A[0] - B[0];
        let dy = A[1] - B[1];
        let d2 = dx * dx + dy * dy;
        if (d2 < 1e-9) {
          dx = 1e-3 * (p - q);
          dy = 1e-3;
          d2 = dx * dx + dy * dy;
        }
        const f = (ideal * ideal) / d2;
        const fa = force.get(verts[p])!;
        const fb = force.get(verts[q])!;
        fa[0] += dx * f;
        fa[1] += dy * f;
        fb[0] -= dx * f;
        fb[1] -= dy * f;
      }
    }
    for (const [p, q] of edges) {
      const A = pos.get(p)!;
      const B = pos.get(q)!;
      const dx = A[0] - B[0];
      const dy = A[1] - B[1];
      const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      const f = d / ideal;
      const fa = force.get(p)!;
      const fb = force.get(q)!;
      fa[0] -= dx * f;
      fa[1] -= dy * f;
      fb[0] += dx * f;
      fb[1] += dy * f;
    }
    for (const v of verts) {
      const p = pos.get(v)!;
      const f = force.get(v)!;
      // Gentle pull to the centre keeps the picture in frame.
      f[0] -= p[0] * 0.3;
      f[1] -= p[1] * 0.3;
      const len = Math.hypot(f[0], f[1]);
      const k = len > 0 ? Math.min(step, len) / len : 0;
      p[0] += f[0] * k;
      p[1] += f[1] * k;
    }
  }
  // Fit into [−1, 1]².
  let m = 1e-9;
  for (const p of pos.values()) m = Math.max(m, Math.abs(p[0]), Math.abs(p[1]));
  for (const p of pos.values()) {
    p[0] /= m;
    p[1] /= m;
  }
  return pos;
}
