/**
 * Marching squares: the line segments where f crosses `level`, from f sampled on an n × n grid over
 * the domain. Saddle cells are resolved arbitrarily, which is invisible at demo resolutions.
 */

import type { Domain } from './PlaneView';

export type Segment = [number, number, number, number];

export function contourSegments(f: (x: number, y: number) => number, d: Domain, n: number, level = 0): Segment[] {
  const xs = Array.from({ length: n + 1 }, (_, i) => d.x0 + ((d.x1 - d.x0) * i) / n);
  const ys = Array.from({ length: n + 1 }, (_, j) => d.y0 + ((d.y1 - d.y0) * j) / n);
  const v = ys.map((y) => xs.map((x) => f(x, y) - level));
  const out: Segment[] = [];
  const cross = (xa: number, ya: number, va: number, xb: number, yb: number, vb: number): [number, number] => {
    const t = va / (va - vb);
    return [xa + t * (xb - xa), ya + t * (yb - ya)];
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const c = [
        [xs[i], ys[j], v[j][i]],
        [xs[i + 1], ys[j], v[j][i + 1]],
        [xs[i + 1], ys[j + 1], v[j + 1][i + 1]],
        [xs[i], ys[j + 1], v[j + 1][i]],
      ] as const;
      const pts: [number, number][] = [];
      for (let e = 0; e < 4; e++) {
        const [xa, ya, va] = c[e];
        const [xb, yb, vb] = c[(e + 1) % 4];
        if (!Number.isFinite(va) || !Number.isFinite(vb)) continue;
        if ((va < 0) !== (vb < 0)) pts.push(cross(xa, ya, va, xb, yb, vb));
      }
      for (let k = 0; k + 1 < pts.length; k += 2) out.push([pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]]);
    }
  return out;
}
