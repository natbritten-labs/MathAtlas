import { cross, dot, norm, sub, unit, type Vec } from '@/lib/polytopes/vec';
import type { ChainComplex, Column } from './algebra';

/**
 * Closed surfaces made of triangles, seen from outside: every face runs anticlockwise.
 * An edge is stored from its lower to its higher corner.
 */
export interface Surface {
  points: number[][];
  faces: number[][];
  normals: number[][];
  edges: [number, number][];
  /** For each face, its three edges with a sign: + if the face runs along the edge. */
  faceEdges: [number, number][][];
  /** For each edge, the face that runs along it and the one that runs against it. */
  sides: [number, number][];
  /** For each corner, its neighbours in turn, anticlockwise seen from outside. */
  around: number[][];
  edgeOf: (a: number, b: number) => number;
}
export function surfaceOf(points: number[][], faces: number[][]): Surface {
  const n = points.length;
  const index = new Map<number, number>();
  const edges: [number, number][] = [];
  const sides: [number, number][] = [];
  const key = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
  const after: Map<number, number>[] = points.map(() => new Map());
  const faceEdges = faces.map((f, k) => f.map((a, i): [number, number] => {
    const b = f[(i + 1) % 3];
    after[a].set(b, f[(i + 2) % 3]);
    let e = index.get(key(a, b));
    if (e === undefined) {
      e = edges.length;
      index.set(key(a, b), e);
      edges.push(a < b ? [a, b] : [b, a]);
      sides.push([-1, -1]);
    }
    sides[e][a < b ? 0 : 1] = k;
    return [e, a < b ? 1 : -1];
  }));
  const around = after.map((m) => {
    const ring: number[] = [];
    const first = m.keys().next().value;
    if (first === undefined) return ring;
    let at = first;
    do {
      ring.push(at);
      const next = m.get(at);
      if (next === undefined) break;
      at = next;
    } while (at !== first && ring.length <= m.size);
    return ring;
  });
  const s: Surface = { points, faces, normals: [], edges, faceEdges, sides, around, edgeOf: (a, b) => index.get(key(a, b)) ?? -1 };
  s.normals = normalsOf(points, faces);
  return s;
}
export function normalsOf(points: readonly Vec[], faces: readonly (readonly number[])[]): number[][] {
  const out = points.map(() => [0, 0, 0]);
  for (const [a, b, c] of faces) {
    const v = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) out[i][k] += v[k];
  }
  return out.map((v) => unit(v));
}
/** Every edge has one face on each side and the faces round every corner form a single ring. */
export function isClosedSurface(s: Surface): boolean {
  const degree = s.points.map(() => 0);
  for (const [a, b] of s.edges) {
    degree[a]++;
    degree[b]++;
  }
  return s.sides.every(([a, b]) => a >= 0 && b >= 0) && s.around.every((r, v) => r.length >= 3 && r.length === degree[v]);
}
export const eulerCount = (s: Surface): number => s.points.length - s.edges.length + s.faces.length;
/** The chain complex, with each face oriented as seen from outside. */
export function surfaceComplex(s: Surface): ChainComplex {
  return {
    sizes: [s.points.length, s.edges.length, s.faces.length],
    d: [[], s.edges.map(([a, b]): Column => new Map([[a, -1], [b, 1]])), s.faceEdges.map((f): Column => new Map(f))],
  };
}

type Field3 = (x: number, y: number, z: number) => number;
/**
 * A surface where f = 0, with f negative inside. One corner goes in each box of the grid that the surface passes
 * through (the method of surface nets), then the corners are evened out along the surface.
 * With `wrap` the first coordinate is periodic.
 */
export function net(f: Field3, lo: Vec, hi: Vec, counts: readonly number[], { wrap = false, smooth = 6, place = (x: number, y: number, z: number): number[] => [x, y, z] } = {}): Surface {
  const [nx, ny, nz] = counts;
  const step = lo.map((v, i) => (hi[i] - v) / counts[i]);
  const X = (i: number, k: number) => lo[k] + i * step[k];
  const sx = wrap ? nx : nx + 1;
  const val = new Float64Array(sx * (ny + 1) * (nz + 1));
  const V = (i: number, j: number, k: number) => ((wrap ? i % nx : i) * (ny + 1) + j) * (nz + 1) + k;
  for (let i = 0; i < sx; i++) for (let j = 0; j <= ny; j++) for (let k = 0; k <= nz; k++) val[V(i, j, k)] = f(X(i, 0), X(j, 1), X(k, 2));
  const cell = new Map<number, number>();
  const C = (i: number, j: number, k: number) => ((wrap ? (i + nx) % nx : i) * ny + j) * nz + k;
  const flat: number[][] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const sum = [0, 0, 0];
    let m = 0;
    for (let axis = 0; axis < 3; axis++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const p = [0, 0, 0];
      p[(axis + 1) % 3] = a;
      p[(axis + 2) % 3] = b;
      const q = p.slice();
      q[axis] = 1;
      const [u, w] = [val[V(i + p[0], j + p[1], k + p[2])], val[V(i + q[0], j + q[1], k + q[2])]];
      if (u < 0 === w < 0) continue;
      const t = u / (u - w);
      for (let c = 0; c < 3; c++) sum[c] += [i, j, k][c] + p[c] + (c === axis ? t : 0);
      m++;
    }
    if (m) {
      cell.set(C(i, j, k), flat.length);
      flat.push(sum.map((v, c) => lo[c] + (v / m) * step[c]));
    }
  }
  const faces: number[][] = [];
  for (let i = 0; i < sx; i++) for (let j = 0; j <= ny; j++) for (let k = 0; k <= nz; k++) for (let axis = 0; axis < 3; axis++) {
    const p = [i, j, k];
    const q = p.slice();
    q[axis]++;
    if (q[0] > nx || q[1] > ny || q[2] > nz) continue;
    const [u, w] = [val[V(i, j, k)], val[V(q[0], q[1], q[2])]];
    if (u < 0 === w < 0) continue;
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
    const ring = [[0, 0], [-1, 0], [-1, -1], [0, -1]].map(([s, t]) => {
      const r = p.slice();
      r[b] += s;
      r[c] += t;
      return cell.get(C(r[0], r[1], r[2]))!;
    });
    if (u >= 0) ring.reverse();
    faces.push(ring);
  }
  // Even out along the surface: towards the middle of the neighbours, then back on to it.
  const near: Set<number>[] = flat.map(() => new Set());
  for (const q of faces) q.forEach((v, i) => {
    near[v].add(q[(i + 1) % 4]);
    near[q[(i + 1) % 4]].add(v);
  });
  const eps = 1e-4;
  for (let round = 0; round < smooth; round++) {
    const old = flat.map((p) => p.slice());
    old.forEach((p, v) => {
      const m = [0, 0, 0];
      for (const w of near[v]) for (let c = 0; c < 3; c++) {
        let d = old[w][c] - p[c];
        if (wrap && c === 0) d -= (hi[0] - lo[0]) * Math.round(d / (hi[0] - lo[0]));
        m[c] += d / near[v].size;
      }
      const q = p.map((x, c) => x + 0.6 * m[c]);
      for (let it = 0; it < 2; it++) {
        const g = [f(q[0] + eps, q[1], q[2]) - f(q[0] - eps, q[1], q[2]), f(q[0], q[1] + eps, q[2]) - f(q[0], q[1] - eps, q[2]), f(q[0], q[1], q[2] + eps) - f(q[0], q[1], q[2] - eps)].map((x) => x / (2 * eps));
        const gg = dot(g, g);
        if (!(gg > 1e-9)) break;
        const k = Math.max(-0.3, Math.min(0.3, f(q[0], q[1], q[2]) / gg));
        for (let c = 0; c < 3; c++) q[c] -= k * g[c];
      }
      flat[v] = q;
    });
  }
  const points = flat.map((p) => place(p[0], p[1], p[2]));
  const tri = faces.flatMap(([a, b, c, d]) => {
    const long = (i: number, j: number) => norm(sub(points[i], points[j]));
    return long(a, c) <= long(b, d) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
  });
  return surfaceOf(points, tri);
}

const blend = (a: number, b: number, k: number): number => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
};
const ring = (x: number, y: number, z: number, R: number, r: number): number => Math.hypot(Math.hypot(x, y) - R, z) - r;
export const KINDS = { sphere: 0, torus: 1, double: 2, triple: 3 } as const;
export type Kind = keyof typeof KINDS;
/** Solids whose surfaces have 0, 1, 2 and 3 handles, given by how far a point is from the surface. */
const SOLIDS: Record<Kind, { f: Field3; box: [number[], number[]] }> = {
  sphere: { f: (x, y, z) => Math.hypot(x, y, z) - 1.05, box: [[-1.3, -1.3, -1.3], [1.3, 1.3, 1.3]] },
  torus: { f: (x, y, z) => ring(x, y, z, 0.88, 0.4), box: [[-1.5, -1.5, -0.65], [1.5, 1.5, 0.65]] },
  double: { f: (x, y, z) => blend(ring(x - 0.76, y, z, 0.58, 0.27), ring(x + 0.76, y, z, 0.58, 0.27), 0.16), box: [[-1.8, -1.05, -0.5], [1.8, 1.05, 0.5]] },
  // Three rings in a gentle arc. In a triangle they would enclose a fourth hole.
  triple: { f: (x, y, z) => [[-1.12, -0.16], [0, 0.2], [1.12, -0.16]].map(([a, b]) => ring(x - a, y - b, z, 0.46, 0.22)).reduce((a, b) => blend(a, b, 0.14)), box: [[-2, -1.05, -0.42], [2, 1.1, 0.42]] },
};
/**
 * One of the standard surfaces. `size` is the width of a grid box: smaller means more triangles. For some widths the
 * surface passes twice through one box and the net pinches there, so the width is nudged until it does not.
 */
export function makeSurface(kind: Kind, size = 0.14): Surface {
  const { f, box } = SOLIDS[kind];
  for (let nudge = 0; ; nudge++) {
    const wide = size * (1 + 0.02 * nudge);
    const counts = box[0].map((v, i) => Math.max(4, Math.round((box[1][i] - v) / wide)));
    // A small tilt keeps the grid from meeting the flat symmetry planes exactly.
    const s = net((x, y, z) => f(x + 0.013, y + 0.017, z + 0.011), box[0], box[1], counts);
    if (nudge === 20 || (isClosedSurface(s) && eulerCount(s) === 2 - 2 * KINDS[kind])) return s;
  }
}
/** A ring with n equal handles round its rim: n times as long as the one with a single handle, which it covers. */
export function ringOfHandles(n: number, cells = 13): Surface {
  // u runs once round the ring for every unit; all n stretches look the same.
  const [R, wide] = [1.0, 0.85];
  const f: Field3 = (u, rho, z) => {
    const v = (u - Math.round(u)) * 2.3;
    const tube = Math.hypot(rho - R, z) - 0.2;
    const arm = Math.hypot(Math.hypot(v, rho - R - 0.42) - 0.42, z) - 0.17;
    return blend(tube, arm, 0.12);
  };
  return net((u, r, z) => f(u, r + 0.011, z + 0.009), [0, R - 0.32, -0.32], [n, R + wide + 0.25, 0.32], [cells * n, 15, 8], {
    wrap: true,
    place: (u, rho, z) => [rho * Math.cos((2 * Math.PI * u) / n), rho * Math.sin((2 * Math.PI * u) / n), z],
  });
}

/** Corners along a path on the surface that stays close to straight: the shortest way along edges. */
export function shortWay(s: Surface, from: number, to: number): number[] {
  if (from === to) return [from];
  const cost = new Map<number, number>([[from, 0]]);
  const via = new Map<number, number>();
  const done = new Set<number>();
  const queue: [number, number][] = [[0, from]];
  while (queue.length) {
    let best = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i][0] < queue[best][0]) best = i;
    const [[c, v]] = queue.splice(best, 1);
    if (done.has(v)) continue;
    done.add(v);
    if (v === to) break;
    for (const w of s.around[v]) {
      const d = c + norm(sub(s.points[v], s.points[w]));
      if (d < (cost.get(w) ?? Infinity)) {
        cost.set(w, d);
        via.set(w, v);
        queue.push([d, w]);
      }
    }
  }
  const out = [to];
  while (out[0] !== from) {
    const p = via.get(out[0]);
    if (p === undefined) return [from];
    out.unshift(p);
  }
  return out;
}
/** A closed walk over corners as a chain of edges. */
export function walkChain(s: Surface, walk: readonly number[]): Column {
  const c: Column = new Map();
  walk.forEach((a, i) => {
    const b = walk[(i + 1) % walk.length];
    if (a === b) return;
    const e = s.edgeOf(a, b);
    const v = (c.get(e) ?? 0) + (a < b ? 1 : -1);
    if (v) c.set(e, v);
    else c.delete(e);
  });
  return c;
}
/** Weights on the faces whose boundary is the given closed chain, as few as possible, or null if there are none. */
export function filling(s: Surface, chain: Column): Int32Array | null {
  const w = new Int32Array(s.faces.length);
  const seen = new Uint8Array(s.faces.length);
  seen[0] = 1;
  const queue = [0];
  for (let q = 0; q < queue.length; q++) for (const [e, sign] of s.faceEdges[queue[q]]) {
    // The face along the edge counts +, the one against it −, and together they have to give the chain's number.
    const other = s.sides[e][sign > 0 ? 1 : 0];
    const value = w[queue[q]] - sign * (chain.get(e) ?? 0);
    if (seen[other]) {
      if (w[other] !== value) return null;
      continue;
    }
    seen[other] = 1;
    w[other] = value;
    queue.push(other);
  }
  const count = new Map<number, number>();
  w.forEach((v) => count.set(v, (count.get(v) ?? 0) + 1));
  const [most] = [...count].reduce((a, b) => (b[1] > a[1] ? b : a));
  return w.map((v) => v - most);
}
/** The corner nearest a point. */
export function nearest(points: readonly Vec[], p: Vec): number {
  let [best, at] = [Infinity, 0];
  points.forEach((q, i) => {
    const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
    if (d < best) [best, at] = [d, i];
  });
  return at;
}
