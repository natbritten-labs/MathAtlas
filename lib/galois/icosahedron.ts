/** Felix Klein’s icosahedron (1884): 60 turns of a sphere, one number that they leave alone, and an equation of degree 5 behind it. */
import { abs, add, cx, div, mul, polar, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';

/** A point of the sphere as a pair (x, y) standing for x/y, of length 1. */
export type Pair = readonly [Complex, Complex];
export type Vec3 = [number, number, number];
export const unitPair = ([x, y]: Pair): Pair => { const n = Math.hypot(x.re, x.im, y.re, y.im); return [scale(x, 1 / n), scale(y, 1 / n)]; };
const form = (terms: readonly (readonly [number, number, number])[]) => ([x, y]: Pair): Complex => terms.reduce((s, [c, i, j]) => add(s, scale(mul(powInt(x, i), powInt(y, j)), c)), cx(0));
/** Zero at the 12 corners, the 20 face centres and the 30 edge centres. T² + H³ = 1728 f⁵. */
export const corners = form([[1, 11, 1], [11, 6, 6], [-1, 1, 11]]);
export const faces = form([[-1, 20, 0], [-1, 0, 20], [228, 15, 5], [-228, 5, 15], [-494, 10, 10]]);
export const edges = form([[1, 30, 0], [1, 0, 30], [522, 25, 5], [-522, 5, 25], [-10005, 20, 10], [-10005, 10, 20]]);
const cube = form([[1, 6, 0], [2, 5, 1], [-5, 4, 2], [-5, 2, 4], [-2, 1, 5], [1, 0, 6]]);
/** The number that all 60 turns leave alone: 0 at face centres, 1 at edge centres, infinite at corners. */
export function invariant(p: Pair): Complex { return div(powInt(faces(p), 3), scale(powInt(corners(p), 5), 1728)); }
/** The five numbers attached to the five octahedra inside the icosahedron. */
export function five(p: Pair): Complex[] {
  const f = corners(p);
  return [0, 1, 2, 3, 4].map((k) => { const t = cube([mul(p[0], polar(1, (2 * Math.PI * k) / 5)), p[1]]); return div(mul(t, t), mul(f, polar(1, (2 * Math.PI * k) / 5))); });
}
/** The equation of degree 5 that the five numbers solve, for a given Z. */
export function quinticFor(Z: Complex): Complex[] {
  // r(r² − 10r + 45)² = 1728(1 − Z), since T² = 1728f⁵ − H³ = 1728f⁵(1 − Z).
  return [scale(sub(Z, cx(1)), 1728), cx(2025), cx(-900), cx(190), cx(-20), cx(1)];
}
export type Mobius = readonly [Complex, Complex, Complex, Complex];
export const applyM = (m: Mobius, [x, y]: Pair): Pair => unitPair([add(mul(m[0], x), mul(m[1], y)), add(mul(m[2], x), mul(m[3], y))]);
const timesM = (a: Mobius, b: Mobius): Mobius => [add(mul(a[0], b[0]), mul(a[1], b[2])), add(mul(a[0], b[1]), mul(a[1], b[3])), add(mul(a[2], b[0]), mul(a[3], b[2])), add(mul(a[2], b[1]), mul(a[3], b[3]))];
const sameM = (a: Mobius, b: Mobius) => { const s = a.reduce((t, v, i) => add(t, mul(v, { re: b[i].re, im: -b[i].im })), cx(0)); return Math.abs(abs(s) - 2) < 1e-6; };
let sixty: Mobius[] | null = null;
/** The 60 turns, as matrices of determinant 1 up to sign. The first is the identity. */
export function turns60(): Mobius[] {
  if (sixty) return sixty;
  const e = (k: number) => polar(1, (2 * Math.PI * k) / 5);
  const S: Mobius = [polar(1, Math.PI / 5), cx(0), cx(0), polar(1, -Math.PI / 5)];
  const r = 1 / Math.sqrt(5);
  const [u, v] = [scale(sub(e(4), e(1)), r), scale(sub(e(2), e(3)), r)];
  const T: Mobius = [u, v, v, scale(u, -1)];
  const out: Mobius[] = [[cx(1), cx(0), cx(0), cx(1)]];
  for (let i = 0; i < out.length; i++) for (const g of [S, T]) { const m = timesM(g, out[i]); if (!out.some((q) => sameM(q, m))) out.push(m); }
  sixty = out;
  return out;
}
/** Onto the unit sphere: 0 is the south pole and infinity the north pole. */
export function toSphere([x, y]: Pair): Vec3 {
  const p = mul(x, { re: y.re, im: -y.im });
  const [a, b] = [abs(x) ** 2, abs(y) ** 2];
  return [(2 * p.re) / (a + b), (2 * p.im) / (a + b), (a - b) / (a + b)];
}
export const fromSphere = ([x, y, z]: readonly number[]): Pair => (z > 0 ? unitPair([cx(1 + z), cx(x, -y)]) : unitPair([cx(x, y), cx(1 - z)]));
/** Carries a solution of invariant(p) = from to a solution for a nearby number, by Newton’s method on the sphere. */
export function lift(p: Pair, to: Complex): Pair | null {
  let q = p;
  for (let k = 0; k < 40; k++) {
    // F = H³ − 1728·Z·f⁵ on the sphere, moved along the direction at right angles to q.
    const F = (r: Pair) => sub(powInt(faces(r), 3), scale(mul(to, powInt(corners(r), 5)), 1728));
    const side: Pair = [scale({ re: q[1].re, im: -q[1].im }, -1), { re: q[0].re, im: -q[0].im }];
    const at = (h: Complex): Pair => [add(q[0], mul(h, side[0])), add(q[1], mul(h, side[1]))];
    const v = F(q);
    const d = scale(sub(F(at(cx(1e-6))), F(at(cx(-1e-6)))), 5e5);
    if (abs(d) < 1e-14) return null;
    const step = scale(div(v, d), -1);
    if (abs(step) > 0.5) return null;
    q = unitPair(at(step));
    if (abs(step) < 1e-11) return q;
  }
  return null;
}
/** Follows a solution along a path of Z, in small pieces. */
export function liftPath(p: Pair, path: readonly Complex[], limit = 0.12): Pair[] | null {
  const out = [p];
  for (let i = 1; i < path.length; i++) {
    let now = out[i - 1];
    let [s, h] = [0, 1];
    while (s < 1) {
      const n = Math.min(1, s + h);
      const q = lift(now, add(scale(path[i - 1], 1 - n), scale(path[i], n)));
      const far = q ? Math.hypot(...toSphere(q).map((v, k) => v - toSphere(now)[k])) : 9;
      if (q && far < limit) { now = q; s = n; h *= 2; } else { h /= 2; if (h < 1e-6) return null; }
    }
    out.push(now);
  }
  return out;
}
/** Any solution, found by trying starting points. */
export function solveInvariant(Z: Complex): Pair | null {
  let best: Pair | null = null;
  let cost = Infinity;
  for (let i = 0; i < 400; i++) {
    const z = 1 - (2 * (i + 0.5)) / 400;
    const a = i * 2.399963;
    const s = Math.sqrt(1 - z * z);
    const p = fromSphere([s * Math.cos(a), s * Math.sin(a), z]);
    const c = abs(sub(powInt(faces(p), 3), scale(mul(Z, powInt(corners(p), 5)), 1728))) / (1 + abs(Z));
    if (c < cost) { const q = lift(p, Z); if (q) [best, cost] = [q, c]; }
  }
  return best;
}
/** The turn that takes one solution to another. */
export function turnBetween(a: Pair, b: Pair): number {
  const goal = toSphere(b);
  let [best, d] = [0, Infinity];
  turns60().forEach((m, i) => { const q = toSphere(applyM(m, a)); const e = Math.hypot(q[0] - goal[0], q[1] - goal[1], q[2] - goal[2]); if (e < d) [best, d] = [i, e]; });
  return best;
}
/** The 12 corners of the icosahedron, and its edges and faces by nearness. */
export function solid(): { corners: Vec3[]; edges: [number, number][]; faces: [number, number, number][] } {
  const p: Vec3[] = [];
  for (const m of turns60()) { const v = toSphere(applyM(m, [cx(1), cx(0)])); if (!p.some((q) => Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < 1e-6)) p.push(v); }
  const near = (i: number, j: number) => Math.hypot(...p[i].map((v, k) => v - p[j][k])) < 1.2;
  const e: [number, number][] = [];
  const f: [number, number, number][] = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (near(i, j)) { e.push([i, j]); for (let k = j + 1; k < 12; k++) if (near(i, k) && near(j, k)) f.push([i, j, k]); }
  return { corners: p, edges: e, faces: f };
}
/** The five octahedra: six points each, where the k-th of the five numbers is zero. */
export function octahedra(): Vec3[][] {
  const { edges: es, corners: p } = solid();
  const mids = es.map(([i, j]) => { const m = p[i].map((v, k) => v + p[j][k]); const n = Math.hypot(...m); return m.map((v) => v / n) as Vec3; });
  const out: Vec3[][] = [[], [], [], [], []];
  for (const m of mids) { const pair = fromSphere(m); const sizes = [0, 1, 2, 3, 4].map((k) => abs(cube([mul(pair[0], polar(1, (2 * Math.PI * k) / 5)), pair[1]]))); out[sizes.indexOf(Math.min(...sizes))].push(m); }
  return out;
}
