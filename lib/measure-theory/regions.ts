import { meetsCantor, meetsFat } from './cantor';

/**
 * Regions of the unit square that can say, for any closed box, whether the box lies wholly inside,
 * wholly outside, or neither. "Neither" is always a safe answer, so the areas squeezed out of these
 * answers are true lower and upper bounds, not estimates. The outlines are kept in ordinary numbers, so
 * every box is tested as if it were larger by PAD on each side: far more than any rounding error, and
 * a box that close to the border is called undecided.
 */
const PAD = 1e-12;
type Verdict = -1 | 0 | 1;
export interface Region {
  /** The box [x, x + s] × [y, y + s]. */
  classify(x: number, y: number, s: number): Verdict;
  /** Exact area, where it is known. */
  area?: number;
}
export type Point = readonly [number, number];

/** Whether a segment meets a closed axis-parallel box (Liang–Barsky). */
function segmentMeetsBox(ax: number, ay: number, bx: number, by: number, x0: number, y0: number, x1: number, y1: number): boolean {
  let [t0, t1] = [0, 1];
  const dx = bx - ax;
  const dy = by - ay;
  for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) {
    if (p === 0) {
      if (q < 0) return false;
    } else if (p < 0) t0 = Math.max(t0, q / p);
    else t1 = Math.min(t1, q / p);
    if (t0 > t1) return false;
  }
  return true;
}

function insidePolygon(pts: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[j];
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside;
  }
  return inside;
}

export function shoelace(pts: readonly Point[]): number {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return s / 2;
}

/** A closed outline, straight or drawn by hand. Where it crosses itself, inside means an odd number of turns. */
export function polygonRegion(pts: readonly Point[], area?: number): Region {
  return {
    area,
    classify(x, y, s) {
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (segmentMeetsBox(pts[j][0], pts[j][1], pts[i][0], pts[i][1], x - PAD, y - PAD, x + s + PAD, y + s + PAD)) return 0;
      return insidePolygon(pts, x + s / 2, y + s / 2) ? 1 : -1;
    },
  };
}

export function discRegion(cx: number, cy: number, r: number): Region {
  return {
    area: Math.PI * r * r,
    classify(x, y, s) {
      const nx = Math.max(x - cx, 0, cx - x - s);
      const ny = Math.max(y - cy, 0, cy - y - s);
      if (nx * nx + ny * ny > r * r + PAD) return -1;
      const fx = Math.max(Math.abs(x - cx), Math.abs(x + s - cx));
      const fy = Math.max(Math.abs(y - cy), Math.abs(y + s - cy));
      return fx * fx + fy * fy < r * r - PAD ? 1 : 0;
    },
  };
}

const K = Math.sqrt(3) / 6;
/** The tip of the triangle that holds everything a Koch side will ever become, outward to its right. */
const tip = (ax: number, ay: number, bx: number, by: number): Point => [(ax + bx) / 2 + K * (by - ay), (ay + by) / 2 - K * (bx - ax)];

function triangleMeetsBox(t: readonly Point[], x0: number, y0: number, x1: number, y1: number): boolean {
  if (Math.max(t[0][0], t[1][0], t[2][0]) < x0 || Math.min(t[0][0], t[1][0], t[2][0]) > x1) return false;
  if (Math.max(t[0][1], t[1][1], t[2][1]) < y0 || Math.min(t[0][1], t[1][1], t[2][1]) > y1) return false;
  for (let i = 0; i < 3; i++) {
    const [ax, ay] = t[i];
    const [bx, by] = t[(i + 1) % 3];
    const [cx, cy] = t[(i + 2) % 3];
    // Point the normal of this side towards the third corner, and look at the box's farthest corner that way.
    const sign = Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    const [nx, ny] = [sign * (ay - by), sign * (bx - ax)];
    if (nx * ((nx > 0 ? x1 : x0) - ax) + ny * ((ny > 0 ? y1 : y0) - ay) < 0) return false;
  }
  return true;
}

/** The four sides that replace one side of a Koch curve. */
export function kochStep([ax, ay]: Point, [bx, by]: Point): Point[] {
  const p: Point = [ax + (bx - ax) / 3, ay + (by - ay) / 3];
  const q: Point = [ax + (2 * (bx - ax)) / 3, ay + (2 * (by - ay)) / 3];
  const m = tip(ax, ay, bx, by);
  return [[ax, ay], p, m, q, [bx, by]];
}

/** Koch's snowflake itself, not one of its polygons: the limit is handled by the triangles that hold it. */
export function kochRegion(cx = 0.5, cy = 0.5, r = 0.46): Region {
  const corner = (k: number): Point => [cx + r * Math.cos(Math.PI / 2 + (k * 2 * Math.PI) / 3), cy + r * Math.sin(Math.PI / 2 + (k * 2 * Math.PI) / 3)];
  const c = [corner(0), corner(1), corner(2)];
  const side = r * Math.sqrt(3);
  const meets = (a: Point, b: Point, x: number, y: number, s: number): boolean => {
    if (!triangleMeetsBox([a, b, tip(a[0], a[1], b[0], b[1])], x - PAD, y - PAD, x + s + PAD, y + s + PAD)) return false;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < s / 3) return true;
    const p = kochStep(a, b);
    return meets(p[0], p[1], x, y, s) || meets(p[1], p[2], x, y, s) || meets(p[2], p[3], x, y, s) || meets(p[3], p[4], x, y, s);
  };
  // A point outside a side's triangle sees the finished curve cross a ray as often, mod 2, as the side does.
  const crossings = (a: Point, b: Point, x: number, y: number, depth: number): number => {
    const t = tip(a[0], a[1], b[0], b[1]);
    if (depth < 14 && insidePolygon([a, b, t], x, y)) {
      const p = kochStep(a, b);
      return [0, 1, 2, 3].reduce((n, i) => n + crossings(p[i], p[i + 1], x, y, depth + 1), 0);
    }
    return a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) ? 1 : 0;
  };
  return {
    area: ((Math.sqrt(3) / 4) * side * side * 8) / 5,
    classify(x, y, s) {
      for (let i = 0; i < 3; i++) if (meets(c[i], c[(i + 1) % 3], x, y, s)) return 0;
      let n = 0;
      for (let i = 0; i < 3; i++) n += crossings(c[i], c[(i + 1) % 3], x + s / 2, y + s / 2, 0);
      return n % 2 ? 1 : -1;
    },
  };
}

/** Points whose two coordinates both lie in the Cantor set. */
export const dustRegion: Region = { area: 0, classify: (x, y, s) => (meetsCantor(x, x + s) && meetsCantor(y, y + s) ? 0 : -1) };
/** The same with a fat Cantor set of measure m on each side: no box fits in it, yet its area is m². */
export const fatDustRegion = (m: number): Region => ({ area: m * m, classify: (x, y, s) => (meetsFat(m, x, x + s) && meetsFat(m, y, y + s) ? 0 : -1) });
/** Points with two rational coordinates. Every box holds some, and holds others besides. */
export const rationalRegion: Region = { area: 0, classify: () => 0 };

export interface Tiling {
  level: number;
  /** Boxes certainly inside, as x, y, size. */
  inside: number[];
  /** Boxes still undecided, as x, y; all have size 2^−level. */
  edge: number[];
  lower: number;
  upper: number;
  /** True when splitting again would need more boxes than allowed. */
  full: boolean;
}

const MAX_BOXES = 60000;

function startTiling(region: Region): Tiling {
  const v = region.classify(0, 0, 1);
  return { level: 0, inside: v === 1 ? [0, 0, 1] : [], edge: v === 0 ? [0, 0] : [], lower: v === 1 ? 1 : 0, upper: v === -1 ? 0 : 1, full: false };
}

/** Cut every undecided box in four and ask again. */
function refineTiling(region: Region, t: Tiling): Tiling {
  if (t.full || !t.edge.length) return t;
  if (t.edge.length * 2 > MAX_BOXES || t.level >= 14) return { ...t, full: true };
  const s = 2 ** -(t.level + 1);
  const inside = t.inside.slice();
  const edge: number[] = [];
  let lower = t.lower;
  for (let i = 0; i < t.edge.length; i += 2)
    for (let k = 0; k < 4; k++) {
      const x = t.edge[i] + (k & 1) * s;
      const y = t.edge[i + 1] + (k >> 1) * s;
      const v = region.classify(x, y, s);
      if (v === 1) {
        inside.push(x, y, s);
        lower += s * s;
      } else if (v === 0) edge.push(x, y);
    }
  return { level: t.level + 1, inside, edge, lower, upper: lower + (edge.length / 2) * s * s, full: false };
}

/** The levels already worked out for a region, so that a slider moving through them asks nothing twice. */
const known = new WeakMap<Region, Tiling[]>();

export function tile(region: Region, level: number): Tiling {
  const steps = known.get(region) ?? [startTiling(region)];
  known.set(region, steps);
  for (let t = steps[steps.length - 1]; steps.length <= level && !t.full && t.edge.length; ) {
    t = refineTiling(region, t);
    steps.push(t);
  }
  return steps[Math.min(level, steps.length - 1)];
}
