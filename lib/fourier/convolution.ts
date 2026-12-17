/**
 * Convolution, directly and by the convolution theorem.
 *
 * (f ∗ g)(t) = ∫ f(τ) g(t − τ) dτ: flip g, slide it to t, multiply by f and add up. The Fourier
 * transform turns this into a product: the transform of f ∗ g is F·G. For sequences, linear
 * convolution of lengths m and n has length m + n − 1, and padding both to a power of two at
 * least that long lets the FFT compute it in O(N log N). Multiplying polynomials is convolving
 * their coefficients, and multiplying integers is the same followed by carrying.
 */

import { fftInPlace, nextPowerOfTwo } from './fft';

/* ---------- Continuous convolution, sampled ---------- */

export type ShapeKind = 'box' | 'triangle' | 'gaussian' | 'decay' | 'spikes';

/** Test shapes on roughly [−1.5, 1.5]. */
export function shape(kind: ShapeKind): (t: number) => number {
  switch (kind) {
    case 'box':
      return (t) => (Math.abs(t) <= 0.5 ? 1 : 0);
    case 'triangle':
      return (t) => Math.max(0, 1 - Math.abs(t));
    case 'gaussian':
      return (t) => Math.exp(-(t * t) / (2 * 0.25 * 0.25));
    case 'decay':
      return (t) => (t >= 0 && t <= 3 ? Math.exp(-2.5 * t) : 0);
    case 'spikes':
      // Two narrow bumps, each of area about 0.15: smoothed impulses.
      return (t) => Math.exp(-((t + 0.6) ** 2) / 0.002) + 0.6 * Math.exp(-((t - 0.5) ** 2) / 0.002);
  }
}

/**
 * The sliding picture at one shift t: the flipped, shifted g(t − τ), the product f(τ)·g(t − τ)
 * on the grid τ, and its integral (trapezoid rule), which is (f ∗ g)(t).
 */
export function slideAt(f: (t: number) => number, g: (t: number) => number, t: number, taus: ArrayLike<number>) {
  const n = taus.length;
  const flipped = new Float64Array(n);
  const product = new Float64Array(n);
  let integral = 0;
  for (let i = 0; i < n; i++) {
    flipped[i] = g(t - taus[i]);
    product[i] = f(taus[i]) * flipped[i];
    if (i > 0) integral += ((product[i] + product[i - 1]) / 2) * (taus[i] - taus[i - 1]);
  }
  return { flipped, product, integral };
}

/** Closed forms for a few pairs, used to check the numerical convolution. */
export function closedFormConvolution(a: ShapeKind, b: ShapeKind): ((t: number) => number) | null {
  if (a === 'box' && b === 'box') return (t) => Math.max(0, 1 - Math.abs(t)); // unit boxes give a triangle
  if (a === 'gaussian' && b === 'gaussian') {
    // Two Gaussians of σ = 0.25: σ adds in quadrature, area multiplies.
    const s = 0.25;
    const area = s * Math.sqrt(2 * Math.PI);
    const S = s * Math.SQRT2;
    return (t) => ((area * area) / (S * Math.sqrt(2 * Math.PI))) * Math.exp(-(t * t) / (2 * S * S));
  }
  return null;
}

/* ---------- Discrete convolution ---------- */

/** Linear convolution by the definition: c[k] = Σ a[i]·b[k − i]. O(mn). */
export function convolveDirect(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  if (a.length === 0 || b.length === 0) return new Float64Array(0);
  const out = new Float64Array(a.length + b.length - 1);
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    if (ai === 0) continue;
    for (let j = 0; j < b.length; j++) out[i + j] += ai * b[j];
  }
  return out;
}

/** Linear convolution by the convolution theorem: pad, FFT both, multiply, inverse FFT. */
export function convolveFFT(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  if (a.length === 0 || b.length === 0) return new Float64Array(0);
  const len = a.length + b.length - 1;
  const n = nextPowerOfTwo(len);
  const ar = new Float64Array(n);
  const ai = new Float64Array(n);
  const br = new Float64Array(n);
  const bi = new Float64Array(n);
  ar.set(Array.from(a));
  br.set(Array.from(b));
  fftInPlace(ar, ai);
  fftInPlace(br, bi);
  for (let k = 0; k < n; k++) {
    const r = ar[k] * br[k] - ai[k] * bi[k];
    ai[k] = ar[k] * bi[k] + ai[k] * br[k];
    ar[k] = r;
  }
  fftInPlace(ar, ai, true);
  return ar.slice(0, len);
}

/** Circular convolution of two equal-length sequences, by the definition. */
export function convolveCircular(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const n = a.length;
  const out = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += a[i] * b[(((k - i) % n) + n) % n];
    out[k] = s;
  }
  return out;
}

/** Magnitude of the DFT of a real sequence padded to n points (n a power of two). */
export function magnitudeOf(x: ArrayLike<number>, n: number): Float64Array {
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < Math.min(n, x.length); i++) re[i] = x[i];
  fftInPlace(re, im);
  return Float64Array.from({ length: n }, (_, k) => Math.hypot(re[k], im[k]));
}

/** Largest |a[i] − b[i]|. */
export function maxDifference(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let worst = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
  return worst;
}

/* ---------- Kernels for blurring and echo ---------- */

export type KernelKind = 'box' | 'gaussian' | 'echo' | 'edge';

/**
 * A kernel as taps h[0 … L−1] and the index of its centre. Smoothing kernels sum to 1; the echo
 * is the original plus two fainter delayed copies; the edge detector is a centred difference.
 */
export function kernel(kind: KernelKind, size: number): { taps: Float64Array; centre: number } {
  const w = Math.max(1, Math.round(size));
  switch (kind) {
    case 'box': {
      const taps = new Float64Array(w).fill(1 / w);
      return { taps, centre: Math.floor((w - 1) / 2) };
    }
    case 'gaussian': {
      const sigma = Math.max(0.5, w / 3);
      const half = Math.ceil(3 * sigma);
      const taps = new Float64Array(2 * half + 1);
      let sum = 0;
      for (let i = -half; i <= half; i++) sum += taps[i + half] = Math.exp(-(i * i) / (2 * sigma * sigma));
      for (let i = 0; i < taps.length; i++) taps[i] /= sum;
      return { taps, centre: half };
    }
    case 'echo': {
      const taps = new Float64Array(2 * w + 1);
      taps[0] = 1;
      taps[w] = 0.55;
      taps[2 * w] = 0.3;
      return { taps, centre: 0 };
    }
    case 'edge': {
      const taps = new Float64Array(2 * w + 1);
      taps[0] = 1 / (2 * w);
      taps[2 * w] = -1 / (2 * w);
      // Convolution flips the kernel: this gives (x[n + w] − x[n − w]) / 2w at the centre.
      return { taps, centre: w };
    }
  }
}

/** Convolve with a centred kernel and trim back to the input's length (zero outside). */
export function applyKernel(x: ArrayLike<number>, k: { taps: Float64Array; centre: number }, useFFT = true): Float64Array {
  // The direct sum skips zero taps, so an echo kernel (three non-zero taps) costs almost nothing.
  const full = useFFT ? convolveFFT(x, k.taps) : convolveDirect(k.taps, x);
  return full.slice(k.centre, k.centre + x.length);
}

/* ---------- Polynomials and big integers ---------- */

/** Parse "1, −2, 3.5" into numbers; null if anything is not a finite number. */
export function parseCoefficients(text: string, maxTerms = 64): number[] | null {
  const parts = text
    .replace(/−/g, '-')
    .split(/[,\s]+/)
    .filter((p) => p.length > 0);
  if (parts.length === 0 || parts.length > maxTerms) return null;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(p)) return null;
    const v = Number(p);
    if (!Number.isFinite(v) || Math.abs(v) > 1e6) return null;
    out.push(v);
  }
  return out;
}

/**
 * Product of polynomials given lowest power first, by FFT. With integer coefficients the product
 * is an integer polynomial, so each output is rounded; if any output is too far from a whole
 * number for that to be safe (large coefficients), the exact direct sum is used instead. With
 * fractional coefficients, outputs within 10⁻⁹ of a whole number are tidied to it.
 */
export function multiplyPolynomials(p: readonly number[], q: readonly number[]): number[] {
  const conv = convolveFFT(p, q);
  if (p.every(Number.isInteger) && q.every(Number.isInteger)) {
    let worst = 0;
    for (const v of conv) worst = Math.max(worst, Math.abs(v - Math.round(v)));
    return worst < 0.25 ? Array.from(conv, Math.round) : Array.from(convolveDirect(p, q));
  }
  return Array.from(conv, (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v));
}

/** A non-negative integer typed by the reader, as decimal digits lowest first; null if malformed or too long. */
export function parseDigits(text: string, maxDigits: number): number[] | null {
  const t = text.replace(/[\s,_]/g, '');
  if (!/^\d+$/.test(t) || t.length > maxDigits) return null;
  const s = t.replace(/^0+(?=\d)/, '');
  return Array.from(s, (ch) => ch.charCodeAt(0) - 48).reverse();
}

export interface DigitProduct {
  /** The digit convolution before carrying, lowest place first (rounded to integers). */
  raw: number[];
  /** The product as a decimal string. */
  product: string;
  /** Largest distance of an FFT output from the nearest integer: the rounding margin. */
  roundingError: number;
  /** FFT length used. */
  fftSize: number;
}

/**
 * Multiply two integers (digit arrays, lowest first) by convolving their digits with the FFT,
 * rounding to integers, then carrying. Exact as long as every FFT output lies within 0.5 of the
 * true (integer) convolution. For digit lists a, b the standard bound for a radix-2 floating-point
 * FFT of length N = 2ⁿ (Brent, Percival and Zimmermann) is about ‖a‖₂‖b‖₂·(3n + (3n + 1)√5 + 3n)·2⁻⁵³;
 * for two 2,000-digit numbers of all nines (‖a‖₂‖b‖₂ = 81·2000, N = 4096) that is about 3·10⁻⁹,
 * and the measured error is about 6·10⁻¹¹. As a guard, if any output is ever further than 0.25
 * from a whole number the convolution is redone exactly by the direct sum (integers below 2⁵³).
 */
export function multiplyDigits(a: readonly number[], b: readonly number[]): DigitProduct {
  const conv = convolveFFT(a, b);
  let roundingError = 0;
  for (const v of conv) roundingError = Math.max(roundingError, Math.abs(v - Math.round(v)));
  const raw = roundingError < 0.25 ? Array.from(conv, Math.round) : Array.from(convolveDirect(a, b));
  const digits: number[] = [];
  let carry = 0;
  for (let i = 0; i < raw.length || carry > 0; i++) {
    const v = (i < raw.length ? raw[i] : 0) + carry;
    digits.push(v % 10);
    carry = Math.floor(v / 10);
  }
  while (digits.length > 1 && digits[digits.length - 1] === 0) digits.pop();
  return { raw, product: digits.reverse().join('') || '0', roundingError, fftSize: nextPowerOfTwo(Math.max(1, a.length + b.length - 1)) };
}

/** Schoolbook digit multiplications against FFT work (about 3 transforms of N·log₂N each). */
export function multiplicationCosts(m: number, n: number): { schoolbook: number; fft: number } {
  const N = nextPowerOfTwo(Math.max(1, m + n - 1));
  return { schoolbook: m * n, fft: Math.round(3 * N * Math.max(1, Math.log2(N)) + N) };
}
