/**
 * Histogramming for eigenvalue spectra.
 *
 * `densityHistogram` in the statistics library covers [0, max], which is right
 * for spacings and wrong for a spectrum that straddles zero. This is the same
 * idea on a two-sided window, plus the two numbers the spectrum demos quote:
 * the L1 distance to the semicircle and the measured density at the origin.
 *
 * The normalisation is deliberate. Each bin's density divides by the *total*
 * number of eigenvalues, not by the number that landed inside the window, so
 * mass that escapes the window shows up as a deficit rather than being quietly
 * renormalised away. That is what lets the Cauchy case register as a failure
 * instead of looking like a slightly wide semicircle.
 */

import { semicircleDensity } from '@/lib/random-matrix/ensembles';

/** The default window and bin count every spectrum demo in this lesson uses. */
export const SPECTRUM_MIN = -2.6;
export const SPECTRUM_MAX = 2.6;
export const SPECTRUM_BINS = 40;

interface SpectrumHistogram {
  min: number;
  max: number;
  binWidth: number;
  /** Bin centres. */
  centres: number[];
  /** Probability density per bin, normalised by the total sample size. */
  density: number[];
  counts: number[];
  /** Every eigenvalue supplied, including the ones outside the window. */
  total: number;
  /** How many fell outside the window. */
  outside: number;
}

export function spectrumHistogram(
  values: readonly number[],
  min: number = SPECTRUM_MIN,
  max: number = SPECTRUM_MAX,
  bins: number = SPECTRUM_BINS,
): SpectrumHistogram {
  const binWidth = (max - min) / bins;
  const counts = new Array<number>(bins).fill(0);
  let outside = 0;
  for (const v of values) {
    const bin = Math.floor((v - min) / binWidth);
    if (bin >= 0 && bin < bins) counts[bin]++;
    else outside++;
  }
  const total = values.length;
  return {
    min,
    max,
    binWidth,
    centres: Array.from({ length: bins }, (_, i) => min + (i + 0.5) * binWidth),
    density: counts.map((c) => (total === 0 ? 0 : c / (total * binWidth))),
    counts,
    total,
    outside,
  };
}

/**
 * L1 distance between a spectrum histogram and the Wigner semicircle.
 *
 * Zero would mean the histogram is the semicircle exactly. Because the density
 * is normalised by the full sample, a spectrum that spills outside the window
 * cannot score well no matter how its centre is shaped.
 */
export function semicircleL1(histogram: SpectrumHistogram): number {
  let total = 0;
  for (let i = 0; i < histogram.centres.length; i++) {
    total +=
      Math.abs(histogram.density[i] - semicircleDensity(histogram.centres[i])) *
      histogram.binWidth;
  }
  return total;
}

/**
 * The empirical density at the origin, measured over |x| < halfWidth.
 *
 * The semicircle peaks at sqrt(4)/(2*pi) = 1/pi = 0.3183, so this is the single
 * number a reader can check against a constant they already know.
 */
export function densityAtOrigin(
  values: readonly number[],
  halfWidth = 0.25,
): number {
  if (values.length === 0) return 0;
  let near = 0;
  for (const v of values) if (Math.abs(v) < halfWidth) near++;
  return near / (values.length * 2 * halfWidth);
}

/** The peak of the semicircle: 1/pi. Quoted all over this lesson. */
export const SEMICIRCLE_PEAK = 1 / Math.PI;

/** The fraction of a spectrum lying inside the semicircle's support [-2, 2]. */
export function fractionInSupport(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let inside = 0;
  for (const v of values) if (Math.abs(v) <= 2) inside++;
  return inside / values.length;
}

/** The largest |eigenvalue| in a spectrum — the spectral radius. */
export function spectralRadius(values: readonly number[]): number {
  let max = 0;
  for (const v of values) max = Math.max(max, Math.abs(v));
  return max;
}
