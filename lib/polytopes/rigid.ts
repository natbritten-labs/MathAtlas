/** Frameworks of rods and joints: whether they can bend, how they bend, and Steffen's solid, which does. */
import type { Mesh } from './solids';
import { add, cross, dist, dot, norm, reduce, scale, sub, unit, type Vec } from './vec';

export type Rod = readonly [number, number];
/** Each row says how fast one rod would change length if the joints moved. */
export const rigidityMatrix = (points: readonly Vec[], rods: readonly Rod[]): number[][] => {
  const d = points[0].length;
  return rods.map(([a, b]) => {
    const row = new Array<number>(points.length * d).fill(0);
    const u = unit(sub(points[a], points[b]));
    u.forEach((v, i) => {
      row[a * d + i] = v;
      row[b * d + i] = -v;
    });
    return row;
  });
};
/** Ways to start moving that keep every rod's length to first order, not counting moving the whole thing. */
export function freedom(points: readonly Vec[], rods: readonly Rod[]): { ways: number; spare: number } {
  const d = points[0].length;
  const rank = rods.length ? reduce(rigidityMatrix(points, rods), 1e-7).rank : 0;
  return { ways: points.length * d - rank - (d * (d + 1)) / 2, spare: rods.length - rank };
}
/**
 * Pull one joint towards a place while the rods keep their lengths. Corrections go round the rods until every
 * one is right again; the joint gives way if they will not let it go there. Changes `points` in place.
 */
export function pull(points: number[][], rods: readonly Rod[], lengths: readonly number[], joint: number, to: Vec, rounds = 60): number {
  points[joint] = to.slice();
  let worst = 0;
  for (let r = 0; r < rounds; r++) {
    worst = 0;
    rods.forEach(([a, b], k) => {
      const e = sub(points[b], points[a]);
      const l = norm(e) || 1e-9;
      const off = (l - lengths[k]) / l;
      worst = Math.max(worst, Math.abs(l - lengths[k]));
      // The held joint is heavier for the first rounds, then no different from the rest.
      const held = r < rounds / 2 ? 0.1 : 0.5;
      const wa = a === joint ? held : b === joint ? 1 - held : 0.5;
      for (let i = 0; i < e.length; i++) {
        points[a][i] += e[i] * off * wa;
        points[b][i] -= e[i] * off * (1 - wa);
      }
    });
    if (worst < 1e-7) break;
  }
  return worst;
}

/** The two points at given distances from three others. */
export function threeSpheres(a: Vec, b: Vec, c: Vec, ra: number, rb: number, rc: number): [number[], number[]] | null {
  const ex = unit(sub(b, a));
  const i = dot(ex, sub(c, a));
  const ey = unit(sub(sub(c, a), scale(ex, i)));
  const ez = cross(ex, ey);
  const d = dist(a, b);
  const j = dot(ey, sub(c, a));
  const x = (ra * ra - rb * rb + d * d) / (2 * d);
  const y = (ra * ra - rc * rc + i * i + j * j - 2 * i * x) / (2 * j);
  const z2 = ra * ra - x * x - y * y;
  if (!(z2 >= 0)) return null;
  const z = Math.sqrt(z2);
  const base = add(a, add(scale(ex, x), scale(ey, y)));
  return [add(base, scale(ez, z)), add(base, scale(ez, -z))];
}

export const STEFFEN_NAMES = ['D', 'E', 'F', 'L', 'X', 'P', 'Q', 'R', 'S'];
/** Rods and their lengths: a tetrahedron D E F L, whose edge E L is not a rod, and two crumpled caps joined at X. */
export const STEFFEN_RODS: readonly (readonly [number, number, number])[] = [
  [0, 1, 12], [1, 2, 12], [2, 3, 12], [3, 0, 12], [0, 2, 17], [1, 4, 10], [3, 4, 10],
  [1, 6, 5], [0, 6, 10], [4, 6, 12], [5, 6, 11], [3, 5, 5], [0, 5, 10], [4, 5, 12],
  [1, 8, 5], [2, 8, 10], [4, 8, 12], [7, 8, 11], [3, 7, 5], [2, 7, 10], [4, 7, 12],
];
const HIDDEN = 11;
const cap = (tip: number, p: number, q: number): number[][] => [[1, q, tip], [1, 4, q], [p, tip, q], [p, q, 4], [p, 3, tip], [p, 4, 3]];
/** Fourteen triangles, corners anticlockwise from outside. */
export const STEFFEN_FACES: readonly number[][] = [[2, 1, 0], [3, 2, 0], ...cap(0, 5, 6), ...cap(2, 7, 8).map((f) => f.slice().reverse())];
/**
 * Steffen's flexible solid. `angle` swings the joint X about the line E L. The crumpled caps are Bricard's
 * line-symmetric octahedra with two faces left out; `sides` chooses between the two places each free joint
 * could take. Null where the rods cannot reach.
 */
export function steffen(angle: number, sides: readonly [number, number, number, number] = [0, 0, 0, 0]): number[][] | null {
  // E and L on the x axis; D and F placed symmetrically above it.
  const E = [-HIDDEN / 2, 0, 0];
  const L = [HIDDEN / 2, 0, 0];
  const reach = Math.sqrt(144 - (HIDDEN / 2) ** 2);
  const half = Math.asin(17 / 2 / reach);
  const D = [0, -reach * Math.sin(half), reach * Math.cos(half)];
  const F = [0, reach * Math.sin(half), reach * Math.cos(half)];
  const r = Math.sqrt(100 - (HIDDEN / 2) ** 2);
  const X = [0, r * Math.sin(angle), -r * Math.cos(angle)];
  const find = (end: Vec, tip: Vec, side: number) => threeSpheres(end, tip, X, 5, 10, 12)?.[side] ?? null;
  const [P, Q, R, S] = [find(L, D, sides[0]), find(E, D, sides[1]), find(L, F, sides[2]), find(E, F, sides[3])];
  return P && Q && R && S ? [D, E, F, L, X, P, Q, R, S] : null;
}

/** Whether a segment passes through the inside of a triangle, away from its border. */
export function pierces(a: Vec, b: Vec, t: readonly Vec[], margin = 1e-7): boolean {
  const n = cross(sub(t[1], t[0]), sub(t[2], t[0]));
  const da = dot(n, sub(a, t[0]));
  const db = dot(n, sub(b, t[0]));
  const s = norm(n);
  if (da * db >= 0 || Math.abs(da) < margin * s || Math.abs(db) < margin * s) return false;
  const p = add(a, scale(sub(b, a), da / (da - db)));
  return [0, 1, 2].every((i) => dot(cross(sub(t[(i + 1) % 3], t[i]), sub(p, t[i])), n) > margin * s * s);
}
/** Pairs of an edge and a face, with no corner in common, that pass through each other. */
export function crossings(points: readonly Vec[], faces: readonly (readonly number[])[], rods: readonly (readonly number[])[]): number {
  let n = 0;
  for (const f of faces) for (const [a, b] of rods) if (!f.includes(a) && !f.includes(b) && pierces(points[a], points[b], f.map((i) => points[i]))) n++;
  return n;
}
/** The largest swing either way before the solid runs into itself. */
export function steffenLimit(): number {
  let [free, stuck] = [0, 0.6];
  for (let i = 0; i < 40; i++) {
    const m = (free + stuck) / 2;
    const p = steffen(m);
    if (p && !crossings(p, STEFFEN_FACES, STEFFEN_RODS)) free = m;
    else stuck = m;
  }
  return free;
}
export const steffenMesh = (points: number[][]): Mesh => ({ points, faces: STEFFEN_FACES.map((f) => f.slice()) });

/** A chain of rods in the plane from its lengths and the angles between them (180° is straight on). */
export function chain(lengths: readonly number[], angles: readonly number[]): [number, number][] {
  const out: [number, number][] = [[0, 0]];
  let heading = 0;
  lengths.forEach((l, i) => {
    const [x, y] = out[i];
    out.push([x + l * Math.cos(heading), y + l * Math.sin(heading)]);
    if (i < angles.length) heading += Math.PI - angles[i];
  });
  return out;
}
/** Whether a chain, closed by the line between its ends, goes round a convex polygon. */
export function chainIsConvex(pts: readonly (readonly [number, number])[]): boolean {
  let turned = 0;
  for (let i = 0; i < pts.length; i++) {
    const [a, b, c] = [pts[i], pts[(i + 1) % pts.length], pts[(i + 2) % pts.length]];
    const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
    const z = ux * vy - uy * vx;
    if (z < -1e-9) return false;
    turned += Math.atan2(z, ux * vx + uy * vy);
  }
  return turned < 2 * Math.PI + 1e-6;
}
