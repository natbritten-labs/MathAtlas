/**
 * Frequency-domain filtering and the convolution theorem.
 *
 * A filter here is a gain curve: a gain for each frequency between 0 Hz and
 * the Nyquist frequency. Filtering multiplies a signal's spectrum by that
 * curve, applying the same gain to each positive frequency and its negative
 * mirror so the output stays real.
 */

import { fftInPlace, isPowerOfTwo, mirrorIndex } from './fft';

/** A gain curve sampled at `points` frequencies, log-spaced from fMin to fMax. */
export interface GainCurve {
  fMin: number;
  fMax: number;
  gains: Float64Array;
}

export type FilterKind = 'flat' | 'lowpass' | 'highpass' | 'bandpass' | 'notch';

/** Position of frequency f on the curve's log axis, from 0 to 1. */
export function logPosition(f: number, fMin: number, fMax: number): number {
  return Math.log(Math.max(f, fMin) / fMin) / Math.log(fMax / fMin);
}

/** Frequency at log-axis position u ∈ [0, 1]. */
export function logFrequency(u: number, fMin: number, fMax: number): number {
  return fMin * Math.pow(fMax / fMin, u);
}

/** Smooth step from 0 to 1 as `octaves` (log₂ distance past the edge) goes through ±softness/2. */
function edge(octaves: number, softness: number): number {
  const s = Math.max(1e-6, softness);
  return 1 / (1 + Math.exp((-octaves * 8) / s));
}

/**
 * Preset gain curves with soft edges. `cutoff` is the cutoff (low/high-pass)
 * or centre (band-pass/notch) in Hz; `width` is the band width in octaves.
 */
export function presetGain(
  kind: FilterKind,
  cutoff: number,
  { fMin = 40, fMax = 8000, points = 160, width = 1, softness = 0.6 } = {},
): GainCurve {
  const gains = new Float64Array(points);
  for (let i = 0; i < points; i++) {
    const f = logFrequency(i / (points - 1), fMin, fMax);
    const oct = Math.log2(f / cutoff);
    let g = 1;
    switch (kind) {
      case 'lowpass':
        g = 1 - edge(oct, softness);
        break;
      case 'highpass':
        g = edge(oct, softness);
        break;
      case 'bandpass':
        g = edge(oct + width / 2, softness) * (1 - edge(oct - width / 2, softness));
        break;
      case 'notch':
        g = 1 - edge(oct + width / 2, softness * 0.5) * (1 - edge(oct - width / 2, softness * 0.5));
        break;
    }
    gains[i] = g;
  }
  return { fMin, fMax, gains };
}

/** The curve's gain at frequency f (linear interpolation on the log axis; flat beyond the ends). */
export function gainAt(curve: GainCurve, f: number): number {
  const { gains } = curve;
  const u = logPosition(Math.min(Math.max(f, curve.fMin), curve.fMax), curve.fMin, curve.fMax) * (gains.length - 1);
  const i = Math.min(gains.length - 2, Math.floor(u));
  const t = u - i;
  return gains[i] * (1 - t) + gains[i + 1] * t;
}

/** Gain for every FFT bin of an n-point transform at the given sample rate, mirrored for negative frequencies. */
export function binGains(curve: GainCurve, n: number, sampleRate: number): Float64Array {
  const out = new Float64Array(n);
  for (let k = 0; k <= n / 2; k++) {
    const g = gainAt(curve, (k * sampleRate) / n);
    out[k] = g;
    out[mirrorIndex(k, n)] = g;
  }
  return out;
}

/**
 * Multiply a spectrum by per-bin gains and transform back. `spectrumRe/Im`
 * are left untouched; the real output is returned.
 */
export function filterSpectrum(
  spectrumRe: Float64Array,
  spectrumIm: Float64Array,
  gains: ArrayLike<number>,
): Float64Array {
  const n = spectrumRe.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    re[k] = spectrumRe[k] * gains[k];
    im[k] = spectrumIm[k] * gains[k];
  }
  fftInPlace(re, im, true);
  return re;
}

/** Circular convolution (x ⊛ h)[n] = Σₘ x[m] h[(n − m) mod N], computed directly. */
export function circularConvolve(x: ArrayLike<number>, h: ArrayLike<number>): Float64Array {
  const n = x.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let m = 0; m < n; m++) s += x[m] * h[(((i - m) % n) + n) % n];
    out[i] = s;
  }
  return out;
}

/** The same circular convolution by the convolution theorem: IFFT(FFT(x) · FFT(h)). */
export function convolveBySpectra(x: ArrayLike<number>, h: ArrayLike<number>): Float64Array {
  const n = x.length;
  if (!isPowerOfTwo(n) || h.length !== n) throw new Error('signals must share a power-of-two length');
  const xr = Float64Array.from(x);
  const xi = new Float64Array(n);
  const hr = Float64Array.from(h);
  const hi = new Float64Array(n);
  fftInPlace(xr, xi);
  fftInPlace(hr, hi);
  for (let k = 0; k < n; k++) {
    const r = xr[k] * hr[k] - xi[k] * hi[k];
    xi[k] = xr[k] * hi[k] + xi[k] * hr[k];
    xr[k] = r;
  }
  fftInPlace(xr, xi, true);
  return xr;
}

export type KernelKind = 'box' | 'gaussian' | 'edge' | 'echo';

/**
 * A length-n kernel, centred on index 0 and wrapped (so negative offsets sit
 * at the end of the array), as circular convolution expects. Smoothing
 * kernels sum to 1.
 */
export function makeKernel(kind: KernelKind, n: number, width: number): Float64Array {
  const h = new Float64Array(n);
  const at = (offset: number) => ((offset % n) + n) % n;
  const w = Math.max(1, Math.round(width));
  switch (kind) {
    case 'box': {
      const half = Math.floor(w / 2);
      for (let d = -half; d < w - half; d++) h[at(d)] = 1 / w;
      break;
    }
    case 'gaussian': {
      const sigma = w / 2.5;
      let sum = 0;
      for (let d = -3 * w; d <= 3 * w; d++) {
        const v = Math.exp(-(d * d) / (2 * sigma * sigma));
        h[at(d)] += v;
        sum += v;
      }
      for (let i = 0; i < n; i++) h[i] /= sum;
      break;
    }
    case 'edge': {
      // difference of a narrow and a wider average: a crude derivative
      const half = Math.max(1, Math.floor(w / 2));
      for (let d = 1; d <= half; d++) {
        h[at(-d)] = 1 / half;
        h[at(d)] = -1 / half;
      }
      break;
    }
    case 'echo':
      h[0] = 1;
      h[at(w)] = 0.6;
      h[at(2 * w)] = 0.3;
      break;
  }
  return h;
}
