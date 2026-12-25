/**
 * Magnetic domains in a thin film whose magnetisation m points up or down through it. A model, in
 * scaled units: a soft-spin (Landau) free energy with exchange, the film's own stray field, an
 * applied field H and fixed random pinning:
 *   ∂m/∂t = (1 − T) m − m³ + ∇²m − s·G∗m + H + pin(x)
 * where in Fourier space G(k) = (1 − e^{−kd})/(kd) is the demagnetising factor of a film of thickness
 * d for a pattern of wavenumber k. T is the temperature over the Curie temperature without the
 * stray field.
 */

export interface Film {
  n: number;
  m: Float64Array;
  pin: Float64Array;
  /** Strength of the stray field, and thickness in units of the wall width. */
  stray: number;
  thickness: number;
  T: number;
}

const tables = new Map<number, { cos: Float64Array; sin: Float64Array; rev: Uint32Array }>();
function table(n: number) {
  let t = tables.get(n);
  if (!t) {
    const rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) for (let b = 0; b < bits; b++) if (i & (1 << b)) rev[i] |= 1 << (bits - 1 - b);
    t = { cos: Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n)), sin: Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n)), rev };
    tables.set(n, t);
  }
  return t;
}
/** In-place transform of the n values at start, start + stride, … (n a power of two). */
function fftLine(re: Float64Array, im: Float64Array, start: number, stride: number, n: number, sign: number) {
  const { cos, sin, rev } = table(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) {
      const a = start + i * stride;
      const b = start + j * stride;
      [re[a], re[b]] = [re[b], re[a]];
      [im[a], im[b]] = [im[b], im[a]];
    }
  }
  for (let len = 2; len <= n; len *= 2) {
    const half = len / 2;
    const step = n / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < half; k++) {
        const c = cos[k * step];
        const s = sign * sin[k * step];
        const a = start + (i + k) * stride;
        const b = a + half * stride;
        const xr = re[b] * c - im[b] * s;
        const xi = re[b] * s + im[b] * c;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
  }
}
function fft2(re: Float64Array, im: Float64Array, n: number, sign: number) {
  for (let j = 0; j < n; j++) fftLine(re, im, j * n, 1, n, sign);
  for (let i = 0; i < n; i++) fftLine(re, im, i, n, n, sign);
}

/** Demagnetising factor of a pattern of wavenumber k in a film of thickness d. */
export const demag = (k: number, d: number) => (k * d < 1e-6 ? 1 : (1 - Math.exp(-k * d)) / (k * d));

export function makeFilm(n: number, random: () => number, { stray = 0.9, thickness = 6, pinning = 0.12, T = 0 } = {}): Film {
  const raw = Float64Array.from({ length: n * n }, () => random() * 2 - 1);
  // Pinning a few cells across, like grains.
  const pin = new Float64Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += raw[((j + b + n) % n) * n + ((i + a + n) % n)];
      pin[j * n + i] = (pinning * s) / 3;
    }
  return { n, m: Float64Array.from({ length: n * n }, () => 0.1 * (random() - 0.5)), pin, stray, thickness, T };
}

const kernels = new Map<string, Float64Array>();
function kernel(n: number, stray: number, d: number): Float64Array {
  const key = `${n},${stray},${d}`;
  let g = kernels.get(key);
  if (!g) {
    g = new Float64Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const kx = (2 * Math.PI * (i <= n / 2 ? i : i - n)) / n;
        const ky = (2 * Math.PI * (j <= n / 2 ? j : j - n)) / n;
        const k = Math.hypot(kx, ky);
        g[j * n + i] = k * k + stray * demag(k, d);
      }
    if (kernels.size > 12) kernels.clear();
    kernels.set(key, g);
  }
  return g;
}

/** One step: the local part explicitly, exchange and stray field implicitly (exact in Fourier space). */
export function stepFilm(f: Film, H: number, dt = 0.25, noise = 0, random: () => number = Math.random): void {
  const { n, m, pin } = f;
  const N = n * n;
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const v = m[k];
    // The extra 2m on both sides keeps the step stable.
    re[k] = v + dt * ((1 - f.T + 2) * v - v * v * v + H + pin[k] + (noise ? noise * (random() - 0.5) : 0));
  }
  fft2(re, im, n, -1);
  const g = kernel(n, f.stray, f.thickness);
  for (let k = 0; k < N; k++) {
    const s = 1 / ((1 + dt * (2 + g[k])) * N);
    re[k] *= s;
    im[k] *= s;
  }
  fft2(re, im, n, 1);
  m.set(re);
}

export function meanM(f: Film): number {
  let s = 0;
  for (const v of f.m) s += v;
  return s / f.m.length;
}

/** Free energy per cell. */
export function filmEnergy(f: Film, H: number): number {
  const { n, m, pin } = f;
  const N = n * n;
  const re = Float64Array.from(m);
  const im = new Float64Array(N);
  let u = 0;
  for (let k = 0; k < N; k++) u += -((1 - f.T) * m[k] ** 2) / 2 + m[k] ** 4 / 4 - (H + pin[k]) * m[k];
  fft2(re, im, n, -1);
  const g = kernel(n, f.stray, f.thickness);
  for (let k = 0; k < N; k++) u += (g[k] * (re[k] ** 2 + im[k] ** 2)) / (2 * N);
  return u / N;
}
