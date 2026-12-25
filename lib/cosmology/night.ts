import { gaussians } from './nbody';

/** Why the night is dark: a flat land of round suns, and what an eye in the middle sees in each direction. */
export interface Sun {
  x: number;
  y: number;
}
export const SUN_RADIUS = 1;
/** Suns scattered at random over a disc of radius `reach`, `density` of them for every 10,000 units of area. */
export function scatterSuns(density: number, reach: number, seed: number): Sun[] {
  const g = gaussians(seed);
  const even = () => 0.5 + Math.atan2(g(), g()) / (2 * Math.PI);
  const n = Math.round((density / 1e4) * Math.PI * reach * reach);
  return Array.from({ length: n }, () => {
    const r = 6 + (reach - 6) * Math.sqrt(even());
    const q = 2 * Math.PI * even();
    return { x: r * Math.cos(q), y: r * Math.sin(q) };
  });
}
/** Distance to the first sun in each of `n` directions; Infinity where there is none within `reach`. */
export function lookAround(suns: readonly Sun[], reach: number, n: number): Float64Array {
  const out = new Float64Array(n).fill(Infinity);
  for (const s of suns) {
    const d = Math.hypot(s.x, s.y);
    if (d > reach) continue;
    const half = Math.asin(Math.min(1, SUN_RADIUS / d));
    const mid = Math.atan2(s.y, s.x);
    const a = Math.ceil(((mid - half) / (2 * Math.PI)) * n);
    const b = Math.floor(((mid + half) / (2 * Math.PI)) * n);
    for (let i = a; i <= b; i++) {
      const j = ((i % n) + n) % n;
      if (d < out[j]) out[j] = d;
    }
  }
  return out;
}
/** Expected share of directions that end on a sun: 1 − e^{−2Rnd}. */
export const covered = (density: number, reach: number) => 1 - Math.exp((-2 * SUN_RADIUS * density * reach) / 1e4);
