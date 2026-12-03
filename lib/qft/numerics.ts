/**
 * Numerical tools shared by the Quantum Field Theory lessons: seeded random
 * numbers, error bars for Monte Carlo data, quadrature, a fast Fourier
 * transform and eigen-solvers for symmetric and Hermitian matrices.
 */

export interface Rng {
  /** Uniform on [0, 1). */
  uniform(): number;
  /** Standard normal. */
  gaussian(): number;
  /** Uniform integer in [0, n). */
  int(n: number): number;
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const uniform = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare: number | null = null;
  const gaussian = () => {
    if (spare !== null) {
      const s = spare;
      spare = null;
      return s;
    }
    let u = 0;
    while (u < 1e-300) u = uniform();
    const r = Math.sqrt(-2 * Math.log(u));
    const theta = 2 * Math.PI * uniform();
    spare = r * Math.sin(theta);
    return r * Math.cos(theta);
  };
  return { uniform, gaussian, int: (n) => Math.floor(uniform() * n) };
}

export function mean(xs: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i];
  return xs.length ? s / xs.length : NaN;
}

/** Unbiased sample variance. */
export function variance(xs: ArrayLike<number>): number {
  const n = xs.length;
  if (n < 2) return NaN;
  const m = mean(xs);
  let s = 0;
  for (let i = 0; i < n; i++) s += (xs[i] - m) ** 2;
  return s / (n - 1);
}

/**
 * Average consecutive measurements into `bins` blocks. Successive Monte Carlo
 * configurations are correlated; blocks longer than the correlation time are
 * nearly independent, so errors computed from blocks are honest.
 */
function binned(xs: ArrayLike<number>, bins: number): number[] {
  const size = Math.floor(xs.length / bins);
  const out: number[] = [];
  if (size < 1) return out;
  for (let b = 0; b < bins; b++) {
    let s = 0;
    for (let i = 0; i < size; i++) s += xs[b * size + i];
    out.push(s / size);
  }
  return out;
}

/** Mean and standard error from binned data. */
export function meanAndError(xs: ArrayLike<number>, bins = 20): { mean: number; error: number } {
  const b = binned(xs, Math.min(bins, xs.length));
  if (b.length < 2) return { mean: mean(xs), error: NaN };
  return { mean: mean(b), error: Math.sqrt(variance(b) / b.length) };
}

/**
 * Jackknife estimate and error of any function of the sample means of several
 * observables. `series[k]` is the time series of observable k (equal lengths);
 * `f` maps the vector of means to the quantity of interest (a ratio, a
 * logarithm, a fitted mass). Data are binned first.
 */
export function jackknife(
  series: ArrayLike<number>[],
  f: (means: number[]) => number,
  bins = 20,
): { value: number; error: number } {
  const blocks = series.map((s) => binned(s, Math.min(bins, s.length)));
  const nb = blocks[0].length;
  const totals = blocks.map((b) => b.reduce((a, x) => a + x, 0));
  const value = f(totals.map((t) => t / nb));
  if (nb < 2) return { value, error: NaN };
  const leaveOneOut: number[] = [];
  for (let j = 0; j < nb; j++) {
    leaveOneOut.push(f(totals.map((t, k) => (t - blocks[k][j]) / (nb - 1))));
  }
  const m = mean(leaveOneOut);
  let s = 0;
  for (const x of leaveOneOut) s += (x - m) ** 2;
  return { value, error: Math.sqrt(((nb - 1) / nb) * s) };
}

/**
 * Integrated autocorrelation time, in units of one measurement, with the
 * usual self-consistent window (stop summing at lag 6τ). τ = 0.5 means
 * independent samples.
 */
export function autocorrelationTime(xs: ArrayLike<number>): number {
  const n = xs.length;
  const m = mean(xs);
  let c0 = 0;
  for (let i = 0; i < n; i++) c0 += (xs[i] - m) ** 2;
  c0 /= n;
  if (!(c0 > 0)) return 0.5;
  let tau = 0.5;
  for (let lag = 1; lag < n / 2; lag++) {
    let c = 0;
    for (let i = 0; i + lag < n; i++) c += (xs[i] - m) * (xs[i + lag] - m);
    c /= n - lag;
    tau += c / c0;
    if (lag >= 6 * tau) break;
  }
  return Math.max(tau, 0.5);
}

/** Composite Simpson rule with n (rounded up to even) intervals. */
export function integrate(f: (x: number) => number, a: number, b: number, n = 2000): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let s = f(a) + f(b);
  for (let i = 1; i < m; i++) s += f(a + i * h) * (i % 2 === 1 ? 4 : 2);
  return (s * h) / 3;
}

/**
 * In-place radix-2 fast Fourier transform of a complex sequence held as two
 * real arrays. Forward convention: X_k = Σ x_j e^(−2πi jk/N); the inverse
 * divides by N. The length must be a power of two.
 */
export function fft(re: Float64Array | number[], im: Float64Array | number[], inverse = false): void {
  const n = re.length;
  if (n & (n - 1)) throw new Error('fft: length must be a power of two');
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
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci;
        const xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/** Two-dimensional FFT of an nx × ny array stored row-major (index = x + nx·y). */
export function fft2(re: Float64Array, im: Float64Array, nx: number, ny: number, inverse = false): void {
  const rr = new Float64Array(nx);
  const ri = new Float64Array(nx);
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      rr[x] = re[x + nx * y];
      ri[x] = im[x + nx * y];
    }
    fft(rr, ri, inverse);
    for (let x = 0; x < nx; x++) {
      re[x + nx * y] = rr[x];
      im[x + nx * y] = ri[x];
    }
  }
  const cr = new Float64Array(ny);
  const ci = new Float64Array(ny);
  for (let x = 0; x < nx; x++) {
    for (let y = 0; y < ny; y++) {
      cr[y] = re[x + nx * y];
      ci[y] = im[x + nx * y];
    }
    fft(cr, ci, inverse);
    for (let y = 0; y < ny; y++) {
      re[x + nx * y] = cr[y];
      im[x + nx * y] = ci[y];
    }
  }
}

export interface Eigen {
  /** Eigenvalues in ascending order. */
  values: number[];
  /** vectors[k] is the unit eigenvector for values[k]. */
  vectors: number[][];
}

/**
 * Eigenvalues and eigenvectors of a real symmetric matrix by cyclic Jacobi
 * rotations. Reliable for the sizes the demos use (n up to a few hundred).
 */
export function symmetricEigen(matrix: number[][], withVectors = true): Eigen {
  const n = matrix.length;
  const a = matrix.map((row) => Float64Array.from(row));
  const v: Float64Array[] = [];
  if (withVectors) {
    for (let i = 0; i < n; i++) {
      const row = new Float64Array(n);
      row[i] = 1;
      v.push(row);
    }
  }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    let diag = 0;
    for (let i = 0; i < n; i++) {
      diag += a[i][i] * a[i][i];
      for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    }
    if (off <= 1e-26 * (diag + off) || off === 0) break;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = a[p][q];
        if (Math.abs(apq) < 1e-300) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * apq);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        if (withVectors) {
          for (let k = 0; k < n; k++) {
            const vkp = v[k][p];
            const vkq = v[k][q];
            v[k][p] = c * vkp - s * vkq;
            v[k][q] = s * vkp + c * vkq;
          }
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  return {
    values: order.map((i) => a[i][i]),
    vectors: withVectors ? order.map((i) => Array.from({ length: n }, (_, k) => v[k][i])) : [],
  };
}

/**
 * Eigenvalues (ascending) of a Hermitian matrix H = A + iB given by its real
 * part A (symmetric) and imaginary part B (antisymmetric). Uses the real
 * symmetric embedding [[A, −B], [B, A]], whose spectrum is that of H with
 * every eigenvalue doubled.
 */
export function hermitianEigenvalues(a: number[][], b: number[][]): number[] {
  const n = a.length;
  const m: number[][] = [];
  for (let i = 0; i < 2 * n; i++) {
    const row = new Array<number>(2 * n);
    for (let j = 0; j < 2 * n; j++) {
      const ii = i % n;
      const jj = j % n;
      if (i < n && j < n) row[j] = a[ii][jj];
      else if (i >= n && j >= n) row[j] = a[ii][jj];
      else if (i < n) row[j] = -b[ii][jj];
      else row[j] = b[ii][jj];
    }
    m.push(row);
  }
  const all = symmetricEigen(m, false).values;
  const out: number[] = [];
  for (let i = 0; i < all.length; i += 2) out.push((all[i] + all[i + 1]) / 2);
  return out;
}
