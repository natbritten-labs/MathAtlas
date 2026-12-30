/**
 * The 120-cell seen from inside: its cells as the 120 unit icosians, its walls as great spheres, and the way a
 * straight line of our space runs through them after the 3-sphere has been spread out by stereographic projection.
 * A point (x, y, z, w) of the sphere is also the quaternion w + xi + yj + zk.
 */
import { regular4 } from './four';
import { apply, dot, identity, multiply, norm, scale, unit, type Matrix, type Vec } from './vec';

/** From the middle of a cell to the middle of a face, as an angle: a tenth of a half turn */
export const INRADIUS = Math.PI / 10;
/** Middles of the 120 cells. They are the corners of the 600-cell, and as quaternions they form a group. */
export const palaceCells = (): number[][] => regular4('600').points;

export const times = ([ax, ay, az, aw]: Vec, [bx, by, bz, bw]: Vec): number[] => [
  aw * bx + bw * ax + ay * bz - az * by,
  aw * by + bw * ay + az * bx - ax * bz,
  aw * bz + bw * az + ax * by - ay * bx,
  aw * bw - ax * bx - ay * by - az * bz,
];
export const conjugate = ([x, y, z, w]: Vec): number[] => [-x, -y, -z, w];
/** The matrix of p → q · p */
export const leftTurn = (q: Vec): number[][] => {
  const columns = identity(4).map((e) => times(q, e));
  return identity(4).map((_, i) => columns.map((c) => c[i]));
};

/** Directions from the middle of a cell to its faces, one from each opposite pair */
export const FACE_AXES: number[][] = (() => {
  const near = palaceCells().filter((c) => Math.abs(c[3] - Math.cos(2 * INRADIUS)) < 1e-9).map((c) => unit(c.slice(0, 3)));
  return near.filter((v, i) => near.findIndex((u) => dot(u, v) < -0.999) > i);
})();
/** Angle from the middle of a cell to its corners: the direction halfway between three faces that meet */
export const CIRCUMRADIUS = (() => {
  const [a] = FACE_AXES;
  const [b, c] = FACE_AXES.slice(1).map((v) => scale(v, Math.sign(dot(v, a)))).filter((v, _, all) => all.some((u) => u !== v && dot(u, v) > 0));
  // On the wall through that corner, v · p cos r = w sin r
  const out = unit([0, 1, 2].map((i) => a[i] + b[i] + c[i]));
  return Math.atan(Math.tan(INRADIUS) / dot(out, a));
})();

/**
 * The point of the sphere that lands on a point of space, not yet divided by its length 1 + |x|². The light comes
 * from w = −1, so the first cell, the quaternion 1, lies in the middle of the picture.
 */
export const lift = (x: Vec): number[] => [2 * x[0], 2 * x[1], 2 * x[2], 1 - dot(x, x)];
export function nearestCell(p: Vec): number {
  let best = 0;
  palaceCells().forEach((c, i, all) => { if (dot(c, p) > dot(all[best], p)) best = i; });
  return best;
}

export interface Passage { cell: number; enter: number; leave: number }
/**
 * The cells a straight line passes on its way out. The line is a circle on the sphere and every wall a great
 * sphere, so a wall is a quadratic equation, and the line leaves through a given wall at one root only.
 * `back` takes the room's directions to the shape's own, if the shape has been turned.
 */
export function throughCells(from: Vec, along: Vec, back: Matrix = identity(4)): Passage[] {
  const d = unit(along);
  const q = [lift(from), [2 * d[0], 2 * d[1], 2 * d[2], -2 * dot(from, d)], [0, 0, 0, -1]].map((v) => apply(back, v));
  const cells = palaceCells();
  const out: Passage[] = [];
  let cell = nearestCell(q[0]);
  let t = 0;
  while (out.length < 40) {
    let leave = Infinity;
    let next = -1;
    cells.forEach((c, i) => {
      if (Math.abs(dot(c, cells[cell]) - Math.cos(2 * INRADIUS)) > 1e-9) return;
      const wall = c.map((v, k) => v - cells[cell][k]);
      const [c0, b, a] = q.map((v) => dot(wall, v));
      const root = leavingRoot(a, b, c0);
      if (root > t - 1e-9 && root < leave) [leave, next] = [root, i];
    });
    out.push({ cell, enter: t, leave });
    if (next < 0) break;
    [t, cell] = [leave, next];
  }
  return out;
}
/** Where a t² + b t + c rises through zero, or minus infinity if it never does */
function leavingRoot(a: number, b: number, c: number): number {
  const under = b * b - 4 * a * c;
  if (under < 0) return -Infinity;
  const s = Math.sqrt(under);
  if (b > 0) return (-2 * c) / (b + s);
  return a === 0 ? -Infinity : (s - b) / (2 * a);
}

/** The ten cells you visit by going straight on from a cell, always out through the opposite face */
export function ringOf(cell: number, axis: number): number[] {
  const cells = palaceCells();
  const step = [...scale(FACE_AXES[axis], Math.sin(2 * INRADIUS)), Math.cos(2 * INRADIUS)];
  const out: number[] = [];
  for (let p = cells[cell], i = 0; i < 10; i++, p = times(p, step)) out.push(nearestCell(p));
  return out;
}

/** Mirror in the hyperplane at right angles to a direction */
const mirror = (n: Vec): number[][] => identity(4).map((row, i) => row.map((v, j) => v - (2 * n[i] * n[j]) / dot(n, n)));
/** The outward wall of the first cell in a direction, for cells whose faces lie at the angle r from their middle */
const wall = (v: Vec, r: number): number[] => [...scale(v, Math.cos(r)), -Math.sin(r)];
/**
 * One dodecahedron and twelve around it, on a 3-sphere so large that each reaches only the angle r from its middle
 * to its faces. As r goes to 0 the space becomes flat and gaps stay open; at r = 18° the gaps are closed, and these
 * are 13 cells of the 120-cell. Each matrix brings a cell to the middle. `away` holds back neighbour k by an angle.
 */
export function thirteen(r: number, away: (k: number) => number = () => 0): Matrix[] {
  return [identity(4), ...FACE_AXES.flatMap((v, i) => [1, -1].map((side, j) => {
    const u = scale(v, side);
    const slide = away(2 * i + j);
    const back = identity(4).map((row, a) => row.map((one, b) => {
      const [p, q] = [a < 3 ? u[a] : 0, b < 3 ? u[b] : 0];
      return one + (Math.cos(slide) - 1) * (p * q + (a === 3 && b === 3 ? 1 : 0)) + Math.sin(slide) * ((a === 3 ? q : 0) - (b === 3 ? p : 0));
    }));
    return multiply(mirror(wall(u, r)), back);
  }))];
}
/** The angle between neighbouring faces of a dodecahedron on a sphere, by the angle r it reaches */
export const faceAngle = (r: number): number => {
  const [a, b] = [FACE_AXES[0], FACE_AXES[1]];
  const n = [wall(a, r), wall(scale(b, Math.sign(dot(a, b))), r)];
  return Math.PI - Math.acos(dot(n[0], n[1]) / (norm(n[0]) * norm(n[1])));
};
