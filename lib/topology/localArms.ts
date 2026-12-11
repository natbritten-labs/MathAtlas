/**
 * Is a drawn shape a 1-manifold? A shape here is a finite set of line segments. Near a point of a
 * 1-manifold the shape looks like an open interval, so a small circle round the point meets the
 * shape in exactly two points (one on each side). At an end of the shape it meets it once, and at
 * a junction three or more times. Counting these "arms" at every place where something could go
 * wrong — segment ends and crossings — finds every bad point.
 */
import { type Pt, distanceToSegment, segmentIntersectionPoint, segmentsIntersect } from './plane-curves';

export type Segment = readonly [Pt, Pt];

/** Points where a circle meets a segment. */
function circleSegment(c: Pt, r: number, [a, b]: Segment): Pt[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const fx = a[0] - c[0];
  const fy = a[1] - c[1];
  const A = dx * dx + dy * dy;
  if (A < 1e-18) return [];
  const B = 2 * (fx * dx + fy * dy);
  const C = fx * fx + fy * fy - r * r;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return [];
  const sq = Math.sqrt(disc);
  const out: Pt[] = [];
  for (const t of disc === 0 ? [-B / (2 * A)] : [(-B - sq) / (2 * A), (-B + sq) / (2 * A)]) {
    if (t >= -1e-12 && t <= 1 + 1e-12) out.push([a[0] + t * dx, a[1] + t * dy]);
  }
  return out;
}

/** How many arms of the shape leave the circle of radius r round p: distinct meeting points. */
export function armsAt(segments: readonly Segment[], p: Pt, r: number): { count: number; points: Pt[] } {
  const pts: Pt[] = [];
  for (const s of segments) {
    for (const q of circleSegment(p, r, s)) {
      if (!pts.some((x) => Math.hypot(x[0] - q[0], x[1] - q[1]) < r * 0.02)) pts.push(q);
    }
  }
  return { count: pts.length, points: pts };
}

type PointKind = 'isolated' | 'end' | 'fine' | 'junction';

const kindOf = (arms: number): PointKind => (arms === 0 ? 'isolated' : arms === 1 ? 'end' : arms === 2 ? 'fine' : 'junction');

/** The places worth testing: every segment end and every crossing of two segments. */
function candidates(segments: readonly Segment[]): Pt[] {
  const out: Pt[] = [];
  const add = (q: Pt) => {
    if (!out.some((x) => Math.hypot(x[0] - q[0], x[1] - q[1]) < 1e-6)) out.push(q);
  };
  for (const [a, b] of segments) {
    add(a);
    add(b);
  }
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      const [a, b] = segments[i];
      const [c, d] = segments[j];
      if (!segmentsIntersect(a, b, c, d)) continue;
      add(segmentIntersectionPoint(a, b, c, d));
    }
  }
  return out;
}

/**
 * A radius small enough to see only the arms at each candidate point: well under the distance to
 * any other candidate and to any segment that does not pass through the point.
 */
function safeRadius(segments: readonly Segment[], pts: readonly Pt[]): number {
  let r = 0.06;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) r = Math.min(r, 0.4 * Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
    for (const [a, b] of segments) {
      const d = distanceToSegment(pts[i], a, b);
      if (d > 1e-6) r = Math.min(r, 0.4 * d);
    }
  }
  return Math.max(r, 1e-4);
}

export interface ShapeReport {
  points: { at: Pt; arms: number; kind: PointKind }[];
  ends: number;
  junctions: number;
  isolated: number;
  /** A 1-manifold (possibly with ends, which form its boundary). */
  manifold: boolean;
  /** A 1-manifold with no boundary: every point has two arms. */
  closed: boolean;
}

export function analyseShape(segments: readonly Segment[]): ShapeReport {
  const pts = candidates(segments);
  const r = safeRadius(segments, pts);
  const points = pts.map((at) => {
    const arms = armsAt(segments, at, r).count;
    return { at, arms, kind: kindOf(arms) };
  });
  const ends = points.filter((p) => p.kind === 'end').length;
  const junctions = points.filter((p) => p.kind === 'junction').length;
  const isolated = points.filter((p) => p.kind === 'isolated').length;
  return { points, ends, junctions, isolated, manifold: junctions === 0 && isolated === 0, closed: junctions === 0 && isolated === 0 && ends === 0 };
}

/** The nearest point of the shape to q. */
export function nearestOnShape(segments: readonly Segment[], q: Pt): Pt | null {
  let best: Pt | null = null;
  let bestD = Infinity;
  for (const [a, b] of segments) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / len2)) : 0;
    const p: Pt = [a[0] + t * dx, a[1] + t * dy];
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** Polylines to segments. */
export const segmentsOf = (polylines: readonly (readonly Pt[])[]): Segment[] => polylines.flatMap((line) => line.slice(1).map((p, i) => [line[i], p] as Segment));

const arc = (cx: number, cy: number, r: number, from: number, to: number, n = 32): Pt[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const a = from + ((to - from) * k) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
  });

/** Shapes to test, drawn in the square [−1, 1]², y up. */
export const SHAPES: { id: string; label: string; lines: Pt[][] }[] = [
  { id: 'circle', label: 'Circle', lines: [arc(0, 0, 0.75, 0, 2 * Math.PI, 48)] },
  { id: 'segment', label: 'Segment', lines: [[[-0.8, -0.3], [0.8, 0.3]]] },
  {
    id: 'vee',
    label: 'Corner (V)',
    lines: [
      [
        [-0.7, 0.7],
        [0, -0.6],
        [0.7, 0.7],
      ],
    ],
  },
  { id: 'eight', label: 'Figure eight', lines: [arc(0, 0.42, 0.42, -Math.PI / 2, 1.5 * Math.PI, 40), arc(0, -0.42, 0.42, Math.PI / 2, 2.5 * Math.PI, 40)] },
  {
    id: 'cross',
    label: 'Cross (X)',
    lines: [
      [
        [-0.7, -0.7],
        [0.7, 0.7],
      ],
      [
        [-0.7, 0.7],
        [0.7, -0.7],
      ],
    ],
  },
  {
    id: 'branch',
    label: 'Line with a branch (Y)',
    lines: [
      [
        [0, -0.8],
        [0, 0],
        [-0.6, 0.7],
      ],
      [
        [0, 0],
        [0.6, 0.7],
      ],
    ],
  },
  {
    id: 'A',
    label: 'Letter A',
    lines: [
      [
        [-0.6, -0.8],
        [0, 0.8],
        [0.6, -0.8],
      ],
      [
        [-0.3, 0],
        [0.3, 0],
      ],
    ],
  },
  {
    id: 'P',
    label: 'Letter P',
    lines: [
      [
        [-0.4, -0.85],
        [-0.4, 0.8],
      ],
      [[-0.4, 0.8], ...arc(-0.05, 0.4, 0.4, Math.PI / 2, -Math.PI / 2, 24).slice(1), [-0.4, 0]],
    ],
  },
  { id: 'theta', label: 'Theta (θ)', lines: [arc(0, 0, 0.75, 0, 2 * Math.PI, 48), [[-0.75, 0], [0.75, 0]]] },
];

/**
 * Tidy a freehand stroke and join it to the shape: each end within `tol` of an existing point of
 * the shape (or of the stroke's own other end) is moved onto it, so strokes meet instead of
 * stopping just short.
 */
export function snapStroke(stroke: readonly Pt[], segments: readonly Segment[], tol = 0.07): Pt[] {
  if (stroke.length < 2) return stroke.slice();
  const out = stroke.slice();
  const ends = [0, out.length - 1];
  for (const k of ends) {
    const q = nearestOnShape(segments, out[k]);
    if (q && Math.hypot(q[0] - out[k][0], q[1] - out[k][1]) < tol) out[k] = q;
  }
  const a = out[0];
  const b = out[out.length - 1];
  if (out.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < tol) out[out.length - 1] = a;
  return out;
}
