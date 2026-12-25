/** Solids grown from one point: take a finite group of turns, send the point everywhere it goes, and wrap the result. */
import { add, apply, cross, dot, hull, length, mean, scale, solid, sub, turnGroup, unit, type Mat3, type SolidName, type Vec } from './solids';

export type Family = 'tetrahedral' | 'octahedral' | 'icosahedral';
export interface Landmark {
  name: string;
  at: Vec;
  /** Whether it needs the turns alone: reflections would double its corners. */
  chiral?: boolean;
  /** Whether it needs the reflections: the turns alone give half of its corners. */
  mirrored?: boolean;
}
/** Whether a landmark's solid is made by the turns alone, or by the turns and reflections. */
export const allowed = (l: Landmark, mirrors: boolean) => (mirrors ? !l.chiral : !l.mirrored);
export interface Setting {
  turns: readonly Mat3[];
  /** The turns followed by one reflection. */
  mirrored: readonly Mat3[];
  /** Three neighbouring axes, and how many turns there are about each. */
  axes: readonly { at: Vec; fold: number }[];
  /** The points whose solids have every side equal. */
  landmarks: readonly Landmark[];
}

const NAMES: Record<Family, readonly string[]> = {
  // Named by which of the three mirrors the point stands off: the one across from the first axis, the second and the third.
  tetrahedral: ['tetrahedron', 'tetrahedron', 'octahedron', 'cuboctahedron', 'truncated tetrahedron', 'truncated tetrahedron', 'truncated octahedron', 'icosahedron'],
  octahedral: ['octahedron', 'cube', 'cuboctahedron', 'rhombicuboctahedron', 'truncated octahedron', 'truncated cube', 'truncated cuboctahedron', 'snub cube'],
  icosahedral: ['icosahedron', 'dodecahedron', 'icosidodecahedron', 'rhombicosidodecahedron', 'truncated icosahedron', 'truncated dodecahedron', 'truncated icosidodecahedron', 'snub dodecahedron'],
};
const SOURCE: Record<Family, SolidName> = { tetrahedral: 'tetrahedron', octahedral: 'octahedron', icosahedral: 'icosahedron' };
const FOLDS: Record<Family, readonly [number, number, number]> = { tetrahedral: [3, 3, 2], octahedral: [4, 3, 2], icosahedral: [5, 3, 2] };

/** The point at the given distances from three planes through the middle. */
function meet(n: readonly Vec[], d: readonly number[]): Vec {
  const det = dot(n[0], cross(n[1], n[2]));
  return scale(add(add(scale(cross(n[1], n[2]), d[0]), scale(cross(n[2], n[0]), d[1])), scale(cross(n[0], n[1]), d[2])), 1 / det);
}
/** The point of the triangle that turns about its three corners all carry equally far. */
function balanced(corners: readonly Vec[], folds: readonly number[]): Vec {
  const far = (w: readonly number[]) => {
    const p = unit(corners.reduce<Vec>((s, c, i) => add(s, scale(c, w[i])), [0, 0, 0]));
    return { p, d: corners.map((c, i) => 2 * Math.sin(Math.PI / folds[i]) * length(cross(p, c))) };
  };
  // A point too close to a corner is moved too little by the turn about it, so it is pushed away from that corner.
  let w = [1, 1, 1];
  for (let k = 0; k < 4000; k++) {
    const { d } = far(w);
    const m = (d[0] + d[1] + d[2]) / 3;
    w = w.map((v, i) => v * Math.exp(0.3 * (d[i] / m - 1)));
    const s = w[0] + w[1] + w[2];
    w = w.map((v) => v / s);
  }
  return far(w).p;
}

const known = new Map<Family, Setting>();
export function setting(family: Family): Setting {
  const old = known.get(family);
  if (old) return old;
  const s = solid(SOURCE[family]);
  const { turns } = turnGroup(SOURCE[family]);
  const f = s.faces[0];
  const corners = [unit(s.corners[f[0]]), unit(mean(f.map((i) => s.corners[i]))), unit(mean([s.corners[f[0]], s.corners[f[1]]]))];
  const inside = unit(mean(corners));
  // Mirror i is the plane through the other two axes, facing the triangle.
  const normals = corners.map((_, i) => {
    const n = unit(cross(corners[(i + 1) % 3], corners[(i + 2) % 3]));
    return dot(n, inside) > 0 ? n : scale(n, -1);
  });
  const reflect = (v: Vec): Vec => sub(v, scale(normals[0], 2 * dot(v, normals[0])));
  const mirrored = turns.map((m): Mat3 => {
    const columns = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec[]).map((e) => reflect(apply(m, e)));
    return [0, 1, 2].flatMap((r) => columns.map((c) => c[r]));
  });
  const off = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const landmarks: Landmark[] = [
    ...off.map((d, i) => ({ name: NAMES[family][i], at: unit(meet(normals, d)), mirrored: i === 6 })),
    { name: NAMES[family][7], at: balanced(corners, FOLDS[family]), chiral: true },
  ];
  const out = { turns, mirrored, axes: corners.map((at, i) => ({ at, fold: FOLDS[family][i] })), landmarks };
  known.set(family, out);
  return out;
}

/** The landmark that a point is, or is an image of, if it is within `reach` of one. Also where that image is. */
export function landmarkNear(s: Setting, p: Vec, mirrors: boolean, reach = 1e-6): { index: number; at: Vec } | null {
  let best: { index: number; at: Vec } | null = null;
  let distance = reach;
  s.landmarks.forEach((l, index) => {
    if (!allowed(l, mirrors)) return;
    for (const m of [...s.turns, ...s.mirrored]) {
      const q = apply(m, l.at);
      const d = length(sub(q, p));
      // Nearer points win, and among equals the one with the fewest images, which comes first.
      if (d < distance - 1e-9) {
        distance = d;
        best = { index, at: q };
      }
    }
  });
  return best;
}

export interface Grown {
  corners: Vec[];
  faces: number[][];
  edges: [number, number][];
  /** How many of the moves leave the point where it is. */
  staying: number;
}
export function grow(s: Setting, p: Vec, mirrors: boolean): Grown {
  const moves = mirrors ? [...s.turns, ...s.mirrored] : s.turns;
  const corners: Vec[] = [];
  let staying = 0;
  for (const m of moves) {
    const q = apply(m, p);
    if (length(sub(q, p)) < 1e-6) staying++;
    if (!corners.some((r) => length(sub(q, r)) < 1e-6)) corners.push(q);
  }
  return { corners, ...hull(corners), staying };
}
/** How many faces there are with each number of sides. */
export function faceCounts(g: Pick<Grown, 'faces'>): [sides: number, count: number][] {
  const out = new Map<number, number>();
  for (const f of g.faces) out.set(f.length, (out.get(f.length) ?? 0) + 1);
  return [...out].sort((a, b) => a[0] - b[0]);
}
