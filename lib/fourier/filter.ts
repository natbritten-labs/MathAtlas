/**
 * Filters: what they keep, what they remove, and what they cost.
 *
 * Two ways to filter are compared. The "ideal" filter multiplies a block's spectrum by a gain
 * of exactly 1 in the pass band and 0 outside (a brick wall). Its impulse response is a sinc
 * that never ends, so on a jump it rings, the Gibbs phenomenon again. A practical FIR filter
 * truncates that sinc to a finite number of taps and tapers it with a smooth window; the
 * ringing and the leakage into the stop band shrink, and the price is a wider transition band.
 */

import { fftInPlace, mirrorIndex, nextPowerOfTwo } from './fft';
import { convolveFFT } from './convolution';
import { sinc } from './sampling';

export type FilterKind = 'lowpass' | 'highpass' | 'bandpass';
export type FirWindow = 'rectangular' | 'hann' | 'hamming' | 'blackman';

export interface Band {
  kind: FilterKind;
  /** Cutoff for low- and high-pass; band edges [low, high] for band-pass (hertz). */
  low: number;
  high: number;
}

/** The ideal (brick-wall) gain at frequency f ≥ 0. */
export function idealGain(band: Band, f: number): number {
  const a = Math.abs(f);
  switch (band.kind) {
    case 'lowpass':
      return a <= band.low ? 1 : 0;
    case 'highpass':
      return a >= band.low ? 1 : 0;
    case 'bandpass':
      return a >= band.low && a <= band.high ? 1 : 0;
  }
}

/** Window values for an FIR filter of `taps` taps. */
export function firWindow(kind: FirWindow, taps: number): Float64Array {
  const n = Math.max(1, Math.floor(taps));
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0.5 : i / (n - 1);
    const c1 = Math.cos(2 * Math.PI * x);
    const c2 = Math.cos(4 * Math.PI * x);
    w[i] = kind === 'rectangular' ? 1 : kind === 'hann' ? 0.5 - 0.5 * c1 : kind === 'hamming' ? 0.54 - 0.46 * c1 : 0.42 - 0.5 * c1 + 0.08 * c2;
  }
  return w;
}

/** Windowed-sinc low-pass taps with cutoff fc (hertz), centred, odd length, unit gain at 0 Hz. */
function lowpassTaps(fc: number, taps: number, rate: number, window: FirWindow): Float64Array {
  const n = Math.max(1, Math.floor(taps) | 1);
  const m = (n - 1) / 2;
  const w = firWindow(window, n);
  const r = Math.min(1, Math.max(0, (2 * fc) / rate));
  const h = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    h[i] = r * sinc(r * (i - m)) * w[i];
    sum += h[i];
  }
  if (r > 0 && sum !== 0) for (let i = 0; i < n; i++) h[i] /= sum;
  if (r === 0) h.fill(0);
  return h;
}

/**
 * A linear-phase FIR filter by the window method: the ideal impulse response (a sinc, or a
 * difference of sincs), cut to `taps` taps (made odd) and tapered by the window. High-pass is
 * the unit impulse minus a low-pass; band-pass is the difference of two low-passes.
 */
export function designFir(band: Band, taps: number, rate: number, window: FirWindow): Float64Array {
  const n = Math.max(1, Math.floor(taps) | 1);
  const m = (n - 1) / 2;
  if (band.kind === 'lowpass') return lowpassTaps(band.low, n, rate, window);
  if (band.kind === 'highpass') {
    const h = lowpassTaps(band.low, n, rate, window);
    for (let i = 0; i < n; i++) h[i] = (i === m ? 1 : 0) - h[i];
    return h;
  }
  const hi = lowpassTaps(Math.max(band.low, band.high), n, rate, window);
  const lo = lowpassTaps(Math.min(band.low, band.high), n, rate, window);
  return hi.map((v, i) => v - lo[i]);
}

/** |H(f)| of FIR taps at each frequency (hertz). */
export function frequencyResponse(h: ArrayLike<number>, freqs: ArrayLike<number>, rate: number): Float64Array {
  const out = new Float64Array(freqs.length);
  for (let j = 0; j < freqs.length; j++) {
    const w = (2 * Math.PI * freqs[j]) / rate;
    let re = 0;
    let im = 0;
    for (let i = 0; i < h.length; i++) {
      re += h[i] * Math.cos(w * i);
      im -= h[i] * Math.sin(w * i);
    }
    out[j] = Math.hypot(re, im);
  }
  return out;
}

/** Gain in decibels, floored at −120 dB. */
export function toDb(gain: number): number {
  return 20 * Math.log10(Math.max(1e-6, Math.abs(gain)));
}

/** The response of the taps to a unit step: the running sum. */
export function stepResponse(h: ArrayLike<number>): Float64Array {
  const out = new Float64Array(h.length);
  let s = 0;
  for (let i = 0; i < h.length; i++) out[i] = s += h[i];
  return out;
}

/** How far a step response rises above its final value, as a fraction of the step. */
export function overshoot(step: ArrayLike<number>): number {
  if (step.length === 0) return 0;
  const final = step[step.length - 1];
  if (Math.abs(final) < 1e-12) return 0;
  let top = -Infinity;
  for (let i = 0; i < step.length; i++) top = Math.max(top, step[i] / final);
  return Math.max(0, top - 1);
}

export interface ResponseSummary {
  /** Step-response overshoot as a fraction of the step (low-pass shapes). */
  overshoot: number;
  /** Width of the band where the low-pass gain falls from 0.9 to 0.1, in hertz. */
  transitionHz: number;
  /** The loudest leak past the first null after the cutoff, in decibels (more negative is better). */
  stopbandDb: number;
}

/**
 * The three numbers that describe a low-pass FIR filter: how much its step response rings, how
 * sharp its cutoff is, and how much leaks through the stop band. Measured from the taps on a
 * fine frequency grid.
 */
export function lowpassSummary(h: ArrayLike<number>, rate: number, points = 1600): ResponseSummary {
  const freqs = Float64Array.from({ length: points }, (_, i) => ((i + 0.5) * rate) / 2 / points);
  const mag = frequencyResponse(h, freqs, rate);
  let i90 = -1;
  let i10 = -1;
  for (let i = 0; i < points; i++) {
    if (i90 < 0 && mag[i] < 0.9) i90 = i;
    if (i90 >= 0 && mag[i] < 0.1) {
      i10 = i;
      break;
    }
  }
  let stopbandDb = -120;
  if (i10 >= 0) {
    // Walk down to the first null, then take the loudest point beyond it.
    let j = i10;
    while (j + 1 < points && mag[j + 1] <= mag[j]) j++;
    for (let k = j; k < points; k++) stopbandDb = Math.max(stopbandDb, toDb(mag[k]));
  }
  const transitionHz = i90 >= 0 && i10 >= 0 ? freqs[i10] - freqs[i90] : NaN;
  return { overshoot: overshoot(stepResponse(h)), transitionHz, stopbandDb };
}

/** FIR filtering with the delay of a centred, odd-length filter removed, so output lines up with input. */
export function applyFir(x: ArrayLike<number>, h: ArrayLike<number>): Float64Array {
  const m = (h.length - 1) >> 1;
  return convolveFFT(x, h).slice(m, m + x.length);
}

/**
 * Filter a block in the frequency domain: zero-pad to a power of two, multiply bin k (and its
 * mirror −k) by gain(frequency of k), transform back. With a 0/1 gain this is the ideal filter.
 */
export function filterByGain(x: ArrayLike<number>, rate: number, gain: (f: number) => number): Float64Array {
  const n = nextPowerOfTwo(Math.max(2, x.length));
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < x.length; i++) re[i] = x[i];
  fftInPlace(re, im);
  for (let k = 0; k <= n / 2; k++) {
    const g = gain((k * rate) / n);
    const safe = Number.isFinite(g) ? g : 0;
    const j = mirrorIndex(k, n);
    re[k] *= safe;
    im[k] *= safe;
    if (j !== k) {
      re[j] *= safe;
      im[j] *= safe;
    }
  }
  fftInPlace(re, im, true);
  return re.slice(0, x.length);
}

/**
 * The magnitude spectrum of a block (Hann window), scaled so a full-scale sine reads 1, at
 * frequencies k·rate/n for k = 0 … n/2.
 */
export function blockSpectrum(x: ArrayLike<number>, rate: number, size = 4096): { freqs: Float64Array; mags: Float64Array } {
  const n = nextPowerOfTwo(Math.max(2, Math.min(size, x.length)));
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  // Average the spectra of consecutive blocks for a steadier picture.
  const blocks = Math.max(1, Math.floor(x.length / n));
  const acc = new Float64Array(n / 2 + 1);
  let wsum = 0;
  for (let i = 0; i < n; i++) wsum += 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
  for (let b = 0; b < blocks; b++) {
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < n && b * n + i < x.length; i++) re[i] = x[b * n + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
    fftInPlace(re, im);
    for (let k = 0; k <= n / 2; k++) acc[k] += (2 * Math.hypot(re[k], im[k])) / wsum / blocks;
  }
  return { freqs: Float64Array.from({ length: n / 2 + 1 }, (_, k) => (k * rate) / n), mags: acc };
}

/* ---------- Denoising ---------- */

/** Signal-to-noise ratio of an estimate against the clean signal, in decibels. */
export function snrDb(clean: ArrayLike<number>, estimate: ArrayLike<number>): number {
  let s = 0;
  let e = 0;
  for (let i = 0; i < Math.min(clean.length, estimate.length); i++) {
    s += clean[i] * clean[i];
    e += (clean[i] - estimate[i]) ** 2;
  }
  if (e === 0) return Infinity;
  return 10 * Math.log10(s / e);
}

/**
 * Spectral gating: keep only the frequency bins whose magnitude exceeds `factor` times the
 * median magnitude (a robust estimate of the noise floor). Returns the cleaned block and the
 * fraction of bins kept.
 */
export function spectralGate(x: ArrayLike<number>, factor: number): { out: Float64Array; kept: number } {
  const n = nextPowerOfTwo(Math.max(2, x.length));
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < x.length; i++) re[i] = x[i];
  fftInPlace(re, im);
  const mags = Array.from({ length: n / 2 + 1 }, (_, k) => Math.hypot(re[k], im[k]));
  const sorted = [...mags].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  let kept = 0;
  for (let k = 0; k <= n / 2; k++) {
    const keep = mags[k] > factor * median;
    if (keep) kept++;
    const j = mirrorIndex(k, n);
    if (!keep) {
      re[k] = im[k] = 0;
      re[j] = im[j] = 0;
    }
  }
  fftInPlace(re, im, true);
  return { out: re.slice(0, x.length), kept: kept / (n / 2 + 1) };
}

/* ---------- The equaliser ---------- */

/** Band centres of a graphic equaliser, an octave apart or so. */
export const EQ_BANDS = [62, 125, 250, 500, 1000, 2000, 4000, 8000] as const;

/**
 * The equaliser's gain (linear) at frequency f: the band gains in decibels, joined by a smooth
 * (cosine) curve on a logarithmic frequency axis, flat beyond the outer bands.
 */
export function equaliserGain(gainsDb: readonly number[], f: number, bands: readonly number[] = EQ_BANDS): number {
  if (gainsDb.length === 0) return 1;
  const count = Math.min(gainsDb.length, bands.length);
  const lf = Math.log2(Math.max(1e-3, f));
  let db: number;
  if (lf <= Math.log2(bands[0])) db = gainsDb[0];
  else if (lf >= Math.log2(bands[count - 1])) db = gainsDb[count - 1];
  else {
    let i = 0;
    while (i < count - 2 && lf > Math.log2(bands[i + 1])) i++;
    const a = Math.log2(bands[i]);
    const b = Math.log2(bands[i + 1]);
    const u = (lf - a) / (b - a);
    const s = 0.5 - 0.5 * Math.cos(Math.PI * u);
    db = gainsDb[i] * (1 - s) + gainsDb[i + 1] * s;
  }
  return 10 ** (db / 20);
}

/** Fraction of a block's energy in the band [lo, hi] hertz. */
export function bandEnergyFraction(x: ArrayLike<number>, rate: number, lo: number, hi: number): number {
  const n = nextPowerOfTwo(Math.max(2, x.length));
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < x.length; i++) re[i] = x[i];
  fftInPlace(re, im);
  let total = 0;
  let inside = 0;
  for (let k = 0; k <= n / 2; k++) {
    const p = re[k] * re[k] + im[k] * im[k];
    const f = (k * rate) / n;
    total += p;
    if (f >= lo && f <= hi) inside += p;
  }
  return total > 0 ? inside / total : 0;
}
