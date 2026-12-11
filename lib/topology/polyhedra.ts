/**
 * Polyhedra as lists of faces, for counting V − E + F.
 *
 * A polyhedron here is a set of 3D points and a list of faces, each a cycle of point indices
 * ordered anticlockwise as seen from outside. V, E and F are counted from the faces alone, so
 * every operation below changes the count only through the combinatorics it actually builds:
 *  - cutting off a corner replaces a vertex of degree d by a small d-gon (V + d − 1, E + d, F + 1);
 *  - raising a pyramid on a k-gon adds an apex and k triangles in place of the face
 *    (V + 1, E + k, F + k − 1);
 *  - drilling a tunnel insets two opposite faces and joins the insets by a ring of quadrilaterals,
 *    removing both insets (V + 2k, E + 5k, F + 3k − 2 for two k-gons), which lowers V − E + F by 2.
 * Each result is checked to be a closed surface: every edge lies on exactly two faces, traversed in
 * opposite directions.
 */

type V3 = [number, number, number];

export interface Polyhedron {
  points: V3[];
  faces: number[][];
  /** Tunnels drilled so far. */
  tunnels: number;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3): V3 => scale(a, 1 / (norm(a) || 1));
const lerp = (a: V3, b: V3, t: number): V3 => add(a, scale(sub(b, a), t));

function centroid(poly: Polyhedron, face: number[]): V3 {
  let c: V3 = [0, 0, 0];
  for (const i of face) c = add(c, poly.points[i]);
  return scale(c, 1 / face.length);
}

/** Outward unit normal of a face (Newell's method). */
function faceNormal(poly: Polyhedron, face: number[]): V3 {
  let n: V3 = [0, 0, 0];
  for (let i = 0; i < face.length; i++) {
    const a = poly.points[face[i]];
    const b = poly.points[face[(i + 1) % face.length]];
    n = add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]);
  }
  return unit(n);
}

/** Faces of the convex hull of a small point set, each face listing all its coplanar points. */
function hullFaces(points: V3[]): number[][] {
  const n = points.length;
  const faces: number[][] = [];
  const seen = new Set<string>();
  const eps = 1e-7;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        let normal = cross(sub(points[j], points[i]), sub(points[k], points[i]));
        if (norm(normal) < eps) continue;
        normal = unit(normal);
        const d = dot(normal, points[i]);
        let above = 0;
        let below = 0;
        for (const p of points) {
          const s = dot(normal, p) - d;
          if (s > eps) above++;
          else if (s < -eps) below++;
        }
        if (above && below) continue;
        if (above) normal = scale(normal, -1);
        const on = points.map((p, m) => [p, m] as const).filter(([p]) => Math.abs(dot(normal, p) - dot(normal, points[i])) < eps).map(([, m]) => m);
        const key = on.join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        // Order anticlockwise about the outward normal.
        const c = scale(on.reduce<V3>((acc, m) => add(acc, points[m]), [0, 0, 0]), 1 / on.length);
        const e1 = unit(sub(points[on[0]], c));
        const e2 = cross(normal, e1);
        on.sort((a, b) => {
          const pa = sub(points[a], c);
          const pb = sub(points[b], c);
          return Math.atan2(dot(pa, e2), dot(pa, e1)) - Math.atan2(dot(pb, e2), dot(pb, e1));
        });
        faces.push(on);
      }
  return faces;
}

const PHI = (1 + Math.sqrt(5)) / 2;

export const SOLIDS = {
  tetrahedron: 'Tetrahedron',
  cube: 'Cube',
  octahedron: 'Octahedron',
  prism: 'Triangular prism',
  pyramid: 'Square pyramid',
  dodecahedron: 'Dodecahedron',
  icosahedron: 'Icosahedron',
} as const;
export type SolidName = keyof typeof SOLIDS;

function solidPoints(name: SolidName): V3[] {
  switch (name) {
    case 'tetrahedron':
      return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    case 'cube': {
      const out: V3[] = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) out.push([x, y, z]);
      return out;
    }
    case 'octahedron':
      return [[1.3, 0, 0], [-1.3, 0, 0], [0, 1.3, 0], [0, -1.3, 0], [0, 0, 1.3], [0, 0, -1.3]];
    case 'prism': {
      const out: V3[] = [];
      for (const y of [-0.9, 0.9]) for (let i = 0; i < 3; i++) out.push([1.2 * Math.cos((2 * Math.PI * i) / 3), y, 1.2 * Math.sin((2 * Math.PI * i) / 3)]);
      return out;
    }
    case 'pyramid':
      return [[1, -0.8, 1], [1, -0.8, -1], [-1, -0.8, 1], [-1, -0.8, -1], [0, 1, 0]];
    case 'dodecahedron': {
      const out: V3[] = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) out.push([x, y, z]);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          out.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI]);
        }
      return out.map((p) => scale(p, 0.75));
    }
    case 'icosahedron': {
      const out: V3[] = [];
      for (const a of [-1, 1]) for (const b of [-1, 1]) out.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]);
      return out.map((p) => scale(p, 0.7));
    }
  }
}

export function makeSolid(name: SolidName): Polyhedron {
  const points = solidPoints(name);
  return { points, faces: hullFaces(points), tunnels: 0 };
}

export interface Counts {
  V: number;
  E: number;
  F: number;
  chi: number;
  /** Every edge on exactly two faces, in opposite directions. */
  closedSurface: boolean;
}

export function counts(poly: Polyhedron): Counts {
  const used = new Set<number>();
  const directed = new Map<string, number>();
  for (const f of poly.faces)
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      used.add(a);
      const key = `${a}>${b}`;
      directed.set(key, (directed.get(key) ?? 0) + 1);
    }
  const undirected = new Set<string>();
  let closed = true;
  for (const [key, count] of directed) {
    const [a, b] = key.split('>').map(Number);
    undirected.add(a < b ? `${a}-${b}` : `${b}-${a}`);
    if (count !== 1 || directed.get(`${b}>${a}`) !== 1) closed = false;
  }
  const V = used.size;
  const E = undirected.size;
  const F = poly.faces.length;
  return { V, E, F, chi: V - E + F, closedSurface: closed };
}

/** Vertices in use, each with its degree. */
export function vertexDegrees(poly: Polyhedron): Map<number, number> {
  const nbrs = new Map<number, Set<number>>();
  for (const f of poly.faces)
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      if (!nbrs.has(a)) nbrs.set(a, new Set());
      if (!nbrs.has(b)) nbrs.set(b, new Set());
      nbrs.get(a)!.add(b);
      nbrs.get(b)!.add(a);
    }
  return new Map([...nbrs].map(([v, s]) => [v, s.size]));
}

/** Cut off vertex v, placing the new vertices a fraction `frac` along each edge from v. */
export function truncateVertex(poly: Polyhedron, v: number, frac = 0.3): Polyhedron {
  const points = poly.points.slice();
  const cut = new Map<number, number>(); // neighbour -> new vertex on edge v–neighbour
  const newOn = (nbr: number) => {
    let k = cut.get(nbr);
    if (k === undefined) {
      k = points.length;
      points.push(lerp(points[v], points[nbr], frac));
      cut.set(nbr, k);
    }
    return k;
  };
  const next = new Map<number, number>(); // directed edges of the new face
  const faces = poly.faces.map((f) => {
    const i = f.indexOf(v);
    if (i < 0) return f;
    const prev = f[(i - 1 + f.length) % f.length];
    const nxt = f[(i + 1) % f.length];
    const a = newOn(prev);
    const b = newOn(nxt);
    // In this face the cut runs a → b; the new face runs the other way, b → a.
    next.set(b, a);
    return [...f.slice(0, i), a, b, ...f.slice(i + 1)];
  });
  if (next.size < 3) return poly;
  const start = next.keys().next().value as number;
  const cap: number[] = [start];
  for (let cur = next.get(start)!; cur !== start && cap.length <= next.size; cur = next.get(cur)!) cap.push(cur);
  if (cap.length !== next.size) return poly;
  return { points, faces: [...faces, cap], tunnels: poly.tunnels };
}

/** Raise a pyramid on face index fi: an apex above its centre joined to each edge. */
export function raisePyramid(poly: Polyhedron, fi: number, height = 0.45): Polyhedron {
  const f = poly.faces[fi];
  if (!f) return poly;
  const c = centroid(poly, f);
  const size = Math.sqrt(f.reduce((m, i) => Math.max(m, norm(sub(poly.points[i], c)) ** 2), 0));
  const apex = add(c, scale(faceNormal(poly, f), height * size));
  const points = [...poly.points, apex];
  const k = points.length - 1;
  const tris = f.map((a, i) => [a, f[(i + 1) % f.length], k]);
  return { points, faces: [...poly.faces.slice(0, fi), ...tris, ...poly.faces.slice(fi + 1)], tunnels: poly.tunnels };
}

/** A pair of faces facing exactly opposite ways with the same number of sides, or null. */
export function oppositeFaces(poly: Polyhedron): [number, number] | null {
  let best: [number, number] | null = null;
  let bestSize = 0;
  for (let i = 0; i < poly.faces.length; i++)
    for (let j = i + 1; j < poly.faces.length; j++) {
      const fi = poly.faces[i];
      const fj = poly.faces[j];
      if (fi.length !== fj.length) continue;
      if (dot(faceNormal(poly, fi), faceNormal(poly, fj)) > -0.999) continue;
      // Prefer the biggest faces, so the tunnel is easy to see.
      const size = norm(sub(poly.points[fi[0]], centroid(poly, fi)));
      if (size > bestSize + 1e-9) {
        best = [i, j];
        bestSize = size;
      }
    }
  return best;
}

/** Drill a tunnel between two opposite faces; returns the polyhedron unchanged if it cannot. */
export function drillTunnel(poly: Polyhedron, inset = 0.5): Polyhedron {
  const pair = oppositeFaces(poly);
  if (!pair) return poly;
  const [fi, gi] = pair;
  const points = poly.points.slice();
  const newFaces: number[][] = [];
  const insetOf = (face: number[]) => {
    const c = centroid(poly, face);
    const inner = face.map((p) => {
      points.push(lerp(c, poly.points[p], inset));
      return points.length - 1;
    });
    face.forEach((p, i) => newFaces.push([p, face[(i + 1) % face.length], inner[(i + 1) % face.length], inner[i]]));
    return inner;
  };
  const a = insetOf(poly.faces[fi]);
  const b = insetOf(poly.faces[gi]);
  // Match the inner vertices of the two faces. Opposite faces run in opposite directions, so the
  // matching is a reversal of the cycle, i ↦ (o − i) mod k; choose the offset o that twists the
  // tunnel least, seen along the common normal. (Opposite faces of an octahedron, say, are turned
  // against each other, so the tunnel walls are slightly twisted.)
  const n = faceNormal(poly, poly.faces[fi]);
  const flat = (p: V3) => sub(p, scale(n, dot(n, p)));
  const k = a.length;
  let bestOffset = 0;
  let bestCost = Infinity;
  for (let o = 0; o < k; o++) {
    let cost = 0;
    for (let i = 0; i < k; i++) cost += norm(sub(flat(points[a[i]]), flat(points[b[(((o - i) % k) + k) % k]])));
    if (cost < bestCost) {
      bestCost = cost;
      bestOffset = o;
    }
  }
  const match = a.map((_, i) => (((bestOffset - i) % k) + k) % k);
  for (let i = 0; i < k; i++) {
    const i1 = (i + 1) % k;
    newFaces.push([a[i], a[i1], b[match[i1]], b[match[i]]]);
  }
  const kept = poly.faces.filter((_, idx) => idx !== fi && idx !== gi);
  return { points, faces: [...kept, ...newFaces], tunnels: poly.tunnels + 1 };
}

/** Triangles for drawing (a fan from each face's first vertex). */
export function triangles(poly: Polyhedron): number[] {
  const out: number[] = [];
  for (const f of poly.faces) for (let i = 1; i + 1 < f.length; i++) out.push(f[0], f[i], f[i + 1]);
  return out;
}

/** Undirected edges, for drawing. */
export function edgeList(poly: Polyhedron): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const f of poly.faces)
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push([a, b]);
      }
    }
  return out;
}
