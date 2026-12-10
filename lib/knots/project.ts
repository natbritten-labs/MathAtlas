/**
 * From a curve in space to a diagram: project closed polylines onto a plane, find where the shadow
 * crosses itself, and record which strand is nearer the eye. The result is both a PD code (for the
 * invariants) and a drawing (for the picture), so what is drawn is exactly what is computed.
 */
import { type Diagram, type Quad, canonical, isPlanar } from './diagram';
import type { Drawing, Vec2 } from './layout';

export type Vec3 = [number, number, number];

/** A 3×3 rotation, rows are the screen x, screen y and towards-the-eye axes. */
export type Rotation = [Vec3, Vec3, Vec3];

export const IDENTITY: Rotation = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** Rotation by yaw (about the vertical axis) then pitch (about the screen x axis). */
export function viewRotation(yaw: number, pitch: number): Rotation {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [
    [cy, 0, sy],
    [sy * sp, cp, -cy * sp],
    [-sy * cp, sp, cy * cp],
  ];
}

const apply = (R: Rotation, p: Vec3): Vec3 => [
  R[0][0] * p[0] + R[0][1] * p[1] + R[0][2] * p[2],
  R[1][0] * p[0] + R[1][1] * p[1] + R[1][2] * p[2],
  R[2][0] * p[0] + R[2][1] * p[1] + R[2][2] * p[2],
];

export interface Projection {
  diagram: Diagram;
  drawing: Drawing;
  /**
   * True only if the diagram can be trusted: every crossing is a transverse meeting of two strands
   * at different depths, no stretches of strand lie on top of each other in the shadow, and the
   * crossings form a planar diagram. Head-on views of curves lying in coordinate planes fail this.
   */
  clean: boolean;
}

interface Pass {
  comp: number;
  /** Fractional vertex index along the component. */
  s: number;
  crossing: number;
  depth: number;
  dir: Vec2;
}

/**
 * Projects closed polylines along the rotated z axis (the viewer looks down −z, so larger z is in
 * front). Screen y points up, as in a math plot.
 */
export function projectCurves(curves: readonly (readonly Vec3[])[], R: Rotation = IDENTITY): Projection {
  const pts = curves.map((c) => c.map((p) => apply(R, p)));
  const segs: { comp: number; i: number; a: Vec3; b: Vec3 }[] = [];
  pts.forEach((c, comp) => c.forEach((a, i) => segs.push({ comp, i, a, b: c[(i + 1) % c.length] })));
  const passes: Pass[] = [];
  let crossingCount = 0;
  let clean = true;
  // Tolerances scale with the picture, so the same curve gives the same verdict at any size.
  let extent = 0;
  for (const c of pts) for (const p of c) extent = Math.max(extent, Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2]));
  const eps = 1e-9 * (extent || 1);
  // Bounding boxes for a quick reject.
  const box = segs.map(({ a, b }) => [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]);
  for (let u = 0; u < segs.length; u++) {
    const S = segs[u];
    for (let v = u + 1; v < segs.length; v++) {
      const T = segs[v];
      if (S.comp === T.comp) {
        const n = pts[S.comp].length;
        const gap = Math.abs(S.i - T.i);
        if (gap <= 1 || gap >= n - 1) {
          // Neighbouring segments share a vertex. If the shadow doubles back there, a stretch of
          // strand lies on top of the next one.
          if (n > 2 && foldsBack(S, T)) clean = false;
          continue;
        }
      }
      const bu = box[u], bv = box[v];
      if (bu[1] < bv[0] || bv[1] < bu[0] || bu[3] < bv[2] || bv[3] < bu[2]) continue;
      const r: Vec2 = [S.b[0] - S.a[0], S.b[1] - S.a[1]];
      const s: Vec2 = [T.b[0] - T.a[0], T.b[1] - T.a[1]];
      const den = r[0] * s[1] - r[1] * s[0];
      const qp: Vec2 = [T.a[0] - S.a[0], T.a[1] - S.a[1]];
      const lr = Math.hypot(r[0], r[1]), ls = Math.hypot(s[0], s[1]);
      if (Math.abs(den) <= 1e-12 * lr * ls) {
        // Parallel in the shadow. If they also lie on one line and overlap, strands run on top of
        // each other and no crossing data describes the picture.
        if (overlapping(r, s, qp, lr, ls, eps)) clean = false;
        continue;
      }
      const t = (qp[0] * s[1] - qp[1] * s[0]) / den;
      const w = (qp[0] * r[1] - qp[1] * r[0]) / den;
      if (t < 0 || t >= 1 || w < 0 || w >= 1) continue;
      // A crossing exactly at a shared vertex can be found twice, from both segments meeting there.
      const sa = S.i + t, sb = T.i + w;
      if (passes.some((p, idx) => idx % 2 === 0 && p.comp === S.comp && passes[idx + 1].comp === T.comp && Math.abs(p.s - sa) < 1e-7 && Math.abs(passes[idx + 1].s - sb) < 1e-7)) continue;
      const zs = S.a[2] + t * (S.b[2] - S.a[2]);
      const zt = T.a[2] + w * (T.b[2] - T.a[2]);
      if (Math.abs(zs - zt) < eps) clean = false;
      const k = crossingCount++;
      const len = (v2: Vec2) => Math.hypot(v2[0], v2[1]) || 1;
      passes.push({ comp: S.comp, s: S.i + t, crossing: k, depth: zs, dir: [r[0] / len(r), r[1] / len(r)] });
      passes.push({ comp: T.comp, s: T.i + w, crossing: k, depth: zt, dir: [s[0] / len(s), s[1] / len(s)] });
    }
  }
  // Order passes along each component and give each edge a label.
  const byComp = curves.map((_, c) => passes.filter((p) => p.comp === c).sort((a, b) => a.s - b.s));
  const inEdge = new Map<Pass, number>();
  const outEdge = new Map<Pass, number>();
  let label = 1;
  let loops = 0;
  byComp.forEach((list) => {
    if (list.length === 0) {
      loops++;
      return;
    }
    const first = label;
    list.forEach((p, k) => {
      outEdge.set(p, label + k);
      inEdge.set(p, k === 0 ? first + list.length - 1 : label + k - 1);
    });
    label += list.length;
  });
  const x: Quad[] = [];
  const sign: (1 | -1)[] = [];
  const crossings = [];
  for (let k = 0; k < crossingCount; k++) {
    const [p1, p2] = passes.filter((p) => p.crossing === k);
    const over = p1.depth >= p2.depth ? p1 : p2;
    const under = over === p1 ? p2 : p1;
    const cr = under.dir[0] * over.dir[1] - under.dir[1] * over.dir[0];
    const ui = inEdge.get(under)!, uo = outEdge.get(under)!, oi = inEdge.get(over)!, oo = outEdge.get(over)!;
    if (cr > 0) {
      x.push([ui, oi, uo, oo]);
      sign.push(-1);
    } else {
      x.push([ui, oo, uo, oi]);
      sign.push(1);
    }
    const c = pts[under.comp];
    // A pass a hair before the end of the last segment can round up to s = n.
    const i = Math.min(Math.floor(under.s), c.length - 1);
    const f = under.s - i;
    const a = c[i], b = c[(i + 1) % c.length];
    crossings.push({
      p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] as Vec2,
      over: [over.comp, over.s] as [number, number],
      under: [under.comp, under.s] as [number, number],
      sign: sign[sign.length - 1],
    });
  }
  const raw: Diagram = { x, sign, loops: x.length ? loops : Math.max(loops, 1) };
  let diagram = raw;
  if (x.length) {
    try {
      diagram = canonical(raw);
      // Crossings found from a degenerate shadow (strands meeting at a vertex, a strand seen end
      // on) can still be inconsistent in ways the checks above miss; a real diagram is planar.
      if (clean && !isPlanar(diagram)) clean = false;
    } catch {
      clean = false;
    }
  }
  return {
    diagram,
    drawing: { strands: pts.map((c) => c.map((p) => [p[0], p[1]] as Vec2)), crossings },
    clean,
  };
}

/** Whether two shadow segments that share a vertex double back along each other there. */
function foldsBack(S: { a: Vec3; b: Vec3 }, T: { a: Vec3; b: Vec3 }): boolean {
  const r: Vec2 = [S.b[0] - S.a[0], S.b[1] - S.a[1]];
  const s: Vec2 = [T.b[0] - T.a[0], T.b[1] - T.a[1]];
  const lr = Math.hypot(r[0], r[1]), ls = Math.hypot(s[0], s[1]);
  if (lr === 0 || ls === 0) return false;
  const cross = r[0] * s[1] - r[1] * s[0];
  return Math.abs(cross) <= 1e-9 * lr * ls && r[0] * s[0] + r[1] * s[1] < 0;
}

/**
 * Whether two parallel shadow segments, from a to a + r and from a + qp to a + qp + s, lie on one
 * line and share more than a point. A segment of (nearly) zero length counts as overlapping any
 * segment it lies on.
 */
function overlapping(r: Vec2, s: Vec2, qp: Vec2, lr: number, ls: number, eps: number): boolean {
  const [dir, len] = lr >= ls ? [r, lr] : [s, ls];
  if (len < eps) return Math.hypot(qp[0], qp[1]) < eps;
  const ux = dir[0] / len, uy = dir[1] / len;
  // Distance of the second segment's start from the first segment's line.
  if (Math.abs(qp[0] * uy - qp[1] * ux) > eps) return false;
  const a0 = 0, a1 = r[0] * ux + r[1] * uy;
  const b0 = qp[0] * ux + qp[1] * uy, b1 = b0 + s[0] * ux + s[1] * uy;
  const lo = Math.max(Math.min(a0, a1), Math.min(b0, b1));
  const hi = Math.min(Math.max(a0, a1), Math.max(b0, b1));
  return hi - lo > eps;
}

/** The Gauss linking integral of two closed polylines, by summing the exact solid-angle formula over segment pairs. */
export function gaussLinking(a: readonly Vec3[], b: readonly Vec3[]): number {
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    const p1 = a[i], p2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) total += segmentLinking(p1, p2, b[j], b[(j + 1) % b.length]);
  }
  return total / (4 * Math.PI);
}

const sub3 = (u: Vec3, v: Vec3): Vec3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const cross3 = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot3 = (u: Vec3, v: Vec3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const norm3 = (u: Vec3) => Math.hypot(u[0], u[1], u[2]);

/**
 * Signed solid-angle contribution of two straight segments to the Gauss integral (Klenin and
 * Langowski's formula, Biopolymers 54, 2000): the area of the spherical quadrilateral swept by their
 * difference vectors, with sign.
 */
function segmentLinking(a1: Vec3, a2: Vec3, b1: Vec3, b2: Vec3): number {
  const r13 = sub3(b1, a1), r14 = sub3(b2, a1), r23 = sub3(b1, a2), r24 = sub3(b2, a2);
  const faces = [cross3(r13, r14), cross3(r14, r24), cross3(r24, r23), cross3(r23, r13)];
  const n = faces.map((f) => {
    const l = norm3(f);
    return l < 1e-15 ? null : ([f[0] / l, f[1] / l, f[2] / l] as Vec3);
  });
  if (n.some((v) => v === null)) return 0;
  const [n1, n2, n3, n4] = n as Vec3[];
  const clampAsin = (v: number) => Math.asin(Math.max(-1, Math.min(1, v)));
  const omega = clampAsin(dot3(n1, n2)) + clampAsin(dot3(n2, n3)) + clampAsin(dot3(n3, n4)) + clampAsin(dot3(n4, n1));
  const sgn = Math.sign(dot3(cross3(sub3(b2, b1), sub3(a2, a1)), r13));
  return omega * sgn;
}

/** Writhe of a single closed polyline in space (Gauss double integral over the curve with itself). */
export function writhe3D(a: readonly Vec3[]): number {
  let total = 0;
  const n = a.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      total += segmentLinking(a[i], a[(i + 1) % n], a[j], a[(j + 1) % n]);
    }
  }
  return (2 * total) / (4 * Math.PI);
}
