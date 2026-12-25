import { christoffel, gaussian, inner, metricAt, type Metric } from './geometry';

/** Carrying an arrow round a closed walk on a surface, and the curvature the walk encloses. */

export type Point = readonly [number, number];
/** A closed walk with extra points put in, so that no step is longer than `step`. */
export function refine(loop: readonly Point[], step: number): Point[] {
  const out: Point[] = [];
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++) out.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  });
  if (out.length) out.push(out[0]);
  return out;
}
/** Carry V along the walk without turning it: dVᵃ = −Γᵃ_bc Vᵇ dxᶜ. One arrow for each point of `walk`. */
export function carry(m: Metric, walk: readonly Point[], V: Point): Point[] {
  const change = (at: Point, v: Point, dx: number, dy: number): Point => {
    const G = christoffel(m, at);
    if (!G) return [0, 0];
    const d = [dx, dy];
    return [0, 1].map((a) => -(G[a][0][0] * v[0] * d[0] + G[a][0][1] * v[0] * d[1] + G[a][1][0] * v[1] * d[0] + G[a][1][1] * v[1] * d[1])) as unknown as Point;
  };
  const out: Point[] = [V];
  let v = V;
  for (let i = 1; i < walk.length; i++) {
    const p = walk[i - 1];
    const dx = walk[i][0] - p[0];
    const dy = walk[i][1] - p[1];
    const a = change(p, v, dx, dy);
    const b = change([p[0] + dx / 2, p[1] + dy / 2], [v[0] + a[0] / 2, v[1] + a[1] / 2], dx, dy);
    v = [v[0] + b[0], v[1] + b[1]];
    out.push(v);
  }
  return out;
}
/** Angle from u to w at a point, anticlockwise from x to y, in (−π, π]. */
export function angleBetween(m: Metric, at: Point, u: Point, w: Point): number {
  const g = metricAt(m, at);
  if (!g) return NaN;
  const root = Math.sqrt(Math.max(0, g[0][0] * g[1][1] - g[0][1] ** 2));
  return Math.atan2(root * (u[0] * w[1] - u[1] * w[0]), inner(g, u, w));
}
/** ∫K dA over the inside of a closed walk, parts walked clockwise counting as negative; and the area. */
export function enclosed(m: Metric, loop: readonly Point[], rows = 60): { curvature: number; area: number } {
  let lo = Infinity;
  let hi = -Infinity;
  for (const [, y] of loop) {
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  let curvature = 0;
  let area = 0;
  const dy = (hi - lo) / rows;
  if (!(dy > 0)) return { curvature, area };
  for (let j = 0; j < rows; j++) {
    const y = lo + (j + 0.5) * dy;
    const cuts: [number, number][] = [];
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length];
      if (p[1] > y === q[1] > y) return;
      cuts.push([p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), q[1] > p[1] ? -1 : 1]);
    });
    cuts.sort((a, b) => a[0] - b[0]);
    let winding = 0;
    for (let k = 0; k + 1 < cuts.length; k++) {
      winding += cuts[k][1];
      if (winding === 0) continue;
      const [a, b] = [cuts[k][0], cuts[k + 1][0]];
      const n = 2 * Math.ceil((b - a) / 0.16) + 4;
      for (let i = 0; i <= n; i++) {
        const at: Point = [a + ((b - a) * i) / n, y];
        const g = metricAt(m, at);
        if (!g) continue;
        const w = (((i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * (b - a)) / (3 * n)) * dy * Math.sqrt(Math.max(0, g[0][0] * g[1][1] - g[0][1] ** 2)) * winding;
        curvature += w * gaussian(m, at);
        area += w;
      }
    }
  }
  return { curvature, area };
}
