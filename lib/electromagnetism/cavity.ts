/**
 * Standing waves in a flat metal box fed from one point: Ez as a sum over the box's own modes.
 * Solves (∇² + k²(1 + i/Q)) E = −δ(source) with E = 0 on the walls.
 */
import { C } from './constants';

export interface Oven {
  w: number;
  h: number;
  hertz: number;
  Q: number;
}
const K = (o: Oven) => (2 * Math.PI * o.hertz) / C;

/** Modes with their complex amplitudes for a source at (sx, sy). */
export function excite(o: Oven, sx: number, sy: number): { m: number; n: number; re: number; im: number }[] {
  const k2 = K(o) ** 2;
  const out: { m: number; n: number; re: number; im: number }[] = [];
  for (let m = 1; m <= 14; m++)
    for (let n = 1; n <= 14; n++) {
      const g = ((m * Math.PI) / o.w) ** 2 + ((n * Math.PI) / o.h) ** 2;
      const f = (4 / (o.w * o.h)) * Math.sin((m * Math.PI * sx) / o.w) * Math.sin((n * Math.PI * sy) / o.h);
      const a = g - k2;
      const b = -k2 / o.Q;
      const d = a * a + b * b;
      out.push({ m, n, re: (f * a) / d, im: (-f * b) / d });
    }
  return out;
}

/** |E|² on an nx × ny grid of cell centres, scaled to a largest value of 1. */
export function hotspots(o: Oven, sx: number, sy: number, nx: number, ny: number): Float32Array {
  const modes = excite(o, sx, sy);
  const X = Array.from({ length: 14 }, (_, m) => Float64Array.from({ length: nx }, (_, i) => Math.sin(((m + 1) * Math.PI * (i + 0.5)) / nx)));
  const Y = Array.from({ length: 14 }, (_, n) => Float64Array.from({ length: ny }, (_, j) => Math.sin(((n + 1) * Math.PI * (j + 0.5)) / ny)));
  const re = new Float64Array(nx * ny);
  const im = new Float64Array(nx * ny);
  // Sum over n for each m and row first: 14·14·ny + 14·nx·ny products.
  for (let m = 1; m <= 14; m++)
    for (let j = 0; j < ny; j++) {
      let a = 0;
      let b = 0;
      for (const c of modes)
        if (c.m === m) {
          a += c.re * Y[c.n - 1][j];
          b += c.im * Y[c.n - 1][j];
        }
      for (let i = 0; i < nx; i++) {
        re[j * nx + i] += a * X[m - 1][i];
        im[j * nx + i] += b * X[m - 1][i];
      }
    }
  const out = new Float32Array(nx * ny);
  let top = 0;
  for (let k = 0; k < out.length; k++) top = Math.max(top, (out[k] = re[k] ** 2 + im[k] ** 2));
  if (top > 0) for (let k = 0; k < out.length; k++) out[k] /= top;
  return out;
}
export const wavelength = (hertz: number) => C / hertz;
