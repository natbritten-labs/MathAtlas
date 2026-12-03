/**
 * The path integral for one particle of unit mass on a line, with ħ = 1.
 *
 * Real time: the action of a time-sliced path, the path of stationary action,
 * closed-form propagators, and the time-sliced path integral evaluated exactly
 * by multiplying short-time kernels on a grid of positions.
 *
 * Imaginary time: Metropolis sampling of periodic paths with lattice spacing
 * a, the exact answers for that same lattice from its transfer matrix, the
 * continuum answers from diagonalising the Hamiltonian, and the kinks
 * (instantons) of a double well.
 */
import { type Complex, I, ONE, cdiv, cexp, cis, cmul, complex, cscale, csqrt, csub } from './complex';
import { type Rng, integrate, jackknife, symmetricEigen } from './numerics';

export type Potential = (x: number) => number;

// ---------------------------------------------------------------------------
// Real time
// ---------------------------------------------------------------------------

/**
 * Action of a path given at equally spaced times, S = Σ [½ (Δx)²/dt − dt V],
 * with the potential averaged over the two ends of each step.
 */
export function pathAction(xs: ArrayLike<number>, dt: number, V: Potential): number {
  let s = 0;
  for (let j = 0; j + 1 < xs.length; j++) {
    const dx = xs[j + 1] - xs[j];
    s += (0.5 * dx * dx) / dt - 0.5 * dt * (V(xs[j]) + V(xs[j + 1]));
  }
  return s;
}

/**
 * The path of stationary action through `segments` time steps between fixed
 * ends: the solution of the discrete equation of motion
 * x(j+1) − 2x(j) + x(j−1) = −dt² V′(x(j)), found by Newton's method.
 */
export function stationaryPath(
  xa: number,
  xb: number,
  T: number,
  segments: number,
  dV: Potential,
  d2V: Potential,
): number[] {
  const n = segments;
  const dt = T / n;
  const x = Array.from({ length: n + 1 }, (_, j) => xa + ((xb - xa) * j) / n);
  const m = n - 1;
  if (m < 1) return x;
  const diag = new Float64Array(m);
  const rhs = new Float64Array(m);
  for (let iter = 0; iter < 40; iter++) {
    let size = 0;
    for (let j = 1; j < n; j++) {
      rhs[j - 1] = -(x[j + 1] - 2 * x[j] + x[j - 1] + dt * dt * dV(x[j]));
      diag[j - 1] = -2 + dt * dt * d2V(x[j]);
      size = Math.max(size, Math.abs(rhs[j - 1]));
    }
    if (size < 1e-13) break;
    // Thomas algorithm; the off-diagonal entries are all 1.
    const c = new Float64Array(m);
    c[0] = 1 / diag[0];
    rhs[0] /= diag[0];
    for (let i = 1; i < m; i++) {
      const denom = diag[i] - c[i - 1];
      c[i] = 1 / denom;
      rhs[i] = (rhs[i] - rhs[i - 1]) / denom;
    }
    for (let i = m - 2; i >= 0; i--) rhs[i] -= c[i] * rhs[i + 1];
    for (let j = 1; j < n; j++) x[j] += rhs[j - 1];
  }
  return x;
}

/**
 * Eigenvalues of the second variation of the sliced action about a path, for
 * a potential of constant curvature V″ = omega2 (zero for a free particle or
 * a uniform force). Mode k is the shape sin(πkj/n) on the interior nodes.
 */
export function actionCurvatures(segments: number, dt: number, omega2: number): number[] {
  const out: number[] = [];
  for (let k = 1; k < segments; k++) {
    out.push((2 - 2 * Math.cos((Math.PI * k) / segments)) / dt - dt * omega2);
  }
  return out;
}

/**
 * The exact average of e^(iδS/ħ) when every mode of the deviation from the
 * stationary path is an independent Gaussian of standard deviation sigma and
 * δS = ½ Σ c(k) q(k)²: the product of (1 − i σ² c(k)/ħ)^(−1/2). This is what
 * brute-force sampling of wide random paths is trying to estimate.
 */
export function gaussianPhaseAverage(curvatures: readonly number[], sigma: number, hbar = 1): Complex {
  let modulus = 1;
  let phase = 0;
  for (const c of curvatures) {
    const t = (sigma * sigma * c) / hbar;
    modulus *= (1 + t * t) ** -0.25;
    phase += 0.5 * Math.atan(t);
  }
  return cscale(cis(phase), modulus);
}

const csin = (z: Complex): Complex =>
  complex(Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im));
const ccos = (z: Complex): Complex =>
  complex(Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im));

/** √(1/(2πi s)) e^(iφ) for complex s and φ. */
function amplitude(s: Complex, phase: Complex): Complex {
  return cmul(csqrt(cdiv(ONE, cmul(complex(0, 2 * Math.PI), s))), cexp(cmul(I, phase)));
}

/**
 * The elapsed time with Feynman's convergence factor: T(1 − iη). A small
 * positive η damps the contribution of wild paths and makes every integral
 * over intermediate positions converge; η = 0 is real time.
 */
function regulatedTime(T: number, eta: number): Complex {
  return complex(T, -eta * T);
}

/** K(xb, T; xa) for a free particle: √(1/(2πiT)) exp(i(xb − xa)²/(2T)), at time T(1 − iη). */
export function freeParticlePropagator(xa: number, xb: number, T: number, eta = 0): Complex {
  const tau = regulatedTime(T, eta);
  return amplitude(tau, cdiv(complex((xb - xa) ** 2 / 2), tau));
}

/**
 * K(xb, T; xa) for V = ½ω²x² (Mehler's formula), valid for 0 < ωT < π:
 * √(ω/(2πi sin ωT)) exp(iω[(xa² + xb²) cos ωT − 2 xa xb]/(2 sin ωT)), at time T(1 − iη).
 */
export function oscillatorPropagator(xa: number, xb: number, T: number, omega: number, eta = 0): Complex {
  const angle = cscale(regulatedTime(T, eta), omega);
  const s = csin(angle);
  const numerator = csub(cscale(ccos(angle), xa * xa + xb * xb), complex(2 * xa * xb));
  return amplitude(cscale(s, 1 / omega), cdiv(cscale(numerator, omega / 2), s));
}

/**
 * K(xb, T; xa) for a uniform force, V = f x:
 * √(1/(2πiT)) exp(i[(xb − xa)²/(2T) − fT(xa + xb)/2 − f²T³/24]), at time T(1 − iη).
 */
export function linearPotentialPropagator(xa: number, xb: number, T: number, f: number, eta = 0): Complex {
  const tau = regulatedTime(T, eta);
  const cube = cmul(tau, cmul(tau, tau));
  const phase = csub(
    csub(cdiv(complex((xb - xa) ** 2 / 2), tau), cscale(tau, (f * (xa + xb)) / 2)),
    cscale(cube, (f * f) / 24),
  );
  return amplitude(tau, phase);
}

export interface SlicedPropagator {
  /** Grid of end positions. */
  x: Float64Array;
  /** Real and imaginary parts of K(x, t; xa) after `stepsDone` time slices. */
  re: Float64Array;
  im: Float64Array;
  slices: number;
  stepsDone: number;
  /** Fraction of the whole computation done, for a progress bar. */
  progress(): number;
  /**
   * Work through at most `maxRows` end positions of the next multiplication
   * by a short-time kernel (all of them by default). Returns false once every
   * slice is done.
   */
  advance(maxRows?: number): boolean;
}

/**
 * The time-sliced path integral done exactly on a grid: start from the
 * short-time kernel out of xa and multiply by one kernel
 * √(1/(2πiε)) exp(i[(x − x′)²/(2ε) − ε(V(x) + V(x′))/2]) per slice, summing
 * over the intermediate position x′ each time.
 *
 * Each slice lasts ε(1 − iη) with η > 0. Without that convergence factor the
 * sums over x′ are oscillatory integrals that never settle on a finite grid;
 * with it, long jumps are damped as exp(−η(x − x′)²/(2ε)) and the result can
 * be compared with the closed forms at the same complex time. The answer is
 * good for end positions |x| ≤ `trusted`.
 */
export function makeSlicedPropagator(
  V: Potential,
  xa: number,
  T: number,
  slices: number,
  eta: number,
  trusted = 2.5,
): SlicedPropagator {
  const eps = regulatedTime(T / slices, eta);
  const e = T / slices;
  // The amplitude has spread to a Gaussian envelope of this width by time T.
  const spread = Math.sqrt((T * (1 + eta * eta)) / eta);
  const halfWidth = Math.max(Math.abs(xa), trusted) + 2 * spread;
  // Jumps longer than `reach` are damped below e^(−36).
  const reach = Math.sqrt((72 * e * (1 + eta * eta)) / eta);
  // Keep the phase change of the integrand per grid step below 0.7 × 2π.
  const hMax = (0.7 * Math.PI * e) / (2 * Math.min(halfWidth, reach));
  const count = 2 * Math.ceil(halfWidth / Math.min(hMax, 0.1)) + 1;
  const h = (2 * halfWidth) / (count - 1);
  const band = Math.min(count - 1, Math.ceil(reach / h));
  const x = new Float64Array(count);
  const taper = new Float64Array(count);
  const halfRe = new Float64Array(count);
  const halfIm = new Float64Array(count);
  const halfStep = (position: number) => cexp(cmul(complex(0, -V(position) / 2), eps));
  for (let i = 0; i < count; i++) {
    x[i] = -halfWidth + i * h;
    const u = Math.max(0, (Math.abs(x[i]) / halfWidth - 0.8) / 0.2);
    taper[i] = u >= 1 ? 0 : Math.cos((Math.PI / 2) * u) ** 2;
    const half = halfStep(x[i]);
    halfRe[i] = half.re;
    halfIm[i] = half.im;
  }
  // The kinetic kernel as a function of the separation in grid steps.
  const kernel = (separation: number) => amplitude(eps, cdiv(complex(separation ** 2 / 2), eps));
  const kRe = new Float64Array(band + 1);
  const kIm = new Float64Array(band + 1);
  for (let d = 0; d <= band; d++) {
    const k = kernel(d * h);
    kRe[d] = k.re;
    kIm[d] = k.im;
  }
  const re = new Float64Array(count);
  const im = new Float64Array(count);
  const start = halfStep(xa);
  for (let i = 0; i < count; i++) {
    const k = cmul(kernel(x[i] - xa), cmul(start, complex(halfRe[i], halfIm[i])));
    re[i] = k.re;
    im[i] = k.im;
  }
  const sRe = new Float64Array(count);
  const sIm = new Float64Array(count);
  const nextRe = new Float64Array(count);
  const nextIm = new Float64Array(count);
  let row = 0;
  const state: SlicedPropagator = {
    x,
    re,
    im,
    slices,
    stepsDone: 1,
    progress: () => (slices <= 1 ? 1 : (state.stepsDone - 1 + row / count) / (slices - 1)),
    advance(maxRows = count) {
      if (state.stepsDone >= slices) return false;
      if (row === 0) {
        for (let j = 0; j < count; j++) {
          const w = taper[j] * h;
          sRe[j] = w * (re[j] * halfRe[j] - im[j] * halfIm[j]);
          sIm[j] = w * (re[j] * halfIm[j] + im[j] * halfRe[j]);
        }
      }
      const end = Math.min(count, row + maxRows);
      for (let i = row; i < end; i++) {
        let ar = 0;
        let ai = 0;
        const lo = Math.max(0, i - band);
        const hi = Math.min(count - 1, i + band);
        for (let j = lo; j <= hi; j++) {
          const d = i > j ? i - j : j - i;
          ar += kRe[d] * sRe[j] - kIm[d] * sIm[j];
          ai += kRe[d] * sIm[j] + kIm[d] * sRe[j];
        }
        nextRe[i] = ar * halfRe[i] - ai * halfIm[i];
        nextIm[i] = ar * halfIm[i] + ai * halfRe[i];
      }
      row = end;
      if (row < count) return true;
      re.set(nextRe);
      im.set(nextIm);
      row = 0;
      state.stepsDone++;
      return state.stepsDone < slices;
    },
  };
  return state;
}

// ---------------------------------------------------------------------------
// Exact spectra: the Hamiltonian, and the transfer matrix of the lattice
// ---------------------------------------------------------------------------

export interface Spectrum {
  /** Grid points and their spacing. */
  x: number[];
  h: number;
  /** Lowest energies, ascending. */
  energies: number[];
  /** states[n][i] = ψ_n(x_i), normalised so that Σ ψ² h = 1. */
  states: number[][];
}

/**
 * Low-lying levels of H = ½p² + V(x) by diagonalising it on a grid. The
 * kinetic energy uses the sinc basis of Colbert and Miller (1992), which
 * converges exponentially fast in the number of points.
 */
export function solveSchrodinger(V: Potential, xMin: number, xMax: number, points: number, levels = 6): Spectrum {
  const h = (xMax - xMin) / (points - 1);
  const x = Array.from({ length: points }, (_, i) => xMin + i * h);
  const H: number[][] = [];
  for (let i = 0; i < points; i++) {
    const row = new Array<number>(points);
    for (let j = 0; j < points; j++) {
      if (i === j) row[j] = (Math.PI * Math.PI) / (6 * h * h) + V(x[i]);
      else row[j] = ((i - j) % 2 === 0 ? 1 : -1) / (h * h * (i - j) * (i - j));
    }
    H.push(row);
  }
  const eig = symmetricEigen(H);
  const k = Math.min(levels, points);
  return {
    x,
    h,
    energies: eig.values.slice(0, k),
    states: eig.vectors.slice(0, k).map((v) => orientState(v.map((c) => c / Math.sqrt(h)))),
  };
}

/** Fix the overall sign so the largest lobe on the right is positive. */
function orientState(psi: number[]): number[] {
  let best = 0;
  for (let i = Math.floor(psi.length / 2); i < psi.length; i++) {
    if (Math.abs(psi[i]) > Math.abs(best)) best = psi[i];
  }
  return best < 0 ? psi.map((c) => -c) : psi;
}

export interface LatticeSpectrum extends Spectrum {
  /** Lattice spacing in imaginary time. */
  a: number;
  /** Eigenvalues of the transfer matrix, descending; energies are −ln(eigenvalue)/a. */
  eigenvalues: number[];
}

/**
 * The exact solution of the *lattice* path integral: the largest eigenvalues
 * and eigenvectors of its transfer matrix
 * T(x, x′) = √(1/(2πa)) exp(−(x − x′)²/(2a) − a(V(x) + V(x′))/2),
 * by subspace iteration on a grid. Everything the Metropolis simulation
 * measures at spacing a has an exact value built from these.
 */
export function latticeSpectrum(
  V: Potential,
  a: number,
  xMin: number,
  xMax: number,
  points: number,
  levels = 8,
): LatticeSpectrum {
  const n = points;
  const h = (xMax - xMin) / (n - 1);
  const x = Array.from({ length: n }, (_, i) => xMin + i * h);
  const half = x.map((xi) => Math.exp((-a * V(xi)) / 2));
  const band = Math.min(n - 1, Math.ceil(Math.sqrt(80 * a) / h));
  const kernel = new Float64Array(band + 1);
  for (let d = 0; d <= band; d++) kernel[d] = (h / Math.sqrt(2 * Math.PI * a)) * Math.exp(-((d * h) ** 2) / (2 * a));
  const apply = (v: Float64Array, out: Float64Array) => {
    for (let i = 0; i < n; i++) {
      let s = 0;
      const lo = Math.max(0, i - band);
      const hi = Math.min(n - 1, i + band);
      for (let j = lo; j <= hi; j++) s += kernel[i > j ? i - j : j - i] * half[j] * v[j];
      out[i] = s * half[i];
    }
  };
  const k = Math.min(n, levels + 4);
  // Start from sines, which already resemble the low states.
  let basis: Float64Array[] = [];
  for (let m = 0; m < k; m++) {
    const v = new Float64Array(n);
    for (let i = 0; i < n; i++) v[i] = Math.sin((Math.PI * (m + 1) * (i + 1)) / (n + 1)) * half[i];
    basis.push(v);
  }
  orthonormalise(basis);
  let ritz: number[] = [];
  const image = basis.map(() => new Float64Array(n));
  for (let iter = 0; iter < 4000; iter++) {
    for (let m = 0; m < k; m++) apply(basis[m], image[m]);
    // Rayleigh–Ritz in the current subspace.
    const small: number[][] = [];
    for (let p = 0; p < k; p++) {
      const row = new Array<number>(k);
      for (let q = 0; q < k; q++) row[q] = dot(basis[p], image[q]);
      small.push(row);
    }
    for (let p = 0; p < k; p++) for (let q = p + 1; q < k; q++) small[p][q] = small[q][p] = (small[p][q] + small[q][p]) / 2;
    const eig = symmetricEigen(small);
    const order = eig.values.map((_, i) => k - 1 - i);
    const next = order.map((idx) => {
      const v = new Float64Array(n);
      for (let p = 0; p < k; p++) {
        const c = eig.vectors[idx][p];
        const src = image[p];
        for (let i = 0; i < n; i++) v[i] += c * src[i];
      }
      return v;
    });
    const values = order.map((idx) => eig.values[idx]);
    orthonormalise(next);
    basis = next;
    let change = 0;
    for (let m = 0; m < Math.min(levels, k); m++) {
      change = Math.max(change, ritz.length ? Math.abs(values[m] - ritz[m]) / Math.abs(values[m]) : 1);
    }
    ritz = values;
    if (change < 1e-14 && iter > 5) break;
  }
  const keep = Math.min(levels, k);
  const eigenvalues = ritz.slice(0, keep);
  return {
    x,
    h,
    a,
    eigenvalues,
    energies: eigenvalues.map((l) => -Math.log(l) / a),
    states: basis.slice(0, keep).map((v) => orientState(Array.from(v, (c) => c / Math.sqrt(h)))),
  };
}

function dot(u: Float64Array, v: Float64Array): number {
  let s = 0;
  for (let i = 0; i < u.length; i++) s += u[i] * v[i];
  return s;
}

/** Modified Gram–Schmidt, twice for numerical safety. */
function orthonormalise(vs: Float64Array[]): void {
  for (let pass = 0; pass < 2; pass++) {
    for (let p = 0; p < vs.length; p++) {
      for (let q = 0; q < p; q++) {
        const c = dot(vs[p], vs[q]);
        for (let i = 0; i < vs[p].length; i++) vs[p][i] -= c * vs[q][i];
      }
      const norm = Math.sqrt(dot(vs[p], vs[p])) || 1;
      for (let i = 0; i < vs[p].length; i++) vs[p][i] /= norm;
    }
  }
}

/** ⟨m| x^power |n⟩ on the grid of a spectrum. */
function matrixElement(spec: Spectrum, m: number, n: number, power: number): number {
  let s = 0;
  for (let i = 0; i < spec.x.length; i++) s += spec.states[m][i] * spec.states[n][i] * spec.x[i] ** power;
  return s * spec.h;
}

/**
 * Exact ⟨x(0) x(t)⟩ for t = 0 … tMax (t in lattice steps) on a periodic
 * lattice of `sites` time slices, from the transfer matrix:
 * Σ |⟨m|x|n⟩|² λ(m)^(N−t) λ(n)^t / Σ λ^N.
 */
export function latticeCorrelator(spec: LatticeSpectrum, sites: number, tMax: number): number[] {
  const k = spec.eigenvalues.length;
  const ratio = spec.eigenvalues.map((l) => l / spec.eigenvalues[0]);
  let Z = 0;
  for (const r of ratio) Z += r ** sites;
  const x2: number[] = [];
  const xx: number[][] = [];
  for (let m = 0; m < k; m++) {
    x2.push(matrixElement(spec, m, m, 2));
    xx.push(Array.from({ length: k }, (_, n) => matrixElement(spec, m, n, 1) ** 2));
  }
  const out: number[] = [];
  for (let t = 0; t <= tMax; t++) {
    let s = 0;
    if (t % sites === 0) {
      for (let m = 0; m < k; m++) s += ratio[m] ** sites * x2[m];
    } else {
      const tt = t % sites;
      for (let m = 0; m < k; m++) {
        for (let n = 0; n < k; n++) s += xx[m][n] * ratio[m] ** (sites - tt) * ratio[n] ** tt;
      }
    }
    out.push(s / Z);
  }
  return out;
}

/**
 * Exact probability density of x at one time slice of the periodic lattice,
 * on the spectrum's grid. For a long lattice it is |ψ₀|².
 */
export function latticeDensity(spec: LatticeSpectrum, sites: number): number[] {
  const ratio = spec.eigenvalues.map((l) => (l / spec.eigenvalues[0]) ** sites);
  const Z = ratio.reduce((s, r) => s + r, 0);
  return spec.x.map((_, i) => {
    let s = 0;
    for (let m = 0; m < ratio.length; m++) s += ratio[m] * spec.states[m][i] ** 2;
    return s / Z;
  });
}

/**
 * ⟨x²⟩ of the lattice harmonic oscillator, action Σ [(Δx)²/(2a) + ½aω²x²].
 * With `sites` given: the exact value on a periodic lattice of that many
 * slices. Without: the long-lattice limit 1/(2ω√(1 + a²ω²/4)), which becomes
 * the continuum 1/(2ω) as a → 0.
 */
export function oscillatorLatticeX2(omega: number, a: number, sites?: number): number {
  if (sites === undefined) return 1 / (2 * omega * Math.sqrt(1 + (a * a * omega * omega) / 4));
  let s = 0;
  for (let k = 0; k < sites; k++) {
    s += 1 / ((4 / a) * Math.sin((Math.PI * k) / sites) ** 2 + a * omega * omega);
  }
  return s / sites;
}

// ---------------------------------------------------------------------------
// Imaginary time: sampling paths
// ---------------------------------------------------------------------------

/** Euclidean action of a periodic path: Σ [(x(j+1) − x(j))²/(2a) + a V(x(j))]. */
export function euclideanAction(x: ArrayLike<number>, a: number, V: Potential): number {
  const n = x.length;
  let s = 0;
  for (let j = 0; j < n; j++) {
    const dx = x[(j + 1) % n] - x[j];
    s += (dx * dx) / (2 * a) + a * V(x[j]);
  }
  return s;
}

/**
 * One Metropolis sweep over a periodic path: propose x → x + δ(2u − 1) at each
 * slice in turn and accept with probability min(1, e^(−ΔS)). Returns the
 * number of accepted proposals.
 */
export function metropolisPathSweep(x: Float64Array, a: number, V: Potential, rng: Rng, delta: number): number {
  const n = x.length;
  let accepted = 0;
  for (let j = 0; j < n; j++) {
    const left = x[j === 0 ? n - 1 : j - 1];
    const right = x[j === n - 1 ? 0 : j + 1];
    const old = x[j];
    const trial = old + delta * (2 * rng.uniform() - 1);
    const dS =
      ((trial - old) * (trial + old - left - right)) / a + a * (V(trial) - V(old));
    if (dS <= 0 || rng.uniform() < Math.exp(-dS)) {
      x[j] = trial;
      accepted++;
    }
  }
  return accepted;
}

/** A proposal width that keeps the acceptance rate near one half. */
export function proposalWidth(a: number): number {
  return 2 * Math.sqrt(a);
}

/**
 * C[k] = (1/N) Σ x(j) x(j + k·stride) for k = 0 … kMax on a periodic path.
 * A stride above 1 samples the correlator at every stride-th separation.
 */
export function pathCorrelator(
  x: ArrayLike<number>,
  kMax: number,
  out: Float64Array = new Float64Array(kMax + 1),
  stride = 1,
): Float64Array {
  const n = x.length;
  for (let k = 0; k <= kMax; k++) {
    const t = (k * stride) % n;
    let s = 0;
    for (let j = 0; j < n - t; j++) s += x[j] * x[j + t];
    for (let j = n - t; j < n; j++) s += x[j] * x[j + t - n];
    out[k] = s / n;
  }
  return out;
}

/**
 * The energy gap per lattice step from a periodic correlator, assuming one
 * gap dominates so that C(t) ∝ cosh(m(t − N/2)). It solves
 * Σ C(t₁ ≤ t < tm) / Σ C(tm ≤ t ≤ t₂) = the same ratio of cosh for m. Returns
 * 0 when the data show no decay. Divide by a for the gap in energy units.
 */
export function coshGap(c: ArrayLike<number>, sites: number, t1: number, tm: number, t2: number): number {
  let early = 0;
  let late = 0;
  for (let t = t1; t < tm; t++) early += c[t];
  for (let t = tm; t <= t2; t++) late += c[t];
  if (!(late > 0) || !(early > 0)) return NaN;
  const target = early / late;
  const model = (m: number) => {
    let e = 0;
    let l = 0;
    // Scale by the largest term so large m does not overflow.
    const top = m * Math.abs(t1 - sites / 2);
    for (let t = t1; t < tm; t++) e += coshScaled(m * (t - sites / 2), top);
    for (let t = tm; t <= t2; t++) l += coshScaled(m * (t - sites / 2), top);
    return e / l;
  };
  if (target <= model(0)) return 0;
  let lo = 0;
  let hi = 1;
  while (model(hi) < target && hi < 64) hi *= 2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (model(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** cosh(u) e^(−top), computed without overflow. */
function coshScaled(u: number, top: number): number {
  return 0.5 * (Math.exp(u - top) + Math.exp(-u - top));
}

/**
 * Running averages of several observables in blocks that double in length as
 * the run grows, so a run of any length keeps at most `maxBlocks` numbers per
 * observable. Errors come from the scatter of block means (jackknife), and
 * the integrated autocorrelation time from how much that scatter exceeds
 * what independent measurements would give.
 */
export class BlockAverager {
  /** Measurements added. */
  count = 0;
  /** Measurements per block. */
  blockSize = 1;
  private readonly blocks: number[][];
  private readonly partial: Float64Array;
  private partialCount = 0;
  private readonly sum: Float64Array;
  private readonly sumSq: Float64Array;

  constructor(
    readonly observables: number,
    private readonly maxBlocks = 64,
  ) {
    this.blocks = Array.from({ length: observables }, () => []);
    this.partial = new Float64Array(observables);
    this.sum = new Float64Array(observables);
    this.sumSq = new Float64Array(observables);
  }

  add(values: ArrayLike<number>): void {
    for (let k = 0; k < this.observables; k++) {
      this.partial[k] += values[k];
      this.sum[k] += values[k];
      this.sumSq[k] += values[k] * values[k];
    }
    this.count++;
    this.partialCount++;
    if (this.partialCount < this.blockSize) return;
    for (let k = 0; k < this.observables; k++) {
      this.blocks[k].push(this.partial[k] / this.blockSize);
      this.partial[k] = 0;
    }
    this.partialCount = 0;
    if (this.blocks[0].length < this.maxBlocks) return;
    for (let k = 0; k < this.observables; k++) {
      const b = this.blocks[k];
      const merged: number[] = [];
      for (let i = 0; i + 1 < b.length; i += 2) merged.push((b[i] + b[i + 1]) / 2);
      this.blocks[k] = merged;
    }
    this.blockSize *= 2;
  }

  /** Number of complete blocks. */
  get blockCount(): number {
    return this.blocks[0].length;
  }

  /** Mean of observable k over everything added. */
  mean(k: number): number {
    return this.count ? this.sum[k] / this.count : NaN;
  }

  /** A function of the means of the observables, with its jackknife error. */
  estimate(f: (means: number[]) => number): { value: number; error: number } {
    const nb = this.blockCount;
    if (nb < 1) return { value: NaN, error: NaN };
    return jackknife(this.blocks, f, nb);
  }

  /** Mean and standard error of observable k from the scatter of the complete blocks. */
  meanAndError(k: number): { value: number; error: number } {
    const b = this.blocks[k];
    const nb = b.length;
    if (nb < 1) return { value: NaN, error: NaN };
    let m = 0;
    for (const v of b) m += v;
    m /= nb;
    if (nb < 2) return { value: m, error: NaN };
    let s = 0;
    for (const v of b) s += (v - m) ** 2;
    return { value: m, error: Math.sqrt(s / (nb - 1) / nb) };
  }

  /**
   * Integrated autocorrelation time of observable k in units of one
   * measurement: blockSize × var(block means) / (2 var(single measurement)).
   * 0.5 means independent measurements. It is a lower bound until the blocks
   * are much longer than the correlation time.
   */
  autocorrelationTime(k: number): number {
    const b = this.blocks[k];
    const nb = b.length;
    if (nb < 4) return NaN;
    const raw = this.sumSq[k] / this.count - (this.sum[k] / this.count) ** 2;
    if (!(raw > 0)) return 0.5;
    let m = 0;
    for (const v of b) m += v;
    m /= nb;
    let s = 0;
    for (const v of b) s += (v - m) ** 2;
    return Math.max(0.5, (this.blockSize * (s / (nb - 1))) / (2 * raw));
  }
}

// ---------------------------------------------------------------------------
// The double well and its kinks
// ---------------------------------------------------------------------------

/** V(x) = λ(x² − v²)². */
export function doubleWell(lambda: number, v: number): Potential {
  return (x) => lambda * (x * x - v * v) ** 2;
}

/** Frequency of small oscillations at the bottom of either well: √(8λ) v. */
export function wellFrequency(lambda: number, v: number): number {
  return Math.sqrt(8 * lambda) * v;
}

/** Action of one kink of the double well: S₀ = (4/3)√(2λ) v³. */
export function kinkAction(lambda: number, v: number): number {
  return (4 / 3) * Math.sqrt(2 * lambda) * v ** 3;
}

/** The kink itself: x(τ) = v tanh(ω(τ − τ₀)/2), which rolls from −v to +v. */
export function kinkProfile(lambda: number, v: number, tau: number): number {
  return v * Math.tanh((wellFrequency(lambda, v) * tau) / 2);
}

/**
 * Action of the zero-energy imaginary-time path between two minima of V
 * (both at V = 0): ∫ √(2V) dx.
 */
export function instantonAction(V: Potential, x1: number, x2: number, steps = 4000): number {
  return integrate((x) => Math.sqrt(2 * Math.max(0, V(x))), x1, x2, steps);
}

/**
 * The dilute-instanton-gas estimate of the splitting of the two lowest
 * levels of the double well: ΔE = 2ω √(6S₀/π) e^(−S₀). A semi-classical
 * approximation, accurate when S₀ is large; half of it is the mean number of
 * kinks per unit of imaginary time.
 */
export function diluteGasSplitting(lambda: number, v: number): number {
  const S0 = kinkAction(lambda, v);
  return 2 * wellFrequency(lambda, v) * Math.sqrt((6 * S0) / Math.PI) * Math.exp(-S0);
}

/** A periodic path smoothed by `passes` rounds of (¼, ½, ¼) local averaging. */
export function smoothPath(x: ArrayLike<number>, passes: number): Float64Array {
  const n = x.length;
  let cur = Float64Array.from(x);
  let next = new Float64Array(n);
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < n; j++) {
      next[j] = 0.25 * cur[j === 0 ? n - 1 : j - 1] + 0.5 * cur[j] + 0.25 * cur[j === n - 1 ? 0 : j + 1];
    }
    [cur, next] = [next, cur];
  }
  return cur;
}

/**
 * Positions (slice indices) at which a periodic path passes from one well to
 * the other. A crossing counts only once the path has gone beyond
 * ±threshold on the far side, so jitter around zero is not counted. On a
 * periodic path the number of kinks is always even.
 */
export function findKinks(x: ArrayLike<number>, threshold: number): number[] {
  const n = x.length;
  let start = -1;
  for (let j = 0; j < n; j++) {
    if (Math.abs(x[j]) > threshold) {
      start = j;
      break;
    }
  }
  if (start < 0) return [];
  const kinks: number[] = [];
  let side = Math.sign(x[start]);
  let lastZero = start;
  for (let s = 1; s <= n; s++) {
    const j = (start + s) % n;
    const prev = (start + s - 1) % n;
    if (x[prev] * x[j] <= 0 && x[prev] !== x[j]) lastZero = j;
    if (Math.abs(x[j]) > threshold && Math.sign(x[j]) !== side) {
      kinks.push(lastZero);
      side = Math.sign(x[j]);
    }
  }
  return kinks;
}
