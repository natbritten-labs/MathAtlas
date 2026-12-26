/** Triangles on shapes that a reader has drawn, and the matrices of the finite element method on them. */
import { factorise, sparseFrom, times, type Sparse } from './linear';

export type P2 = readonly [number, number];

export const area = (p: readonly P2[]): number => p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2;
export const perimeter = (p: readonly P2[]): number => p.reduce((s, [x, y], i) => s + Math.hypot(p[(i + 1) % p.length][0] - x, p[(i + 1) % p.length][1] - y), 0);
export function inside(p: readonly P2[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
}
/** How far a point is from an outline, and the place along it (0 to 1) that is nearest. */
export function toEdge(p: readonly P2[], x: number, y: number): { distance: number; along: number } {
  let best = Infinity;
  let at = 0;
  let run = 0;
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i];
    const [bx, by] = p[(i + 1) % p.length];
    const len = Math.hypot(bx - ax, by - ay);
    const t = len ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (len * len))) : 0;
    const d = Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y);
    if (d < best) {
      best = d;
      at = run + t * len;
    }
    run += len;
  }
  return { distance: best, along: run ? at / run : 0 };
}

const crosses = (a: P2, b: P2, c: P2, d: P2) => {
  const o = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
/**
 * Turns a stroke of the pen into an outline of evenly spaced points, about `spacing` apart, counter-clockwise. A sentence says what is wrong
 * if it cannot be used.
 */
export function outline(stroke: readonly P2[], spacing: number, least = 0.3): P2[] | string {
  const pts = stroke.filter((p, i) => i === 0 || Math.hypot(p[0] - stroke[i - 1][0], p[1] - stroke[i - 1][1]) > spacing / 4);
  if (pts.length < 3) return 'That is too short. Draw one loop.';
  const total = perimeter(pts);
  const n = Math.max(12, Math.round(total / spacing));
  const out: P2[] = [];
  let i = 0;
  let used = 0;
  for (let k = 0; k < n; k++) {
    const goal = (k * total) / n;
    for (;;) {
      const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (used + len >= goal || i === pts.length - 1) {
        const t = len ? Math.min(1, (goal - used) / len) : 0;
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        break;
      }
      used += len;
      i++;
    }
  }
  for (let a = 0; a < n; a++) for (let b = a + 2; b < n; b++) if ((b + 1) % n !== a && crosses(out[a], out[a + 1], out[b], out[(b + 1) % n])) return 'The outline crosses itself. Draw one loop without crossings.';
  const size = area(out);
  if (Math.abs(size) < least) return 'That shape is too small or too thin.';
  return size < 0 ? out.reverse() : out;
}

export interface Mesh {
  x: Float64Array;
  y: Float64Array;
  triangles: [number, number, number][];
  /** 1 for a point on the edge. */
  edge: Uint8Array;
}

/** Delaunay's triangulation of a set of points, one point at a time (Bowyer and Watson). */
export function delaunay(points: readonly P2[]): [number, number, number][] {
  const n = points.length;
  let [cx, cy, big] = [0, 0, 1];
  for (const [x, y] of points) {
    cx += x / n;
    cy += y / n;
  }
  for (const [x, y] of points) big = Math.max(big, Math.abs(x - cx), Math.abs(y - cy));
  big *= 60;
  const p: P2[] = [...points, [cx - 2 * big, cy - big], [cx + 2 * big, cy - big], [cx, cy + 2 * big]];
  type T = { v: [number, number, number]; x: number; y: number; r: number };
  const circle = (a: number, b: number, c: number): T => {
    const [ax, ay] = p[a];
    const [bx, by] = [p[b][0] - ax, p[b][1] - ay];
    const [qx, qy] = [p[c][0] - ax, p[c][1] - ay];
    const d = 2 * (bx * qy - by * qx);
    const [bb, qq] = [bx * bx + by * by, qx * qx + qy * qy];
    const [x, y] = [(qy * bb - by * qq) / d, (bx * qq - qx * bb) / d];
    return { v: [a, b, c], x: x + ax, y: y + ay, r: x * x + y * y };
  };
  // Points sorted by x let finished triangles be put aside for good.
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => p[a][0] - p[b][0] || p[a][1] - p[b][1]);
  let open: T[] = [circle(n, n + 1, n + 2)];
  const done: T[] = [];
  for (const i of order) {
    const [x, y] = p[i];
    const edges = new Map<number, [number, number]>();
    const keep: T[] = [];
    for (const t of open) {
      const dx = x - t.x;
      if (dx > 0 && dx * dx > t.r) {
        done.push(t);
        continue;
      }
      if (dx * dx + (y - t.y) ** 2 > t.r * (1 + 1e-12)) {
        keep.push(t);
        continue;
      }
      for (const [a, b] of [[t.v[0], t.v[1]], [t.v[1], t.v[2]], [t.v[2], t.v[0]]]) {
        const key = Math.min(a, b) * (n + 3) + Math.max(a, b);
        if (edges.has(key)) edges.delete(key);
        else edges.set(key, [a, b]);
      }
    }
    open = keep;
    for (const [a, b] of edges.values()) {
      const t = circle(a, b, i);
      if (Number.isFinite(t.r)) open.push(t);
    }
  }
  return [...done, ...open].filter((t) => t.v.every((v) => v < n)).map(({ v: [a, b, c] }) => ((p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]) > 0 ? [a, b, c] : [a, c, b]));
}

/** Puts the points of a mesh in an order that keeps the matrices narrow. */
function tidy(points: P2[], edge: number[], triangles: [number, number, number][]): Mesh {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const wide = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys) ? 0 : 1;
  const order = points.map((_, i) => i).sort((a, b) => points[a][wide] - points[b][wide] || points[a][1 - wide] - points[b][1 - wide]);
  const place = new Int32Array(points.length);
  order.forEach((o, i) => (place[o] = i));
  return {
    x: Float64Array.from(order, (o) => xs[o]),
    y: Float64Array.from(order, (o) => ys[o]),
    edge: Uint8Array.from(order, (o) => edge[o]),
    triangles: triangles.map(([a, b, c]) => [place[a], place[b], place[c]]),
  };
}
/** Fills an outline whose points are about `spacing` apart with triangles of that size. The lattice is turned a little, so that it has no symmetry in common with the shape. */
export function meshOf(shape: readonly P2[], spacing: number, hole?: readonly P2[]): Mesh {
  const points: P2[] = [...shape, ...(hole ?? [])];
  const edge = points.map(() => 1);
  const [ca, sa] = [Math.cos(0.317), Math.sin(0.317)];
  const reach = Math.max(...shape.map(([x, y]) => Math.hypot(x, y)));
  const row = (spacing * Math.sqrt(3)) / 2;
  for (let j = -Math.ceil(reach / row); j * row <= reach; j++)
    for (let i = -Math.ceil(reach / spacing) - 1; i * spacing <= reach + spacing; i++) {
      const [u, v] = [(i + (j & 1) / 2) * spacing, j * row];
      const [x, y] = [ca * u - sa * v, sa * u + ca * v];
      if (!inside(shape, x, y) || toEdge(shape, x, y).distance < 0.55 * spacing) continue;
      if (hole && (inside(hole, x, y) || toEdge(hole, x, y).distance < 0.55 * spacing)) continue;
      points.push([x, y]);
      edge.push(0);
    }
  const triangles = delaunay(points).filter(([a, b, c]) => {
    const x = (points[a][0] + points[b][0] + points[c][0]) / 3;
    const y = (points[a][1] + points[b][1] + points[c][1]) / 3;
    return inside(shape, x, y) && !(hole && inside(hole, x, y));
  });
  return tidy(points, edge, triangles);
}
export const meshFrom = (points: readonly P2[], edge: readonly number[], triangles: readonly (readonly [number, number, number])[]): Mesh => tidy([...points], [...edge], triangles.map((t) => [...t] as [number, number, number]));

/** Six numbers of a triangle: twice its area, then the slopes of its three corner functions. */
export function slopes(m: Mesh, t: readonly [number, number, number]) {
  const [a, b, c] = t;
  const twice = (m.x[b] - m.x[a]) * (m.y[c] - m.y[a]) - (m.y[b] - m.y[a]) * (m.x[c] - m.x[a]);
  return {
    twice,
    gx: [(m.y[b] - m.y[c]) / twice, (m.y[c] - m.y[a]) / twice, (m.y[a] - m.y[b]) / twice],
    gy: [(m.x[c] - m.x[b]) / twice, (m.x[a] - m.x[c]) / twice, (m.x[b] - m.x[a]) / twice],
  };
}
/**
 * The stiffness matrix ∫∇φᵢ·∇φⱼ and the mass matrix ∫φᵢφⱼ over all points of the mesh. `k` weighs the stiffness of each triangle.
 * `lump` moves this share of the mass onto the diagonal: one half cancels the leading error on even triangles.
 */
export function assemble(m: Mesh, k?: (t: number) => number, lump = 0.5): { stiffness: Sparse; mass: Sparse } {
  const [ks, ms]: [number, number, number][][] = [[], []];
  m.triangles.forEach((t, q) => {
    const { twice, gx, gy } = slopes(m, t);
    const w = k ? k(q) : 1;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        ks.push([t[i], t[j], (w * twice * (gx[i] * gx[j] + gy[i] * gy[j])) / 2]);
        ms.push([t[i], t[j], (twice / 24) * ((1 - lump) * (i === j ? 2 : 1) + (i === j ? 4 * lump : 0))]);
      }
  });
  const n = m.x.length;
  return { stiffness: sparseFrom(n, ks), mass: sparseFrom(n, ms) };
}
/** Keeps the rows and columns of the free points only. `place` gives the new number of a point, or −1. */
export function restrict(a: Sparse, free: readonly number[]): Sparse {
  const place = new Int32Array(a.n).fill(-1);
  free.forEach((f, i) => (place[f] = i));
  const e: [number, number, number][] = [];
  free.forEach((f, i) => {
    for (let k = a.start[f]; k < a.start[f + 1]; k++) if (place[a.column[k]] >= 0) e.push([i, place[a.column[k]], a.value[k]]);
  });
  return sparseFrom(free.length, e);
}
export const freePoints = (m: Mesh): number[] => Array.from(m.edge, (e, i) => (e ? -1 : i)).filter((i) => i >= 0);

/** The heights inside that belong to given heights on the edge: Laplace's equation, solved once and for all shapes of the edge. */
export function harmonicSolver(m: Mesh, k?: (t: number) => number): (edge: ArrayLike<number>) => Float64Array {
  const { stiffness } = assemble(m, k);
  const free = freePoints(m);
  const f = factorise(restrict(stiffness, free));
  return (edge) => {
    const u = Float64Array.from({ length: m.x.length }, (_, i) => (m.edge[i] ? edge[i] : 0));
    const b = times(stiffness, u);
    const x = f.solve(free.map((i) => -b[i]));
    free.forEach((i, q) => (u[i] = x[q]));
    return u;
  };
}
/** The triangle that a point lies in and its three shares there, or null outside. */
export function locate(m: Mesh, x: number, y: number): { t: readonly [number, number, number]; share: [number, number, number] } | null {
  for (const t of m.triangles) {
    const [a, b, c] = t;
    const twice = (m.x[b] - m.x[a]) * (m.y[c] - m.y[a]) - (m.y[b] - m.y[a]) * (m.x[c] - m.x[a]);
    const p = ((m.x[b] - x) * (m.y[c] - y) - (m.y[b] - y) * (m.x[c] - x)) / twice;
    const q = ((m.x[c] - x) * (m.y[a] - y) - (m.y[c] - y) * (m.x[a] - x)) / twice;
    if (p >= -1e-9 && q >= -1e-9 && p + q <= 1 + 1e-9) return { t, share: [p, q, 1 - p - q] };
  }
  return null;
}
export const valueAt = (m: Mesh, u: ArrayLike<number>, x: number, y: number): number | null => {
  const l = locate(m, x, y);
  return l && l.share[0] * u[l.t[0]] + l.share[1] * u[l.t[1]] + l.share[2] * u[l.t[2]];
};
