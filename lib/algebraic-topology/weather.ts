import { cross, dot, norm, sub, unit, type Vec } from '@/lib/polytopes/vec';
import type { Surface } from './surface';

/** Something measured all over a globe: a few smooth waves and the marks that a brush has left. */
export interface Weather {
  waves: { at: number[]; k: number; size: number; phase: number }[];
  marks: { at: number[]; size: number; width: number }[];
}
export function readAt(w: Weather, p: Vec): number {
  let v = 0;
  for (const m of w.waves) v += m.size * Math.sin(m.k * dot(m.at, p) + m.phase);
  for (const m of w.marks) v += m.size * Math.exp(((dot(m.at, p) - 1) * 2) / (m.width * m.width));
  return v;
}
/** How much a place differs from the one opposite to it. Its sign changes on the way there. */
export const difference = (w: Weather, p: Vec): number => readAt(w, p) - readAt(w, p.map((v) => -v));
/** The curves on the globe where something is the same as at the opposite place. */
export function sameLine(ball: Surface, w: Weather): [number[], number[]][] {
  return zeroLine(ball, ball.points.map((p) => difference(w, unit(p))));
}
/** Where numbers given at the corners of a globe change sign, in short pieces. */
export function zeroLine(ball: Surface, values: readonly number[]): [number[], number[]][] {
  const v = values.map((x) => x || 1e-15);
  return ball.faces.flatMap((f) => {
    const cut: number[][] = [];
    f.forEach((a, i) => {
      const b = f[(i + 1) % 3];
      if (v[a] < 0 === v[b] < 0) return;
      const t = v[a] / (v[a] - v[b]);
      cut.push(unit(ball.points[a].map((x, k) => x + t * (ball.points[b][k] - x))));
    });
    return cut.length === 2 ? [[cut[0], cut[1]] as [number[], number[]]] : [];
  });
}
/** Places where both things agree with the opposite place, one from each opposite pair. */
export function twins(ball: Surface, a: Weather, b: Weather): number[][] {
  const pts = ball.points.map((p) => unit(p));
  const val = pts.map((p): [number, number] => [difference(a, p), difference(b, p)]);
  const out: number[][] = [];
  for (const f of ball.faces) {
    const [u, v, w] = f.map((i) => val[i]);
    const area = (p: readonly number[], q: readonly number[]) => p[0] * q[1] - p[1] * q[0];
    const [x, y, z] = [area(v, w), area(w, u), area(u, v)];
    if (!((x >= 0 && y >= 0 && z >= 0) || (x <= 0 && y <= 0 && z <= 0)) || x + y + z === 0) continue;
    let p = unit(pts[f[0]].map((_, k) => x * pts[f[0]][k] + y * pts[f[1]][k] + z * pts[f[2]][k]).map((c) => c * Math.sign(x + y + z)));
    for (let step = 0; step < 12; step++) {
      const e = unit(cross(Math.abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], p));
      const g = cross(p, e);
      const h = 1e-4;
      const at = (s: number, t: number) => unit(p.map((c, k) => c + s * e[k] + t * g[k]));
      const [f0, g0] = [difference(a, p), difference(b, p)];
      const [px, py] = [at(h, 0), at(0, h)];
      const [ax, ay, bx, by] = [(difference(a, px) - f0) / h, (difference(a, py) - f0) / h, (difference(b, px) - g0) / h, (difference(b, py) - g0) / h];
      const det = ax * by - ay * bx;
      if (Math.abs(det) < 1e-9) break;
      const [ds, dt] = [(-f0 * by + g0 * ay) / det, (-g0 * ax + f0 * bx) / det];
      const far = Math.hypot(ds, dt);
      const k = Math.min(1, 0.1 / (far || 1));
      p = at(ds * k, dt * k);
      if (far < 1e-10) break;
    }
    if (Math.hypot(difference(a, p), difference(b, p)) > 1e-6) continue;
    if (out.some((q) => Math.min(norm(sub(p, q)), norm(p.map((c, k) => c + q[k]))) < 1e-3)) continue;
    out.push(p);
  }
  return out;
}

/**
 * How a point of a sphere cuts a string of beads: the squares of its three coordinates are the lengths of three pieces,
 * and the signs say who gets each. Cuts are places along the string, in beads; a piece without length cuts nothing.
 */
export function cutsAt(p: Vec, n: number): { cuts: number[]; swapped: boolean } {
  const pieces = Array.from(p, (x) => ({ long: x * x * n, second: x < 0 })).filter((x) => x.long > 1e-9);
  const cuts: number[] = [];
  let along = 0;
  pieces.forEach((x, i) => {
    if (i && x.second !== pieces[i - 1].second) cuts.push(along);
    along += x.long;
  });
  return { cuts, swapped: pieces[0].second };
}
/** The point of the sphere for at most two cuts. */
export function pointOf(cuts: readonly number[], swapped: boolean, n: number): number[] {
  const ends = [0, ...cuts, n];
  return [0, 1, 2].map((i) => (i + 1 < ends.length ? Math.sqrt((ends[i + 1] - ends[i]) / n) * (i % 2 === (swapped ? 1 : 0) ? 1 : -1) : 0));
}
/** How much of one kind of bead the first person gets, when cuts may go through beads. */
export function amount(beads: readonly number[], kind: number, cuts: readonly number[], swapped: boolean): number {
  const ends = [0, ...cuts, beads.length];
  let s = 0;
  for (let i = swapped ? 1 : 0; i + 1 < ends.length; i += 2) beads.forEach((b, j) => {
    if (b === kind) s += Math.max(0, Math.min(ends[i + 1], j + 1) - Math.max(ends[i], j));
  });
  return s;
}

/** Cuts that share a string of beads fairly between two people, with at most as many cuts as there are kinds. */
export function fairCuts(beads: readonly number[], kinds: number): number[] | null {
  const n = beads.length;
  const half = Array.from({ length: kinds }, (_, k) => beads.filter((b) => b === k).length / 2);
  if (half.some((h) => !Number.isInteger(h))) return null;
  const prefix = Array.from({ length: kinds }, (_, k) => {
    const p = [0];
    beads.forEach((b) => p.push(p[p.length - 1] + (b === k ? 1 : 0)));
    return p;
  });
  const fair = (cuts: number[]) => half.every((h, k) => share(prefix[k], cuts, n) === h);
  const pick = (cuts: number[], from: number, left: number): number[] | null => {
    if (!left) return fair(cuts) ? cuts : null;
    for (let c = from; c < n; c++) {
      const r = pick([...cuts, c], c + 1, left - 1);
      if (r) return r;
    }
    return null;
  };
  for (let m = 0; m <= kinds; m++) {
    const r = pick([], 1, m);
    if (r) return r;
  }
  return null;
}
const share = (prefix: readonly number[], cuts: readonly number[], n: number): number => {
  const all = [0, ...cuts, n];
  let s = 0;
  for (let i = 0; i + 1 < all.length; i += 2) s += prefix[all[i + 1]] - prefix[all[i]];
  return s;
};
