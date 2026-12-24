/**
 * Escape times for z → z² + c, at any depth.
 *
 * One orbit is followed to 400 bits (the reference orbit). Every other pixel is followed only
 * through its difference from that orbit, which an ordinary number can hold: if z = Z + d and the
 * pixel's c = C + e, then d → 2Zd + d² + e exactly, with no large numbers to cancel. This is
 * K. I. Martin's perturbation method (2013). When d grows as large as z itself the reference has
 * stopped being useful, and the pixel is moved ("rebased") to the start of the critical orbit, the
 * remedy found by Zhuoran in 2021, which removes the glitches of the original method.
 */
import { fromFixed, mulFixed, type Fixed, type FixedPoint } from './fixed';

/** Squared escape radius. Any radius above 2 decides the same points; a large one makes smooth shading smooth. */
export const ESCAPE2 = 1e6;

/** The families the explorer draws: c varies from pixel to pixel, or the starting point does. */
export type Family = { kind: 'mandelbrot' } | { kind: 'julia'; c: FixedPoint };

export interface Orbit {
  /** Real and imaginary parts, one after the other. */
  z: Float64Array;
  /** Number of points stored. */
  length: number;
  /** Where the critical orbit 0, c, c² + c, … starts, for rebasing. */
  restart: number;
}

const TWO = BigInt(2);

function follow(start: FixedPoint, c: FixedPoint, steps: number, out: number[]) {
  let { re, im }: { re: Fixed; im: Fixed } = start;
  for (let n = 0; n <= steps; n++) {
    const x = fromFixed(re);
    const y = fromFixed(im);
    out.push(x, y);
    if (x * x + y * y > ESCAPE2) return;
    const r2 = mulFixed(re, re);
    const i2 = mulFixed(im, im);
    im = mulFixed(TWO * re, im) + c.im;
    re = r2 - i2 + c.re;
  }
}

/** The reference orbit of the centre of a view, and for a Julia set the critical orbit after it. */
export function referenceOrbit(family: Family, centre: FixedPoint, steps: number): Orbit {
  const zero = { re: BigInt(0), im: BigInt(0) };
  const out: number[] = [];
  let restart = 0;
  if (family.kind === 'mandelbrot') follow(zero, centre, steps, out);
  else {
    follow(centre, family.c, steps, out);
    restart = out.length / 2;
    follow(zero, family.c, steps, out);
  }
  return { z: Float64Array.from(out), length: out.length / 2, restart };
}

/**
 * Follow the pixel at offset (ax, ay) from the centre. Writes [n, distance]:
 *  - n: the smoothed escape time, or −1 if it has not escaped after `steps`;
 *  - distance: estimated distance to the set in pixels, for pixels that escaped.
 * `pixel` is the width of a pixel in the plane.
 */
export function followPixel(orbit: Orbit, julia: boolean, ax: number, ay: number, steps: number, pixel: number, out: Float64Array) {
  const { z, length, restart } = orbit;
  // A Julia reference holds two orbits, and the first ends where the second begins.
  let end = julia ? restart : length;
  let m = 0;
  let dx = julia ? ax : 0;
  let dy = julia ? ay : 0;
  const ex = julia ? 0 : ax;
  const ey = julia ? 0 : ay;
  // The derivative by the pixel's own coordinate, times the pixel width, so that it neither starts huge nor ends lost.
  let gx = julia ? pixel : 0;
  let gy = 0;
  const g0 = julia ? 0 : pixel;
  for (let n = 0; n <= steps; n++) {
    let zx = z[2 * m] + dx;
    let zy = z[2 * m + 1] + dy;
    const size = zx * zx + zy * zy;
    if (size > ESCAPE2) {
      const logz = 0.5 * Math.log(size);
      out[0] = Math.max(0, n + 1 - Math.log2(logz / Math.LN2));
      const g = Math.hypot(gx, gy);
      out[1] = g > 0 && Number.isFinite(g) ? (Math.sqrt(size) * logz) / g : 0;
      return;
    }
    if (size < dx * dx + dy * dy || m === end - 1) {
      dx = zx;
      dy = zy;
      m = restart;
      end = length;
      zx = z[2 * m] + dx;
      zy = z[2 * m + 1] + dy;
    }
    const X = 2 * z[2 * m] + dx;
    const Y = 2 * z[2 * m + 1] + dy;
    const nx = X * dx - Y * dy + ex;
    dy = X * dy + Y * dx + ey;
    dx = nx;
    const hx = 2 * (zx * gx - zy * gy) + g0;
    gy = 2 * (zx * gy + zy * gx);
    gx = hx;
    m++;
  }
  out[0] = -1;
  out[1] = 0;
}

/** The same question answered the slow way, with every step at 400 bits: the check on the method above. */
export function escapeDirect(family: Family, point: FixedPoint, steps: number): number {
  const c = family.kind === 'mandelbrot' ? point : family.c;
  let { re, im } = family.kind === 'mandelbrot' ? { re: BigInt(0), im: BigInt(0) } : point;
  for (let n = 0; n <= steps; n++) {
    const x = fromFixed(re);
    const y = fromFixed(im);
    const size = x * x + y * y;
    if (size > ESCAPE2) return Math.max(0, n + 1 - Math.log2((0.5 * Math.log(size)) / Math.LN2));
    const r2 = mulFixed(re, re);
    const i2 = mulFixed(im, im);
    im = mulFixed(TWO * re, im) + c.im;
    re = r2 - i2 + c.re;
  }
  return -1;
}

/** Escape time with plain doubles throughout, as an ordinary program would do it; −1 if none within `steps`. */
export function escapeDouble(zx: number, zy: number, cx: number, cy: number, steps: number): number {
  let x = zx;
  let y = zy;
  for (let n = 0; n <= steps; n++) {
    const xx = x * x;
    const yy = y * y;
    if (xx + yy > ESCAPE2) return Math.max(0, n + 1 - Math.log2((0.5 * Math.log(xx + yy)) / Math.LN2));
    y = 2 * x * y + cy;
    x = xx - yy + cx;
  }
  return -1;
}

/** Whether c lies in the main cardioid or the period-2 disc, where no iteration is needed to know the orbit is bounded. */
export function inBigBulbs(x: number, y: number): boolean {
  const q = (x - 0.25) ** 2 + y * y;
  return q * (q + x - 0.25) < 0.25 * y * y || (x + 1) ** 2 + y * y < 0.0625;
}
