/**
 * What the opening of the module flies over: ζ on a strip either side of the critical line, one row
 * at a time, and the pattern that the waves of the zeros make together.
 */
import { chi, extendZeroSearch } from './zeta';

/** Rows and columns to a unit, and how far the strip reaches either side of the line */
export const PER_UNIT = 16;
export const REACH = 5;
const HALF = REACH * PER_UNIT;
export const COLUMNS = 2 * HALF + 1;
const TWO_PI = 2 * Math.PI;

/** B₂ₖ/(2k)!, for the ends of the Euler–Maclaurin sum */
const ENDS = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160];

/**
 * ζ(½ + a + it) for a from −REACH to REACH, each value multiplied by (t/2π)^(a/2), which keeps both
 * sides the same size. Written into `out` as re, im pairs from `offset` on, `stride` numbers apart.
 */
export function zetaRow(t: number, out: Float32Array, offset = 0, stride = 2): void {
  const N = Math.ceil(t / 2) + 14;
  const re = new Float64Array(HALF + 1);
  const im = new Float64Array(HALF + 1);
  for (let n = 1; n < N; n++) {
    const ln = Math.log(n);
    let size = 1 / Math.sqrt(n);
    const shrink = Math.exp(-ln / PER_UNIT);
    const c = Math.cos(t * ln);
    const s = -Math.sin(t * ln);
    for (let k = 0; k <= HALF; k++) {
      re[k] += size * c;
      im[k] += size * s;
      size *= shrink;
    }
  }
  const grow = Math.log(t / TWO_PI) / 2;
  const lnN = Math.log(N);
  for (let k = 0; k <= HALF; k++) {
    const a = k / PER_UNIT;
    const sigma = 0.5 + a;
    const size = Math.exp(-sigma * lnN);
    const pr = size * Math.cos(t * lnN);
    const pi = -size * Math.sin(t * lnN);
    // N^(1−s)/(s − 1) + N^(−s)/2
    const d = (sigma - 1) ** 2 + t * t;
    re[k] += (N * (pr * (sigma - 1) + pi * t)) / d + pr / 2;
    im[k] += (N * (pi * (sigma - 1) - pr * t)) / d + pi / 2;
    // B₂ⱼ/(2j)! · s(s + 1)…(s + 2j − 2) · N^(−s − 2j + 1)
    let qr = (sigma * pr - t * pi) / N;
    let qi = (sigma * pi + t * pr) / N;
    for (let j = 0; j < ENDS.length; j++) {
      re[k] += ENDS[j] * qr;
      im[k] += ENDS[j] * qi;
      for (let m = 2 * j + 1; m <= 2 * j + 2; m++) [qr, qi] = [((sigma + m) * qr - t * qi) / N, ((sigma + m) * qi + t * qr) / N];
    }
    const right = Math.exp(a * grow);
    out[offset + (HALF + k) * stride] = re[k] * right;
    out[offset + (HALF + k) * stride + 1] = im[k] * right;
    if (k === 0) continue;
    // The other side of the line: ζ(½ − a + it) = χ(½ − a + it) times the conjugate of ζ(½ + a + it)
    const x = chi({ re: 0.5 - a, im: t });
    const left = Math.exp(-a * grow);
    out[offset + (HALF - k) * stride] = (x.re * re[k] + x.im * im[k]) * left;
    out[offset + (HALF - k) * stride + 1] = (x.im * re[k] - x.re * im[k]) * left;
  }
}

/** Heights of the zeros on the critical line, at least as far as `height`, searching a little at a time */
export function zerosPast(height: number): number[] {
  let search = extendZeroSearch(0.01);
  while (search.reached < height) search = extendZeroSearch(6);
  return search.zeros;
}

/**
 * −Σ 2cos(γ ln x) over the zeros up to `height`, faded out towards it, for ln x = from … to. By Landau's
 * formula this rises like Λ(x)/√x at the primes and their powers, and stays near nothing elsewhere. It is
 * divided so that a peak has height Λ(n)/√n.
 */
export function primeLights(zeros: readonly number[], height: number, from: number, to: number, out: Float32Array): void {
  out.fill(0);
  const step = (to - from) / (out.length - 1);
  let weight = 0;
  for (const g of zeros) {
    if (g >= height) break;
    const w = (1 - (g / height) ** 2) ** 2;
    // cos(g·u) at evenly spaced u, by turning a little each time
    let c = Math.cos(g * from);
    let s = Math.sin(g * from);
    const [dc, ds] = [Math.cos(g * step), Math.sin(g * step)];
    for (let i = 0; i < out.length; i++) {
      out[i] -= 2 * w * c;
      [c, s] = [c * dc - s * ds, s * dc + c * ds];
    }
    weight = height;
  }
  // The fade (1 − v²)² has area 8/15, and Landau's sum up to T is T/2π · Λ(n)/√n, counted twice by 2cos
  if (weight) for (let i = 0; i < out.length; i++) out[i] *= (TWO_PI * 15) / (8 * 2 * height);
}
