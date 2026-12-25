import { curvature, type Metric } from './geometry';

/** What Einstein's equations say must be present for a given metric to be true: G_ab / 8π. */
export interface Demand {
  /** Energy density measured by an observer at rest in the chosen slicing of space. */
  density: number;
  /** Pressure along three directions at right angles. */
  pressure: [number, number, number];
  /** Flow of energy along them. */
  flow: [number, number, number];
  /** The least energy density met by any light ray in the directions tried: density + pressure + 2 × flow. */
  light: number;
}
export function demanded(m: Metric, at: readonly number[]): Demand | null {
  const c = curvature(m, at);
  if (!c || m.coords.length !== 4 || !(c.inverse[0][0] < 0)) return null;
  const { g, inverse, einstein } = c;
  const low = g.map((r, a) => r.map((_, b) => g[a].reduce((s, v, k) => s + v * einstein[k][b], 0)));
  const on = (t: number[][], u: number[], v: number[]) => t.reduce((s, r, i) => s + r.reduce((q, x, j) => q + x * u[i] * v[j], 0), 0);
  // The observer: at right angles to the surface t = constant.
  const n = inverse[0].map((v) => -v / Math.sqrt(-inverse[0][0]));
  const e: number[][] = [];
  for (let i = 1; i < 4; i++) {
    let v = [0, 0, 0, 0];
    v[i] = 1;
    const along = on(g, v, n);
    v = v.map((x, k) => x + along * n[k]);
    for (const q of e) {
      const p = on(g, v, q);
      v = v.map((x, k) => x - p * q[k]);
    }
    const len = on(g, v, v);
    if (!(len > 0)) return null;
    e.push(v.map((x) => x / Math.sqrt(len)));
  }
  const k = 1 / (8 * Math.PI);
  let light = Infinity;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (let d = -1; d <= 1; d++) {
        const w = Math.hypot(a, b, d);
        if (!w) continue;
        const ray = n.map((x, i) => x + (a * e[0][i] + b * e[1][i] + d * e[2][i]) / w);
        light = Math.min(light, k * on(low, ray, ray));
      }
  const out: Demand = {
    density: k * on(low, n, n),
    pressure: e.map((v) => k * on(low, v, v)) as Demand['pressure'],
    flow: e.map((v) => -k * on(low, n, v)) as Demand['flow'],
    light,
  };
  return [out.density, ...out.pressure, ...out.flow, out.light].every(Number.isFinite) ? out : null;
}
