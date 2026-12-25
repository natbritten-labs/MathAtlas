/**
 * Three mirrors that meet at angles π/p, π/q and π/r. Their reflections generate a group whose
 * pattern covers the sphere, the flat plane or the hyperbolic plane, according to whether
 * 1/p + 1/q + 1/r is more than, equal to or less than 1. A mirror is a unit normal in a space with
 * the form x² + y² + kz², k = 1 for the sphere and −1 for the hyperbolic plane.
 */
import type { Vec } from './solids';

export type Geometry = 'sphere' | 'plane' | 'hyperbolic';
export function geometryOf(p: number, q: number, r: number): Geometry {
  // Compare qr + pr + pq with pqr, in whole numbers.
  const d = q * r + p * r + p * q - p * q * r;
  return d > 0 ? 'sphere' : d === 0 ? 'plane' : 'hyperbolic';
}
/** The number of reflected triangles, or null when they go on for ever. */
export const triangles = (p: number, q: number, r: number): number | null => (geometryOf(p, q, r) === 'sphere' ? (4 * p * q * r) / (q * r + p * r + p * q - p * q * r) : null);

export interface Mirrors {
  geometry: Geometry;
  /** Inward normals of the three mirrors. In the plane, the third number is the distance offset. */
  normals: [Vec, Vec, Vec];
  k: 1 | 0 | -1;
}
/** Mirrors 0 and 1 meet at angle π/p, 1 and 2 at π/q, and 2 and 0 at π/r. */
export function mirrors(p: number, q: number, r: number): Mirrors {
  const geometry = geometryOf(p, q, r);
  const [a, b, c] = [p, q, r].map((n) => -Math.cos(Math.PI / n));
  // Mirrors 0 and 1 stand upright through the middle.
  const n0: Vec = [0, 1, 0];
  const s = Math.sin(Math.PI / p);
  const n1: Vec = [s, a, 0];
  // n2 = (x, y, z) with n2·n0 = c and n2·n1 = b.
  const y = c;
  const x = (b - a * c) / s;
  const rest = 1 - x * x - y * y;
  if (geometry === 'plane') return { geometry, k: 0, normals: [n0, n1, [x, y, 1]] };
  const k = geometry === 'sphere' ? 1 : -1;
  return { geometry, k, normals: [n0, n1, [x, y, k > 0 ? Math.sqrt(Math.max(0, rest)) : -Math.sqrt(Math.max(0, -rest))]] };
}
const form = (k: number, u: Vec, v: Vec) => u[0] * v[0] + u[1] * v[1] + k * u[2] * v[2];
/** How far a point is in front of a mirror. In the plane, points are written (x, y, 1). */
export const side = (m: Mirrors, i: number, v: Vec) => (m.k ? form(m.k, m.normals[i], v) : m.normals[i][0] * v[0] + m.normals[i][1] * v[1] + m.normals[i][2] * v[2]);
export function reflect(m: Mirrors, i: number, v: Vec): Vec {
  const d = 2 * side(m, i, v);
  const n = m.normals[i];
  return m.k ? [v[0] - d * n[0], v[1] - d * n[1], v[2] - d * n[2]] : [v[0] - d * n[0], v[1] - d * n[1], v[2]];
}
/** Bring a point into the triangle between the mirrors by reflecting it whenever it is behind one. */
export function fold(m: Mirrors, v: Vec, most = 200): { point: Vec; flips: number; word: number[]; done: boolean } {
  let point = v;
  const word: number[] = [];
  let clean = 0;
  for (let i = 0; clean < 3; i = (i + 1) % 3) {
    if (side(m, i, point) < -1e-9) {
      if (word.length >= most) return { point, flips: word.length, word, done: false };
      point = reflect(m, i, point);
      word.push(i);
      clean = 0;
    } else clean++;
  }
  return { point, flips: word.length, word, done: true };
}
/** A point inside the triangle, the same distance from all three mirrors. */
export function insideTriangle(m: Mirrors): Vec {
  // Solve side(i, v) = 1 for each i, then scale.
  const rows = m.normals.map((n) => [n[0], n[1], m.k ? m.k * n[2] : n[2]]);
  const det = (a: number[][]) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const D = det(rows);
  const v = [0, 1, 2].map((c) => det(rows.map((r) => r.map((x, j) => (j === c ? 1 : x)))) / D) as unknown as Vec;
  const size = m.k ? Math.sqrt(Math.abs(form(m.k, v, v))) : v[2];
  const sign = m.k < 0 && v[2] < 0 ? -1 : 1;
  return [(sign * v[0]) / size, (sign * v[1]) / size, (sign * v[2]) / size];
}
