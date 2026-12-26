/** Symmetric convex solids and their duals: the unit balls of norms on three-dimensional space. */
export type Vec3 = readonly [number, number, number];
export interface Solid {
  corners: Vec3[];
  /** Each face lies on the plane n·x = 1; `loop` lists its corners in order. */
  faces: { n: Vec3; loop: number[] }[];
  volume: number;
}
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** The hull of the points and their opposites, by trying every plane through three of them. Null if it is flat. */
export function symmetricHull(points: readonly Vec3[]): Solid | null {
  const all: Vec3[] = [];
  for (const p of points)
    for (const q of [p, [-p[0], -p[1], -p[2]] as Vec3]) if (!all.some((r) => Math.hypot(...minus(q, r)) < 1e-7)) all.push(q);
  const faces: Solid['faces'] = [];
  const m = all.length;
  for (let i = 0; i < m; i++)
    for (let j = i + 1; j < m; j++)
      for (let k = j + 1; k < m; k++) {
        const c = cross(minus(all[j], all[i]), minus(all[k], all[i]));
        const d = dot3(c, all[i]);
        if (Math.hypot(...c) < 1e-9 || Math.abs(d) < 1e-7 * Math.hypot(...c)) continue;
        const n: Vec3 = [c[0] / d, c[1] / d, c[2] / d];
        if (faces.some((f) => Math.hypot(...minus(f.n, n)) < 1e-6 * (1 + Math.hypot(...n)))) continue;
        if (all.some((p) => dot3(n, p) > 1 + 1e-7)) continue;
        const loop = all.map((_, q) => q).filter((q) => dot3(n, all[q]) > 1 - 1e-6);
        // Order the corners by their angle about the middle of the face.
        const mid = [0, 1, 2].map((a) => loop.reduce((s, q) => s + all[q][a], 0) / loop.length) as unknown as Vec3;
        const e1 = minus(all[loop[0]], mid);
        const e2 = cross(n, e1);
        const l1 = Math.hypot(...e1);
        const l2 = Math.hypot(...e2);
        const turn = (q: number) => Math.atan2(dot3(minus(all[q], mid), e2) / l2, dot3(minus(all[q], mid), e1) / l1);
        faces.push({ n, loop: loop.sort((a, b) => turn(a) - turn(b)) });
      }
  if (faces.length < 6) return null;
  let volume = 0;
  for (const f of faces) for (let i = 1; i + 1 < f.loop.length; i++) volume += Math.abs(dot3(all[f.loop[0]], cross(all[f.loop[i]], all[f.loop[i + 1]]))) / 6;
  const used = [...new Set(faces.flatMap((f) => f.loop))];
  return { corners: used.map((q) => all[q]), faces: faces.map((f) => ({ n: f.n, loop: f.loop.map((q) => used.indexOf(q)) })), volume };
}
/** The dual ball: a corner for every face, a face for every corner. */
export const polar = (s: Solid): Solid | null => symmetricHull(s.faces.map((f) => f.n));
const g = (1 + Math.sqrt(5)) / 2;
export const SOLIDS: Record<string, { name: string; points: Vec3[] }> = {
  cube: { name: 'Cube', points: [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1]] },
  drum: { name: 'Drum', points: [0, 1, 2, 3].flatMap((k): Vec3[] => { const t = (k * Math.PI) / 4; return [[Math.cos(t), Math.sin(t), 0.7], [Math.cos(t), Math.sin(t), -0.7]]; }) },
  twenty: { name: 'Twenty faces', points: [[0, 1, g], [0, 1, -g], [1, g, 0], [1, -g, 0], [g, 0, 1], [g, 0, -1]].map(([a, b, c]) => [a / 1.6, b / 1.6, c / 1.6]) },
  gem: { name: 'Gem', points: [[1.2, 0, 0.1], [0.3, 1, 0], [-0.4, 0.5, 0.9], [0.2, -0.6, 1], [0.8, 0.7, 0.6]] },
};
/** The cube's value of volume × dual volume, the least possible in three dimensions, and the ball's, the greatest. */
export const LEAST = 32 / 3;
export const MOST = ((4 * Math.PI) / 3) ** 2;
