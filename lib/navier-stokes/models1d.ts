/**
 * One-dimensional models of vortex stretching in the Euler equations, solved pseudo-spectrally on
 * the circle [0, 2π). In each the velocity comes from the vorticity through the Hilbert transform,
 * u_x = Hω, which imitates the Biot–Savart law that recovers velocity from vorticity in 3D.
 *
 * - The Okamoto–Sakajo–Wunsch family, ω_t + a u ω_x = u_x ω:
 *     a = 0 is the Constantin–Lax–Majda model (1985), solved exactly below, which blows up;
 *     a = 1 is De Gregorio's model (1990), where transport by u competes with stretching.
 * - The Hou–Luo model (Luo and Hou, 2014), ω_t + u ω_x = θ_x, θ_t + u θ_x = 0, u_x = Hω,
 *   a one-dimensional caricature of their axisymmetric Euler scenario near a wall.
 *
 * The Hilbert transform is Ĥω_k = −i sgn(k) ω̂_k, so H(sin) = −cos and H(cos) = sin.
 */
import { fft, ifft, isPowerOfTwo, wavenumber } from './fft';

const TAU = 2 * Math.PI;

/** The Hilbert transform of grid values on [0, 2π). */
export function hilbert(values: ArrayLike<number>): Float64Array {
  const n = values.length;
  const re = Float64Array.from(values);
  const im = new Float64Array(n);
  fft(re, im);
  for (let j = 0; j < n; j++) {
    const s = Math.sign(wavenumber(j, n));
    // −i s (re + i im) = s im − i s re
    const r = re[j];
    re[j] = s * im[j];
    im[j] = -s * r;
  }
  ifft(re, im);
  return re;
}

/**
 * The exact solution of the Constantin–Lax–Majda model ω_t = ω Hω:
 *   ω(x, t) = 4ω₀ / ((2 − t Hω₀)² + t² ω₀²).
 */
export function clmExact(omega0: ArrayLike<number>, t: number): Float64Array {
  const h = hilbert(omega0);
  return Float64Array.from({ length: omega0.length }, (_, j) => (4 * omega0[j]) / ((2 - t * h[j]) ** 2 + t * t * omega0[j] ** 2));
}

/**
 * The blow-up time of the CLM model: the first t at which the denominator above vanishes, which
 * happens at points where ω₀ = 0 and Hω₀ > 0, at t = 2/Hω₀. Uses a refined search of the grid
 * values (linear interpolation between neighbours where ω₀ changes sign).
 */
export function clmBlowUpTime(omega0: ArrayLike<number>): number {
  const n = omega0.length;
  const h = hilbert(omega0);
  let best = Infinity;
  for (let j = 0; j < n; j++) {
    const a = omega0[j];
    const b = omega0[(j + 1) % n];
    if (a === 0 && h[j] > 0) best = Math.min(best, 2 / h[j]);
    if (a * b < 0) {
      const w = a / (a - b);
      const hz = h[j] * (1 - w) + h[(j + 1) % n] * w;
      if (hz > 0) best = Math.min(best, 2 / hz);
    }
  }
  return best;
}

export type Model1DKind = 'osw' | 'hou-luo';

export interface Model1DOptions {
  n: number;
  kind: Model1DKind;
  /** Advection strength a in ω_t + a u ω_x = u_x ω (the OSW family). */
  a?: number;
  /** Optional viscosity ν ω_xx, off by default. */
  nu?: number;
}

/** Pseudo-spectral RK4 solver for the models above, with 2/3 dealiasing and an adaptive step. */
export class Model1D {
  readonly n: number;
  readonly kind: Model1DKind;
  a: number;
  nu: number;
  t = 0;
  /** ω and (for Hou–Luo) θ on the grid. */
  readonly omega: Float64Array;
  readonly theta: Float64Array;
  private readonly k: Float64Array;
  private readonly keep: Uint8Array;

  constructor(options: Model1DOptions) {
    if (!isPowerOfTwo(options.n) || options.n < 32 || options.n > 16384) throw new Error('Grid size must be a power of two from 32 to 16384');
    this.n = options.n;
    this.kind = options.kind;
    this.a = options.a ?? 0;
    this.nu = Math.max(0, options.nu ?? 0);
    this.omega = new Float64Array(this.n);
    this.theta = new Float64Array(this.n);
    this.k = Float64Array.from({ length: this.n }, (_, j) => wavenumber(j, this.n));
    this.keep = Uint8Array.from({ length: this.n }, (_, j) => (Math.abs(wavenumber(j, this.n)) < this.n / 3 ? 1 : 0));
  }

  set(omega: (x: number) => number, theta: (x: number) => number = () => 0): void {
    for (let j = 0; j < this.n; j++) {
      const x = (j * TAU) / this.n;
      this.omega[j] = omega(x);
      this.theta[j] = theta(x);
    }
    this.t = 0;
  }

  /** Spectral derivative, Hilbert transform and velocity u (with u_x = Hω and zero mean). */
  private fields(w: Float64Array): { wx: Float64Array; hw: Float64Array; u: Float64Array } {
    const n = this.n;
    const re = Float64Array.from(w);
    const im = new Float64Array(n);
    fft(re, im);
    const dr = new Float64Array(n);
    const di = new Float64Array(n);
    const hr = new Float64Array(n);
    const hi = new Float64Array(n);
    const ur = new Float64Array(n);
    const ui = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      if (!this.keep[j]) continue;
      const k = this.k[j];
      const s = Math.sign(k);
      dr[j] = -k * im[j];
      di[j] = k * re[j];
      hr[j] = s * im[j];
      hi[j] = -s * re[j];
      // u = ∂⁻¹ Hω: û = Ĥω/(ik) = −ω̂/|k|.
      if (k !== 0) {
        ur[j] = -re[j] / Math.abs(k);
        ui[j] = -im[j] / Math.abs(k);
      }
    }
    ifft(dr, di);
    ifft(hr, hi);
    ifft(ur, ui);
    return { wx: dr, hw: hr, u: ur };
  }

  private derivative(f: Float64Array): Float64Array {
    const n = this.n;
    const re = Float64Array.from(f);
    const im = new Float64Array(n);
    fft(re, im);
    for (let j = 0; j < n; j++) {
      const k = this.keep[j] ? this.k[j] : 0;
      const r = re[j];
      re[j] = -k * im[j];
      im[j] = k * r;
    }
    ifft(re, im);
    return re;
  }

  private rhs(w: Float64Array, th: Float64Array): { dw: Float64Array; dth: Float64Array; speed: number } {
    const n = this.n;
    const { wx, hw, u } = this.fields(w);
    const dw = new Float64Array(n);
    const dth = new Float64Array(n);
    let speed = 0;
    const lap = this.nu > 0 ? this.derivative(this.derivative(w)) : null;
    if (this.kind === 'osw') {
      for (let j = 0; j < n; j++) {
        dw[j] = -this.a * u[j] * wx[j] + hw[j] * w[j] + (lap ? this.nu * lap[j] : 0);
        speed = Math.max(speed, Math.abs(this.a * u[j]), Math.abs(hw[j]));
      }
    } else {
      const thx = this.derivative(th);
      for (let j = 0; j < n; j++) {
        dw[j] = -u[j] * wx[j] + thx[j] + (lap ? this.nu * lap[j] : 0);
        dth[j] = -u[j] * thx[j];
        speed = Math.max(speed, Math.abs(u[j]), Math.abs(hw[j]));
      }
    }
    return { dw, dth, speed };
  }

  /** Largest |ω|. */
  maxOmega(): number {
    let m = 0;
    for (let j = 0; j < this.n; j++) m = Math.max(m, Math.abs(this.omega[j]));
    return m;
  }

  /** Share of the spectrum in the top third of resolved modes: large means the grid is outrun. */
  tailShare(): number {
    const re = Float64Array.from(this.omega);
    const im = new Float64Array(this.n);
    fft(re, im);
    let all = 0;
    let top = 0;
    const cut = this.n / 3;
    for (let j = 0; j < this.n; j++) {
      const e = re[j] ** 2 + im[j] ** 2;
      all += e;
      const k = Math.abs(this.k[j]);
      if (k >= (2 * cut) / 3 && k < cut) top += e;
    }
    return all > 0 ? top / all : 0;
  }

  /** One RK4 step with a step limited by the fastest rate and the grid CFL. */
  step(maxDt = 0.01): number {
    const n = this.n;
    const w = this.omega;
    const th = this.theta;
    const r1 = this.rhs(w, th);
    const rate = Math.max(1e-9, r1.speed * (n / TAU), this.maxOmega());
    const h = Math.min(maxDt, 0.2 / rate);
    const add = (base: Float64Array, d: Float64Array, s: number) => Float64Array.from(base, (v, j) => v + s * d[j]);
    const r2 = this.rhs(add(w, r1.dw, h / 2), add(th, r1.dth, h / 2));
    const r3 = this.rhs(add(w, r2.dw, h / 2), add(th, r2.dth, h / 2));
    const r4 = this.rhs(add(w, r3.dw, h), add(th, r3.dth, h));
    for (let j = 0; j < n; j++) {
      w[j] += (h / 6) * (r1.dw[j] + 2 * r2.dw[j] + 2 * r3.dw[j] + r4.dw[j]);
      th[j] += (h / 6) * (r1.dth[j] + 2 * r2.dth[j] + 2 * r3.dth[j] + r4.dth[j]);
    }
    this.t += h;
    return h;
  }
}

/**
 * Estimate a blow-up time from a history of (t, max|ω|) by fitting 1/max|ω| ≈ c (T − t) to the
 * last points (where 1/max|ω| is falling) and returning the T at which the line reaches zero.
 * A rate like (T − t)⁻¹ makes 1/max|ω| a straight line; NaN when the fit says it is not falling.
 */
export function extrapolateBlowUp(history: readonly { t: number; max: number }[], last = 12): number {
  const pts = history.filter((p) => p.max > 0 && Number.isFinite(p.max)).slice(-last);
  if (pts.length < 4) return NaN;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (const p of pts) {
    const y = 1 / p.max;
    sx += p.t;
    sy += y;
    sxx += p.t * p.t;
    sxy += p.t * y;
  }
  const m = pts.length;
  const slope = (m * sxy - sx * sy) / (m * sxx - sx * sx);
  const icpt = (sy - slope * sx) / m;
  if (!(slope < 0)) return NaN;
  return -icpt / slope;
}
