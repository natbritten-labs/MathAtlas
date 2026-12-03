/**
 * The zeros of zeta as a spectrum: the mathematics behind the lesson
 * "A Spectrum Without an Operator".
 *
 *  1. Unfolding zeros to mean spacing one; Montgomery's function F(α, T)
 *     computed from every pair of zeros with his weight, his
 *     formula for it (unconditional since the 2026 proof), and the prime-power sum that the formula comes from.
 *  2. The number variance of the unfolded zeros against its GUE and Poisson
 *     forms.
 *  3. Haar-random unitary matrices (QR of a complex Gaussian matrix, with the
 *     phase correction that makes the result Haar), their eigenangles and
 *     characteristic polynomials, and the exact finite-N statistics of
 *     ln|det(I − U)| and of the moments of |det(I − U)|.
 *  4. Samples of ln|ζ(½ + it)| (Selberg's central limit theorem) and the
 *     second and fourth moments of |ζ| on the critical line.
 *  5. The de Bruijn–Newman family H_t(x), its real zeros, and the dynamics of
 *     those zeros under the heat flow.
 *
 * Everything is double-precision numerics for a browser, not a rigorous
 * computation.
 */
import { Complex } from './complex';
import { findRoot, Rng } from './numerics';
import { EULER_GAMMA, vonMangoldt } from './primes';
import { fastZ } from './riemann-siegel';
import { zeroCountSmooth } from './zeta';

const TWO_PI = 2 * Math.PI;

// ---------------------------------------------------------------------------
// 1. Unfolding and Montgomery's pair correlation function
// ---------------------------------------------------------------------------

/**
 * Unfold zeros to mean spacing one: γ ↦ θ(γ)/π + 1, the smooth part of the
 * zero-counting function. The n-th unfolded zero is near n − ½.
 */
export function unfoldZeros(zeros: ArrayLike<number>): Float64Array {
  const out = new Float64Array(zeros.length);
  for (let i = 0; i < zeros.length; i++) out[i] = zeroCountSmooth(zeros[i]);
  return out;
}

/** Montgomery's weight w(u) = 4/(4 + u²). */
export function montgomeryWeight(u: number): number {
  return 4 / (4 + u * u);
}

/** Montgomery's normalisation (T/2π) ln T, roughly the number of zeros up to T. */
function montgomeryNorm(T: number): number {
  return (T / TWO_PI) * Math.log(T);
}

/**
 * F(α, T) = ((T/2π) ln T)^(−1) Σ_{0 < γ, γ′ ≤ T} T^(iα(γ − γ′)) w(γ − γ′),
 * straight from the definition: every pair of zeros, one value of α. The cost
 * is the square of the number of zeros; `makePairSpectrum` is the fast way.
 * T is the height of the last zero given.
 */
export function montgomeryFDirect(zeros: ArrayLike<number>, alpha: number): number {
  const n = zeros.length;
  const T = zeros[n - 1];
  const y = alpha * Math.log(T);
  let sum = n;
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const u = zeros[i] - zeros[j];
      sum += (8 / (4 + u * u)) * Math.cos(y * u);
    }
  }
  return sum / montgomeryNorm(T);
}

/** In-place radix-2 fast Fourier transform (length a power of two). */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = -TWO_PI / len;
    const wr = Math.cos(angle);
    const wi = Math.sin(angle);
    const half = len >> 1;
    for (let start = 0; start < n; start += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < half; k++) {
        const a = start + k;
        const b = a + half;
        const xr = re[b] * cr - im[b] * ci;
        const xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const next = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = next;
      }
    }
  }
}

/**
 * F(α) for every α at once. The double sum depends only on the differences
 * γ − γ′, so they are collected, with their weights, into narrow bins (each
 * difference shared linearly between its two nearest bins), and one Fourier
 * transform of the bins gives the sum for all frequencies. The linear sharing
 * multiplies the transform by a known factor, which is divided out.
 */
export interface PairSpectrum {
  zeros: ArrayLike<number>;
  /** The height of the last zero. */
  T: number;
  binWidth: number;
  bins: Float64Array;
  /** Zeros whose pairs with all lower zeros have been binned. */
  next: number;
  /** Pairs binned so far. */
  pairs: number;
  /** Σ over pairs of w(u) cos(y u) at y = 2πk/(M · binWidth), once finished. */
  cosine: Float64Array | null;
}

export function makePairSpectrum(zeros: ArrayLike<number>, binWidth = 0.02): PairSpectrum {
  const T = zeros[zeros.length - 1];
  let size = 1024;
  while (size < T / binWidth + 2) size *= 2;
  return { zeros, T, binWidth, bins: new Float64Array(size), next: 1, pairs: 0, cosine: null };
}

/** Bin the pairs of the next `rows` zeros; returns true when every pair is in and the transform is done. */
export function stepPairSpectrum(spectrum: PairSpectrum, rows: number): boolean {
  const { zeros, bins, binWidth } = spectrum;
  const n = zeros.length;
  const end = Math.min(n, spectrum.next + rows);
  for (let i = spectrum.next; i < end; i++) {
    const g = zeros[i];
    for (let j = 0; j < i; j++) {
      const u = g - zeros[j];
      const w = 4 / (4 + u * u);
      const p = u / binWidth;
      const k = Math.floor(p);
      const f = p - k;
      bins[k] += w * (1 - f);
      bins[k + 1] += w * f;
    }
    spectrum.pairs += i;
  }
  spectrum.next = end;
  if (end < n) return false;
  if (!spectrum.cosine) {
    const re = Float64Array.from(bins);
    const im = new Float64Array(bins.length);
    fft(re, im);
    spectrum.cosine = re.subarray(0, bins.length / 2 + 1);
  }
  return true;
}

/** F(α, T) from a finished pair spectrum (NaN before it is finished or beyond its range). */
export function montgomeryF(spectrum: PairSpectrum, alpha: number): number {
  const { cosine, T, binWidth, bins } = spectrum;
  if (!cosine) return NaN;
  const y = Math.abs(alpha) * Math.log(T);
  const position = (y * bins.length * binWidth) / TWO_PI;
  const k = Math.floor(position);
  if (k + 1 >= cosine.length) return NaN;
  const f = position - k;
  const half = (y * binWidth) / 2;
  const sinc = half < 1e-8 ? 1 : Math.sin(half) / half;
  const pairSum = ((1 - f) * cosine[k] + f * cosine[k + 1]) / (sinc * sinc);
  return (spectrum.zeros.length + 2 * pairSum) / montgomeryNorm(T);
}

/**
 * Montgomery's theorem (1973, assuming the Riemann hypothesis; unconditional
 * since the hypothesis was proved in November 2026): for 0 ≤ α < 1,
 * F(α, T) = α + T^(−2α) ln T, up to terms that vanish as T → ∞. Beyond α = 1
 * nothing is proved; his conjecture is F = 1.
 */
export function montgomeryPrediction(alpha: number, T: number): number {
  const a = Math.abs(alpha);
  return Math.min(a, 1) + T ** (-2 * a) * Math.log(T);
}

/**
 * The prime side of Montgomery's theorem at a finite height. In his proof the
 * explicit formula turns the sum over pairs of zeros into the mean square of a
 * sum over prime powers, and with x = T^α that mean square is
 *   F(α, T) ln T ≈ x^(−2) Σ_{n ≤ x} Λ(n)² n + x² Σ_{n > x} Λ(n)² n^(−3) + x^(−2) ⟨ln²(t/2π)⟩,
 * the last term (the mean of ln²(t/2π) over 0 < t < T) coming from the density
 * of zeros. By the prime number theorem the two sums add up to ln x, which is
 * the ramp F = α. This table holds the two sums.
 */
export interface PrimeSide {
  limit: number;
  /** below[n] = Σ_{m ≤ n} Λ(m)² m. */
  below: Float64Array;
  /** above[n] = Σ_{m > n} Λ(m)² m^(−3), with the part beyond the sieve estimated by an integral. */
  above: Float64Array;
}

export function makePrimeSide(limit: number): PrimeSide {
  const lambda = vonMangoldt(limit);
  const below = new Float64Array(limit + 1);
  const above = new Float64Array(limit + 1);
  for (let n = 1; n <= limit; n++) below[n] = below[n - 1] + lambda[n] * lambda[n] * n;
  // Beyond the sieve Λ(n)² averages ln n: ∫_L^∞ ln u · u^(−3) du = ln L/(2L²) + 1/(4L²).
  above[limit] = Math.log(limit) / (2 * limit * limit) + 1 / (4 * limit * limit);
  for (let n = limit; n >= 1; n--) above[n - 1] = above[n] + (lambda[n] * lambda[n]) / (n * n * n);
  return { limit, below, above };
}

/** The mean of ln²(t/2π) over 0 < t < T. */
function meanSquareLogDensity(T: number): number {
  const L = Math.log(T / TWO_PI);
  return L * L - 2 * L + 2;
}

/** F(α, T) as the prime-power sum predicts it (see `PrimeSide`); meaningful for 0 < α < 1. */
export function primeSideF(table: PrimeSide, alpha: number, T: number): number {
  const x = T ** alpha;
  const n = Math.min(table.limit, Math.floor(x));
  const primes = table.below[n] / (x * x) + x * x * table.above[n];
  return (primes + meanSquareLogDensity(T) / (x * x)) / Math.log(T);
}

/** The GUE pair correlation 1 − (sin πu/πu)², which Montgomery's conjecture gives the zeros. */
export function guePairCorrelation(u: number): number {
  if (Math.abs(u) < 1e-8) return 0;
  const s = Math.sin(Math.PI * u) / (Math.PI * u);
  return 1 - s * s;
}

// ---------------------------------------------------------------------------
// 2. Number variance
// ---------------------------------------------------------------------------

/**
 * The variance of the number of points in a window of length L, over windows
 * slid along the (sorted, unfolded) points in steps of `step`.
 */
export function numberVariance(points: ArrayLike<number>, L: number, step = 0.25): number {
  const n = points.length;
  const last = points[n - 1] - L;
  let lo = 0;
  let hi = 0;
  let count = 0;
  let sum = 0;
  let sumSq = 0;
  for (let x = points[0]; x <= last; x += step) {
    while (lo < n && points[lo] < x) lo++;
    while (hi < n && points[hi] < x + L) hi++;
    const c = hi - lo;
    sum += c;
    sumSq += c * c;
    count++;
  }
  if (count < 2) return NaN;
  const mean = sum / count;
  return sumSq / count - mean * mean;
}

/** The sine and cosine integrals Si(x) and Ci(x) for x > 0. */
export function sineCosineIntegrals(x: number): { si: number; ci: number } {
  if (x < 4) {
    // Power series.
    let si = 0;
    let ci = EULER_GAMMA + Math.log(x);
    let term = x; // x^k/k!
    for (let k = 1; k < 120; k++) {
      if (k % 2 === 1) si += ((k % 4 === 1 ? 1 : -1) * term) / k;
      else ci += ((k % 4 === 2 ? -1 : 1) * term) / k;
      term *= x / (k + 1);
      if (term < 1e-18 && k > x) break;
    }
    return { si, ci };
  }
  // Continued fraction for E₁(ix) = −Ci(x) + i(Si(x) − π/2), by the modified Lentz method.
  let br = 1;
  const bi = x;
  let cr = 1e300;
  let ci = 0;
  let size = br * br + bi * bi;
  let dr = br / size;
  let di = -bi / size;
  let hr = dr;
  let hi = di;
  for (let i = 1; i < 500; i++) {
    const a = -i * i;
    br += 2;
    // d = 1/(a d + b)
    const er = a * dr + br;
    const ei = a * di + bi;
    size = er * er + ei * ei;
    dr = er / size;
    di = -ei / size;
    // c = b + a/c
    size = cr * cr + ci * ci;
    const nr = br + (a * cr) / size;
    const ni = bi - (a * ci) / size;
    cr = nr;
    ci = ni;
    const delr = cr * dr - ci * di;
    const deli = cr * di + ci * dr;
    const tr = hr * delr - hi * deli;
    hi = hr * deli + hi * delr;
    hr = tr;
    if (Math.abs(delr - 1) + Math.abs(deli) < 1e-15) break;
  }
  const cos = Math.cos(x);
  const sin = Math.sin(x);
  return { si: Math.PI / 2 + (cos * hi - sin * hr), ci: -(cos * hr + sin * hi) };
}

/**
 * The number variance of the eigenvalues of large random Hermitian matrices
 * (GUE), exactly:
 *   Σ²(L) = (1/π²)[ln 2πL + γ + 1 − cos 2πL − Ci(2πL)] + L[1 − (2/π) Si(2πL)].
 * It grows like (1/π²) ln L; independent (Poisson) points have Σ²(L) = L.
 */
export function gueNumberVariance(L: number): number {
  if (L <= 0) return 0;
  const z = TWO_PI * L;
  const { si, ci } = sineCosineIntegrals(z);
  return (Math.log(z) + EULER_GAMMA + 1 - Math.cos(z) - ci) / (Math.PI * Math.PI) + L * (1 - (2 / Math.PI) * si);
}

// ---------------------------------------------------------------------------
// 3. Random unitary matrices
// ---------------------------------------------------------------------------

/** A complex n × n matrix, stored row by row. */
export interface ComplexMatrix {
  n: number;
  re: Float64Array;
  im: Float64Array;
}

function identity(n: number): ComplexMatrix {
  const m = { n, re: new Float64Array(n * n), im: new Float64Array(n * n) };
  for (let i = 0; i < n; i++) m.re[i * n + i] = 1;
  return m;
}

/**
 * The Householder reflection that sends the column entries rows[from … n−1] of
 * column `col` to a multiple of the first of them: returns the vector v (of
 * I − 2vv†/|v|²), |v|², and the phase of the entry it leaves behind.
 */
function reflector(a: ComplexMatrix, col: number, from: number) {
  const { n } = a;
  const vr = new Float64Array(n);
  const vi = new Float64Array(n);
  let norm2 = 0;
  for (let i = from; i < n; i++) {
    vr[i] = a.re[i * n + col];
    vi[i] = a.im[i * n + col];
    norm2 += vr[i] * vr[i] + vi[i] * vi[i];
  }
  const norm = Math.sqrt(norm2);
  const head = Math.hypot(vr[from], vi[from]);
  const pr = head > 0 ? vr[from] / head : 1;
  const pi = head > 0 ? vi[from] / head : 0;
  // The column is sent to −(phase)·norm·e₁; v = x + (phase)·norm·e₁.
  vr[from] += pr * norm;
  vi[from] += pi * norm;
  const v2 = 2 * norm2 + 2 * head * norm;
  return { vr, vi, v2, leftRe: -pr, leftIm: -pi };
}

/** a ← (I − 2vv†/|v|²) a, on rows `from` … n−1. */
function reflectLeft(a: ComplexMatrix, vr: Float64Array, vi: Float64Array, v2: number, from: number) {
  const { n } = a;
  if (v2 === 0) return;
  for (let c = 0; c < n; c++) {
    let sr = 0;
    let si = 0;
    for (let i = from; i < n; i++) {
      // conj(v_i) · a_ic
      sr += vr[i] * a.re[i * n + c] + vi[i] * a.im[i * n + c];
      si += vr[i] * a.im[i * n + c] - vi[i] * a.re[i * n + c];
    }
    sr *= 2 / v2;
    si *= 2 / v2;
    for (let i = from; i < n; i++) {
      a.re[i * n + c] -= vr[i] * sr - vi[i] * si;
      a.im[i * n + c] -= vr[i] * si + vi[i] * sr;
    }
  }
}

/** a ← a (I − 2vv†/|v|²), on columns `from` … n−1. */
function reflectRight(a: ComplexMatrix, vr: Float64Array, vi: Float64Array, v2: number, from: number) {
  const { n } = a;
  if (v2 === 0) return;
  for (let r = 0; r < n; r++) {
    let sr = 0;
    let si = 0;
    for (let j = from; j < n; j++) {
      // a_rj · v_j
      sr += a.re[r * n + j] * vr[j] - a.im[r * n + j] * vi[j];
      si += a.re[r * n + j] * vi[j] + a.im[r * n + j] * vr[j];
    }
    sr *= 2 / v2;
    si *= 2 / v2;
    for (let j = from; j < n; j++) {
      // minus s · conj(v_j)
      a.re[r * n + j] -= sr * vr[j] + si * vi[j];
      a.im[r * n + j] -= si * vr[j] - sr * vi[j];
    }
  }
}

/**
 * A random unitary matrix from Haar measure (the Circular Unitary Ensemble):
 * fill a matrix with independent complex Gaussians, factor it as QR by
 * Householder reflections, and multiply each column of Q by the phase of the
 * matching diagonal entry of R. Without that last step Q is unitary but not
 * Haar-distributed, because a QR routine's choice of phases is not random
 * (Mezzadri, 2007); pass `phaseCorrection = false` to see it fail.
 */
export function haarUnitary(n: number, rng: Rng, phaseCorrection = true): ComplexMatrix {
  const a: ComplexMatrix = { n, re: new Float64Array(n * n), im: new Float64Array(n * n) };
  for (let i = 0; i < n * n; i++) {
    a.re[i] = rng.gaussian();
    a.im[i] = rng.gaussian();
  }
  const q = identity(n);
  const phaseRe = new Float64Array(n);
  const phaseIm = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const { vr, vi, v2, leftRe, leftIm } = reflector(a, k, k);
    reflectLeft(a, vr, vi, v2, k);
    reflectRight(q, vr, vi, v2, k);
    phaseRe[k] = leftRe;
    phaseIm[k] = leftIm;
  }
  if (phaseCorrection) {
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < n; k++) {
        const xr = q.re[r * n + k];
        const xi = q.im[r * n + k];
        q.re[r * n + k] = xr * phaseRe[k] - xi * phaseIm[k];
        q.im[r * n + k] = xr * phaseIm[k] + xi * phaseRe[k];
      }
    }
  }
  return q;
}

/** The largest entry of U†U − I in absolute value. */
export function unitarityError(u: ComplexMatrix): number {
  const { n } = u;
  let worst = 0;
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      let sr = 0;
      let si = 0;
      for (let i = 0; i < n; i++) {
        sr += u.re[i * n + a] * u.re[i * n + b] + u.im[i * n + a] * u.im[i * n + b];
        si += u.re[i * n + a] * u.im[i * n + b] - u.im[i * n + a] * u.re[i * n + b];
      }
      worst = Math.max(worst, Math.hypot(sr - (a === b ? 1 : 0), si));
    }
  }
  return worst;
}

/** The trace of a matrix. */
export function trace(u: ComplexMatrix): Complex {
  let re = 0;
  let im = 0;
  for (let i = 0; i < u.n; i++) {
    re += u.re[i * u.n + i];
    im += u.im[i * u.n + i];
  }
  return { re, im };
}

/**
 * The determinant, as a phase and the logarithm of the absolute value, by
 * elimination with partial pivoting (the matrix is overwritten). Entries that
 * are exactly zero are skipped, so a Hessenberg matrix costs n² operations.
 */
function logDeterminantInPlace(m: ComplexMatrix): { logAbs: number; arg: number } {
  const { n, re, im } = m;
  let logAbs = 0;
  let arg = 0;
  for (let k = 0; k < n; k++) {
    let pivot = k;
    let best = re[k * n + k] ** 2 + im[k * n + k] ** 2;
    for (let i = k + 1; i < n; i++) {
      const size = re[i * n + k] ** 2 + im[i * n + k] ** 2;
      if (size > best) {
        best = size;
        pivot = i;
      }
    }
    if (best === 0) return { logAbs: -Infinity, arg: 0 };
    if (pivot !== k) {
      for (let c = k; c < n; c++) {
        const tr = re[k * n + c];
        re[k * n + c] = re[pivot * n + c];
        re[pivot * n + c] = tr;
        const ti = im[k * n + c];
        im[k * n + c] = im[pivot * n + c];
        im[pivot * n + c] = ti;
      }
      arg += Math.PI;
    }
    const pr = re[k * n + k];
    const pi = im[k * n + k];
    logAbs += 0.5 * Math.log(best);
    arg += Math.atan2(pi, pr);
    for (let i = k + 1; i < n; i++) {
      const xr = re[i * n + k];
      const xi = im[i * n + k];
      if (xr === 0 && xi === 0) continue;
      const fr = (xr * pr + xi * pi) / best;
      const fi = (xi * pr - xr * pi) / best;
      for (let c = k + 1; c < n; c++) {
        re[i * n + c] -= fr * re[k * n + c] - fi * im[k * n + c];
        im[i * n + c] -= fr * im[k * n + c] + fi * re[k * n + c];
      }
    }
  }
  return { logAbs, arg };
}

/** I − e^(−iφ) U. */
function oneMinusRotated(u: ComplexMatrix, phi: number): ComplexMatrix {
  const { n } = u;
  const c = Math.cos(phi);
  const s = -Math.sin(phi);
  const out: ComplexMatrix = { n, re: new Float64Array(n * n), im: new Float64Array(n * n) };
  for (let i = 0; i < n * n; i++) {
    out.re[i] = -(u.re[i] * c - u.im[i] * s);
    out.im[i] = -(u.re[i] * s + u.im[i] * c);
  }
  for (let i = 0; i < n; i++) out.re[i * n + i] += 1;
  return out;
}

/** ln|det(I − U e^(−iφ))|: the logarithm of the size of the characteristic polynomial at the angle φ. */
export function logAbsCharacteristic(u: ComplexMatrix, phi = 0): number {
  return logDeterminantInPlace(oneMinusRotated(u, phi)).logAbs;
}

/** A unitarily similar matrix that is zero below the first subdiagonal (same eigenvalues). */
function hessenberg(u: ComplexMatrix): ComplexMatrix {
  const { n } = u;
  const h: ComplexMatrix = { n, re: Float64Array.from(u.re), im: Float64Array.from(u.im) };
  for (let k = 0; k + 2 < n; k++) {
    const { vr, vi, v2 } = reflector(h, k, k + 1);
    reflectLeft(h, vr, vi, v2, k + 1);
    reflectRight(h, vr, vi, v2, k + 1);
    for (let i = k + 2; i < n; i++) {
      h.re[i * n + k] = 0;
      h.im[i * n + k] = 0;
    }
  }
  return h;
}

/**
 * The eigenangles θ₁ ≤ … ≤ θ_N in [0, 2π) of a unitary matrix, found the way
 * the zeros of zeta are: the characteristic polynomial, multiplied by a known
 * phase, is a real function of the angle,
 *   Z_U(φ) = ∏ 2 sin((φ − θ_j)/2) = ± (−i)^N e^(iNφ/2) det(U)^(−½) det(I − U e^(−iφ)),
 * and its sign changes are the eigenangles. The scan is refined until all N
 * have been found.
 */
export function eigenangles(u: ComplexMatrix): number[] {
  const { n } = u;
  const h = hessenberg(u);
  const detU = logDeterminantInPlace({ n, re: Float64Array.from(h.re), im: Float64Array.from(h.im) });
  const z = (phi: number) => {
    const d = logDeterminantInPlace(oneMinusRotated(h, phi));
    if (d.logAbs === -Infinity) return 0;
    return Math.exp(d.logAbs) * Math.cos(d.arg - (n * Math.PI) / 2 + (n * phi - detU.arg) / 2);
  };
  let angles: number[] = [];
  for (let resolution = 8; resolution <= 2048; resolution *= 4) {
    angles = [];
    const cells = resolution * n;
    let previous = 0;
    let zPrevious = z(0);
    for (let i = 1; i <= cells; i++) {
      const phi = (TWO_PI * i) / cells;
      const zNext = z(phi);
      if (zPrevious === 0) angles.push(previous);
      else if (zPrevious * zNext < 0) angles.push(findRoot(z, previous, phi, 1e-13));
      previous = phi;
      zPrevious = zNext;
    }
    if (angles.length === n) break;
  }
  return angles;
}

/** |det(I − U e^(−iφ))| = ∏ |2 sin((φ − θ_j)/2)| from the eigenangles. */
export function characteristicAbs(angles: ArrayLike<number>, phi: number): number {
  let product = 1;
  for (let j = 0; j < angles.length; j++) product *= Math.abs(2 * Math.sin((phi - angles[j]) / 2));
  return product;
}

/**
 * The variance of ln|det(I − U)| over Haar-random N × N unitary matrices,
 * exactly: ½ Σ_{j=1}^{N} ψ′(j), with ψ′ the trigamma function (ψ′(1) = π²/6,
 * ψ′(j + 1) = ψ′(j) − 1/j²). It follows from Keating and Snaith's formula
 * E|det(I − U)|^s = ∏_{j=1}^{N} Γ(j) Γ(j + s)/Γ(j + s/2)², and is
 * ½(ln N + 1 + γ) + O(1/N²). The mean is exactly zero.
 */
export function logDetVariance(N: number): number {
  let trigamma = (Math.PI * Math.PI) / 6;
  let sum = 0;
  for (let j = 1; j <= N; j++) {
    sum += trigamma;
    trigamma -= 1 / (j * j);
  }
  return sum / 2;
}

/**
 * E|det(I − U)|^(2k) over Haar-random N × N unitary matrices, for whole k:
 * ∏_{j=1}^{N} Γ(j) Γ(j + 2k)/Γ(j + k)² (Keating and Snaith, 2000). For k = 1
 * it is N + 1; for large N it is g_k N^(k²)/(k²)!.
 */
export function unitaryMoment(N: number, k: number): number {
  let product = 1;
  for (let j = 1; j <= N; j++) for (let i = 0; i < k; i++) product *= (j + k + i) / (j + i);
  return product;
}

/**
 * Keating and Snaith's constant g_k = (k²)! ∏_{j=0}^{k−1} j!/(j + k)!: 1, 2,
 * 42, 24024, … for k = 1, 2, 3, 4. The conjecture for the moments of zeta is
 * that the mean of |ζ(½ + it)|^(2k) up to T is a_k g_k/(k²)! · ln^(k²) T to
 * leading order, with a_k the arithmetic factor below.
 */
export function keatingSnaithConstant(k: number): number {
  let value = 1;
  for (let m = 2; m <= k * k; m++) value *= m;
  let factorial = 1; // j!
  let shifted = 1; // (j + k)!
  for (let m = 2; m <= k; m++) shifted *= m;
  for (let j = 0; j < k; j++) {
    if (j > 0) {
      factorial *= j;
      shifted *= j + k;
    }
    value *= factorial / shifted;
  }
  return Math.round(value);
}

/**
 * The arithmetic factor a_k = ∏_p (1 − 1/p)^(k²) Σ_{m ≥ 0} C(m + k − 1, m)² p^(−m)
 * of the moment conjecture, as a product over the given primes. a₁ = 1 and
 * a₂ = 6/π².
 */
export function arithmeticFactor(k: number, primes: ArrayLike<number>): number {
  let log = 0;
  for (let i = 0; i < primes.length; i++) {
    const p = primes[i];
    let series = 1;
    let binomial = 1;
    let power = 1;
    for (let m = 1; m < 80; m++) {
      binomial *= (m + k - 1) / m;
      power /= p;
      const term = binomial * binomial * power;
      series += term;
      if (term < 1e-17 * series) break;
    }
    log += k * k * Math.log1p(-1 / p) + Math.log(series);
  }
  return Math.exp(log);
}

// ---------------------------------------------------------------------------
// 4. The size of zeta on the critical line
// ---------------------------------------------------------------------------

/** ln|ζ(½ + it)| at a height t chosen uniformly in [T, 2T]. */
export function sampleLogAbsZeta(T: number, rng: Rng): number {
  return Math.log(Math.abs(fastZ(T * (1 + rng.uniform()))));
}

/**
 * Selberg's central limit theorem (1946): for t random in [T, 2T],
 * ln|ζ(½ + it)| is approximately Gaussian with mean 0 and this variance,
 * ½ ln ln T, as T → ∞.
 */
export function selbergVariance(T: number): number {
  return 0.5 * Math.log(Math.log(T));
}

/** The matrix size that matches the density of zeros at height T: N = ln(T/2π). */
export function matchingMatrixSize(T: number): number {
  return Math.log(T / TWO_PI);
}

/** Mean and variance of a sample. */
export function meanAndVariance(values: ArrayLike<number>, count = values.length): { mean: number; variance: number } {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += values[i];
  const mean = sum / count;
  let sq = 0;
  for (let i = 0; i < count; i++) sq += (values[i] - mean) ** 2;
  return { mean, variance: sq / Math.max(1, count - 1) };
}

/** Running integrals ∫₀^t |ζ(½ + iu)|² du and ∫₀^t |ζ(½ + iu)|⁴ du, by Simpson's rule. */
export interface MomentRun {
  t: number;
  step: number;
  second: number;
  fourth: number;
  /** Z(t)² at the current height. */
  last: number;
}

export function makeMomentRun(step = 0.04): MomentRun {
  const z = fastZ(0);
  return { t: 0, step, second: 0, fourth: 0, last: z * z };
}

/** Advance the integrals by `panels` Simpson panels, each two steps wide. */
export function advanceMomentRun(run: MomentRun, panels: number): void {
  const h = run.step;
  for (let i = 0; i < panels; i++) {
    const zm = fastZ(run.t + h);
    const ze = fastZ(run.t + 2 * h);
    const mid = zm * zm;
    const end = ze * ze;
    run.second += (h / 3) * (run.last + 4 * mid + end);
    run.fourth += (h / 3) * (run.last * run.last + 4 * mid * mid + end * end);
    run.last = end;
    run.t += 2 * h;
  }
}

/**
 * The second moment with its lower-order term: ∫₀^T |ζ(½ + it)|² dt =
 * T ln(T/2π) + (2γ − 1)T + E(T). The leading term T ln T is Hardy and
 * Littlewood's (1918); the full main term is Ingham's (1926), and the error
 * E(T) is known to be far smaller than T.
 */
export function secondMomentPrediction(T: number): number {
  return T * Math.log(T / TWO_PI) + (2 * EULER_GAMMA - 1) * T;
}

/**
 * The polynomial P₂ of the fourth moment, ∫₀^T |ζ(½ + it)|⁴ dt = ∫₀^T
 * P₂(ln(t/2π)) dt + (smaller): coefficients of x⁴ … x⁰ as printed by Conrey,
 * Farmer, Keating, Rubinstein and Snaith (2005). The leading one is 1/(2π²)
 * (Ingham, 1926); that a polynomial of degree four gives the main term with a
 * power saving was proved by Heath-Brown (1979).
 */
export const FOURTH_MOMENT_POLYNOMIAL = [
  0.0506605918211689, 0.698869884878980, 2.42596219884668, 3.22790796490125, 1.31242438596167,
];

/** ∫₀^T P₂(ln(t/2π)) dt in closed form. */
export function fourthMomentPrediction(T: number): number {
  const L = Math.log(T / TWO_PI);
  let total = 0;
  FOURTH_MOMENT_POLYNOMIAL.forEach((coefficient, index) => {
    const m = 4 - index;
    // ∫₀^T ln^m(t/2π) dt = T Σ_j (−1)^j m!/(m − j)! L^(m − j)
    let term = 1;
    let integral = 0;
    for (let j = 0; j <= m; j++) {
      integral += term * L ** (m - j);
      term *= -(m - j);
    }
    total += coefficient * T * integral;
  });
  return total;
}

/** The leading terms alone: T ln T for the second moment and (T/2π²) ln⁴ T for the fourth. */
export function momentLeadingTerm(k: 1 | 2, T: number): number {
  const L = Math.log(T);
  return k === 1 ? T * L : (T * L ** 4) / (2 * Math.PI * Math.PI);
}

// ---------------------------------------------------------------------------
// 5. The de Bruijn–Newman family
// ---------------------------------------------------------------------------

/**
 * Φ(u) = Σ_{n ≥ 1} (2π²n⁴e^(9u) − 3πn²e^(5u)) exp(−πn²e^(4u)): positive, even
 * (which is the functional equation of zeta in disguise) and decaying like
 * exp(−πe^(4|u|)).
 */
export function phiKernel(u: number): number {
  return phiComplex(u, 0).re;
}

/** Φ at the complex point u + iv, |v| < π/8. */
function phiComplex(u: number, v: number): Complex {
  const e4 = Math.exp(4 * u);
  const e5 = Math.exp(5 * u);
  const e9 = Math.exp(9 * u);
  const c4 = Math.cos(4 * v);
  const s4 = Math.sin(4 * v);
  const c5 = Math.cos(5 * v);
  const s5 = Math.sin(5 * v);
  const c9 = Math.cos(9 * v);
  const s9 = Math.sin(9 * v);
  let re = 0;
  let im = 0;
  for (let n = 1; n < 200; n++) {
    const a = Math.PI * n * n * e4;
    const size = Math.exp(-a * c4);
    const big = 2 * Math.PI * Math.PI * n ** 4 * e9;
    const small = 3 * Math.PI * n * n * e5;
    if (size * big < 1e-320) break;
    const er = size * Math.cos(a * s4);
    const ei = -size * Math.sin(a * s4);
    const cr = big * c9 - small * c5;
    const ci = big * s9 - small * s5;
    re += cr * er - ci * ei;
    im += cr * ei + ci * er;
  }
  return { re, im };
}

/**
 * Quadrature for H_t(x) = ∫₀^∞ e^(tu²) Φ(u) cos(xu) du. On the real axis the
 * integral is a sum of terms of size one that cancel down to something of
 * size e^(−πx/8), which double precision cannot follow past x ≈ 80. Φ is
 * analytic in the strip |Im u| < π/8, so the path is moved up to Im u = θ:
 *   H_t(x) = Re ∫₀^∞ e^(t(u + iθ)²) Φ(u + iθ) e^(ix(u + iθ)) du,
 * and the factor e^(−xθ) comes out in front with almost nothing left to
 * cancel. The trapezoidal rule then converges geometrically.
 */
const SHIFT = Math.PI / 8 - 0.1;
const NODE_STEP = 0.008;
const NODE_COUNT = 164;
let nodes: { wr: Float64Array; wi: Float64Array } | null = null;

function quadratureNodes() {
  if (!nodes) {
    const wr = new Float64Array(NODE_COUNT);
    const wi = new Float64Array(NODE_COUNT);
    for (let j = 0; j < NODE_COUNT; j++) {
      const value = phiComplex(j * NODE_STEP, SHIFT);
      const weight = j === 0 ? NODE_STEP / 2 : NODE_STEP;
      wr[j] = value.re * weight;
      wi[j] = value.im * weight;
    }
    nodes = { wr, wi };
  }
  return nodes;
}

/** How many points the quadrature for H_t(x) uses. */
export const HEAT_QUADRATURE_POINTS = NODE_COUNT;

/**
 * e^(xθ) times H_t(x), ∂H_t/∂x and ∂H_t/∂t: the integrals without the
 * decaying factor in front (it does not change signs, zeros or ratios).
 */
function heatSums(t: number, x: number): { h: number; dx: number; dt: number } {
  const { wr, wi } = quadratureNodes();
  let h = 0;
  let dx = 0;
  let dt = 0;
  const w2i0 = 2 * SHIFT;
  for (let j = 0; j < NODE_COUNT; j++) {
    const u = j * NODE_STEP;
    const size = Math.exp(t * (u * u - SHIFT * SHIFT));
    const phase = (2 * t * SHIFT + x) * u;
    const c = size * Math.cos(phase);
    const s = size * Math.sin(phase);
    const re = wr[j] * c - wi[j] * s;
    const im = wr[j] * s + wi[j] * c;
    h += re;
    // times i(u + iθ)
    dx += -SHIFT * re - u * im;
    // times (u + iθ)²
    dt += (u * u - SHIFT * SHIFT) * re - w2i0 * u * im;
  }
  return { h, dx, dt };
}

/**
 * H_t(x) = ∫₀^∞ e^(tu²) Φ(u) cos(xu) du. At t = 0 it is ξ(½ + ix/2)/8, so
 * its zeros are at x = 2γ; all its zeros are real exactly when t ≥ Λ, the de
 * Bruijn–Newman constant.
 */
export function heatH(t: number, x: number): number {
  return Math.exp(-Math.abs(x) * SHIFT) * heatSums(t, Math.abs(x)).h;
}

/** H_t(x) with its exponential decay taken out: e^(θ|x|) H_t(x), θ = π/8 − 0.1. Same sign and zeros. */
export function heatHScaled(t: number, x: number): number {
  return heatSums(t, Math.abs(x)).h;
}

/** The real zeros of H_t in (0, xMax], by sign changes on a grid of `cell` and refinement. */
export function heatZeros(t: number, xMax: number, cell = 0.1): number[] {
  const zeros: number[] = [];
  const f = (x: number) => heatSums(t, x).h;
  const cells = Math.ceil(xMax / cell);
  let previous = 0;
  let fPrevious = f(0);
  for (let i = 1; i <= cells; i++) {
    const x = (xMax * i) / cells;
    const fNext = f(x);
    if (fPrevious * fNext < 0) zeros.push(findRoot(f, previous, x, 1e-11));
    previous = x;
    fPrevious = fNext;
  }
  return zeros;
}

/**
 * The speed dx/dt of a real zero of H_t at x, measured directly: H_t(x(t)) = 0
 * gives dx/dt = −(∂H/∂t)/(∂H/∂x), both by quadrature.
 */
export function heatZeroVelocity(t: number, x: number): number {
  const { dx, dt } = heatSums(t, x);
  return -dt / dx;
}

/**
 * The zeros of H_t as particles. H_t satisfies the backward heat equation
 * ∂H/∂t = −∂²H/∂x², and its zeros obey
 *   dx_k/dt = 2 Σ_{j ≠ k} 1/(x_k − x_j),
 * the sum over every other zero, taken symmetrically (H_t is even, so the
 * zeros come as ±x). Here the positive zeros up to some height are tracked;
 * each is summed against the others and against all the mirror images, and
 * the zeros beyond the last one tracked are replaced by their smooth density
 * (1/4π) ln(x/4π).
 *
 * Two zeros that approach one another going backward in time collide and
 * leave the real axis as a complex-conjugate pair, where the velocities are
 * infinite. A close pair is therefore carried as its midpoint s and the
 * square q of half its separation, which move smoothly through the collision:
 *   ds/dt = Σ_w [1/(a − w) + 1/(b − w)],   dq/dt = 2 − 4q Σ_w 1/((a − w)(b − w)),
 * with a, b = s ± √q and w over everything else. q < 0 is a complex pair
 * s ± i√(−q).
 */
export interface ZeroFlow {
  t: number;
  /** Zeros tracked singly (real, positive, increasing). */
  singles: number[];
  /** Close or collided pairs. */
  pairs: { s: number; q: number }[];
  /** Beyond this x the zeros are a smooth density. */
  tailFrom: number;
}

export function makeZeroFlow(zeros: ArrayLike<number>, t = 0): ZeroFlow {
  const singles = Array.from(zeros);
  const n = singles.length;
  // The smooth count of zeros of H₀ up to x is that of zeta up to x/2; the tail starts where it reaches n.
  const top = singles[n - 1];
  const tailFrom = findRoot((x) => zeroCountSmooth(x / 2) - n, top - 20, top + 20, 1e-9);
  return { t, singles, pairs: [], tailFrom };
}

/** The pull of the smooth density of zeros beyond `from` (and their mirror images) on a zero at x. */
function tailVelocity(position: number, from: number): number {
  // The last few tracked zeros sit against the tail, where the series below stops converging; they
  // are held back from it. Their own paths are not accurate, and they are far from the zeros shown.
  const x = Math.min(position, 0.97 * from);
  const L = Math.log(from / (4 * Math.PI));
  const r = (x / from) ** 2;
  let power = 1 / from;
  let sum = 0;
  for (let m = 0; m < 400; m++) {
    const k = 2 * m + 1;
    const term = power * (L / k + 1 / (k * k));
    sum += term;
    if (term < 1e-16 * sum) break;
    power *= r;
  }
  return (-4 * x * sum) / (4 * Math.PI);
}

function flowDerivative(singles: number[], pairs: { s: number; q: number }[], tailFrom: number) {
  // Every tracked zero as a complex number.
  const count = singles.length + 2 * pairs.length;
  const zr = new Float64Array(count);
  const zi = new Float64Array(count);
  for (let i = 0; i < singles.length; i++) zr[i] = singles[i];
  pairs.forEach(({ s, q }, p) => {
    const i = singles.length + 2 * p;
    const root = Math.sqrt(Math.abs(q));
    zr[i] = q >= 0 ? s + root : s;
    zi[i] = q >= 0 ? 0 : root;
    zr[i + 1] = q >= 0 ? s - root : s;
    zi[i + 1] = q >= 0 ? 0 : -root;
  });
  const dSingles = new Array<number>(singles.length);
  for (let k = 0; k < singles.length; k++) {
    const x = zr[k];
    let sum = 0;
    for (let j = 0; j < count; j++) {
      // Re 1/(x − w) and Re 1/(x + w) for the mirror image −w.
      const im2 = zi[j] * zi[j];
      if (j !== k) {
        const d = x - zr[j];
        sum += d / (d * d + im2);
      }
      const m = x + zr[j];
      sum += m / (m * m + im2);
    }
    dSingles[k] = 2 * sum + tailVelocity(x, tailFrom);
  }
  const dPairs = pairs.map(({ s, q }, p) => {
    const i = singles.length + 2 * p;
    let ds = 0;
    let dq = 0;
    for (let j = 0; j < count; j++) {
      for (let mirror = 0; mirror < 2; mirror++) {
        if (mirror === 0 && (j === i || j === i + 1)) continue;
        const wr = mirror ? -zr[j] : zr[j];
        const wi = zi[j];
        // (a − w)(b − w) = (s − w)² − q, complex.
        const er = s - wr;
        const ei = -wi;
        const pr = er * er - ei * ei - q;
        const pi = 2 * er * ei;
        const size = pr * pr + pi * pi;
        // 1/(a − w) + 1/(b − w) = 2(s − w)/((s − w)² − q)
        ds += (2 * (er * pr + ei * pi)) / size;
        dq += pr / size;
      }
    }
    return { s: ds + tailVelocity(s, tailFrom), q: 2 - 4 * q * dq };
  });
  return { dSingles, dPairs };
}

/** Gap below which two neighbouring zeros are carried as a pair when time runs backward. */
const PAIR_GAP = 0.8;

/** Advance the flow by dt (which may be negative) with one fourth-order Runge–Kutta step. */
export function stepZeroFlow(flow: ZeroFlow, dt: number): void {
  const shift = (base: ZeroFlow['singles'], basePairs: ZeroFlow['pairs'], d: ReturnType<typeof flowDerivative>, h: number) => ({
    singles: base.map((x, i) => x + h * d.dSingles[i]),
    pairs: basePairs.map((p, i) => ({ s: p.s + h * d.dPairs[i].s, q: p.q + h * d.dPairs[i].q })),
  });
  const { singles, pairs, tailFrom } = flow;
  const k1 = flowDerivative(singles, pairs, tailFrom);
  const s2 = shift(singles, pairs, k1, dt / 2);
  const k2 = flowDerivative(s2.singles, s2.pairs, tailFrom);
  const s3 = shift(singles, pairs, k2, dt / 2);
  const k3 = flowDerivative(s3.singles, s3.pairs, tailFrom);
  const s4 = shift(singles, pairs, k3, dt);
  const k4 = flowDerivative(s4.singles, s4.pairs, tailFrom);
  flow.singles = singles.map(
    (x, i) => x + (dt / 6) * (k1.dSingles[i] + 2 * k2.dSingles[i] + 2 * k3.dSingles[i] + k4.dSingles[i]),
  );
  flow.pairs = pairs.map((p, i) => ({
    s: p.s + (dt / 6) * (k1.dPairs[i].s + 2 * k2.dPairs[i].s + 2 * k3.dPairs[i].s + k4.dPairs[i].s),
    q: p.q + (dt / 6) * (k1.dPairs[i].q + 2 * k2.dPairs[i].q + 2 * k3.dPairs[i].q + k4.dPairs[i].q),
  }));
  flow.t += dt;
  // A pair that has drawn well apart again goes back to being two single zeros.
  for (let p = flow.pairs.length - 1; p >= 0; p--) {
    const { s, q } = flow.pairs[p];
    if (q > PAIR_GAP * PAIR_GAP) {
      flow.pairs.splice(p, 1);
      flow.singles.push(s - Math.sqrt(q), s + Math.sqrt(q));
    }
  }
  flow.singles.sort((a, b) => a - b);
  // Any two neighbours that have come close are handed over to the pair variables.
  for (let i = flow.singles.length - 2; i >= 0; i--) {
    const a = flow.singles[i];
    const b = flow.singles[i + 1];
    if (b !== undefined && b - a < PAIR_GAP) {
      flow.pairs.push({ s: (a + b) / 2, q: ((b - a) / 2) ** 2 });
      flow.singles.splice(i, 2);
      i--;
    }
  }
}

/**
 * How unevenly a run of zeros is spaced: the mean of |ln(g₂/g₁)| over
 * consecutive gaps g₁, g₂. It is zero for an arithmetic progression and does
 * not mind the gaps shrinking slowly with height.
 */
export function gapRoughness(zeros: ArrayLike<number>): number {
  let sum = 0;
  let count = 0;
  for (let i = 2; i < zeros.length; i++) {
    sum += Math.abs(Math.log((zeros[i] - zeros[i - 1]) / (zeros[i - 1] - zeros[i - 2])));
    count++;
  }
  return count ? sum / count : NaN;
}

/** One tracked zero: real when im = 0, otherwise the upper member of a complex-conjugate pair. */
export interface FlowZero {
  re: number;
  im: number;
}

/** The zeros of a flow with real part up to xMax: real ones, and one of each complex pair. */
export function flowZeros(flow: ZeroFlow, xMax: number): FlowZero[] {
  const out: FlowZero[] = [];
  for (const x of flow.singles) if (x <= xMax) out.push({ re: x, im: 0 });
  for (const { s, q } of flow.pairs) {
    if (s > xMax) continue;
    if (q >= 0) out.push({ re: s - Math.sqrt(q), im: 0 }, { re: s + Math.sqrt(q), im: 0 });
    else out.push({ re: s, im: Math.sqrt(-q) });
  }
  return out.sort((a, b) => a.re - b.re);
}

/**
 * A toy with the same structure: replace Φ by two point masses, a at u = 0
 * and 1 at u = 1, so that H_t(x) = a + e^t cos x. Its zeros solve
 * cos x = −a e^(−t): real exactly when t ≥ ln a, which is this toy's de
 * Bruijn–Newman constant. Returns the zeros nearest x = π as π ± offset
 * (real) or π ± i·offset (complex).
 */
export function toyHeatZeros(a: number, t: number): { real: boolean; offset: number } {
  const c = a * Math.exp(-t);
  if (c <= 1) return { real: true, offset: Math.acos(c) };
  return { real: false, offset: Math.acosh(c) };
}

/** The toy function a + e^t cos x. */
export function toyHeat(a: number, t: number, x: number): number {
  return a + Math.exp(t) * Math.cos(x);
}
