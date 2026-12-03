/**
 * Random matrix ensembles.
 *
 * Two ways to sample, for two different purposes.
 *
 * The dense samplers build a matrix entry by entry, which is what the early
 * lessons need: the reader should see the actual matrix that produced the
 * spectrum.
 *
 * The beta-ensemble sampler uses the Dumitriu–Edelman tridiagonal form. A real
 * symmetric tridiagonal matrix with normal entries on the diagonal and chi
 * entries below it has exactly the eigenvalue density
 *
 *   prod |lambda_i - lambda_j|^beta * exp(-sum lambda^2 / 2)
 *
 * which is the beta-Hermite ensemble — GOE at beta = 1, GUE at beta = 2, GSE at
 * beta = 4. It is exact, not an approximation, and it costs O(n) to build and
 * O(n^2) to diagonalise, so a demo can average over thousands of spectra.
 */

import {
  tridiagonalEigenvalues,
  symmetricEigenvalues,
  embedHermitian,
  undoubleSpectrum,
} from './eigen';

export type Random = () => number;

/** A seeded uniform generator, so any spectrum in the module can be replayed. */
export function makeSeededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Standard normal, by Box–Muller. */
export function gaussian(random: Random): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = random();
  while (v === 0) v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * A chi random variable with k degrees of freedom — the square root of a sum of
 * k squared standard normals. Used for the sub-diagonal of the beta ensembles,
 * where k is generally not an integer, so the sum-of-squares shortcut is only
 * valid when it happens to be one.
 */
export function chi(k: number, random: Random): number {
  if (Number.isInteger(k) && k <= 64) {
    let sum = 0;
    for (let i = 0; i < k; i++) {
      const g = gaussian(random);
      sum += g * g;
    }
    return Math.sqrt(sum);
  }
  // General case: chi^2 with k degrees of freedom is Gamma(k/2, 2).
  return Math.sqrt(2 * gammaSample(k / 2, random));
}

/**
 * A Gamma(shape, 1) sample by Marsaglia and Tsang's method.
 * Handles shape < 1 by the standard boosting trick.
 */
function gammaSample(shape: number, random: Random): number {
  if (shape < 1) {
    const u = random();
    return gammaSample(shape + 1, random) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x = 0;
    let v = 0;
    do {
      x = gaussian(random);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = random();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

export type EntryDistribution = 'gaussian' | 'rademacher' | 'uniform' | 'cauchy';

/**
 * Draw one entry with unit variance, except for Cauchy which has none — it is
 * offered precisely so a demo can show universality breaking.
 */
export function drawEntry(distribution: EntryDistribution, random: Random): number {
  switch (distribution) {
    case 'gaussian':
      return gaussian(random);
    case 'rademacher':
      // Plus or minus one with equal probability. Variance 1.
      return random() < 0.5 ? -1 : 1;
    case 'uniform':
      // Uniform on [-sqrt(3), sqrt(3)] has variance 1.
      return (random() * 2 - 1) * Math.sqrt(3);
    case 'cauchy':
      // Heavy tailed, infinite variance. Universality does not apply.
      return Math.tan(Math.PI * (random() - 0.5));
  }
}

/**
 * A dense GOE-style matrix: real, symmetric, independent entries.
 *
 * Scaled so the spectrum fills [-2, 2] as n grows: off-diagonal variance 1/n,
 * diagonal variance 2/n. That factor of two on the diagonal is what makes the
 * ensemble invariant under orthogonal conjugation.
 */
export function denseSymmetric(
  n: number,
  random: Random,
  distribution: EntryDistribution = 'gaussian',
): number[][] {
  const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const scale = i === j ? Math.sqrt(2 / n) : Math.sqrt(1 / n);
      const value = drawEntry(distribution, random) * scale;
      a[i][j] = value;
      a[j][i] = value;
    }
  }
  return a;
}

/** Eigenvalues of a dense symmetric sample. */
export function goeSpectrum(
  n: number,
  random: Random,
  distribution: EntryDistribution = 'gaussian',
): number[] {
  return symmetricEigenvalues(denseSymmetric(n, random, distribution));
}

/**
 * Eigenvalues of a dense complex Hermitian sample, via the real embedding.
 * Off-diagonal real and imaginary parts each have variance 1/(2n).
 */
export function gueSpectrum(n: number, random: Random): number[] {
  const re = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const im = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      if (i === j) {
        re[i][j] = gaussian(random) * Math.sqrt(1 / n);
      } else {
        const a = gaussian(random) * Math.sqrt(1 / (2 * n));
        const b = gaussian(random) * Math.sqrt(1 / (2 * n));
        re[i][j] = a;
        re[j][i] = a;
        im[i][j] = b;
        im[j][i] = -b;
      }
    }
  }
  return undoubleSpectrum(symmetricEigenvalues(embedHermitian(re, im)));
}

/**
 * The Dumitriu–Edelman tridiagonal beta-ensemble.
 *
 * Diagonal entries are N(0, 2); the entry below row k is chi with
 * beta*(n-k) degrees of freedom. Dividing the whole matrix by sqrt(2) and then
 * by sqrt(beta*n/2) puts the spectrum on [-2, 2], matching the dense samplers
 * above so the two can be compared directly.
 */
export function betaEnsembleSpectrum(
  n: number,
  beta: number,
  random: Random,
): number[] {
  const diagonal = new Array<number>(n);
  const offDiagonal = new Array<number>(Math.max(0, n - 1));

  for (let i = 0; i < n; i++) diagonal[i] = gaussian(random) * Math.SQRT2;
  for (let k = 1; k < n; k++) offDiagonal[k - 1] = chi(beta * (n - k), random);

  // The raw ensemble lives on roughly [-2*sqrt(beta*n), 2*sqrt(beta*n)].
  const scale = 1 / Math.sqrt(2) / Math.sqrt((beta * n) / 2);
  return tridiagonalEigenvalues(
    diagonal.map((x) => x * scale),
    offDiagonal.map((x) => x * scale),
  );
}

/**
 * The Wigner semicircle density on [-2, 2], normalised to integrate to 1.
 * Every sampler above is scaled so its spectrum converges to this.
 */
export function semicircleDensity(x: number): number {
  if (Math.abs(x) >= 2) return 0;
  return Math.sqrt(4 - x * x) / (2 * Math.PI);
}

/**
 * Sample covariance eigenvalues: the Marchenko–Pastur ensemble.
 * `p` variables, `nSamples` observations, aspect ratio lambda = p / nSamples.
 */
export function wishartSpectrum(
  p: number,
  nSamples: number,
  random: Random,
): number[] {
  // X is p by nSamples with unit-variance entries; S = X X^T / nSamples.
  const x = Array.from({ length: p }, () =>
    Array.from({ length: nSamples }, () => gaussian(random)),
  );
  const s = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < p; i++) {
    for (let j = i; j < p; j++) {
      let sum = 0;
      for (let k = 0; k < nSamples; k++) sum += x[i][k] * x[j][k];
      const value = sum / nSamples;
      s[i][j] = value;
      s[j][i] = value;
    }
  }
  return symmetricEigenvalues(s);
}

/**
 * The Marchenko–Pastur density for aspect ratio lambda = p / n, unit variance.
 * Supported on [(1-sqrt(lambda))^2, (1+sqrt(lambda))^2].
 *
 * This is the noise floor in principal component analysis: eigenvalues of a
 * sample covariance matrix below the upper edge are consistent with pure noise.
 */
export function marchenkoPasturDensity(x: number, lambda: number): number {
  const lower = (1 - Math.sqrt(lambda)) ** 2;
  const upper = (1 + Math.sqrt(lambda)) ** 2;
  if (x <= lower || x >= upper) return 0;
  return Math.sqrt((upper - x) * (x - lower)) / (2 * Math.PI * lambda * x);
}

/** The upper edge of the Marchenko–Pastur support — the PCA noise threshold. */
export function marchenkoPasturUpperEdge(lambda: number): number {
  return (1 + Math.sqrt(lambda)) ** 2;
}
