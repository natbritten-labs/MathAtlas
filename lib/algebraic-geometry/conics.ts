/** Conics as six numbers: a x² + b xy + c y² + d x + e y + f. */
import { determinantOf, nullspace, symmetricEigen } from './linear';
import type { View } from './curve';

export type Conic = [number, number, number, number, number, number];
export type Pt = readonly [number, number];

const row = ([x, y]: Pt) => [x * x, x * y, y * y, x, y, 1];
export const conicAt = (q: Conic, x: number, y: number) => q[0] * x * x + q[1] * x * y + q[2] * y * y + q[3] * x + q[4] * y + q[5];
export const conicGradient = (q: Conic, x: number, y: number): [number, number] => [2 * q[0] * x + q[1] * y + q[3], q[1] * x + 2 * q[2] * y + q[4]];

/** The conic through five points, or null when more than one passes through them (four on a line, or two together). */
export function conicThrough(points: readonly Pt[]): Conic | null {
  // centre and scale first, for accuracy far from the origin
  const m = [0, 1].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length);
  const s = Math.max(1e-9, ...points.map((p) => Math.hypot(p[0] - m[0], p[1] - m[1])));
  const { basis, pivot } = nullspace(points.map((p) => row([(p[0] - m[0]) / s, (p[1] - m[1]) / s])), 6);
  if (basis.length !== 1 || pivot < 1e-9) return null;
  const [a, b, c, d, e, f] = basis[0];
  const [x, y] = m;
  const q = [a, b, c, d * s - 2 * a * x - b * y, e * s - b * x - 2 * c * y, a * x * x + b * x * y + c * y * y - s * (d * x + e * y) + f * s * s];
  const top = Math.max(...q.map(Math.abs));
  return q.map((v) => v / top) as Conic;
}
export const conicMatrix = (q: Conic) => [[q[0], q[1] / 2, q[3] / 2], [q[1] / 2, q[2], q[4] / 2], [q[3] / 2, q[4] / 2, q[5]]];

export type ConicKind = 'ellipse' | 'circle' | 'parabola' | 'hyperbola' | 'two lines' | 'parallel lines' | 'double line' | 'point' | 'nothing real';
export function classify(q: Conic, tol = 1e-7): ConicKind {
  const m = conicMatrix(q);
  const size = Math.max(...m.flat().map(Math.abs));
  const { values } = symmetricEigen(m);
  const big = Math.max(...values.map(Math.abs));
  const rank = values.filter((v) => Math.abs(v) > tol * big).length;
  const d = (q[1] * q[1] - 4 * q[0] * q[2]) / (size * size);
  if (rank === 1) return 'double line';
  if (rank === 2) {
    const same = values.filter((v) => Math.abs(v) > tol * big).every((v, _, a) => v > 0 === a[0] > 0);
    if (Math.abs(d) < 10 * tol) return same ? 'nothing real' : 'parallel lines';
    return same ? 'point' : 'two lines';
  }
  if (values.every((v) => v > 0) || values.every((v) => v < 0)) return 'nothing real';
  if (Math.abs(d) < tol) return 'parabola';
  if (d > 0) return 'hyperbola';
  return Math.abs(q[0] - q[2]) < 1e-6 * size && Math.abs(q[1]) < 1e-6 * size ? 'circle' : 'ellipse';
}

/** Dense polylines of a conic inside a window, from its rational parametrisation or, for degenerate ones, its lines. */
export function conicPath(q: Conic, view: View, steps = 360): [number, number][][] {
  const { values, vectors } = symmetricEigen(conicMatrix(q));
  const big = Math.max(...values.map(Math.abs));
  const near = (p: [number, number]) => p[0] > view.x0 - (view.x1 - view.x0) && p[0] < view.x1 + (view.x1 - view.x0) && p[1] > view.y0 - (view.y1 - view.y0) && p[1] < view.y1 + (view.y1 - view.y0);
  const paths: [number, number][][] = [];
  const add = (points: ([number, number] | null)[]) => {
    let run: [number, number][] = [];
    for (const p of points) {
      if (p && near(p)) run.push(p);
      else if (run.length) {
        if (p) run.push(p);
        paths.push(run);
        run = [];
      }
    }
    if (run.length > 1) paths.push(run);
  };
  // signs: one direction against the other two
  const neg = values.filter((v) => v < 0).length;
  const flat = values.map((v) => Math.abs(v) < 1e-11 * big);
  if (flat.some(Boolean)) return paths;
  if (neg === 0 || neg === 3) return paths;
  const lone = values.findIndex((v) => (neg === 1 ? v < 0 : v > 0));
  const [i, j] = [0, 1, 2].filter((k) => k !== lone);
  const r = [i, j].map((k) => Math.sqrt(Math.abs(values[lone] / values[k])));
  const pt = (t: number): { p: [number, number]; w: number } => {
    const [c, s] = [Math.cos(t) * r[0], Math.sin(t) * r[1]];
    const v = [0, 1, 2].map((k) => vectors[lone][k] + c * vectors[i][k] + s * vectors[j][k]);
    return { p: [v[0] / v[2], v[1] / v[2]], w: v[2] };
  };
  let points: ([number, number] | null)[] = [];
  let last = pt(0);
  points.push(last.p);
  const walk = (t0: number, a: { p: [number, number]; w: number }, t1: number, depth: number) => {
    const b = pt(t1);
    const jump = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]);
    if (depth > 0 && jump > 0.015 * (view.x1 - view.x0) && (near(a.p) || near(b.p) || a.w * b.w < 0)) {
      const m = (t0 + t1) / 2;
      walk(t0, a, m, depth - 1);
      walk(m, pt(m), t1, depth - 1);
      return;
    }
    if (a.w * b.w < 0) points.push(null); // through infinity
    points.push(b.p);
  };
  for (let k = 1; k <= steps; k++) {
    walk((2 * Math.PI * (k - 1)) / steps, last, (2 * Math.PI * k) / steps, 8);
    last = pt((2 * Math.PI * k) / steps);
  }
  add(points);
  points = [];
  return paths;
}
export const isSingularConic = (q: Conic) => {
  const m = conicMatrix(q);
  const size = Math.max(...m.flat().map(Math.abs));
  return Math.abs(determinantOf(m)) < 1e-9 * size ** 3;
};

export type L3 = readonly [number, number, number];
export const cross3 = (a: readonly number[], b: readonly number[]): L3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot3 = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit3 = (v: L3): L3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** The line a x + b y + c = 0 through two points. */
export const lineThrough = (p: Pt, q: Pt): L3 => unit3(cross3([...p, 1], [...q, 1]));
export const meetOf = (l: L3, m: L3): L3 => unit3(cross3(l, m));
/** The ordinary point of homogeneous coordinates, or null when it is at infinity. */
export const affine = (v: L3): [number, number] | null => (Math.abs(v[2]) < 1e-9 * Math.hypot(v[0], v[1]) ? null : [v[0] / v[2], v[1] / v[2]]);

/** The conic that touches five lines: the dual of the conic through five points. Also gives the points of contact. */
export function conicTouching(lines: readonly L3[]): { conic: Conic; contacts: L3[] } | null {
  const { basis, pivot } = nullspace(lines.map(([a, b, c]) => [a * a, a * b, b * b, a * c, b * c, c * c]), 6);
  if (basis.length !== 1 || pivot < 1e-9) return null;
  const m = conicMatrix(basis[0] as Conic);
  const size = Math.max(...m.flat().map(Math.abs));
  if (Math.abs(determinantOf(m)) < 1e-9 * size ** 3) return null;
  const rows = [cross3(m[1], m[2]), cross3(m[2], m[0]), cross3(m[0], m[1])]; // the adjugate, which is the point conic
  const q = [rows[0][0], 2 * rows[0][1], rows[1][1], 2 * rows[0][2], 2 * rows[1][2], rows[2][2]];
  const top = Math.max(...q.map(Math.abs));
  return { conic: q.map((v) => v / top) as Conic, contacts: lines.map((l) => unit3([dot3(m[0], l), dot3(m[1], l), dot3(m[2], l)])) };
}
/** The second tangent to a conic from a point on one of its tangents. */
export function otherTangent(q: Conic, from: L3, tangent: L3): L3 {
  const m = conicMatrix(q);
  const adj = [cross3(m[1], m[2]), cross3(m[2], m[0]), cross3(m[0], m[1])];
  const contact: L3 = [dot3(adj[0], tangent), dot3(adj[1], tangent), dot3(adj[2], tangent)];
  const polar: L3 = [dot3(m[0], from), dot3(m[1], from), dot3(m[2], from)];
  // the polar of the point joins the two contacts: take any other point of it, and solve for where it meets the conic again
  const d = unit3(contact);
  const other = cross3(polar, [d[1], -d[0], 0.37]);
  const Q = (a: readonly number[], b: readonly number[]) => a[0] * dot3(m[0], b) + a[1] * dot3(m[1], b) + a[2] * dot3(m[2], b);
  const second: L3 = [0, 1, 2].map((i) => other[i] * -2 * Q(contact, other) + contact[i] * Q(other, other)) as unknown as L3;
  return unit3([dot3(m[0], second), dot3(m[1], second), dot3(m[2], second)]);
}

/** The sixty ways to join six points into a hexagon, each as an order that starts with point 0. */
export const HEXAGONS: number[][] = (() => {
  const out: number[][] = [];
  const go = (path: number[]) => {
    if (path.length === 6) {
      if (path[1] < path[5]) out.push(path);
      return;
    }
    for (let i = 1; i < 6; i++) if (!path.includes(i)) go([...path, i]);
  };
  go([0]);
  return out;
})();
/** Where the opposite sides of a hexagon meet, and how far those three points are from lying on a line (0 for a perfect line). */
export function pascal(points: readonly Pt[], order: readonly number[]): { meets: L3[]; line: L3; bend: number } {
  const side = (i: number) => lineThrough(points[order[i % 6]], points[order[(i + 1) % 6]]);
  const meets = [0, 1, 2].map((i) => meetOf(side(i), side(i + 3)));
  const pairs = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => cross3(meets[i], meets[j]));
  const line = unit3(pairs.reduce((m, v) => (Math.hypot(...v) > Math.hypot(...m) ? v : m)));
  return { meets, line, bend: Math.abs(dot3(meets[0], cross3(meets[1], meets[2]))) / (Math.max(...pairs.map((v) => Math.hypot(...v))) || 1) };
}
