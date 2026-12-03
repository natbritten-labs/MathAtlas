/**
 * Spectral statistics: unfolding, spacings, and the reference distributions.
 *
 * Everything a demo compares against lives here, normalised the same way, so a
 * histogram of measured spacings and a theoretical curve can be drawn on one
 * axis without any per-demo fudging.
 */

import { semicircleDensity } from './ensembles';

/**
 * Wigner's surmise: the spacing distribution of an ensemble with Dyson index
 * beta, normalised to mean spacing 1.
 *
 * It is exactly right for 2x2 matrices and very slightly wrong for large ones —
 * the true large-n answer needs Fredholm determinants — but the error is under
 * two percent and it is the curve every physics paper actually plots.
 *
 * The s^beta behaviour near zero is level repulsion: the probability of two
 * eigenvalues nearly colliding vanishes like the beta power of their gap.
 */
export function wignerSurmise(s: number, beta: 1 | 2 | 4): number {
  if (s < 0) return 0;
  switch (beta) {
    case 1:
      return (Math.PI / 2) * s * Math.exp((-Math.PI * s * s) / 4);
    case 2:
      return (32 / Math.PI ** 2) * s * s * Math.exp((-4 * s * s) / Math.PI);
    case 4:
      return (
        (2 ** 18 / (3 ** 6 * Math.PI ** 3)) *
        s ** 4 *
        Math.exp((-64 / (9 * Math.PI)) * s * s)
      );
  }
}

/**
 * The spacing density for independent uniform points — no repulsion at all.
 * The control every demo needs: gaps between random points are exponential, so
 * the most likely gap is zero.
 */
export function poissonSpacing(s: number): number {
  return s < 0 ? 0 : Math.exp(-s);
}

/**
 * The GUE pair correlation function, 1 - (sin(pi u) / (pi u))^2.
 *
 * This is the function Montgomery derived for the zeros of the zeta function
 * and Dyson recognised as the eigenvalue correlation of random Hermitian
 * matrices. The dip to zero at u = 0 is repulsion.
 */
export function guePairCorrelation(u: number): number {
  if (u === 0) return 0;
  const x = Math.PI * u;
  const sinc = Math.sin(x) / x;
  return 1 - sinc * sinc;
}

/**
 * Unfold eigenvalues of a semicircle-scaled ensemble to mean spacing 1.
 *
 * Raw eigenvalue gaps are not comparable across the spectrum: they are tight in
 * the middle and loose at the edges, purely because the density varies. Scaling
 * each gap by the local density removes that and leaves the fluctuation.
 *
 * Only the bulk is returned. Near the edges the density vanishes and the
 * unfolding blows up, which is a different limit — the Tracy-Widom one.
 */
export function unfoldSemicircle(
  eigenvalues: readonly number[],
  bulkFraction = 0.6,
): number[] {
  const n = eigenvalues.length;
  const limit = 2 * bulkFraction;
  const spacings: number[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const x = eigenvalues[i];
    if (Math.abs(x) > limit) continue;
    if (Math.abs(eigenvalues[i + 1]) > limit) continue;
    const density = n * semicircleDensity(x);
    if (density <= 0) continue;
    spacings.push((eigenvalues[i + 1] - x) * density);
  }
  return spacings;
}

/**
 * Unfold zeta zero heights to mean spacing 1.
 *
 * The density of zeros near height t is log(t / 2pi) / 2pi, so multiplying each
 * gap by that number is the exact analogue of the eigenvalue unfolding above.
 */
export function unfoldZetaZeros(zeros: readonly number[]): number[] {
  const spacings: number[] = [];
  for (let i = 0; i + 1 < zeros.length; i++) {
    const t = zeros[i];
    if (t <= 2 * Math.PI) continue;
    const density = Math.log(t / (2 * Math.PI)) / (2 * Math.PI);
    spacings.push((zeros[i + 1] - t) * density);
  }
  return spacings;
}

interface Histogram {
  binWidth: number;
  /** Bin centres. */
  centres: number[];
  /** Probability density in each bin, so it can be drawn against a curve. */
  density: number[];
  count: number;
}

/** Histogram of samples as a density, over [0, max]. */
export function densityHistogram(
  samples: readonly number[],
  max = 3,
  bins = 30,
): Histogram {
  const binWidth = max / bins;
  const counts = new Array<number>(bins).fill(0);
  let used = 0;
  for (const s of samples) {
    const bin = Math.floor(s / binWidth);
    if (bin >= 0 && bin < bins) {
      counts[bin]++;
      used++;
    }
  }
  return {
    binWidth,
    centres: Array.from({ length: bins }, (_, i) => (i + 0.5) * binWidth),
    density: counts.map((c) => (used === 0 ? 0 : c / (samples.length * binWidth))),
    count: samples.length,
  };
}

/**
 * L1 distance between a histogram and a density, for deciding which model a
 * sample actually follows. Small is better; the demos use it to say plainly
 * that eigenvalue spacings match Wigner rather than Poisson instead of asking
 * the reader to eyeball two curves.
 */
export function distanceToDensity(
  histogram: Histogram,
  density: (s: number) => number,
): number {
  let total = 0;
  for (let i = 0; i < histogram.centres.length; i++) {
    total += Math.abs(histogram.density[i] - density(histogram.centres[i])) * histogram.binWidth;
  }
  return total;
}

/** Mean, variance and skewness of a sample. */
export function moments(samples: readonly number[]): {
  mean: number;
  variance: number;
  skewness: number;
} {
  const n = samples.length;
  if (n === 0) return { mean: 0, variance: 0, skewness: 0 };
  const mean = samples.reduce((s, x) => s + x, 0) / n;
  let m2 = 0;
  let m3 = 0;
  for (const x of samples) {
    const d = x - mean;
    m2 += d * d;
    m3 += d * d * d;
  }
  m2 /= n;
  m3 /= n;
  return {
    mean,
    variance: m2,
    skewness: m2 === 0 ? 0 : m3 / Math.pow(m2, 1.5),
  };
}

/**
 * The Tracy-Widom scaling for the largest eigenvalue of a semicircle-scaled
 * ensemble: (lambda_max - 2) * n^(2/3).
 *
 * The exponent is the whole point. Fluctuations at the edge are of order
 * n^(-2/3), far smaller than the n^(-1/2) you would guess from a central limit
 * theorem, because the eigenvalues are pushing on each other.
 */
export function tracyWidomScale(largestEigenvalue: number, n: number): number {
  return (largestEigenvalue - 2) * Math.pow(n, 2 / 3);
}
