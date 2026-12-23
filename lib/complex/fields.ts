/** Measurements on functions of two real variables: local linear maps, level curves, Laplacians. */
import { abs, cx, div, scale, sub, type Complex } from './arithmetic';
import type { At } from './find';

/**
 * The best linear approximation of f at z, measured by central differences and split as
 * f(z + h) ≈ f(z) + a·h + b·h̄. Here a = ∂f/∂z and b = ∂f/∂z̄, and f has a complex derivative at z
 * exactly when b = 0.
 */
export function localMap(f: At, z: Complex, h = 1e-5): { fx: Complex; fy: Complex; a: Complex; b: Complex } {
  const s = h * Math.max(1, abs(z));
  const fx = scale(sub(f(z.re + s, z.im), f(z.re - s, z.im)), 0.5 / s);
  const fy = scale(sub(f(z.re, z.im + s), f(z.re, z.im - s)), 0.5 / s);
  // a = (fx − i·fy)/2, b = (fx + i·fy)/2
  return {
    fx,
    fy,
    a: cx((fx.re + fy.im) / 2, (fx.im - fy.re) / 2),
    b: cx((fx.re - fy.im) / 2, (fx.im + fy.re) / 2),
  };
}

/** The slope (f(z + h) − f(z))/h for a step h in any direction. */
export const slope = (f: At, z: Complex, h: Complex): Complex => div(sub(f(z.re + h.re, z.im + h.im), f(z.re, z.im)), h);

/** u_xx + u_yy by the five-point rule. */
export function laplacian(u: (x: number, y: number) => number, x: number, y: number, h = 1e-3): number {
  return (u(x + h, y) + u(x - h, y) + u(x, y + h) + u(x, y - h) - 4 * u(x, y)) / (h * h);
}

export type Segment = readonly [Complex, Complex];

/** Level curves of a scalar field by marching squares. Cells where the field leaps several levels (a pole, a cut) are skipped. */
export function levelCurves(u: (x: number, y: number) => number, box: { left: number; right: number; bottom: number; top: number }, step: number, n = 100): { level: number; segments: Segment[] }[] {
  const X = (i: number) => box.left + ((box.right - box.left) * i) / n;
  const Y = (j: number) => box.bottom + ((box.top - box.bottom) * j) / n;
  const v = new Float64Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v[j * (n + 1) + i] = u(X(i), Y(j)) / step;
  const out = new Map<number, Segment[]>();
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const c = [v[j * (n + 1) + i], v[j * (n + 1) + i + 1], v[(j + 1) * (n + 1) + i + 1], v[(j + 1) * (n + 1) + i]];
      const [lo, hi] = [Math.min(...c), Math.max(...c)];
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo > 4) continue;
      for (let k = Math.ceil(lo); k <= hi; k++) {
        const corners = [cx(X(i), Y(j)), cx(X(i + 1), Y(j)), cx(X(i + 1), Y(j + 1)), cx(X(i), Y(j + 1))];
        const cuts: Complex[] = [];
        for (let e = 0; e < 4; e++) {
          const [p, q] = [c[e] - k, c[(e + 1) % 4] - k];
          if (p < 0 === q < 0) continue;
          const t = p / (p - q);
          const [a, b] = [corners[e], corners[(e + 1) % 4]];
          cuts.push(cx(a.re + t * (b.re - a.re), a.im + t * (b.im - a.im)));
        }
        for (let m = 0; m + 1 < cuts.length; m += 2) {
          if (!out.has(k)) out.set(k, []);
          out.get(k)!.push([cuts[m], cuts[m + 1]]);
        }
      }
    }
  }
  return [...out].sort((a, b) => a[0] - b[0]).map(([k, segments]) => ({ level: k * step, segments }));
}
