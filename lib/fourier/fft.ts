/**
 * The one FFT the atlas uses for real work: an iterative radix-2
 * Cooley–Tukey transform on typed arrays, in place, with cached twiddle
 * factors and bit-reversal tables. 1D and 2D, forward and inverse.
 *
 * Conventions: forward X[k] = Σ x[n] e^(−2πikn/N); the inverse carries the
 * 1/N (1/(W·H) in 2D), so ifft(fft(x)) = x. Lengths must be powers of two.
 *
 * The step-by-step and recursive FFTs in lib/algorithms/fft are teaching
 * tools for the butterfly diagram; anything that just needs the numbers
 * should call this module.
 */

import type { Complex } from './types';

interface Plan {
  rev: Uint32Array;
  cos: Float64Array;
  sin: Float64Array;
}

const plans = new Map<number, Plan>();

export function isPowerOfTwo(n: number): boolean {
  return Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;
}

export function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

function plan(n: number): Plan {
  let p = plans.get(n);
  if (p) return p;
  if (!isPowerOfTwo(n)) throw new Error(`FFT length must be a power of two (got ${n})`);
  const bits = Math.round(Math.log2(n));
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0, v = i; b < bits; b++, v >>= 1) r = (r << 1) | (v & 1);
    rev[i] = r;
  }
  const half = n >> 1;
  const cos = new Float64Array(half);
  const sin = new Float64Array(half);
  for (let k = 0; k < half; k++) {
    cos[k] = Math.cos((2 * Math.PI * k) / n);
    sin[k] = Math.sin((2 * Math.PI * k) / n);
  }
  p = { rev, cos, sin };
  plans.set(n, p);
  return p;
}

/** Transform (re, im) in place. */
export function fftInPlace(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (im.length !== n) throw new Error('re and im must have the same length');
  if (n <= 1) return;
  const { rev, cos, sin } = plan(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = n / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = cos[k * step];
        const wi = sign * sin[k * step];
        const a = start + k;
        const b = a + half;
        const tr = re[b] * wr - im[b] * wi;
        const ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

export interface Spectrum {
  re: Float64Array;
  im: Float64Array;
}

/** Forward FFT of a real or complex signal, returning new arrays. */
export function fft(re: ArrayLike<number>, im?: ArrayLike<number>): Spectrum {
  const outRe = Float64Array.from(re);
  const outIm = im ? Float64Array.from(im) : new Float64Array(outRe.length);
  fftInPlace(outRe, outIm, false);
  return { re: outRe, im: outIm };
}

/** Inverse FFT (with the 1/N), returning new arrays. */
export function ifft(re: ArrayLike<number>, im: ArrayLike<number>): Spectrum {
  const outRe = Float64Array.from(re);
  const outIm = Float64Array.from(im);
  fftInPlace(outRe, outIm, true);
  return { re: outRe, im: outIm };
}

/** FFT of an array of {re, im} objects, for callers that use that shape. */
export function fftComplex(x: readonly Complex[], inverse = false): Complex[] {
  const re = Float64Array.from(x, (z) => z.re);
  const im = Float64Array.from(x, (z) => z.im);
  fftInPlace(re, im, inverse);
  return Array.from(re, (r, i) => ({ re: r, im: im[i] }));
}

/**
 * 2D FFT in place on a row-major width × height grid: every row, then every
 * column. Both sides must be powers of two.
 */
export function fft2dInPlace(
  re: Float64Array,
  im: Float64Array,
  width: number,
  height: number,
  inverse = false,
): void {
  if (re.length !== width * height || im.length !== width * height) {
    throw new Error('grid size does not match width × height');
  }
  const rowRe = new Float64Array(width);
  const rowIm = new Float64Array(width);
  for (let y = 0; y < height; y++) {
    const o = y * width;
    for (let x = 0; x < width; x++) {
      rowRe[x] = re[o + x];
      rowIm[x] = im[o + x];
    }
    fftInPlace(rowRe, rowIm, inverse);
    for (let x = 0; x < width; x++) {
      re[o + x] = rowRe[x];
      im[o + x] = rowIm[x];
    }
  }
  const colRe = new Float64Array(height);
  const colIm = new Float64Array(height);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      colRe[y] = re[y * width + x];
      colIm[y] = im[y * width + x];
    }
    fftInPlace(colRe, colIm, inverse);
    for (let y = 0; y < height; y++) {
      re[y * width + x] = colRe[y];
      im[y * width + x] = colIm[y];
    }
  }
}

/** Forward 2D FFT of a real image, returning new arrays. */
export function fft2d(pixels: ArrayLike<number>, width: number, height: number): Spectrum {
  const re = Float64Array.from(pixels);
  const im = new Float64Array(re.length);
  fft2dInPlace(re, im, width, height, false);
  return { re, im };
}

/** Signed frequency of bin k in an n-point transform: 0, 1, …, n/2 − 1, −n/2, …, −1. */
export function signedFrequency(k: number, n: number): number {
  return k < n / 2 ? k : k - n;
}

/**
 * Bin index of the mirror frequency −k. A real signal has X[−k] = conj(X[k]),
 * so filters and masks must treat k and its mirror alike.
 */
export function mirrorIndex(k: number, n: number): number {
  return (n - k) % n;
}
