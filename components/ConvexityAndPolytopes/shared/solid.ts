import { openUp, overlaps, type Hanging } from '@/lib/polytopes/unfold';
import { edgesOf, faceNormal, type Mesh } from '@/lib/polytopes/solids';
import { cross, dot, mean, norm, sub, unit, type Vec } from '@/lib/polytopes/vec';
import { sideColour } from './kit';
import { Eye, type Shape3 } from './painters';

export const EDGE = '#0f172a';
/** A solid as things to draw: faces coloured by their number of sides, or as told. */
export function solid(m: Mesh, o: { colour?: string | ((face: number) => string); alpha?: number; edge?: string; r?: number; faceIds?: boolean; corners?: string | ((corner: number) => string); ball?: number; cornerIds?: boolean } = {}): Shape3 {
  const c = o.colour;
  const dot3 = o.corners;
  return {
    faces: m.faces.map((f, k) => ({ loop: f.map((i) => m.points[i]), colour: typeof c === 'function' ? c(k) : (c ?? sideColour(f.length)), alpha: o.alpha, id: o.faceIds ? k : undefined })),
    rods: edgesOf(m.faces).map(([a, b]) => ({ from: m.points[a], to: m.points[b], colour: o.edge ?? EDGE, r: o.r ?? 0.012 })),
    balls: dot3 ? m.points.map((p, i) => ({ at: p, colour: typeof dot3 === 'function' ? dot3(i) : dot3, r: o.ball ?? 0.045, id: o.cornerIds ? i : undefined })) : [],
  };
}
export const together = (...s: Shape3[]): Shape3 => ({ faces: s.flatMap((v) => v.faces ?? []), rods: s.flatMap((v) => v.rods ?? []), balls: s.flatMap((v) => v.balls ?? []), labels: s.flatMap((v) => v.labels ?? []) });

/** A solid cut open by a part `t`, moved to the middle of the picture, with the size of the picture it needs. */
export function opened(m: Mesh, parent: Hanging, t: number, colour: (face: number) => string): { shape: Shape3; reach: number } {
  const loops = openUp(m, parent, t);
  const all = loops.flat();
  const lo = [0, 1, 2].map((i) => Math.min(...all.map((p) => p[i])));
  const hi = [0, 1, 2].map((i) => Math.max(...all.map((p) => p[i])));
  const c = lo.map((v, i) => (v + hi[i]) / 2);
  const at = loops.map((l) => l.map((p) => sub(p, c)));
  return {
    shape: {
      faces: at.map((loop, k) => ({ loop, colour: colour(k), id: k })),
      rods: at.flatMap((loop) => loop.map((p, i) => ({ from: p, to: loop[(i + 1) % loop.length], colour: EDGE, r: 0.01 }))),
    },
    reach: 1.04 * Math.max(...at.flat().map((p) => norm(p))),
  };
}
/** The face that looks most towards a direction. */
export const facing = (m: Mesh, towards: Vec): number => {
  const v = m.faces.map((f) => dot(faceNormal(m.points, f), towards));
  return v.indexOf(Math.max(...v));
};
/** The corner that comes out most towards a reader who has not turned the picture yet, a little to one side. */
export const nearestCorner = (points: readonly Vec[]): number => {
  const front = new Eye(1).front;
  const v = points.map((p) => dot(p, front) / Math.max(1e-9, norm(p)));
  return v.indexOf(Math.max(...v));
};
/** The faces that lie over one another when a solid is laid flat. */
export function flatOverlaps(m: Mesh, parent: Hanging): Set<number> {
  const root = parent.indexOf(-1);
  const f = m.faces[root];
  const n = faceNormal(m.points, f);
  const u = unit(sub(m.points[f[1]], m.points[f[0]]));
  const v = cross(n, u);
  return new Set(overlaps(openUp(m, parent, 1).map((l) => l.map((p): [number, number] => [dot(p, u), dot(p, v)]))).flat());
}
/** A solid moved to the origin and brought to one size. */
export function sized(m: Mesh, size = 1): Mesh {
  const c = mean(m.points);
  const k = size / Math.max(...m.points.map((p) => norm(sub(p, c))));
  return { points: m.points.map((p) => sub(p, c).map((v) => v * k)), faces: m.faces };
}
