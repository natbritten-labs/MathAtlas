/** The projective plane as a sphere with opposite points glued: curves on it, and its three standard charts. */
import { CurveError, strands, traceTopology, type CurveTopology } from './curve';
import { constant, degree, homogenize, isZero, substitute, terms, variable, type Poly } from './poly';
import { B0, bgcd } from './rational';
import { complexRoots, squarefreeParts, trim, type UPoly } from './univariate';
import type { Complex } from '@/lib/complex/arithmetic';

export type V3 = [number, number, number];
/** The curve as seen with coordinate `one` set to 1. Chart 2 is the usual plane. Chart 0 has axes (y, z), chart 1 has (x, z). */
export function chartOf(f: Poly, one: 0 | 1 | 2): Poly {
  const F = homogenize(f);
  const [a, b] = [variable(2, 0), variable(2, 1)];
  const axes = [a, b];
  let k = 0;
  return substitute(F, [0, 1, 2].map((i) => (i === one ? constant(2, 1) : axes[k++])));
}
export function lift(one: 0 | 1 | 2, x: number, y: number): V3 {
  const r = [x, y];
  let k = 0;
  return [0, 1, 2].map((i) => (i === one ? 1 : r[k++])) as V3;
}
export const normal = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** The whole curve, points at infinity included, as polylines on the unit sphere. Opposite points are the same point. */
export function curveOnSphere(f: Poly): V3[][] {
  const out: V3[][] = [];
  for (const one of [0, 1, 2] as const) {
    const g = chartOf(f, one);
    if (isZero(g) || degree(g) < 1) continue;
    let c: CurveTopology;
    try {
      c = traceTopology(g);
    } catch (e) {
      if (e instanceof CurveError) continue;
      throw e;
    }
    // every point of the plane has a coordinate that is largest: three squares cover everything
    const inside = ([x, y]: [number, number]) => Math.abs(x) <= 1.02 && Math.abs(y) <= 1.02;
    for (const { points } of strands(c, { x0: -1, x1: 1, y0: -1, y1: 1 }, 1 / 160)) {
      let run: V3[] = [];
      for (const p of points) {
        if (inside(p)) run.push(normal(lift(one, ...p)));
        else {
          if (run.length > 1) out.push(run);
          run = [];
        }
      }
      if (run.length > 1) out.push(run);
    }
  }
  return out;
}

export interface FarPoint {
  /** The direction (x : y : 0). */
  x: Complex;
  y: Complex;
  real: boolean;
  /** How often the curve meets the line at infinity there. */
  times: number;
}
/** Where a curve meets the line at infinity: the directions killed by the part of highest degree. */
export function atInfinity(f: Poly): FarPoint[] {
  const d = degree(f);
  const top = terms(f).filter((t) => t.e[0] + t.e[1] === d);
  if (d < 1) return [];
  const den = top.reduce((m, t) => (m * t.c.d) / bgcd(m, t.c.d), BigInt(1));
  const u: UPoly = Array.from({ length: d + 1 }, () => B0);
  for (const t of top) u[t.e[1]] = (t.c.n * den) / t.c.d; // y = t, x = 1
  const p = trim(u);
  const out: FarPoint[] = squarefreeParts(p).flatMap(({ factor, multiplicity }) =>
    complexRoots(factor).map((r) => {
      const real = Math.abs(r.im) < 1e-9 * (1 + Math.abs(r.re));
      return { x: { re: 1, im: 0 }, y: real ? { re: r.re, im: 0 } : r, real, times: multiplicity };
    }),
  );
  const missing = d - (p.length - 1);
  if (missing > 0) out.push({ x: { re: 0, im: 0 }, y: { re: 1, im: 0 }, real: true, times: missing });
  return out;
}
