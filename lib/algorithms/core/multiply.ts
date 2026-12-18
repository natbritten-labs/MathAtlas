/**
 * Multiplying big numbers three ways, each counting its work: the schoolbook method (every digit
 * times every digit), Karatsuba's (three half-size products instead of four), and the FFT (evaluate
 * at roots of unity, multiply pointwise, interpolate back). Numbers are little-endian arrays of
 * decimal digits; every product is checked against BigInt in the tests. Also a radix-2 FFT that
 * keeps the values after each stage, for the butterfly diagram.
 */
import { fft, ifft, nextPowerOfTwo } from '@/lib/fourier/fft';

/** Digits of a decimal string, least significant first. Throws on anything but digits. */
export function toDigits(s: string): number[] {
  const t = s.replace(/^0+(?=\d)/, '');
  if (!/^\d+$/.test(t)) throw new Error('digits only');
  return Array.from(t, Number).reverse();
}

export function fromDigits(d: readonly number[]): string {
  let k = d.length - 1;
  while (k > 0 && d[k] === 0) k--;
  return d
    .slice(0, k + 1)
    .reverse()
    .join('');
}

/** Propagate carries so every entry is a digit 0–9. Entries may start out large or negative-free. */
function carry(c: number[]): number[] {
  const out: number[] = [];
  let k = 0;
  for (let i = 0; i < c.length || k > 0; i++) {
    const v = (i < c.length ? c[i] : 0) + k;
    out.push(v % 10);
    k = Math.floor(v / 10);
  }
  return out.length ? out : [0];
}

export interface Product {
  digits: number[];
  /** Single-digit multiplications performed. */
  multiplications: number;
}

/** Long multiplication: every digit of a times every digit of b. */
export function schoolbook(a: readonly number[], b: readonly number[]): Product {
  const c = new Array<number>(a.length + b.length).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) c[i + j] += a[i] * b[j];
  return { digits: carry(c), multiplications: a.length * b.length };
}

/**
 * Karatsuba (1960): split each number as x = x₁·10ᵐ + x₀; then x·y needs only x₁y₁, x₀y₀ and
 * (x₁ + x₀)(y₁ + y₀), three products of half the size. Below `cutoff` digits it uses schoolbook.
 */
export function karatsuba(a: readonly number[], b: readonly number[], cutoff = 1): Product {
  let mults = 0;
  // Coefficient lists (not carried), so sums of halves can be multiplied without carrying.
  const rec = (x: number[], y: number[]): number[] => {
    const n = Math.max(x.length, y.length);
    if (n <= Math.max(1, cutoff) || x.length === 0 || y.length === 0) {
      const c = new Array<number>(Math.max(1, x.length + y.length - 1)).fill(0);
      for (let i = 0; i < x.length; i++) for (let j = 0; j < y.length; j++) c[i + j] += x[i] * y[j];
      mults += x.length * y.length;
      return c;
    }
    const m = Math.ceil(n / 2);
    const x0 = x.slice(0, m);
    const x1 = x.slice(m);
    const y0 = y.slice(0, m);
    const y1 = y.slice(m);
    const z0 = rec(x0, y0);
    const z2 = rec(x1, y1);
    const sx = addCoeffs(x0, x1);
    const sy = addCoeffs(y0, y1);
    const z1 = rec(sx, sy);
    const mid = subCoeffs(subCoeffs(z1, z0), z2);
    const out = new Array<number>(2 * n + 1).fill(0);
    z0.forEach((v, i) => (out[i] += v));
    mid.forEach((v, i) => (out[i + m] += v));
    z2.forEach((v, i) => (out[i + 2 * m] += v));
    return out;
  };
  const digits = carry(rec(a.slice(), b.slice()));
  return { digits, multiplications: mults };
}

function addCoeffs(x: readonly number[], y: readonly number[]): number[] {
  return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (x[i] ?? 0) + (y[i] ?? 0));
}

function subCoeffs(x: readonly number[], y: readonly number[]): number[] {
  return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (x[i] ?? 0) - (y[i] ?? 0));
}

export interface FftProduct extends Product {
  /** Transform length used (a power of two at least |a| + |b| − 1). */
  size: number;
  /** Butterflies in the three transforms: 3 × (size/2) × log₂ size. */
  butterflies: number;
  /** Largest distance of a coefficient from the nearest integer before rounding. */
  roundingError: number;
}

/**
 * Multiply by convolution with the FFT: transform both digit lists, multiply pointwise, transform
 * back and round. With decimal digits the rounding stays well below ½ for numbers of many
 * thousands of digits; `roundingError` reports how close it came.
 */
export function fftMultiply(a: readonly number[], b: readonly number[]): FftProduct {
  const size = nextPowerOfTwo(Math.max(1, a.length + b.length - 1));
  const pa = new Float64Array(size);
  const pb = new Float64Array(size);
  a.forEach((v, i) => (pa[i] = v));
  b.forEach((v, i) => (pb[i] = v));
  const A = fft(pa);
  const B = fft(pb);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let k = 0; k < size; k++) {
    re[k] = A.re[k] * B.re[k] - A.im[k] * B.im[k];
    im[k] = A.re[k] * B.im[k] + A.im[k] * B.re[k];
  }
  const C = ifft(re, im);
  let roundingError = 0;
  const coeffs = Array.from(C.re.slice(0, a.length + b.length - 1), (v) => {
    const r = Math.round(v);
    roundingError = Math.max(roundingError, Math.abs(v - r));
    return Math.max(0, r);
  });
  const log = Math.round(Math.log2(size));
  return { digits: carry(coeffs), multiplications: size, size, butterflies: 3 * (size / 2) * log, roundingError };
}

/** Value of a polynomial (coefficients lowest first) at the complex point (re, im), by Horner's rule. */
export function evaluateAt(coeffs: readonly number[], re: number, im: number): [number, number] {
  let r = 0;
  let i = 0;
  for (let k = coeffs.length - 1; k >= 0; k--) [r, i] = [r * re - i * im + coeffs[k], r * im + i * re];
  return [r, i];
}

export interface ButterflyStage {
  /** Values after this stage (stage 0 is the bit-reversed input). */
  re: number[];
  im: number[];
  /** The butterflies of this stage: [top, bottom, twiddle exponent k of ω_size^k]. */
  pairs: [number, number, number][];
  /** Size of the sub-transforms merged in this stage. */
  span: number;
}

/** Bit reversal of i in `bits` bits. */
export function reverseBits(i: number, bits: number): number {
  let r = 0;
  for (let b = 0; b < bits; b++, i >>= 1) r = (r << 1) | (i & 1);
  return r;
}

/**
 * Radix-2 decimation-in-time FFT that keeps every stage, forward convention X[k] = Σ x[j]ω^(−jk)
 * with ω = e^(2πi/n), matching lib/fourier/fft. n must be a power of two up to 64.
 */
export function fftStages(input: readonly number[]): ButterflyStage[] {
  const n = input.length;
  if (n < 1 || n > 64 || (n & (n - 1)) !== 0) throw new Error('length must be a power of two up to 64');
  const bits = Math.round(Math.log2(n));
  const re = Array.from({ length: n }, (_, i) => input[reverseBits(i, bits)]);
  const im = new Array<number>(n).fill(0);
  const stages: ButterflyStage[] = [{ re: re.slice(), im: im.slice(), pairs: [], span: 1 }];
  for (let span = 2; span <= n; span *= 2) {
    const half = span / 2;
    const pairs: [number, number, number][] = [];
    for (let start = 0; start < n; start += span) {
      for (let k = 0; k < half; k++) {
        const top = start + k;
        const bot = top + half;
        const ang = (-2 * Math.PI * k) / span;
        const wr = Math.cos(ang);
        const wi = Math.sin(ang);
        const tr = wr * re[bot] - wi * im[bot];
        const ti = wr * im[bot] + wi * re[bot];
        re[bot] = re[top] - tr;
        im[bot] = im[top] - ti;
        re[top] += tr;
        im[top] += ti;
        pairs.push([top, bot, (k * n) / span]);
      }
    }
    stages.push({ re: re.slice(), im: im.slice(), pairs, span });
  }
  return stages;
}

/** Random decimal string with exactly `digits` digits (no leading zero). */
export function randomDigits(digits: number, rng: () => number): string {
  let s = String(1 + Math.floor(rng() * 9));
  for (let i = 1; i < digits; i++) s += String(Math.floor(rng() * 10));
  return s;
}
