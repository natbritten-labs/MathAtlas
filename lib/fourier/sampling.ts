/**
 * Sampling, aliasing and reconstruction.
 *
 * A sine of frequency f sampled at rate fₛ gives exactly the same samples as a sine at any
 * frequency f + m·fₛ or m·fₛ − f (with the phase flipped). The lowest of these, between 0 and
 * the Nyquist frequency fₛ/2, is the alias a reconstruction will produce. The Whittaker–Shannon
 * formula x(t) = Σ x[n] sinc(fₛt − n) rebuilds any signal whose frequencies lie below fₛ/2.
 */

import { fft, nextPowerOfTwo } from './fft';

/** sinc(x) = sin(πx)/(πx), with sinc(0) = 1. */
export function sinc(x: number): number {
  if (Math.abs(x) < 1e-9) return 1 - ((Math.PI * x) ** 2) / 6;
  return Math.sin(Math.PI * x) / (Math.PI * x);
}

/** The frequency in [0, fₛ/2] that a sine at f is indistinguishable from after sampling at fₛ. */
export function aliasFrequency(f: number, fs: number): number {
  if (!(fs > 0) || !Number.isFinite(f)) return NaN;
  const r = ((Math.abs(f) % fs) + fs) % fs;
  return r > fs / 2 ? fs - r : r;
}

/**
 * The apparent frequency in (−fₛ/2, fₛ/2], keeping its sign: a negative value means the sampled
 * wave (or wheel) appears to run backwards.
 */
export function apparentFrequency(f: number, fs: number): number {
  if (!(fs > 0) || !Number.isFinite(f)) return NaN;
  let r = ((f % fs) + fs) % fs;
  if (r > fs / 2) r -= fs;
  return r;
}

/** Whether the samples of a sine at f, taken at fₛ, come out mirror-reversed (phase flipped). */
export function aliasIsMirrored(f: number, fs: number): boolean {
  const r = ((Math.abs(f) % fs) + fs) % fs;
  return r > fs / 2;
}

/** Samples sin(2πf·n/fₛ + phase) for n = 0 … count − 1. */
export function sampleSine(f: number, fs: number, count: number, phase = 0): Float64Array {
  const out = new Float64Array(Math.max(0, count));
  for (let n = 0; n < out.length; n++) out[n] = Math.sin((2 * Math.PI * f * n) / fs + phase);
  return out;
}

/**
 * The Whittaker–Shannon interpolation Σₙ x[n] sinc(fₛt − n) at time t, using the samples
 * x[0 … N−1] taken at times n/fₛ. With `terms` given, only the samples within that many of t
 * are used (a truncated sum).
 */
export function sincInterpolate(samples: ArrayLike<number>, fs: number, t: number, terms = Infinity): number {
  const u = t * fs;
  const lo = Number.isFinite(terms) ? Math.max(0, Math.ceil(u - terms)) : 0;
  const hi = Number.isFinite(terms) ? Math.min(samples.length - 1, Math.floor(u + terms)) : samples.length - 1;
  let s = 0;
  for (let n = lo; n <= hi; n++) s += samples[n] * sinc(u - n);
  return s;
}

/**
 * Resample a block recorded at `fromRate` to `toRate` by Hann-windowed sinc interpolation with
 * `halfWidth` taps on each side, as a digital-to-analogue converter would. Frequencies above
 * the input's Nyquist frequency cannot come out: what comes out is the alias.
 */
export function bandlimitedResample(samples: ArrayLike<number>, fromRate: number, toRate: number, halfWidth = 24): Float64Array {
  const count = Math.max(0, Math.floor((samples.length * toRate) / fromRate));
  const out = new Float64Array(count);
  const w = Math.max(1, Math.floor(halfWidth));
  for (let i = 0; i < count; i++) {
    const u = (i * fromRate) / toRate;
    const lo = Math.max(0, Math.ceil(u - w));
    const hi = Math.min(samples.length - 1, Math.floor(u + w));
    let s = 0;
    for (let n = lo; n <= hi; n++) {
      const d = u - n;
      const win = 0.5 + 0.5 * Math.cos((Math.PI * d) / w);
      s += samples[n] * sinc(d) * win;
    }
    out[i] = s;
  }
  return out;
}

/**
 * The strongest frequency in a block (in hertz), from its FFT with a Hann window and a parabolic
 * fit to the peak. Used to measure, not assume, what frequency a reconstruction contains.
 */
export function dominantFrequency(x: ArrayLike<number>, rate: number): number {
  const n = nextPowerOfTwo(Math.max(2, x.length));
  const re = new Float64Array(n);
  for (let i = 0; i < x.length; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / Math.max(1, x.length - 1)));
  const X = fft(re);
  let best = 1;
  let bestMag = -1;
  const mag = (k: number) => Math.hypot(X.re[k], X.im[k]);
  for (let k = 1; k < n / 2; k++) {
    const m = mag(k);
    if (m > bestMag) {
      bestMag = m;
      best = k;
    }
  }
  if (bestMag <= 1e-12) return 0;
  const a = Math.log(mag(best - 1) + 1e-300);
  const b = Math.log(mag(best) + 1e-300);
  const c = best + 1 < n / 2 ? Math.log(mag(best + 1) + 1e-300) : a;
  const denom = a - 2 * b + c;
  const shift = denom !== 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom)) : 0;
  return ((best + shift) * rate) / n;
}

/* ---------- The wagon wheel ---------- */

/**
 * A wheel with `spokes` identical spokes turning at `revPerSec`, filmed at `fps` frames per
 * second. Between frames it turns 360°·rev/fps, but a turn of 360°/spokes looks like no turn at
 * all, so the eye takes the nearest equivalent step. Returns that apparent rotation rate in
 * revolutions per second (negative: backwards).
 */
export function wagonWheelRate(revPerSec: number, fps: number, spokes: number): number {
  const k = Math.max(1, Math.round(spokes));
  // The spoke pattern repeats k times per revolution: its "frequency" is k·rev, sampled at fps.
  return apparentFrequency(k * revPerSec, fps) / k;
}

/* ---------- Zero-padding against real resolution ---------- */

/**
 * The magnitude spectrum of the first `length` samples of a signal (Hann-windowed), zero-padded
 * to `padTo` points. Returns frequencies in hertz and magnitudes scaled so a full-scale sine
 * has peak 1.
 */
export function paddedSpectrum(
  signal: (t: number) => number,
  rate: number,
  length: number,
  padTo: number,
): { freqs: Float64Array; mags: Float64Array } {
  const len = Math.max(2, Math.floor(length));
  const n = nextPowerOfTwo(Math.max(len, Math.floor(padTo)));
  const re = new Float64Array(n);
  let wsum = 0;
  for (let i = 0; i < len; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (len - 1));
    re[i] = signal(i / rate) * w;
    wsum += w;
  }
  const X = fft(re);
  const half = n / 2;
  const freqs = new Float64Array(half + 1);
  const mags = new Float64Array(half + 1);
  for (let k = 0; k <= half; k++) {
    freqs[k] = (k * rate) / n;
    mags[k] = (2 * Math.hypot(X.re[k], X.im[k])) / wsum;
  }
  return { freqs, mags };
}

/** Local maxima of a spectrum above `floor` (as a fraction of the highest value), in frequency order. */
export function spectralPeaks(freqs: ArrayLike<number>, mags: ArrayLike<number>, floor = 0.5): number[] {
  let top = 0;
  for (let i = 0; i < mags.length; i++) top = Math.max(top, mags[i]);
  const peaks: number[] = [];
  for (let i = 1; i < mags.length - 1; i++) {
    if (mags[i] >= floor * top && mags[i] > mags[i - 1] && mags[i] >= mags[i + 1]) peaks.push(freqs[i]);
  }
  return peaks;
}
