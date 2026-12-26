/** Nearest points: in subspaces (see curves.ts), in convex sets of functions, and in the energy norm. */
import { inner, mix, type Curve } from './curves';

/** The rising function nearest to f, by pooling neighbours that are out of order. */
export function rising(f: Curve): Curve {
  const blocks: { sum: number; count: number }[] = [];
  for (const v of f) {
    blocks.push({ sum: v, count: 1 });
    while (blocks.length > 1) {
      const [a, b] = blocks.slice(-2);
      if (a.sum / a.count <= b.sum / b.count) break;
      blocks.splice(-2, 2, { sum: a.sum + b.sum, count: a.count + b.count });
    }
  }
  return Float64Array.from(blocks.flatMap((b) => Array<number>(b.count).fill(b.sum / b.count)));
}
export const SETS = {
  rising: { name: 'Never falls', to: rising },
  above: { name: 'Never below 0', to: (f: Curve) => f.map((v) => Math.max(0, v)) },
  band: { name: 'Stays within ±½', to: (f: Curve) => f.map((v) => Math.max(-0.5, Math.min(0.5, v))) },
  balanced: { name: 'Average 0', to: (f: Curve) => { const m = f.reduce((s, v) => s + v, 0) / f.length; return f.map((v) => v - m); } },
  even: { name: 'Same from both ends', to: (f: Curve) => f.map((v, i) => (v + f[f.length - 1 - i]) / 2) },
} as const;
export type SetId = keyof typeof SETS;
/** Go to one set, then the other, and so on. The places visited, starting with f. */
export function pingPong(f: Curve, a: SetId, b: SetId, steps: number): Curve[] {
  const out = [f];
  for (let i = 0; i < steps; i++) out.push(SETS[i % 2 ? b : a].to(out[out.length - 1]));
  return out;
}
/** ⟨f − p, g − p⟩ for the nearest point p: never positive when g is in the set. */
export const cornerTest = (f: Curve, p: Curve, g: Curve) => inner(mix(1, f, -1, p), mix(1, g, -1, p));

/** The shortest string over an obstacle, fixed at height 0 at both ends: the least curve that is hollow nowhere. */
export function ropeOver(obstacle: Curve): Float64Array {
  const n = obstacle.length;
  const pts: [number, number][] = [[-1, 0], ...Array.from(obstacle, (v, i): [number, number] => [i, v]), [n, 0]];
  const top: [number, number][] = [];
  for (const p of pts) {
    while (top.length > 1) {
      const [a, b] = top.slice(-2);
      if ((b[1] - a[1]) * (p[0] - a[0]) > (p[1] - a[1]) * (b[0] - a[0])) break;
      top.pop();
    }
    top.push(p);
  }
  const out = new Float64Array(n);
  for (let k = 1; k < top.length; k++) {
    const [[x0, y0], [x1, y1]] = [top[k - 1], top[k]];
    for (let i = Math.max(0, x0); i <= Math.min(n - 1, x1); i++) out[i] = y0 + ((y1 - y0) * (i - x0)) / (x1 - x0);
  }
  return out;
}
/** The same with a weight pulling the rope down: least ½∫u′² + weight·∫u above the obstacle, by projected relaxation. */
export function heavyRope(obstacle: Curve, weight: number, sweeps = 700, start?: Float64Array): Float64Array {
  const n = obstacle.length;
  const h = 1 / (n + 1);
  const u = start?.slice() ?? ropeOver(obstacle);
  const over = 2 / (1 + Math.sin(Math.PI * h));
  for (let s = 0; s < sweeps; s++)
    for (let i = 0; i < n; i++) {
      const rest = ((i ? u[i - 1] : 0) + (i < n - 1 ? u[i + 1] : 0) - weight * h * h) / 2;
      u[i] = Math.max(obstacle[i], u[i] + over * (rest - u[i]));
    }
  return u;
}
export function ropeEnergy(u: ArrayLike<number>, weight: number): number {
  const n = u.length;
  let s = 0;
  for (let i = 0; i <= n; i++) s += (((i < n ? u[i] : 0) - (i ? u[i - 1] : 0)) ** 2 * (n + 1)) / 2;
  for (let i = 0; i < n; i++) s += (weight * u[i]) / (n + 1);
  return s;
}
