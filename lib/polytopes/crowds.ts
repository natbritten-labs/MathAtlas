/** Helly, Radon, Tverberg and Carathéodory; centre points and fair cuts. */
import { common, turn, type P2 } from './flat';

/** What a family of convex polygons has in common, and the first three with nothing in common, if any. */
export function helly(sets: readonly (readonly P2[])[]): { shared: P2[]; missing: number[] | null; triples: number; meeting: number } {
  const shared = sets.slice(1).reduce<P2[]>((s, p) => common(s, p), sets[0]?.slice() ?? []);
  let missing: number[] | null = null;
  let [triples, meeting] = [0, 0];
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
    const two = common(sets[i], sets[j]);
    for (let k = j + 1; k < sets.length; k++) {
      triples++;
      if (common(two, sets[k]).length) meeting++;
      else missing ??= [i, j, k];
    }
  }
  return { shared, missing, triples, meeting };
}

const within = (a: P2, b: P2, c: P2, p: P2) => {
  const s = [turn(a, b, p), turn(b, c, p), turn(c, a, p)];
  return s.every((v) => v >= -1e-12) || s.every((v) => v <= 1e-12);
};
function meet(a: P2, b: P2, c: P2, d: P2): P2 | null {
  const [ex, ey, fx, fy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const z = ex * fy - ey * fx;
  if (Math.abs(z) < 1e-14) return null;
  const t = ((c[0] - a[0]) * fy - (c[1] - a[1]) * fx) / z;
  const u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / z;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * ex, a[1] + t * ey] : null;
}
/**
 * Split 3r − 2 points of the plane into r groups whose hulls share a point (Tverberg 1966; r = 2 is Radon).
 * In general position one group is a single point inside triangles of the others, or two groups are crossing
 * segments with the crossing inside the other triangles.
 */
export function tverberg(pts: readonly P2[], r: number): { groups: number[][]; at: P2 } | null {
  const n = pts.length;
  const share = (rest: number[], at: P2, groups: number[][]): number[][] | null => {
    if (!rest.length) return groups;
    const [a, ...more] = rest;
    for (let i = 0; i < more.length; i++) for (let j = i + 1; j < more.length; j++) {
      if (!within(pts[a], pts[more[i]], pts[more[j]], at)) continue;
      const g = share(more.filter((_, k) => k !== i && k !== j), at, [...groups, [a, more[i], more[j]]]);
      if (g) return g;
    }
    return null;
  };
  if (n !== 3 * r - 2) return null;
  const all = pts.map((_, i) => i);
  for (const i of all) {
    const g = share(all.filter((k) => k !== i), pts[i], [[i]]);
    if (g) return { groups: g, at: pts[i] };
  }
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = a + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
    if (c === b || d === b) continue;
    const at = meet(pts[a], pts[b], pts[c], pts[d]);
    if (!at) continue;
    const g = share(all.filter((k) => ![a, b, c, d].includes(k)), at, [[a, b], [c, d]]);
    if (g) return { groups: g, at };
  }
  return null;
}
/** At most three of the points whose triangle holds p, with the weights that mix them into p. Null if p is outside the hull. */
export function caratheodory(pts: readonly P2[], p: P2): { corners: number[]; weights: number[] } | null {
  let best: { corners: number[]; weights: number[] } | null = null;
  let size = Infinity;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    const [a, b, c] = [pts[i], pts[j], pts[k]];
    const t = turn(a, b, c);
    if (Math.abs(t) < 1e-9 || !within(a, b, c, p) || Math.abs(t) > size) continue;
    size = Math.abs(t);
    best = { corners: [i, j, k], weights: [turn(p, b, c) / t, turn(a, p, c) / t, turn(a, b, p) / t] };
  }
  return best;
}
/** The fewest points that a line through p can leave on one side, points on the line counted; and such a line's direction. */
export function depth(pts: readonly P2[], p: P2): { depth: number; angle: number } {
  const angles = pts.flatMap(([x, y]) => (Math.hypot(x - p[0], y - p[1]) < 1e-9 ? [] : [Math.atan2(y - p[1], x - p[0])]));
  const here = pts.length - angles.length;
  let best = { depth: angles.length, angle: 0 };
  // Turn the line once round. A point leaves its left side when the line reaches it, and comes back half a turn later.
  const round = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const stops = angles.flatMap((a): [number, number][] => [[round(a), -1], [round(a + Math.PI), 1]]).sort((a, b) => a[0] - b[0]);
  let count = angles.filter((a) => round(a) < Math.PI).length;
  stops.forEach(([s, change], i) => {
    count += change;
    const next = i + 1 < stops.length ? stops[i + 1][0] : stops[0][0] + 2 * Math.PI;
    if (next - s > 1e-9 && count < best.depth) best = { depth: count, angle: (s + next) / 2 };
  });
  return { depth: best.depth + here, angle: best.angle };
}
/** A point that every line through it leaves at least a third of the points on each side of, found on finer and finer grids. */
export function centrePoint(pts: readonly P2[]): { at: P2; depth: number } {
  let at: P2 = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  let best = depth(pts, at).depth;
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  let span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
  let from: P2 = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
  for (let pass = 0; pass < 5; pass++) {
    for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
      const q: P2 = [from[0] + (i / 10) * span, from[1] + (j / 10) * span];
      const d = depth(pts, q).depth;
      if (d > best) [best, at] = [d, q];
    }
    from = at;
    span /= 4;
  }
  return { at, depth: best };
}
export interface Cut {
  angle: number;
  offset: number;
}
/** How many of the points lie on each side of the line x·cos a + y·sin a = offset, and on it. */
export function sides(pts: readonly P2[], { angle, offset }: Cut): { below: number; above: number; on: number } {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const v = pts.map(([x, y]) => x * c + y * s - offset);
  return { below: v.filter((t) => t < -1e-7).length, above: v.filter((t) => t > 1e-7).length, on: v.filter((t) => Math.abs(t) <= 1e-7).length };
}
const middle = (pts: readonly P2[], angle: number) => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const v = Float64Array.from(pts, ([x, y]) => x * c + y * s).sort();
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
/** The line in a given direction that halves a crowd. */
export const halving = (pts: readonly P2[], angle: number): Cut => ({ angle, offset: middle(pts, angle) });
/** One straight cut that halves two crowds at once: turn a line that halves the first until it halves the second. */
export function fairCut(a: readonly P2[], b: readonly P2[]): Cut {
  const f = (t: number) => middle(a, t) - middle(b, t);
  let [lo, hi] = [0, Math.PI];
  const sign = f(lo) < 0;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (f(m) < 0 === sign) lo = m;
    else hi = m;
  }
  const angle = (lo + hi) / 2;
  return { angle, offset: (middle(a, angle) + middle(b, angle)) / 2 };
}
