/**
 * The Collatz map extended to real and complex numbers, and the escape-time picture it makes.
 *
 * Chamberland (1996) studied the smooth interpolation of the shortcut map T on the real line,
 *
 *   f(x) = (x/2)·cos²(πx/2) + ((3x + 1)/2)·sin²(πx/2) = x + ¼ − ((2x + 1)/4)·cos(πx),
 *
 * which equals x/2 at even integers and (3x + 1)/2 at odd ones. The same formula makes sense for
 * complex z; colouring each point by how fast its orbit runs off to infinity gives the picture often
 * called the Collatz fractal. Letherman, Schleicher and Wood (1999) studied the entire functions
 * f_h(z) = g(z) + h(z)·sin²(πz), h entire, which agree with T on the integers and have every integer
 * as a critical point, so the integers sit inside superattracting basins. The simplest, f₀, is
 *
 *   g(z) = z/2 + (z + ½)·(1 − cos πz)/2 + (1/π)·(½ − cos πz)·sin πz.
 *
 * At an integer, sin πz = 0 and cos πz = ±1, so g agrees with T there, and g′ vanishes there too
 * (both checked in the tests). Lagarias's annotated bibliography prints (1 + cos πz)/2 in the middle
 * term, which would give z/2 at odd integers; (1 − cos πz)/2 is the version that reproduces T.
 */

export type ComplexMap = 'chamberland' | 'critical';

/** One step of the chosen map on z = x + iy, written into out[0], out[1]. */
export function stepComplex(map: ComplexMap, x: number, y: number, out: Float64Array | number[]): void {
  const px = Math.PI * x;
  const py = Math.PI * y;
  const ch = Math.cosh(py);
  const sh = Math.sinh(py);
  // cos(πz) and sin(πz).
  const cr = Math.cos(px) * ch;
  const ci = -Math.sin(px) * sh;
  if (map === 'chamberland') {
    // z + 1/4 − ((2z + 1)/4)·cos πz
    const ar = (2 * x + 1) / 4;
    const ai = (2 * y) / 4;
    out[0] = x + 0.25 - (ar * cr - ai * ci);
    out[1] = y - (ar * ci + ai * cr);
    return;
  }
  const sr = Math.sin(px) * ch;
  const si = Math.cos(px) * sh;
  // (z + 1/2)(1 − cos πz)/2
  const ur = (1 - cr) / 2;
  const ui = -ci / 2;
  const t1r = (x + 0.5) * ur - y * ui;
  const t1i = (x + 0.5) * ui + y * ur;
  // (1/π)(1/2 − cos πz)·sin πz
  const vr = 0.5 - cr;
  const vi = -ci;
  const t2r = (vr * sr - vi * si) / Math.PI;
  const t2i = (vr * si + vi * sr) / Math.PI;
  out[0] = x / 2 + t1r + t2r;
  out[1] = y / 2 + t1i + t2i;
}

/** Real-line version of the chosen map. */
export function stepReal(map: ComplexMap, x: number): number {
  const out = [0, 0];
  stepComplex(map, x, 0, out);
  return out[0];
}

/** Outcome codes for a point: iterations to escape (≥ 0), or one of these. */
export const NEAR_ONE_TWO = -1;
export const BOUNDED = -2;

/**
 * Escape time of z: the first iteration at which |Im z| > 12 or |z| > 10⁶ (after which the cosine
 * terms grow like e^(π|Im z|) and the orbit runs away), or NEAR_ONE_TWO if within `maxIter` steps it
 * settles near the cycle 1 ↔ 2, or BOUNDED otherwise.
 */
export function escapeTime(map: ComplexMap, x0: number, y0: number, maxIter: number): number {
  const z = new Float64Array(2);
  let x = x0;
  let y = y0;
  for (let k = 0; k < maxIter; k++) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(y) > 12 || x * x + y * y > 1e12) return k;
    stepComplex(map, x, y, z);
    x = z[0];
    y = z[1];
  }
  const d1 = (x - 1) * (x - 1) + y * y;
  const d2 = (x - 2) * (x - 2) + y * y;
  return Math.min(d1, d2) < 1e-6 ? NEAR_ONE_TWO : BOUNDED;
}

export interface View {
  /** Centre and half-width of the view in the complex plane; the height follows the aspect ratio. */
  cx: number;
  cy: number;
  halfWidth: number;
}

/** Fill escape times for rows [row0, row1) of a w × h image of the view (row 0 at the top). */
export function renderRows(map: ComplexMap, view: View, w: number, h: number, maxIter: number, row0: number, row1: number, out: Int32Array): void {
  const scale = (2 * view.halfWidth) / w;
  for (let j = row0; j < Math.min(row1, h); j++) {
    const y = view.cy + (h / 2 - j - 0.5) * scale;
    for (let i = 0; i < w; i++) {
      const x = view.cx + (i + 0.5 - w / 2) * scale;
      out[j * w + i] = escapeTime(map, x, y, maxIter);
    }
  }
}

/** Real orbit of x under the chosen map, for at most `steps` steps (stopping if it runs off). */
export function realOrbit(map: ComplexMap, x0: number, steps: number): number[] {
  const out = [x0];
  let x = x0;
  for (let k = 0; k < steps; k++) {
    x = stepReal(map, x);
    if (!Number.isFinite(x) || Math.abs(x) > 1e12) break;
    out.push(x);
  }
  return out;
}
