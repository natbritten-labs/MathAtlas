/**
 * Steady temperatures: harmonic functions with given values on the edge, by two routes that share
 * nothing. The formula is Poisson's integral, carried into regions other than the disc by a
 * numerical Riemann map (a harmonic function stays harmonic when its variable is mapped). The
 * other route releases random walkers and averages the temperature where they leave.
 */
import { abs, arg, cx, sub, TAU, type Complex } from './arithmetic';
import { resample, distanceToSegment } from './contour';
import { circle } from './find';
import { riemannMap, type RiemannMap } from './zipper';

export interface Region {
  name: string;
  /** Edge points, evenly spaced: segment k runs from point k to point k + 1 and carries the k-th temperature. */
  edge: Complex[];
  /** Corners only, for distances. */
  corners: Complex[];
  map: RiemannMap;
}

export const SEGMENTS = 96;

export function makeRegion(name: 'disc' | 'square' | 'ell'): Region {
  if (name === 'disc') {
    const edge = circle(cx(0), 1, SEGMENTS);
    return { name, edge, corners: edge, map: riemannMap(circle(cx(0), 1, 2 * SEGMENTS), cx(0))! };
  }
  const corners = name === 'square'
    ? [cx(0.95, -0.95), cx(0.95, 0.95), cx(-0.95, 0.95), cx(-0.95, -0.95)]
    : [cx(-0.95, -0.95), cx(0.95, -0.95), cx(0.95, 0), cx(0, 0), cx(0, 0.95), cx(-0.95, 0.95)];
  const base = name === 'square' ? cx(0) : cx(-0.45, -0.45);
  return { name, edge: resample(corners, SEGMENTS, true), corners, map: riemannMap(resample(corners, 2 * SEGMENTS, true), base)! };
}

/**
 * The share of the edge each segment covers as seen from z: the chance that a walker from z leaves
 * there. In the disc it is Poisson's kernel integrated over the arc, which has a closed form.
 */
export function harmonicMeasure(region: Region, z: Complex): Float64Array {
  const w = region.map.toDisc(z);
  const r = Math.min(abs(w), 1 - 1e-9);
  const t = arg(w);
  const k = (1 + r) / (1 - r);
  const cumulative = (a: number) => {
    // ∫ (1 − r²)/(1 − 2r cos a + r²) da / 2π = arctan(k tan(a/2))/π, continued past the jumps
    const half = a / 2;
    const n = Math.round(half / Math.PI);
    return (Math.atan(k * Math.tan(half - n * Math.PI)) + n * Math.PI) / Math.PI;
  };
  const n = SEGMENTS;
  const out = new Float64Array(n);
  const angles = region.map.boundaryAngles;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = angles[2 * i];
    let b = angles[(2 * i + 2) % (2 * n)];
    while (b <= a) b += TAU;
    out[i] = cumulative(b - t) - cumulative(a - t);
    total += out[i];
  }
  for (let i = 0; i < n; i++) out[i] /= total;
  return out;
}

export function temperature(measure: ArrayLike<number>, edgeValues: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < measure.length; i++) s += measure[i] * edgeValues[i];
  return s;
}

/**
 * One random walk from z to the edge. Brownian motion leaves a disc centred on it equally in all
 * directions, so the walk jumps to a random point of the largest disc that fits, until it is
 * within 0.002 of the edge. Returns the segment it leaves by, and the jumps if asked.
 */
export function walkOut(region: Region, z: Complex, random: () => number, trail?: Complex[]): number {
  let p = z;
  for (let step = 0; step < 2000; step++) {
    let d = Infinity;
    if (region.name === 'disc') d = 1 - abs(p);
    else for (let k = 0; k < region.corners.length; k++) d = Math.min(d, distanceToSegment(p, region.corners[k], region.corners[(k + 1) % region.corners.length]));
    if (d < 0.002) break;
    const a = TAU * random();
    p = cx(p.re + d * Math.cos(a), p.im + d * Math.sin(a));
    trail?.push(p);
  }
  if (region.name === 'disc') return Math.floor((((arg(p) + TAU) % TAU) / TAU) * SEGMENTS) % SEGMENTS;
  let best = 0;
  let near = Infinity;
  for (let k = 0; k < SEGMENTS; k++) {
    const d = distanceToSegment(p, region.edge[k], region.edge[(k + 1) % SEGMENTS]);
    if (d < near) {
      near = d;
      best = k;
    }
  }
  return best;
}

/** The nearest edge segment to a point, for painting. */
export function nearestSegment(region: Region, z: Complex): number {
  let best = 0;
  let near = Infinity;
  for (let k = 0; k < SEGMENTS; k++) {
    const a = region.edge[k];
    const b = region.edge[(k + 1) % SEGMENTS];
    const d = abs(sub(z, cx((a.re + b.re) / 2, (a.im + b.im) / 2)));
    if (d < near) {
      near = d;
      best = k;
    }
  }
  return best;
}

/** A small seedable generator (mulberry32), so a demo's walks can be replayed. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
