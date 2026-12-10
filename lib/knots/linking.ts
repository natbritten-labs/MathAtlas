/**
 * Linking numbers two ways. From space: Gauss's double integral over two closed curves. From a
 * diagram: half the signed count of the crossings between them. This file adds what the Linking
 * Number lesson needs on top of ./project.ts: the integral built up along one loop, a family of
 * rings pushed through each other, pairwise tables, and projections that avoid degenerate views.
 */
import { isPlanar } from './diagram';
import { type Projection, type Rotation, type Vec3, gaussLinking, projectCurves, viewRotation } from './project';

const sub3 = (u: Vec3, v: Vec3): Vec3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const cross3 = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot3 = (u: Vec3, v: Vec3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const norm3 = (u: Vec3) => Math.hypot(u[0], u[1], u[2]);

/**
 * Signed solid angle swept by the difference vectors of two straight segments (the formula of
 * Klenin and Langowski, Biopolymers 54, 2000, as in ./project.ts, which keeps its copy private).
 * Summed over all segment pairs and divided by 4π it is the Gauss integral of two polygons.
 */
function segmentSolidAngle(a1: Vec3, a2: Vec3, b1: Vec3, b2: Vec3): number {
  const r13 = sub3(b1, a1), r14 = sub3(b2, a1), r23 = sub3(b1, a2), r24 = sub3(b2, a2);
  const faces = [cross3(r13, r14), cross3(r14, r24), cross3(r24, r23), cross3(r23, r13)];
  const n: Vec3[] = [];
  for (const f of faces) {
    const l = norm3(f);
    if (l < 1e-15) return 0;
    n.push([f[0] / l, f[1] / l, f[2] / l]);
  }
  const asin = (v: number) => Math.asin(Math.max(-1, Math.min(1, v)));
  const omega = asin(dot3(n[0], n[1])) + asin(dot3(n[1], n[2])) + asin(dot3(n[2], n[3])) + asin(dot3(n[3], n[0]));
  return omega * Math.sign(dot3(cross3(sub3(b2, b1), sub3(a2, a1)), r13));
}

/**
 * The Gauss integral restricted to the first k segments of `a` (all of `b`), for k = 0 … a.length.
 * The last entry is the whole integral, an integer up to rounding; the ones before it need not be.
 */
export function runningGauss(a: readonly Vec3[], b: readonly Vec3[]): number[] {
  const out = [0];
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    const p1 = a[i], p2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) total += segmentSolidAngle(p1, p2, b[j], b[(j + 1) % b.length]);
    out.push(total / (4 * Math.PI));
  }
  return out;
}

/** The Gauss integral of every pair of components: entry [i][j] for i < j (the rest left at 0). */
export function pairwiseGauss(curves: readonly (readonly Vec3[])[]): number[][] {
  const m = curves.map(() => curves.map(() => 0));
  for (let i = 0; i < curves.length; i++) for (let j = i + 1; j < curves.length; j++) m[i][j] = m[j][i] = gaussLinking(curves[i], curves[j]);
  return m;
}

/** The smallest distance between points of two closed polygons (segment to segment). */
export function closestApproach(a: readonly Vec3[], b: readonly Vec3[]): number {
  let best = Infinity;
  for (let i = 0; i < a.length; i++) {
    const p = a[i], p2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) best = Math.min(best, segmentDistance(p, p2, b[j], b[(j + 1) % b.length]));
  }
  return best;
}

function segmentDistance(p1: Vec3, p2: Vec3, q1: Vec3, q2: Vec3): number {
  const d1 = sub3(p2, p1), d2 = sub3(q2, q1), r = sub3(p1, q1);
  const a = dot3(d1, d1), e = dot3(d2, d2), f = dot3(d2, r), c = dot3(d1, r), b = dot3(d1, d2);
  const den = a * e - b * b;
  let s = den > 1e-12 ? Math.max(0, Math.min(1, (b * f - c * e) / den)) : 0;
  let t = e > 1e-12 ? (b * s + f) / e : 0;
  if (t < 0) {
    t = 0;
    s = a > 1e-12 ? Math.max(0, Math.min(1, -c / a)) : 0;
  } else if (t > 1) {
    t = 1;
    s = a > 1e-12 ? Math.max(0, Math.min(1, (b - c) / a)) : 0;
  }
  const x = sub3([p1[0] + s * d1[0], p1[1] + s * d1[1], p1[2] + s * d1[2]], [q1[0] + t * d2[0], q1[1] + t * d2[1], q1[2] + t * d2[2]]);
  return norm3(x);
}

/** Radius of the fixed ring and of the moving ring in {@link throughRing}, and the moving ring's offset. */
export const RING = { fixed: 1.5, moving: 1, offset: 0.15 } as const;

/**
 * Two round rings: a fixed one in the horizontal plane, and one in an upright plane whose centre
 * slides along the x axis to `s` (lifted off the axis by a little so the two meet only at isolated
 * values of `s`). As `s` runs from −3 to 3 the moving ring passes through the fixed one four times.
 */
export function throughRing(s: number, samples = 120): [Vec3[], Vec3[]] {
  const ring = (f: (t: number) => Vec3) => Array.from({ length: samples }, (_, i) => f((2 * Math.PI * i) / samples));
  return [
    ring((t) => [RING.fixed * Math.cos(t), RING.fixed * Math.sin(t), 0]),
    ring((t) => [s + RING.moving * Math.cos(t), RING.offset, RING.moving * Math.sin(t)]),
  ];
}

/** The values of `s` at which the rings of {@link throughRing} touch, in increasing order. */
export function touchingPositions(): number[] {
  const x = Math.sqrt(RING.fixed ** 2 - RING.offset ** 2);
  return [-x - RING.moving, -x + RING.moving, x - RING.moving, x + RING.moving];
}

/** Views tried, in order, until one gives a planar diagram with no strands at equal depth. */
const GENERIC_VIEWS: [number, number][] = [
  [0.31, 0.43],
  [0.83, 0.27],
  [1.37, -0.51],
  [2.11, 0.62],
  [-0.67, 0.19],
];

/**
 * A projection whose diagram can be trusted. Head-on views of curves lying in coordinate planes can
 * put whole stretches of strand on top of each other, and then the crossing data is not a planar
 * diagram even when no two crossings share a depth; this tries the given view, then a few fixed
 * generic ones.
 */
export function trustedProjection(curves: readonly (readonly Vec3[])[], view?: Rotation): Projection {
  const tries: Rotation[] = [...(view ? [view] : []), ...GENERIC_VIEWS.map(([y, p]) => viewRotation(y, p))];
  let last: Projection | null = null;
  for (const R of tries) {
    try {
      const p = projectCurves(curves, R);
      if (p.clean && isPlanar(p.diagram)) return p;
      last = p;
    } catch {
      // Try the next view.
    }
  }
  return last ?? projectCurves(curves, tries[tries.length - 1]);
}

/** True if a projection's diagram is a usable planar diagram. */
export function isTrusted(p: Projection): boolean {
  return p.clean && isPlanar(p.diagram);
}

export interface BetweenCrossing {
  /** Index into the projection's crossings. */
  index: number;
  sign: 1 | -1;
  /** True if component `i` is the over-strand. */
  iOver: boolean;
  /** Where along component `i` it happens, as a fraction of its length in vertices. */
  along: number;
}

/** The crossings of a projection between components i and j of the curves, read from the drawing. */
export function crossingsBetween(p: Projection, i: number, j: number): BetweenCrossing[] {
  const n = p.drawing.strands[i]?.length || 1;
  return p.drawing.crossings.flatMap((c, index) => {
    const o = c.over[0], u = c.under[0];
    if (!((o === i && u === j) || (o === j && u === i))) return [];
    const onI = o === i ? c.over[1] : c.under[1];
    return [{ index, sign: c.sign, iOver: o === i, along: onI / n }];
  });
}

/** The linking number of components i and j read from a projection, by half the signed count. */
export function diagramLinking(p: Projection, i: number, j: number): number {
  return crossingsBetween(p, i, j).reduce((s, c) => s + c.sign, 0) / 2;
}
