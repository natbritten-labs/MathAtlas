/**
 * Looking at sound: windowed spectra, the spectrogram, peak picking, and two classic pitch
 * detectors.
 *
 * - Autocorrelation: a periodic sound matches itself shifted by one period, so the first strong
 *   peak of r(τ) = Σ x[n] x[n + τ] (normalised) is at the period.
 * - Harmonic product spectrum (Noll, 1969): a voiced sound has peaks at f0, 2f0, 3f0, …; squeeze
 *   the spectrum by 2, 3, … and multiply, and the peaks line up only at f0.
 *
 * Autocorrelation finds the pitch even when the fundamental itself is missing, as the ear does;
 * the harmonic product needs some energy at the fundamental and otherwise reports the octave above.
 */

import { fftInPlace, nextPowerOfTwo } from './fft';

/** The Hann window w[n] = sin²(πn/(N − 1)). */
export function hann(n: number): Float64Array {
  if (n <= 1) return new Float64Array(Math.max(0, n)).fill(1);
  return Float64Array.from({ length: n }, (_, i) => Math.sin((Math.PI * i) / (n - 1)) ** 2);
}

/**
 * Magnitudes |X[k]| for k = 0 … size/2 of a Hann-windowed frame zero-padded to `size` (a power of
 * two, at least the frame length), scaled so a full-scale sine of amplitude A peaks near A.
 */
export function magnitudeSpectrum(frame: ArrayLike<number>, size = nextPowerOfTwo(frame.length)): Float64Array {
  const n = Math.min(frame.length, size);
  const w = hann(n);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  let wsum = 0;
  for (let i = 0; i < n; i++) {
    const v = frame[i];
    re[i] = (Number.isFinite(v) ? v : 0) * w[i];
    wsum += w[i];
  }
  fftInPlace(re, im);
  const out = new Float64Array(size / 2 + 1);
  const scale = wsum > 0 ? 2 / wsum : 0;
  for (let k = 0; k <= size / 2; k++) out[k] = Math.hypot(re[k], im[k]) * scale;
  return out;
}

/** Decibels relative to 1, floored at `floor`. */
export function toDb(v: number, floor = -100): number {
  return v > 0 ? Math.max(floor, 20 * Math.log10(v)) : floor;
}

export interface Spectrogram {
  frames: number;
  /** Bins per frame: frameSize/2 + 1. */
  bins: number;
  frameSize: number;
  hop: number;
  sampleRate: number;
  /** Magnitudes in dB, frame-major: data[f * bins + k]. */
  data: Float32Array;
}

/** Short-time Fourier transform magnitudes of a whole signal. */
export function spectrogram(samples: ArrayLike<number>, sampleRate: number, frameSize = 1024, hop = 256): Spectrogram {
  const bins = frameSize / 2 + 1;
  const frames = samples.length >= frameSize ? Math.floor((samples.length - frameSize) / hop) + 1 : 0;
  const data = new Float32Array(frames * bins);
  const frame = new Float64Array(frameSize);
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < frameSize; i++) frame[i] = samples[f * hop + i];
    const mag = magnitudeSpectrum(frame, frameSize);
    for (let k = 0; k < bins; k++) data[f * bins + k] = toDb(mag[k]);
  }
  return { frames, bins, frameSize, hop, sampleRate, data };
}

/** Fit a parabola through three neighbouring values; returns the offset of its vertex (−½ … ½). */
function parabolicOffset(a: number, b: number, c: number): number {
  const d = a - 2 * b + c;
  return d === 0 ? 0 : Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d));
}

export interface Peak {
  freq: number;
  magnitude: number;
}

/**
 * The `count` largest local maxima of a magnitude spectrum, at least `minRatio` of the biggest,
 * with frequencies refined by parabolic interpolation on the log magnitude. Sorted by frequency.
 */
export function spectralPeaks(mag: ArrayLike<number>, sampleRate: number, size: number, count = 20, minRatio = 0.02): Peak[] {
  let max = 0;
  for (let k = 0; k < mag.length; k++) max = Math.max(max, mag[k]);
  if (max <= 0) return [];
  const peaks: Peak[] = [];
  for (let k = 1; k < mag.length - 1; k++) {
    if (mag[k] > mag[k - 1] && mag[k] >= mag[k + 1] && mag[k] >= minRatio * max) {
      const off = parabolicOffset(Math.log(mag[k - 1] + 1e-12), Math.log(mag[k] + 1e-12), Math.log(mag[k + 1] + 1e-12));
      peaks.push({ freq: ((k + off) * sampleRate) / size, magnitude: mag[k] });
    }
  }
  return peaks
    .sort((p, q) => q.magnitude - p.magnitude)
    .slice(0, count)
    .sort((p, q) => p.freq - q.freq);
}

export interface PitchEstimate {
  /** Hertz, or 0 if no pitch was found. */
  frequency: number;
  /** How periodic the frame is, 0 to 1 (the normalised autocorrelation at the chosen lag). */
  clarity: number;
}

/**
 * Pitch by normalised autocorrelation. Among lags between sampleRate/maxHz and sampleRate/minHz it
 * takes the first local maximum within 10% of the best one, which avoids picking a multiple of
 * the period (an octave too low), then refines the lag by parabolic interpolation.
 */
export function autocorrelationPitch(samples: ArrayLike<number>, sampleRate: number, minHz = 60, maxHz = 1200): PitchEstimate {
  const n = samples.length;
  const minLag = Math.max(2, Math.floor(sampleRate / maxHz));
  const maxLag = Math.min(n - 2, Math.ceil(sampleRate / minHz));
  if (maxLag <= minLag + 2) return { frequency: 0, clarity: 0 };
  let energy = 0;
  for (let i = 0; i < n; i++) energy += samples[i] * samples[i];
  if (!(energy > 1e-12)) return { frequency: 0, clarity: 0 };
  const r = new Float64Array(maxLag + 2);
  for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
    let s = 0;
    let e1 = 0;
    let e2 = 0;
    for (let i = 0; i + lag < n; i++) {
      s += samples[i] * samples[i + lag];
      e1 += samples[i] * samples[i];
      e2 += samples[i + lag] * samples[i + lag];
    }
    r[lag] = e1 > 0 && e2 > 0 ? s / Math.sqrt(e1 * e2) : 0;
  }
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) best = Math.max(best, r[lag]);
  if (best <= 0) return { frequency: 0, clarity: 0 };
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (r[lag] >= 0.9 * best && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) {
      const exact = lag + parabolicOffset(r[lag - 1], r[lag], r[lag + 1]);
      return { frequency: sampleRate / exact, clarity: Math.max(0, Math.min(1, r[lag])) };
    }
  }
  return { frequency: 0, clarity: 0 };
}

/**
 * Pitch by harmonic product spectrum: the windowed spectrum (zero-padded to `size`) is multiplied by
 * copies of itself compressed by 2, 3, …, `harmonics`, and the largest product between minHz and
 * maxHz is taken.
 */
export function harmonicProductPitch(samples: ArrayLike<number>, sampleRate: number, harmonics = 4, minHz = 60, maxHz = 1200, size = 16384): number {
  const mag = magnitudeSpectrum(samples, Math.max(size, nextPowerOfTwo(samples.length)));
  const fft = (mag.length - 1) * 2;
  const binHz = sampleRate / fft;
  const lo = Math.max(1, Math.floor(minHz / binHz));
  const hi = Math.min(Math.floor((mag.length - 1) / harmonics), Math.ceil(maxHz / binHz));
  if (hi <= lo + 1) return 0;
  const product = new Float64Array(hi + 2);
  let bestK = 0;
  let bestV = 0;
  for (let k = lo - 1; k <= hi + 1; k++) {
    let p = 0;
    for (let h = 1; h <= harmonics; h++) p += Math.log(mag[k * h] + 1e-9);
    product[k] = p;
  }
  for (let k = lo; k <= hi; k++) {
    if (bestK === 0 || product[k] > bestV) {
      bestV = product[k];
      bestK = k;
    }
  }
  if (bestK === 0) return 0;
  // The usual octave check: prefer the peak an octave below if its product is not much smaller
  // (on average at least a fifth of the strength per harmonic).
  const half = Math.round(bestK / 2);
  if (half - 2 >= lo) {
    let k2 = half;
    for (let k = half - 2; k <= half + 2; k++) if (product[k] > product[k2]) k2 = k;
    if (product[k2] > bestV + harmonics * Math.log(0.2)) bestK = k2;
  }
  return (bestK + parabolicOffset(product[bestK - 1], product[bestK], product[bestK + 1])) * binHz;
}

/**
 * The notes of a chord, guessed from its spectral peaks. Peaks are taken from low to high. A peak
 * that is not a harmonic (1st to 16th, within 1.5%) of a note already found starts a new note. A
 * peak that is such a harmonic still starts a note if one of its own harmonics, 2 to 4 times its
 * frequency, is a peak no found note explains: G4 is the third harmonic of C3, but G4’s own third
 * harmonic is not. Octaves of pure tones stay ambiguous, as they are to the ear.
 */
export function guessNotes(peaks: readonly Peak[], maxNotes = 5, minRatio = 0.05): number[] {
  const max = peaks.reduce((m, p) => Math.max(m, p.magnitude), 0);
  if (max <= 0) return [];
  const strong = peaks.filter((p) => p.magnitude >= minRatio * max).sort((a, b) => a.freq - b.freq);
  const found: { midi: number; f0: number }[] = [];
  const explained = (f: number) => found.some((n) => Array.from({ length: 16 }, (_, h) => h + 1).some((h) => Math.abs(f / (h * n.f0) - 1) < 0.015));
  const isPeak = (f: number) => strong.some((q) => Math.abs(q.freq / f - 1) < 0.015);
  for (const p of strong) {
    if (found.length >= maxNotes) break;
    const exact = 69 + 12 * Math.log2(p.freq / 440);
    const midi = Math.round(exact);
    if (Math.abs(exact - midi) > 0.4 || found.some((n) => n.midi === midi)) continue;
    const newHarmonic = [2, 3, 4].some((h) => isPeak(h * p.freq) && !explained(h * p.freq));
    if (!explained(p.freq) || newHarmonic) found.push({ midi, f0: p.freq });
  }
  return found.map((n) => n.midi).sort((a, b) => a - b);
}
