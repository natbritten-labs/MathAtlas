/** Measuring real coastlines with dividers. */
import { fitLine } from './dimension';

const R = 6371.0088; // mean radius of the Earth, km
const DEG = Math.PI / 180;

export interface Coast {
  id: string;
  name: string;
  closed: boolean;
  /** Longitude and latitude in degrees, one after the other. */
  points: Float64Array;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...ALPHABET].map((c, i) => [c, i]));

/** Unpack points stored as differences in thousandths of a degree: zigzag, then groups of five bits, a sixth marking that more follow. */
export function unpackPoints(text: string): Float64Array {
  const out: number[] = [];
  const at = [0, 0];
  let axis = 0;
  let value = 0;
  let shift = 0;
  for (const c of text) {
    const v = VALUE.get(c)!;
    value += (v & 31) * 2 ** shift;
    if (v & 32) {
      shift += 5;
      continue;
    }
    at[axis] += value % 2 ? -(value + 1) / 2 : value / 2;
    out.push(at[axis] / 1000);
    axis = 1 - axis;
    value = 0;
    shift = 0;
  }
  return Float64Array.from(out);
}

/** The curve in space (km), so that distances are straight-line distances and no map projection enters. */
export function toSpace(points: ArrayLike<number>): Float64Array {
  const out = new Float64Array((points.length / 2) * 3);
  for (let k = 0; k < points.length / 2; k++) {
    const [lon, lat] = [points[2 * k] * DEG, points[2 * k + 1] * DEG];
    out[3 * k] = R * Math.cos(lat) * Math.cos(lon);
    out[3 * k + 1] = R * Math.cos(lat) * Math.sin(lon);
    out[3 * k + 2] = R * Math.sin(lat);
  }
  return out;
}

export interface Walk {
  /** Whole steps of the dividers, plus the last part-step as a fraction. */
  steps: number;
  /** Length in the units of the curve. */
  length: number;
  /** Where the points of the dividers fell, as positions along the curve (vertex + fraction). */
  stops: number[];
}

/**
 * Walk dividers set to `step` along a curve in space, each time to the first place further on that is
 * exactly one step away. `from` says where to begin (0 to 1, by vertex); a closed curve is walked once round.
 */
export function walkDividers(space: ArrayLike<number>, step: number, closed = false, from = 0): Walk {
  const n = space.length / 3;
  const start = closed ? Math.floor(from * (n - 1)) : 0;
  const index = (k: number) => (closed ? (start + k) % (n - 1) : k);
  let [px, py, pz] = [space[3 * start], space[3 * start + 1], space[3 * start + 2]];
  const stops = [start];
  let steps = 0;
  let i = 0;
  let t0 = 0;
  while (i < n - 1) {
    const a = 3 * index(i);
    const b = 3 * index(i + 1);
    const [ax, ay, az] = [space[a] - px, space[a + 1] - py, space[a + 2] - pz];
    const [dx, dy, dz] = [space[b] - space[a], space[b + 1] - space[a + 1], space[b + 2] - space[a + 2]];
    // |a + t d|² = step², first root beyond t0
    const A = dx * dx + dy * dy + dz * dz;
    const B = ax * dx + ay * dy + az * dz;
    const C = ax * ax + ay * ay + az * az - step * step;
    const D = B * B - A * C;
    const t = A > 0 && D >= 0 ? (-B + Math.sqrt(D)) / A : -1;
    if (t > t0 && t <= 1) {
      px = space[a] + t * dx;
      py = space[a + 1] + t * dy;
      pz = space[a + 2] + t * dz;
      steps++;
      stops.push(index(i) + t);
      t0 = t;
    } else {
      i++;
      t0 = 0;
    }
  }
  const e = 3 * index(n - 1);
  const rest = Math.hypot(space[e] - px, space[e + 1] - py, space[e + 2] - pz);
  return { steps: steps + rest / step, length: steps * step + rest, stops };
}

/**
 * Mean length over a few starting points, for a closed coast; the start of an open one is fixed.
 * NaN if the dividers are too wide to get round the island at all.
 */
export function meanLength(space: ArrayLike<number>, step: number, closed: boolean, starts = 5): number {
  if (!closed) return walkDividers(space, step).length;
  let s = 0;
  for (let k = 0; k < starts; k++) {
    const { steps, length } = walkDividers(space, step, true, k / starts);
    if (steps < 2) return NaN;
    s += length / starts;
  }
  return s;
}

/** Position along the curve (vertex + fraction) back to longitude and latitude. */
export function placeAt(points: ArrayLike<number>, at: number): [number, number] {
  const k = Math.min(points.length / 2 - 2, Math.floor(at));
  const t = at - k;
  return [points[2 * k] + t * (points[2 * k + 2] - points[2 * k]), points[2 * k + 1] + t * (points[2 * k + 3] - points[2 * k + 1])];
}

/** Dimension from lengths L at steps s, L ∝ s^(1−D). */
export function dividerDimension(steps: readonly number[], lengths: readonly number[]) {
  const fit = fitLine(steps.map(Math.log10), lengths.map(Math.log10));
  return fit && { dimension: 1 - fit.slope, error: fit.error, fit };
}

/** An equirectangular map about the middle of the curve: x and y in km, good enough for drawing and for box counts of a country. */
export function flatten(points: ArrayLike<number>): Float64Array {
  let [lo, hi] = [90, -90];
  let [west, east] = [180, -180];
  for (let k = 0; k < points.length; k += 2) {
    lo = Math.min(lo, points[k + 1]);
    hi = Math.max(hi, points[k + 1]);
    west = Math.min(west, points[k]);
    east = Math.max(east, points[k]);
  }
  const shrink = Math.cos(((lo + hi) / 2) * DEG);
  const out = new Float64Array(points.length);
  for (let k = 0; k < points.length; k += 2) {
    out[k] = (points[k] - (west + east) / 2) * DEG * R * shrink;
    out[k + 1] = (points[k + 1] - (lo + hi) / 2) * DEG * R;
  }
  return out;
}
