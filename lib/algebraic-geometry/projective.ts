/** Changes of view: 3 × 3 matrices acting on the plane with its line at infinity. */
import { solveLinear } from './linear';

export type Mat3 = number[][];
export type P2 = readonly [number, number];

export const apply3 = (m: Mat3, v: readonly number[]) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
export const mul3 = (a: Mat3, b: Mat3): Mat3 => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
export const transpose3 = (a: Mat3): Mat3 => [0, 1, 2].map((i) => a.map((r) => r[i]));
export function inverse3(m: Mat3): Mat3 | null {
  const cols = [0, 1, 2].map((j) => solveLinear(m, [0, 1, 2].map((i) => +(i === j))));
  return cols.every(Boolean) ? transpose3(cols as Mat3) : null;
}
/** The image of a point, or null when it is sent to infinity. */
export function project(m: Mat3, [x, y]: P2): [number, number] | null {
  const v = apply3(m, [x, y, 1]);
  return Math.abs(v[2]) < 1e-12 * Math.hypot(...v) ? null : [v[0] / v[2], v[1] / v[2]];
}
/** The one change of view that takes four points to four others. Null when three of either lie on a line. */
export function homography(from: readonly P2[], to: readonly P2[]): Mat3 | null {
  const rows: number[][] = [];
  const rhs: number[] = [];
  from.forEach(([x, y], i) => {
    const [u, v] = to[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]);
    rhs.push(u, v);
  });
  const area = (p: readonly P2[], i: number, j: number, k: number) => Math.abs((p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) - (p[k][0] - p[i][0]) * (p[j][1] - p[i][1]));
  for (const p of [from, to]) {
    const size = Math.max(...p.map((v) => Math.hypot(v[0] - p[0][0], v[1] - p[0][1]))) ** 2;
    if ([[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]].some(([i, j, k]) => area(p, i, j, k) < 1e-6 * size)) return null;
  }
  const h = solveLinear(rows, rhs);
  return h && [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
}
/** A conic's symmetric matrix after a change of view: M⁻ᵀ Q M⁻¹. */
export function moveConic(q: Mat3, m: Mat3): Mat3 | null {
  const i = inverse3(m);
  return i && mul3(transpose3(i), mul3(q, i));
}
