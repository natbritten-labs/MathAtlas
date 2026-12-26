/** What changes as the number of dimensions grows, and why closed and bounded stops being enough. */
import { makeRng } from '@/lib/mechanics/numerics';
import type { Curve } from './curves';

/** Points spread evenly in the unit ball of n dimensions: their distance from the middle and first coordinate. */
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
    apart: Float64Array.from({ length: count >> 1 }, (_, i) => Math.sqrt(points[2 * i].reduce((s, x, k) => s + (x - points[2 * i + 1][k]) ** 2, 0))),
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
/** Is there any room left in the disc? Looks on a fine grid of places, and round the edge. */
export function roomLeft(list: readonly (readonly [number, number])[]): [number, number] | null {
  for (let i = 0; i < 720; i++) {
    const t = (i * Math.PI) / 360;
    if (fits(list, Math.cos(t), Math.sin(t))) return [Math.cos(t), Math.sin(t)];
  }
  for (let i = -50; i <= 50; i++) for (let j = -50; j <= 50; j++) if (fits(list, i / 50, j / 50)) return [i / 50, j / 50];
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
