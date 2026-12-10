/**
 * Turning a unit needle: exact motions inside a disc, Kakeya's deltoid and Pál's triangle, and a
 * raster that measures the area a needle sweeps as the reader drags it.
 *
 * - Disc of diameter 1: spin the needle about its midpoint. Area π/4.
 * - Deltoid: z(t) = r(2e^{it} + e^{−2it}) with r = 1/4. The chord from z(σ) to z(σ + π) equals
 *   −4r·e^{iσ}, so it has length 1 and direction σ, and it is tangent to the curve; as σ runs from 0
 *   to π the needle turns end for end. Area 2πr² = π/8.
 * - Pál's equilateral triangle of height 1 (side 2/√3, area 1/√3): rotate 60° about a corner (the
 *   arc of radius 1 just touches the opposite side), slide along a side to the next corner, and
 *   repeat three times.
 */
import { type Point, type Polygon, polygonArea } from './geometry';

export type Needle = readonly [Point, Point];

export const DISC_AREA = Math.PI / 4;
export const DELTOID_AREA = Math.PI / 8;
export const PAL_AREA = 1 / Math.sqrt(3);

const R = 0.25;

export function deltoidPoint(t: number): Point {
  return [2 * R * Math.cos(t) + R * Math.cos(2 * t), 2 * R * Math.sin(t) - R * Math.sin(2 * t)];
}

/** The deltoid as a polygon with n vertices (anticlockwise), for drawing and for measuring. */
export function deltoidPolygon(n = 720): Point[] {
  return Array.from({ length: n }, (_, i) => deltoidPoint((2 * Math.PI * i) / n));
}

/** The needle in the deltoid at parameter σ: the chord from z(σ) to z(σ + π). */
export function deltoidNeedle(sigma: number): Needle {
  return [deltoidPoint(sigma), deltoidPoint(sigma + Math.PI)];
}

export function discPolygon(n = 720): Point[] {
  return Array.from({ length: n }, (_, i) => [0.5 * Math.cos((2 * Math.PI * i) / n), 0.5 * Math.sin((2 * Math.PI * i) / n)] as Point);
}

/** The needle spun about the centre of the disc, at angle θ. */
export function discNeedle(theta: number): Needle {
  const c = 0.5 * Math.cos(theta);
  const s = 0.5 * Math.sin(theta);
  return [
    [-c, -s],
    [c, s],
  ];
}

/** Pál's triangle, centred on its centroid, with a horizontal base: [left, right, top]. */
export function palTriangle(): [Point, Point, Point] {
  const side = 2 / Math.sqrt(3);
  // Centroid is a third of the way up.
  return [
    [-side / 2, -1 / 3],
    [side / 2, -1 / 3],
    [0, 2 / 3],
  ];
}

interface Phase {
  kind: 'rotate' | 'slide';
  /** Parameter length of the phase (radians for rotations, distance for slides), for timing. */
  length: number;
  at: (u: number) => Needle;
}

const lerp = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const unitTowards = (p: Point, q: Point): Point => {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
};
const angleOf = (v: Point) => Math.atan2(v[1], v[0]);

/** Signed angle from direction a to direction b, in (−π, π]. */
function turn(a: number, b: number): number {
  let d = b - a;
  while (d <= -Math.PI) d += 2 * Math.PI;
  while (d > Math.PI) d -= 2 * Math.PI;
  return d;
}

function palPhases(): Phase[] {
  const [B, C, A] = palTriangle();
  const side = 2 / Math.sqrt(3);
  const slide = side - 1;
  const phases: Phase[] = [];
  // Each corner P, coming in along the side from P towards Q and leaving along P towards S.
  // The needle is [tail, head]; we keep the end at the corner fixed while rotating.
  // 1. Tail at A, head along AB; rotate about A to AC.
  const rot = (pivot: Point, from: Point, to: Point, pivotIsTail: boolean): Phase => {
    const a0 = angleOf(unitTowards(pivot, from));
    const da = turn(a0, angleOf(unitTowards(pivot, to)));
    return {
      kind: 'rotate',
      length: Math.abs(da),
      at: (u) => {
        const a = a0 + da * u;
        const other: Point = [pivot[0] + Math.cos(a), pivot[1] + Math.sin(a)];
        return pivotIsTail ? [pivot, other] : [other, pivot];
      },
    };
  };
  const sl = (from: Needle, to: Needle): Phase => ({
    kind: 'slide',
    length: slide,
    at: (u) => [lerp(from[0], to[0], u), lerp(from[1], to[1], u)],
  });
  const along = (p: Point, q: Point, start: number): Point => {
    const v = unitTowards(p, q);
    return [p[0] + v[0] * start, p[1] + v[1] * start];
  };
  // Rotate about A (tail) from AB to AC.
  phases.push(rot(A, B, C, true));
  // Slide along AC until the head reaches C: tail from A to C − u.
  phases.push(sl([A, along(A, C, 1)], [along(A, C, slide), C]));
  // Rotate about C (head) from CA to CB: the tail swings from the CA side to the CB side.
  phases.push(rot(C, A, B, false));
  // Slide along CB until the tail reaches B.
  phases.push(sl([along(C, B, 1), C], [B, along(B, C, 1)]));
  // Rotate about B (tail) from BC to BA.
  phases.push(rot(B, C, A, true));
  // Slide along BA until the head reaches A.
  phases.push(sl([B, along(B, A, 1)], [along(B, A, slide), A]));
  return phases;
}

const PAL_PHASES = palPhases();
const PAL_TOTAL = PAL_PHASES.reduce((s, p) => s + p.length, 0);

/** The needle in Pál's triangle at time u ∈ [0, 1], with rotations and slides at equal speed. */
export function palNeedle(u: number): Needle {
  const x = Math.max(0, Math.min(1, Number.isFinite(u) ? u : 0)) * PAL_TOTAL;
  let acc = 0;
  for (const p of PAL_PHASES) {
    if (x <= acc + p.length || p === PAL_PHASES[PAL_PHASES.length - 1]) return p.at(Math.max(0, Math.min(1, (x - acc) / p.length)));
    acc += p.length;
  }
  return PAL_PHASES[0].at(0);
}

/** Which phase of Pál's motion time u falls in, for captions. */
export function palPhase(u: number): { index: number; kind: 'rotate' | 'slide' } {
  const x = Math.max(0, Math.min(1, u)) * PAL_TOTAL;
  let acc = 0;
  for (let i = 0; i < PAL_PHASES.length; i++) {
    acc += PAL_PHASES[i].length;
    if (x <= acc) return { index: i, kind: PAL_PHASES[i].kind };
  }
  return { index: PAL_PHASES.length - 1, kind: PAL_PHASES[PAL_PHASES.length - 1].kind };
}

export type RegionId = 'disc' | 'deltoid' | 'pal';

export interface Region {
  id: RegionId;
  name: string;
  /** The exact area, from its formula. */
  area: number;
  areaText: string;
  polygon: Point[];
  needle: (u: number) => Needle;
}

export function region(id: RegionId): Region {
  if (id === 'disc') return { id, name: 'Disc of diameter 1', area: DISC_AREA, areaText: 'π/4', polygon: discPolygon(), needle: (u) => discNeedle(Math.PI * u) };
  if (id === 'deltoid') return { id, name: 'Kakeya’s deltoid', area: DELTOID_AREA, areaText: 'π/8', polygon: deltoidPolygon(), needle: (u) => deltoidNeedle(Math.PI * u) };
  return { id, name: 'Pál’s triangle', area: PAL_AREA, areaText: '1/√3', polygon: [...palTriangle()], needle: palNeedle };
}

/** Length and direction (in [0, π)) of a needle. */
export function needleLength([a, b]: Needle): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

export function needleAngle([a, b]: Needle): number {
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

/** Whether point p is inside the polygon (even–odd rule); boundary points may go either way. */
export function insidePolygon(poly: Polygon, [x, y]: Point): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance from p to the boundary of a polygon, signed: negative outside. */
export function signedBoundaryDistance(poly: Polygon, p: Point): number {
  let best = Infinity;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  }
  return insidePolygon(poly, p) ? best : -best;
}

/**
 * Measures the area a moving needle sweeps, on an n × n grid over a square box. Between two
 * positions the needle is taken to sweep the convex hull of its four endpoints, which is exact
 * for a translation and accurate to second order for a small rotation, so motions are fed in small
 * steps. A cell counts when its centre is inside. It also records which directions the needle has
 * pointed in (in 1° bins, mod 180°) and how far it has turned in total.
 */
export class SweepRaster {
  readonly n: number;
  readonly x0: number;
  readonly y0: number;
  readonly size: number;
  readonly cells: Uint8Array;
  readonly directions = new Uint8Array(180);
  count = 0;
  /** Total signed turning of the needle's direction, in radians. */
  turned = 0;
  private last: Needle | null = null;

  constructor(n: number, box: { x0: number; y0: number; size: number }) {
    this.n = Math.max(16, Math.min(1024, Math.floor(n)));
    this.x0 = box.x0;
    this.y0 = box.y0;
    this.size = box.size;
    this.cells = new Uint8Array(this.n * this.n);
  }

  get cellArea(): number {
    const h = this.size / this.n;
    return h * h;
  }

  get area(): number {
    return this.count * this.cellArea;
  }

  /** Fraction of the 180 one-degree direction bins the needle has visited. */
  get directionCoverage(): number {
    let k = 0;
    for (const d of this.directions) k += d;
    return k / 180;
  }

  reset() {
    this.cells.fill(0);
    this.directions.fill(0);
    this.count = 0;
    this.turned = 0;
    this.last = null;
  }

  /** Move the needle to a new position, sweeping from the previous one in small steps. */
  moveTo(next: Needle) {
    if (!next.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))) return;
    const prev = this.last;
    this.markDirection(needleAngle(next));
    if (!prev) {
      this.last = next;
      return;
    }
    const da = turn(needleAngle(prev), needleAngle(next));
    const move = Math.max(
      Math.hypot(next[0][0] - prev[0][0], next[0][1] - prev[0][1]),
      Math.hypot(next[1][0] - prev[1][0], next[1][1] - prev[1][1])
    );
    // Steps of at most 1° of turn and a quarter of a cell of travel at the ends.
    const h = this.size / this.n;
    const steps = Math.min(2000, Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 180)), Math.ceil(move / (h / 4))));
    const a0 = needleAngle(prev);
    const m0: Point = [(prev[0][0] + prev[1][0]) / 2, (prev[0][1] + prev[1][1]) / 2];
    const m1: Point = [(next[0][0] + next[1][0]) / 2, (next[0][1] + next[1][1]) / 2];
    const L0 = needleLength(prev);
    const L1 = needleLength(next);
    // Interpolate the pivot-free description (midpoint, angle, length) when the motion is a rotation
    // about some point: that keeps intermediate needles on the true path for rotations about an end.
    const pivot = rotationPivot(prev, next);
    let p = prev;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      let q: Needle;
      if (pivot && Math.abs(da) > 1e-9) {
        const ang = da * t;
        const c = Math.cos(ang);
        const sn = Math.sin(ang);
        const rot = ([x, y]: Point): Point => [pivot[0] + c * (x - pivot[0]) - sn * (y - pivot[1]), pivot[1] + sn * (x - pivot[0]) + c * (y - pivot[1])];
        q = [rot(prev[0]), rot(prev[1])];
      } else {
        const a = a0 + da * t;
        const L = (L0 + (L1 - L0) * t) / 2;
        const m = lerp(m0, m1, t);
        q = [
          [m[0] - L * Math.cos(a), m[1] - L * Math.sin(a)],
          [m[0] + L * Math.cos(a), m[1] + L * Math.sin(a)],
        ];
      }
      this.fillQuad(p, q);
      this.markDirection(needleAngle(q));
      p = q;
    }
    this.turned += da;
    this.last = next;
  }

  private markDirection(angle: number) {
    let deg = Math.floor(((angle * 180) / Math.PI) % 180);
    if (deg < 0) deg += 180;
    this.directions[Math.min(179, deg)] = 1;
  }

  /** Mark the cells whose centres lie in the convex hull of the two needles' endpoints. */
  private fillQuad(a: Needle, b: Needle) {
    const pts: Point[] = [a[0], a[1], b[1], b[0]];
    // Order the four points around their centre so the quadrilateral is simple.
    const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) / 4;
    const cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) / 4;
    pts.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
    if (polygonArea(pts) < 1e-14) return;
    const h = this.size / this.n;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const [, y] of pts) {
      ymin = Math.min(ymin, y);
      ymax = Math.max(ymax, y);
    }
    const j0 = Math.max(0, Math.ceil((ymin - this.y0) / h - 0.5 - 1e-9));
    const j1 = Math.min(this.n - 1, Math.floor((ymax - this.y0) / h - 0.5 + 1e-9));
    for (let j = j0; j <= j1; j++) {
      const y = this.y0 + (j + 0.5) * h;
      let lo = Infinity;
      let hi = -Infinity;
      for (let k = 0; k < 4; k++) {
        const [x1, y1] = pts[k];
        const [x2, y2] = pts[(k + 1) % 4];
        const e = 1e-9 * h;
        if ((y1 - e <= y && y <= y2 + e) || (y2 - e <= y && y <= y1 + e)) {
          if (Math.abs(y2 - y1) <= e) {
            lo = Math.min(lo, x1, x2);
            hi = Math.max(hi, x1, x2);
          } else {
            const x = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
            lo = Math.min(lo, x);
            hi = Math.max(hi, x);
          }
        }
      }
      if (!(lo <= hi)) continue;
      const i0 = Math.max(0, Math.ceil((lo - this.x0) / h - 0.5 - 1e-9));
      const i1 = Math.min(this.n - 1, Math.floor((hi - this.x0) / h - 0.5 + 1e-9));
      const row = j * this.n;
      for (let i = i0; i <= i1; i++) {
        if (!this.cells[row + i]) {
          this.cells[row + i] = 1;
          this.count++;
        }
      }
    }
  }
}

/**
 * The fixed point of the rigid motion taking needle a to needle b (same length), or null for a
 * translation. Lets the raster follow rotations about an end exactly.
 */
export function rotationPivot(a: Needle, b: Needle): Point | null {
  const da = turn(needleAngle(a), needleAngle(b));
  if (Math.abs(da) < 1e-9 || Math.abs(needleLength(a) - needleLength(b)) > 1e-6) return null;
  // Solve b0 = P + R(da)(a0 − P) for P: (I − R)P = b0 − R a0.
  const c = Math.cos(da);
  const s = Math.sin(da);
  const [ax, ay] = a[0];
  const rx = c * ax - s * ay;
  const ry = s * ax + c * ay;
  const bx = b[0][0] - rx;
  const by = b[0][1] - ry;
  // I − R = [[1 − c, s], [−s, 1 − c]], determinant 2 − 2c.
  const det = 2 - 2 * c;
  if (Math.abs(det) < 1e-12) return null;
  return [((1 - c) * bx - s * by) / det, (s * bx + (1 - c) * by) / det];
}

/** Sweep a region's whole motion through a raster (in `steps` samples) and return it. */
export function sweepRegion(id: RegionId, n = 400, steps = 720): SweepRaster {
  const raster = new SweepRaster(n, { x0: -0.8, y0: -0.8, size: 1.6 });
  const r = region(id);
  for (let i = 0; i <= steps; i++) raster.moveTo(r.needle(i / steps));
  return raster;
}
