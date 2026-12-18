/**
 * Fast Fourier transforms on Float64Arrays, for the spectral solvers in this module.
 *
 * Arrays hold real and imaginary parts separately. Lengths must be powers of two. The forward
 * transform is unnormalised, X_k = Σ x_j e^{−2πijk/n}; the inverse divides by n, so
 * inverse(forward(x)) = x.
 */

/** True when n is a positive power of two. */
export function isPowerOfTwo(n: number): boolean {
  return Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;
}

interface Plan {
  n: number;
  rev: Uint32Array;
  cos: Float64Array;
  sin: Float64Array;
}

const plans = new Map<number, Plan>();

function plan(n: number): Plan {
  let p = plans.get(n);
  if (p) return p;
  if (!isPowerOfTwo(n)) throw new Error(`FFT length must be a power of two, got ${n}`);
  const bits = Math.round(Math.log2(n));
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
    rev[i] = r;
  }
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) {
    cos[k] = Math.cos((2 * Math.PI * k) / n);
    sin[k] = Math.sin((2 * Math.PI * k) / n);
  }
  p = { n, rev, cos, sin };
  plans.set(n, p);
  return p;
}

/**
 * In-place transform of n complex values stored at re[offset + j·stride], im[offset + j·stride].
 * `inverse` flips the sign of the exponent but does not normalise.
 */
function transform(re: Float64Array, im: Float64Array, n: number, offset: number, stride: number, inverse: boolean): void {
  if (n === 1) return;
  const { rev, cos, sin } = plan(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) {
      const a = offset + i * stride;
      const b = offset + j * stride;
      let t = re[a];
      re[a] = re[b];
      re[b] = t;
      t = im[a];
      im[a] = im[b];
      im[b] = t;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const step = n / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = cos[k * step];
        const wi = sign * sin[k * step];
        const a = offset + (start + k) * stride;
        const b = offset + (start + k + half) * stride;
        const xr = re[b] * wr - im[b] * wi;
        const xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
    }
  }
}

/** Forward FFT of a complex signal, in place. */
export function fft(re: Float64Array, im: Float64Array): void {
  transform(re, im, re.length, 0, 1, false);
}

/** Inverse FFT of a complex signal, in place, normalised so that ifft(fft(x)) = x. */
export function ifft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  transform(re, im, n, 0, 1, true);
  for (let i = 0; i < n; i++) {
    re[i] /= n;
    im[i] /= n;
  }
}

/** Forward 2D FFT of an n × n complex grid stored row by row (index y·n + x), in place. */
export function fft2(re: Float64Array, im: Float64Array, n: number): void {
  for (let y = 0; y < n; y++) transform(re, im, n, y * n, 1, false);
  for (let x = 0; x < n; x++) transform(re, im, n, x, n, false);
}

/** Inverse 2D FFT of an n × n grid, in place and normalised. */
export function ifft2(re: Float64Array, im: Float64Array, n: number): void {
  for (let y = 0; y < n; y++) transform(re, im, n, y * n, 1, true);
  for (let x = 0; x < n; x++) transform(re, im, n, x, n, true);
  const s = 1 / (n * n);
  for (let i = 0; i < re.length; i++) {
    re[i] *= s;
    im[i] *= s;
  }
}

/** The signed integer wavenumber of FFT index j on a grid of n points: 0, 1, …, n/2 − 1, −n/2, …, −1. */
export function wavenumber(j: number, n: number): number {
  return j < n / 2 ? j : j - n;
}
