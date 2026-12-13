/**
 * Points on a circle, every pair joined by a chord: how many regions does the disc fall into?
 * 1, 2, 4, 8, 16 for one to five points, and then 31, not 32 (OEIS A000127).
 *
 * The count here is made from the actual drawing, not from a formula. Euler’s formula for the
 * planar graph of chords gives: regions = 1 + (number of chords) + Σ over interior crossing
 * points of (chords through the point − 1). When no three chords meet at one point, each
 * crossing counts once and the total is 1 + C(n, 2) + C(n, 4). Evenly spaced points can have
 * three or more chords through one point, and then there are fewer regions.
 */
import { seededRandom } from '@/lib/topology/plane-curves';

export interface CirclePoint {
  /** Angle in turns, in [0, 1). */
  t: number;
  x: number;
  y: number;
}

interface Crossing {
  x: number;
  y: number;
  /** How many chords pass through this point (2 when the points are in general position). */
  chords: number;
}

export interface RegionCount {
  chords: number;
  crossings: Crossing[];
  regions: number;
  /** 1 + C(n, 2) + C(n, 4), the count when no three chords meet. */
  generic: number;
  /** 2ⁿ⁻¹, what the pattern suggests. */
  doubling: number;
}

export type Layout = 'random' | 'even';

/** n points on the unit circle: evenly spaced, or at seeded random angles. */
export function circlePoints(n: number, layout: Layout, seed = 1): CirclePoint[] {
  const count = Math.max(0, Math.min(16, Math.floor(n)));
  let ts: number[];
  if (layout === 'even') {
    ts = Array.from({ length: count }, (_, k) => k / count);
  } else {
    const rand = seededRandom(seed);
    ts = Array.from({ length: count }, () => rand()).sort((a, b) => a - b);
  }
  return ts.map((t) => ({ t, x: Math.cos(2 * Math.PI * t), y: Math.sin(2 * Math.PI * t) }));
}

function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** 1 + C(n, 2) + C(n, 4). */
export const genericRegions = (n: number) => 1 + binomial(n, 2) + binomial(n, 4);

const TOL = 1e-9;

/** The interior crossing of segments ab and cd, if they cross at a point strictly inside both. */
function crossing(a: CirclePoint, b: CirclePoint, c: CirclePoint, d: CirclePoint): [number, number] | null {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-14) return null;
  const u = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den;
  const v = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  if (u <= TOL || u >= 1 - TOL || v <= TOL || v >= 1 - TOL) return null;
  return [a.x + u * rx, a.y + u * ry];
}

/** Count the regions cut out by all chords between the given points, from the geometry. */
export function countRegions(points: CirclePoint[]): RegionCount {
  const n = points.length;
  const chords: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) chords.push([i, j]);
  // Each crossing point with the set of chords through it, merging points that coincide.
  const found: { x: number; y: number; through: Set<number> }[] = [];
  for (let p = 0; p < chords.length; p++) {
    for (let q = p + 1; q < chords.length; q++) {
      const [a, b] = chords[p];
      const [c, d] = chords[q];
      if (a === c || a === d || b === c || b === d) continue;
      const hit = crossing(points[a], points[b], points[c], points[d]);
      if (!hit) continue;
      const near = found.find((f) => Math.hypot(f.x - hit[0], f.y - hit[1]) < 1e-7);
      if (near) {
        near.through.add(p);
        near.through.add(q);
      } else {
        found.push({ x: hit[0], y: hit[1], through: new Set([p, q]) });
      }
    }
  }
  const crossings = found.map((f) => ({ x: f.x, y: f.y, chords: f.through.size }));
  const regions = n === 0 ? 1 : 1 + chords.length + crossings.reduce((s, c) => s + c.chords - 1, 0);
  return { chords: chords.length, crossings, regions, generic: genericRegions(n), doubling: n === 0 ? 1 : 2 ** (n - 1) };
}
