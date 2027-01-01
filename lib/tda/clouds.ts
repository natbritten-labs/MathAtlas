/** Clouds of points for the water garden: each is a shape sampled unevenly, blurred by noise, with a few stray points */
import type { Place } from './lilies';

export const CLOUDS = ['rings', 'ring', 'eight', 'spiral', 'chance'] as const;
export type Cloud = (typeof CLOUDS)[number];

/** Mulberry32, so that the same seed plants the same garden */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A chain of rings that touch, each a little smaller, with a curl at the end like a breaking wave. Middle and radius. */
export function ringChain(tall: boolean): [number, number, number][] {
  const sizes = [1.95, 1.56, 1.24, 0.97, 0.75];
  // The turn from each ring to the next, in degrees
  const turns = tall ? [62, -22, -100, -172] : [-14, 20, 30, -72];
  const chain: [number, number, number][] = [[0, 0, sizes[0]]];
  turns.forEach((turn, k) => {
    const [x, y, r] = chain[k];
    const far = r + sizes[k + 1];
    const a = (turn * Math.PI) / 180;
    chain.push([x + far * Math.cos(a), y + far * Math.sin(a), sizes[k + 1]]);
  });
  const sides = [0, 1].map((k) => [Math.min(...chain.map((c) => c[k] - c[2])), Math.max(...chain.map((c) => c[k] + c[2]))]);
  return chain.map(([x, y, r]) => [x - (sides[0][0] + sides[0][1]) / 2, y - (sides[1][0] + sides[1][1]) / 2, r]);
}

interface Options {
  /** 0 to 1 */
  noise: number;
  seed: number;
  /** Taller than wide, for a phone */
  tall: boolean;
}

/** Half the width and height of the water that the strays may reach */
const reachOf = (tall: boolean): Place => (tall ? [3.7, 4.4] : [6.9, 3.2]);

export function plant(kind: Cloud, { noise, seed, tall }: Options): Place[] {
  const next = dice(seed);
  const bell = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  const [wide, high] = reachOf(tall);
  const points: [number, number][] = [];
  const blur = 0.03 + 0.26 * noise;
  /** Points along a curve given by its length, about `gap` apart */
  const along = (length: number, gap: number, at: (s: number) => Place, keep: (p: Place) => boolean = () => true) => {
    const n = Math.round(length / gap);
    for (let k = 0; k < n; k++) {
      const p = at(((k + 0.5 + (next() - 0.5) * 0.62) / n) * length);
      // Always the same number of throws, so that more noise moves the points and does not plant others
      const q: [number, number] = [p[0] + bell() * blur * 0.5, p[1] + bell() * blur * 0.5];
      if (keep(p)) points.push(q);
    }
  };
  const circle = (x: number, y: number, r: number, gap: number, from = 0, keep?: (p: Place) => boolean) =>
    along(2 * Math.PI * r, gap, (s) => [x + r * Math.cos(from + s / r), y + r * Math.sin(from + s / r)], keep);

  if (kind === 'rings') {
    const chain = ringChain(tall);
    chain.forEach(([x, y, r], k) => circle(x, y, r, 0.43, next() * 6, (p) => chain.every(([a, b, c], j) => j >= k || Math.hypot(p[0] - a, p[1] - b) > c + 0.17)));
  } else if (kind === 'ring') {
    circle(0, 0, tall ? 2.7 : 2.55, 0.42);
  } else if (kind === 'eight') {
    // Two rings of different sizes that share a side
    const [a, b] = [2.1, 1.55];
    const [ax, bx] = tall ? [0, 0] : [-b, a];
    const [ay, by] = tall ? [-b, a] : [0, 0];
    circle(ax, ay, a, 0.43, 1);
    circle(bx, by, b, 0.43, 2, (p) => Math.hypot(p[0] - ax, p[1] - ay) > a + 0.17);
  } else if (kind === 'spiral') {
    const turns = 2.35;
    const grow = tall ? 0.19 : 0.185;
    const r = (a: number) => 0.35 + grow * a;
    const steps = 2000;
    const end = turns * 2 * Math.PI;
    const run = [0];
    for (let k = 1; k <= steps; k++) run.push(run[k - 1] + (Math.hypot(r((k / steps) * end), grow) * end) / steps);
    let k = 0;
    along(run[steps], 0.43, (s) => {
      while (k < steps && run[k] < s) k++;
      while (k > 0 && run[k] > s) k--;
      const a = (k / steps) * end;
      return [r(a) * Math.cos(a), r(a) * Math.sin(a)];
    });
  }
  // Here and there the shape is thicker: a second bud beside the first, on whichever side
  const line = points.length;
  if (kind !== 'chance') {
    for (let k = 0; k < line; k++) {
      const [turn, far, chosen] = [next() * 2 * Math.PI, 0.30 + 0.20 * next(), next()];
      if (chosen > 0.34) continue;
      const beside: [number, number] = [points[k][0] + far * Math.cos(turn), points[k][1] + far * Math.sin(turn)];
      if (points.every(([x, y]) => Math.hypot(x - beside[0], y - beside[1]) > 0.27)) points.push(beside);
    }
  }
  // Strays keep clear of the water inside the shape
  const figure = points.length;
  const strays = kind === 'chance' ? 96 : Math.round(8 + 14 * noise);
  const clear = (x: number, y: number) => {
    if (kind === 'chance') return points.every(([a, b]) => Math.hypot(a - x, b - y) > 0.2);
    if (points.some(([a, b], i) => Math.hypot(a - x, b - y) < (i < figure ? 0.55 : 0.8))) return false;
    if (kind === 'rings') return ringChain(tall).every(([a, b, c]) => Math.hypot(a - x, b - y) > c);
    if (kind === 'eight') return tall ? Math.hypot(x, y + 1.55) > 2.1 && Math.hypot(x, y - 2.1) > 1.55 : Math.hypot(x + 1.55, y) > 2.1 && Math.hypot(x - 2.1, y) > 1.55;
    return Math.hypot(x, y) > 2.9;
  };
  const spread = kind === 'chance' ? (tall ? [3.2, 3.5] : [4.9, 2.55]) : [wide, high];
  for (let tries = 0, done = 0; done < strays && tries < 4000; tries++) {
    const [x, y] = [(next() * 2 - 1) * spread[0], (next() * 2 - 1) * spread[1]];
    // None near the lower edge of a wide garden, where the barcode and the controls are
    if (clear(x, y) && (tall || kind === 'chance' || y < 2.15)) { points.push([x, y]); done++; }
  }
  return points;
}
