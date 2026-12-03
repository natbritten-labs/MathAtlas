import { mulberry32 } from '@/lib/economics/supply-and-demand/markets';
import type { Network } from '@/lib/economics/bubbles-and-panics/contagion';

/**
 * A Fruchterman–Reingold force layout for the bank network, deterministic
 * for a given seed: linked banks pull together, all banks push apart, and a
 * weak pull to the centre keeps isolated banks from drifting off. Returns
 * positions in the unit square.
 */
export function forceLayout(net: Network, seed = 1, iterations = 260): [number, number][] {
  const { n } = net;
  const rng = mulberry32(seed);
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    // start on a sunflower spiral, lightly jittered, so the layout settles evenly
    const r = Math.sqrt((i + 0.5) / n) * 0.45;
    const a = i * 2.39996;
    x[i] = 0.5 + r * Math.cos(a) + (rng() - 0.5) * 0.02;
    y[i] = 0.5 + r * Math.sin(a) + (rng() - 0.5) * 0.02;
  }
  const edges: [number, number][] = [];
  net.lends.forEach((js, i) => js.forEach((j) => edges.push([i, j])));
  const k = Math.sqrt(1 / n) * 0.9;
  const dx = new Float64Array(n);
  const dy = new Float64Array(n);
  for (let it = 0; it < iterations; it++) {
    const temp = 0.08 * (1 - it / iterations) + 0.002;
    dx.fill(0);
    dy.fill(0);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const ex = x[i] - x[j];
        const ey = y[i] - y[j];
        const d2 = Math.max(1e-6, ex * ex + ey * ey);
        const f = (k * k) / d2;
        dx[i] += ex * f;
        dy[i] += ey * f;
        dx[j] -= ex * f;
        dy[j] -= ey * f;
      }
    for (const [i, j] of edges) {
      const ex = x[i] - x[j];
      const ey = y[i] - y[j];
      const d = Math.sqrt(ex * ex + ey * ey) || 1e-6;
      const f = d / k;
      dx[i] -= ex * f;
      dy[i] -= ey * f;
      dx[j] += ex * f;
      dy[j] += ey * f;
    }
    for (let i = 0; i < n; i++) {
      dx[i] += (0.5 - x[i]) * 0.6;
      dy[i] += (0.5 - y[i]) * 0.6;
      const len = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1e-9;
      const step = Math.min(len, temp);
      x[i] += (dx[i] / len) * step;
      y[i] += (dy[i] / len) * step;
    }
  }
  // fit to the unit square with a margin
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, x[i]);
    x1 = Math.max(x1, x[i]);
    y0 = Math.min(y0, y[i]);
    y1 = Math.max(y1, y[i]);
  }
  return Array.from({ length: n }, (_, i) => [0.04 + 0.92 * ((x[i] - x0) / (x1 - x0 || 1)), 0.04 + 0.92 * ((y[i] - y0) / (y1 - y0 || 1))]);
}
