import { cross, dot, sub, type Vec } from '@/lib/polytopes/vec';
import type { Surface } from '@/lib/algebraic-topology/surface';
import type { Eye, Shape3 } from '@/components/ConvexityAndPolytopes/shared/painters';

export type Face3 = NonNullable<Shape3['faces']>[number];
export type Rod3 = NonNullable<Shape3['rods']>[number];
export type Ball3 = NonNullable<Shape3['balls']>[number];

const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Between two colours written as #rrggbb. */
export const blendHex = (a: string, b: string, t: number): string => {
  const [x, y] = [parts(a), parts(b)];
  const k = Math.max(0, Math.min(1, t));
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
/** A smooth surface: every triangle brings the normals, and if wanted the colours, of its corners. */
export function skin(s: Pick<Surface, 'points' | 'faces' | 'normals'>, colour: string, { alpha = 1, corner, face }: { alpha?: number; corner?: readonly string[]; face?: (k: number) => string | null } = {}): Face3[] {
  return s.faces.map((f, k) => {
    const own = face?.(k);
    return { loop: f.map((v) => s.points[v]), normals: f.map((v) => s.normals[v]), colour: own ?? colour, colours: own || !corner ? undefined : f.map((v) => corner[v]), alpha, id: k };
  });
}
/** A string of thin rods along a path. */
export function tube(path: readonly Vec[], colour: string, r = 0.016, closed = false): Rod3[] {
  const out: Rod3[] = [];
  const n = path.length;
  for (let i = 0; i + (closed ? 0 : 1) < n; i++) {
    // A little longer than the gap, so that no notch shows where the path bends.
    const [a, b] = [path[i], path[(i + 1) % n]];
    const k = (0.3 * r) / (Math.hypot(...sub(b, a)) || 1);
    out.push({ from: a.map((v, j) => v - k * (b[j] - v)), to: b.map((v, j) => v + k * (v - a[j])), colour, r });
  }
  return out;
}
/** An arrow in space: a rod with a head made of a few thicker ones. */
export function arrow3(from: Vec, to: Vec, colour: string, r = 0.014): Rod3[] {
  const d = sub(to, from);
  const at = (t: number) => from.map((v, i) => v + t * d[i]);
  const head = Math.min(0.45, 0.1 / (Math.hypot(...d) || 1));
  return [{ from, to: at(1 - head), colour, r }, ...[0, 1, 2, 3].map((k) => ({ from: at(1 - head + (head * k) / 4), to: at(1 - head + (head * (k + 1)) / 4), colour, r: r * (2.6 - 0.62 * k) }))];
}
/** Rounds the corners of a path (Chaikin's rule), without moving its ends unless it is closed. */
export function rounded(path: readonly Vec[], times = 2, closed = false): number[][] {
  let p = path.map((v) => v.slice());
  for (let t = 0; t < times && p.length > 2; t++) {
    const n = p.length;
    const next: number[][] = closed ? [] : [p[0]];
    for (let i = 0; i + (closed ? 0 : 1) < n; i++) {
      const [a, b] = [p[i], p[(i + 1) % n]];
      next.push(a.map((v, k) => 0.75 * v + 0.25 * b[k]), a.map((v, k) => 0.25 * v + 0.75 * b[k]));
    }
    if (!closed) next.push(p[n - 1]);
    p = next;
  }
  return p;
}
/** The place where the line of sight through a pixel first meets a surface. */
export function meet(eye: Eye, s: Pick<Surface, 'points' | 'faces'>, x: number, y: number): { at: number[]; face: number; corner: number } | null {
  const { from, along } = eye.ray(x, y);
  let [near, face] = [Infinity, -1];
  s.faces.forEach((f, k) => {
    const [a, b, c] = f.map((v) => s.points[v]);
    const [e1, e2] = [sub(b, a), sub(c, a)];
    const p = cross(along, e2);
    const det = dot(e1, p);
    if (Math.abs(det) < 1e-12) return;
    const o = sub(from, a);
    const u = dot(o, p) / det;
    if (u < 0 || u > 1) return;
    const q = cross(o, e1);
    const v = dot(along, q) / det;
    if (v < 0 || u + v > 1) return;
    const t = dot(e2, q) / det;
    if (t > 1e-6 && t < near) [near, face] = [t, k];
  });
  if (face < 0) return null;
  const at = from.map((v, i) => v + near * along[i]);
  const far = (v: number) => Math.hypot(...sub(s.points[v], at));
  return { at, face, corner: s.faces[face].reduce((a, b) => (far(b) < far(a) ? b : a)) };
}
/** Lifts a point a little off the surface, so that lines drawn along it are not swallowed. */
export const lifted = (s: Pick<Surface, 'points' | 'normals'>, v: number, by = 0.012): number[] => s.points[v].map((x, i) => x + by * s.normals[v][i]);

/** The surface in two colours, cut cleanly along the curve where a value passes a level. */
export function twoTone(s: Pick<Surface, 'points' | 'faces' | 'normals'>, h: ArrayLike<number>, level: number, under: string, above: string, alpha: readonly [number, number] = [1, 1]): Face3[] {
  const out: Face3[] = [];
  s.faces.forEach((f, id) => {
    const low = f.filter((v) => h[v] < level).length;
    if (low === 0 || low === 3) {
      out.push({ loop: f.map((v) => s.points[v]), normals: f.map((v) => s.normals[v]), colour: low ? under : above, alpha: alpha[low ? 0 : 1], id });
      return;
    }
    const sides: [number[][], number[][]][] = [[[], []], [[], []]];
    f.forEach((v, i) => {
      const w = f[(i + 1) % 3];
      const own = sides[h[v] < level ? 0 : 1];
      own[0].push(s.points[v]);
      own[1].push(s.normals[v]);
      if (h[v] < level === h[w] < level) return;
      const t = (level - h[v]) / (h[w] - h[v]);
      const [p, n] = [s.points, s.normals].map((x) => x[v].map((c, k) => c + t * (x[w][k] - c)));
      for (const side of sides) {
        side[0].push(p);
        side[1].push(n);
      }
    });
    sides.forEach(([loop, normals], k) => out.push({ loop, normals, colour: k ? above : under, alpha: alpha[k], id }));
  });
  return out;
}
