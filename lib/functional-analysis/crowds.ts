/** What changes as the number of dimensions grows, and why closed and bounded stops being enough. */
import { makeRng } from '@/lib/mechanics/numerics';
import type { Curve } from './curves';

const NEIGHBOURS = 12;
/**
 * Points spread evenly in the unit ball of n dimensions: their distances from the middle, their first coordinates, and the
 * distances of pairs. Each point is paired with a dozen others, which gives a smooth picture from a small crowd.
 */
export function ballCrowd(n: number, count: number, seed = 1): { radius: Float64Array; first: Float64Array; apart: Float64Array } {
  const rng = makeRng(seed);
  const points = Array.from({ length: count }, () => {
    const v = Float64Array.from({ length: n }, () => rng.gaussian());
    const l = Math.hypot(...v);
    const r = rng.uniform() ** (1 / n);
    return v.map((x) => (x * r) / l);
  });
  return {
    radius: Float64Array.from(points, (p) => Math.sqrt(p.reduce((s, x) => s + x * x, 0))),
    first: Float64Array.from(points, (p) => p[0]),
    apart: Float64Array.from({ length: count * NEIGHBOURS }, (_, i) => {
      const [p, q] = [points[i % count], points[((i % count) + 1 + Math.floor(i / count)) % count]];
      let s = 0;
      for (let k = 0; k < n; k++) s += (p[k] - q[k]) ** 2;
      return Math.sqrt(s);
    }),
  };
}
/** Volume of the unit ball in n dimensions, and its share of the cube around it. */
export function ballVolume(n: number): number {
  let v = n % 2 ? 2 : 1;
  for (let k = n % 2 ? 3 : 2; k <= n; k += 2) v *= (2 * Math.PI) / k;
  return v;
}

/** True if a pebble at (x, y) lies in the unit disc and at least 1 from every other pebble. */
export const fits = (list: readonly (readonly [number, number])[], x: number, y: number) => x * x + y * y <= 1 + 1e-9 && list.every(([a, b]) => Math.hypot(a - x, b - y) >= 1 - 1e-9);
/**
 * Is there any room left in the disc? The places still allowed are bounded by arcs of circles of radius 1, round the
 * pebbles and round the disc. If there are any at all, one of them is where two of these circles cross.
 */
export function roomLeft(list: readonly (readonly [number, number])[]): [number, number] | null {
  if (!list.length) return [0, 0];
  const circles: (readonly [number, number])[] = [[0, 0], ...list];
  for (let i = 0; i < circles.length; i++)
    for (let j = i + 1; j < circles.length; j++) {
      const [[a, b], [c, d]] = [circles[i], circles[j]];
      const apart = Math.hypot(c - a, d - b);
      if (apart > 2) continue;
      const along = apart > 1e-12 ? [(c - a) / apart, (d - b) / apart] : [1, 0];
      const rise = Math.sqrt(1 - (apart / 2) ** 2);
      for (const side of [-1, 1]) {
        const at: [number, number] = [(a + c) / 2 - side * rise * along[1], (b + d) / 2 + side * rise * along[0]];
        if (fits(list, ...at)) return at;
      }
    }
  return null;
}

/** The nearest curve below or above that never climbs or falls faster than K, with values within ±1. */
export function obeyLimit(f: Curve, K: number): Curve {
  const n = f.length;
  const out = f.map((v) => Math.max(-1, Math.min(1, v)));
  for (let i = 1; i < n; i++) out[i] = Math.min(out[i], out[i - 1] + K / n);
  for (let i = n - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] + K / n);
  return out;
}
/**
 * A finite catalogue that comes within ε of every curve on [0, 1] with values within ±1 and slope at most K:
 * broken lines whose heights are multiples of ε and change by −ε, 0 or ε from post to post.
 */
export interface Catalogue {
  posts: number;
  step: number;
  /** How many broken lines there are, as a power of ten. */
  tens: number;
}
export function catalogue(K: number, e: number): Catalogue {
  const posts = Math.max(1, Math.ceil(K / e - 1e-9));
  const half = Math.ceil(1 / e - 1e-9);
  // Count the walks that stay within the band, keeping the numbers in range.
  let ways = new Float64Array(2 * half + 1).fill(1);
  let tens = 0;
  for (let i = 0; i < posts; i++) {
    const next = ways.map((v, j) => v + (ways[j - 1] ?? 0) + (ways[j + 1] ?? 0));
    const top = next.reduce((a, b) => Math.max(a, b), 0);
    tens += Math.log10(top);
    ways = next.map((v) => v / top);
  }
  return { posts, step: e, tens: tens + Math.log10(ways.reduce((a, b) => a + b, 0)) };
}
/** The entry of the catalogue that shadows f: its heights at the posts, in units of ε. */
export function lookUp(f: Curve, c: Catalogue): number[] {
  const at = (x: number) => {
    const t = Math.max(0, Math.min(f.length - 1, x * f.length - 0.5));
    const i = Math.min(f.length - 2, Math.floor(t));
    return f[i] + (f[i + 1] - f[i]) * (t - i);
  };
  const out = [Math.round(at(0) / c.step)];
  for (let j = 1; j <= c.posts; j++) {
    const wanted = Math.round(at(j / c.posts) / c.step);
    out.push(out[j - 1] + Math.max(-1, Math.min(1, wanted - out[j - 1])));
  }
  return out;
}
export function entryAt(entry: readonly number[], c: Catalogue, x: number): number {
  const t = Math.min(c.posts - 1e-9, x * c.posts);
  const i = Math.floor(t);
  return c.step * (entry[i] + (entry[i + 1] - entry[i]) * (t - i));
}
