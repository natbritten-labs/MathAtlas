import { crossEdge } from '@/lib/poincare/gluing';
import type { EdgeLabel } from '@/lib/poincare/surfaces';

/**
 * A walker on a glued square: position (s, t) in the unit square, a heading and a "flag" vector on
 * its left, both unit vectors. Walking off an edge brings it back through the partner edge
 * (`crossEdge`); the flag is carried along too, so after a mirrored crossing it sits on the right.
 * Square edges in boundary order: 0 bottom, 1 right, 2 top, 3 left.
 */

export type V2 = [number, number];

export interface Walker {
  p: V2;
  h: V2;
  flag: V2;
}

export interface WalkerCrossing {
  exit: V2;
  entry: V2;
  mirrored: boolean;
}

const T: V2[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const N: V2[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

const dot = (a: V2, b: V2) => a[0] * b[0] + a[1] * b[1];

/** Fraction along edge i, in boundary order, of a point on it. */
function along(i: number, q: V2): number {
  return [q[0], q[1], 1 - q[0], 1 - q[1]][i];
}

/** The point a fraction s along edge i. */
export function pointOnEdge(i: number, s: number): V2 {
  return ([[s, 0], [1, s], [1 - s, 1], [0, 1 - s]] as V2[])[i];
}

export const START_WALKER: Walker = (() => {
  const l = Math.hypot(1, 0.45);
  const h: V2 = [1 / l, 0.45 / l];
  return { p: [0.3, 0.35], h, flag: [-h[1], h[0]] };
})();

/** +1 while the flag is on the walker’s left, as it started; −1 once it has come back mirrored. */
export const handedness = (w: Walker) => (w.h[0] * w.flag[1] - w.h[1] * w.flag[0] >= 0 ? 1 : -1);

/** Turn heading and flag together by `angle` (anticlockwise on the page). */
export function turn(w: Walker, angle: number): Walker {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const r = (v: V2): V2 => [c * v[0] - s * v[1], s * v[0] + c * v[1]];
  return { p: w.p, h: r(w.h), flag: r(w.flag) };
}

/** Walk a distance `dist`, coming back through partner edges. */
export function walk(edges: readonly EdgeLabel[], w0: Walker, dist: number): { walker: Walker; crossings: WalkerCrossing[] } {
  let { p, h, flag } = w0;
  let left = Math.max(0, dist);
  const crossings: WalkerCrossing[] = [];
  for (let guard = 0; guard < 8 && left > 0; guard++) {
    const q: V2 = [p[0] + h[0] * left, p[1] + h[1] * left];
    if (q[0] >= 0 && q[0] <= 1 && q[1] >= 0 && q[1] <= 1) {
      p = q;
      left = 0;
      break;
    }
    // the first edge the step leaves through
    let tau = Infinity;
    let edge = -1;
    const tries: [number, number][] = [
      [0, h[1] < 0 ? -p[1] / (h[1] * left) : Infinity],
      [1, h[0] > 0 ? (1 - p[0]) / (h[0] * left) : Infinity],
      [2, h[1] > 0 ? (1 - p[1]) / (h[1] * left) : Infinity],
      [3, h[0] < 0 ? -p[0] / (h[0] * left) : Infinity],
    ];
    for (const [i, t] of tries) {
      if (t >= 0 && t < tau) {
        tau = t;
        edge = i;
      }
    }
    if (edge < 0 || !Number.isFinite(tau)) break;
    const exit: V2 = [p[0] + h[0] * left * tau, p[1] + h[1] * left * tau];
    const sb = Math.max(0, Math.min(1, along(edge, exit)));
    const ch = crossEdge(edges, edge, sb, dot(h, T[edge]), dot(h, N[edge]));
    const cf = crossEdge(edges, edge, sb, dot(flag, T[edge]), dot(flag, N[edge]));
    if (!ch || !cf) break;
    const j = ch.edge;
    const back = (a: number, o: number): V2 => [a * T[j][0] + o * N[j][0], a * T[j][1] + o * N[j][1]];
    h = back(ch.along, ch.out);
    flag = back(cf.along, cf.out);
    const entry = pointOnEdge(j, ch.s);
    // a hair inside, so the walker does not leave again at once
    p = [Math.max(0, Math.min(1, entry[0] - N[j][0] * 1e-6)), Math.max(0, Math.min(1, entry[1] - N[j][1] * 1e-6))];
    crossings.push({ exit, entry: p, mirrored: ch.mirrored });
    left *= 1 - tau;
  }
  return { walker: { p, h, flag }, crossings };
}
