/**
 * The one-dimensional Burgers equation, u_t + u u_x = ν u_xx, the standard model problem for
 * blow-up: without viscosity a smooth wave steepens until its slope is infinite (a shock), at the
 * time T* = 1 / max(−u₀′); with viscosity the slope stays finite.
 *
 * - Characteristics: for ν = 0, u is constant along x = ξ + u₀(ξ) t, which folds at T*.
 * - Cole–Hopf: for ν > 0 the exact solution is a ratio of Gaussian integrals, evaluated here with
 *   log-sum-exp so that it stays accurate for small ν.
 * - A pseudo-spectral solver on the periodic interval with dissipation ν|k|^{2α}: α = 1 is
 *   Burgers, α < 1 is the "fractal" Burgers equation, critical at α = ½.
 * - Weak solutions of the Riemann problem, the weak-form residual and the entropy condition.
 */
import { fft, ifft, isPowerOfTwo, wavenumber } from './fft';

const TAU = 2 * Math.PI;

/** A smooth periodic starting profile u₀ on [0, 2π), with its derivative. */
export interface Profile {
  id: string;
  label: string;
  u: (x: number) => number;
  du: (x: number) => number;
}

/** u₀ = a sin x + b sin 2x + c cos 3x, three sliders' worth of smooth periodic profiles. */
export function fourierProfile(a: number, b: number, c: number): Profile {
  return {
    id: 'custom',
    label: 'custom',
    u: (x) => a * Math.sin(x) + b * Math.sin(2 * x) + c * Math.cos(3 * x),
    du: (x) => a * Math.cos(x) + 2 * b * Math.cos(2 * x) - 3 * c * Math.sin(3 * x),
  };
}

/** A smooth bump on a background, periodised: u₀ = A e^{−4(1 − cos(x − π))}. */
export function bumpProfile(amplitude = 1): Profile {
  return {
    id: 'bump',
    label: 'bump',
    u: (x) => amplitude * Math.exp(-4 * (1 + Math.cos(x))),
    du: (x) => amplitude * 4 * Math.sin(x) * Math.exp(-4 * (1 + Math.cos(x))),
  };
}

/**
 * The shock time T* = 1 / max(−u₀′), found by sampling then refining with golden-section search.
 * Infinity when u₀ never decreases (no characteristics cross).
 */
export function shockTime(profile: Profile, samples = 2000): { time: number; at: number } {
  let best = -Infinity;
  let at = 0;
  for (let i = 0; i < samples; i++) {
    const x = (i * TAU) / samples;
    const s = -profile.du(x);
    if (s > best) {
      best = s;
      at = x;
    }
  }
  // Refine the maximum of −u₀′ near the best sample.
  let lo = at - TAU / samples;
  let hi = at + TAU / samples;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let it = 0; it < 60; it++) {
    const m1 = hi - g * (hi - lo);
    const m2 = lo + g * (hi - lo);
    if (-profile.du(m1) > -profile.du(m2)) hi = m2;
    else lo = m1;
  }
  at = (lo + hi) / 2;
  best = Math.max(best, -profile.du(at));
  const wrapped = ((at % TAU) + TAU) % TAU;
  return best > 0 ? { time: 1 / best, at: wrapped } : { time: Infinity, at: wrapped };
}

/** The characteristic picture at time t: points (ξ + u₀(ξ) t, u₀(ξ)), which fold once t > T*. */
export function characteristicCurve(profile: Profile, t: number, samples = 400): { x: number; u: number }[] {
  const out: { x: number; u: number }[] = [];
  for (let i = 0; i <= samples; i++) {
    const xi = (i * TAU) / samples;
    const u = profile.u(xi);
    out.push({ x: xi + u * t, u });
  }
  return out;
}

/**
 * The exact inviscid solution before the shock: solve u = u₀(x − u t) for u by bisection over the
 * foot ξ of the characteristic, which is unique while t < T*. Returns NaN after the fold.
 */
export function inviscidSolution(profile: Profile, x: number, t: number): number {
  // F(ξ) = ξ + u₀(ξ) t − x is increasing in ξ for t < T*; it rises by 2π over a period.
  let lo = x - TAU;
  let hi = x + TAU;
  // Find a bracket on [x − M t − 2π, x + M t + 2π].
  let m = 0;
  for (let i = 0; i < 64; i++) m = Math.max(m, Math.abs(profile.u((i * TAU) / 64)));
  lo = x - m * t - 0.1;
  hi = x + m * t + 0.1;
  const F = (xi: number) => xi + profile.u(xi) * t - x;
  if (F(lo) > 0 || F(hi) < 0) return NaN;
  for (let it = 0; it < 80; it++) {
    const mid = (lo + hi) / 2;
    if (F(mid) < 0) lo = mid;
    else hi = mid;
  }
  return profile.u((lo + hi) / 2);
}

/** The largest slope max|∂ₓu| of the inviscid solution at t < T*: max over ξ of |u₀′/(1 + u₀′ t)|. */
export function inviscidMaxSlope(profile: Profile, t: number, samples = 4000): number {
  let m = 0;
  for (let i = 0; i < samples; i++) {
    const d = profile.du((i * TAU) / samples);
    const den = 1 + d * t;
    if (den <= 0) return Infinity;
    m = Math.max(m, Math.abs(d / den));
  }
  return m;
}

/**
 * The exact viscous solution by the Cole–Hopf formula,
 *   u(x, t) = ∫ ((x − y)/t) e^{−F/2ν} dy / ∫ e^{−F/2ν} dy,  F = (x − y)²/(2t) + U₀(y),
 * evaluated at each requested x by quadrature with log-sum-exp. U₀ is a periodic function plus a linear
 * drift, so any mean works; returns u₀ itself at t = 0.
 */
export function coleHopf(profile: Profile, nu: number, t: number, xs: readonly number[]): Float64Array {
  const out = new Float64Array(xs.length);
  if (t <= 0 || nu <= 0) {
    xs.forEach((x, i) => (out[i] = profile.u(x)));
    return out;
  }
  // Tabulate U₀ on one period, then extend periodically.
  const table = 2048;
  const U = new Float64Array(table + 1);
  const h0 = TAU / table;
  for (let i = 1; i <= table; i++) {
    const a = (i - 1) * h0;
    const b = i * h0;
    U[i] = U[i - 1] + (h0 / 6) * (profile.u(a) + 4 * profile.u((a + b) / 2) + profile.u(b));
  }
  const drift = U[table];
  const Uat = (y: number) => {
    const p = Math.floor(y / TAU);
    const r = y - p * TAU;
    const f = r / h0;
    const i = Math.min(table - 1, Math.floor(f));
    const w = f - i;
    return U[i] * (1 - w) + U[i + 1] * w + p * drift;
  };
  let amp = 0;
  for (let i = 0; i < 64; i++) amp = Math.max(amp, Math.abs(profile.u((i * TAU) / 64)));
  const width = Math.sqrt(2 * nu * t);
  const halfRange = amp * t + 10 * width + 0.2;
  const dy = Math.min(0.01, width / 4);
  const count = Math.min(40_000, Math.ceil((2 * halfRange) / dy));
  const step = (2 * halfRange) / count;
  const F = new Float64Array(count + 1);
  for (let k = 0; k < xs.length; k++) {
    const x = xs[k];
    let fmin = Infinity;
    for (let j = 0; j <= count; j++) {
      const y = x - halfRange + j * step;
      const f = ((x - y) * (x - y)) / (2 * t) + Uat(y);
      F[j] = f;
      if (f < fmin) fmin = f;
    }
    let num = 0;
    let den = 0;
    for (let j = 0; j <= count; j++) {
      const y = x - halfRange + j * step;
      const w = Math.exp(-(F[j] - fmin) / (2 * nu)) * (j === 0 || j === count ? 0.5 : 1);
      num += ((x - y) / t) * w;
      den += w;
    }
    out[k] = den > 0 ? num / den : 0;
  }
  return out;
}

/** The viscous shock profile u = −(Δ/2) tanh(Δx/(4ν)) has largest slope Δ²/(8ν). */
export function viscousShockSlope(jump: number, nu: number): number {
  return (jump * jump) / (8 * nu);
}

export interface BurgersOptions {
  n: number;
  nu: number;
  /** Dissipation ν|k|^{2α}: α = 1 is ordinary viscosity, α = ½ is critical. */
  alpha?: number;
  cfl?: number;
  dtMax?: number;
}

/**
 * Pseudo-spectral solver for u_t + (u²/2)_x = −ν(−∂ₓ²)^α u on [0, 2π), integrating factor RK4,
 * 2/3-rule dealiasing, CFL step.
 */
export class Burgers1D {
  readonly n: number;
  nu: number;
  alpha: number;
  cfl: number;
  dtMax: number;
  t = 0;
  readonly re: Float64Array;
  readonly im: Float64Array;
  private readonly k: Float64Array;
  private readonly keep: Uint8Array;
  private readonly w: Float64Array[];

  constructor(options: BurgersOptions) {
    const n = options.n;
    if (!isPowerOfTwo(n) || n < 16 || n > 16384) throw new Error('Grid size must be a power of two from 16 to 16384');
    this.n = n;
    this.nu = Math.max(0, options.nu);
    this.alpha = Math.min(1, Math.max(0, options.alpha ?? 1));
    this.cfl = options.cfl ?? 0.4;
    this.dtMax = options.dtMax ?? 0.01;
    this.re = new Float64Array(n);
    this.im = new Float64Array(n);
    this.k = Float64Array.from({ length: n }, (_, j) => wavenumber(j, n));
    this.keep = Uint8Array.from({ length: n }, (_, j) => (Math.abs(wavenumber(j, n)) < n / 3 ? 1 : 0));
    this.w = Array.from({ length: 12 }, () => new Float64Array(n));
  }

  set(profile: Profile | ((x: number) => number)): void {
    const f = typeof profile === 'function' ? profile : profile.u;
    for (let j = 0; j < this.n; j++) {
      this.re[j] = f((j * TAU) / this.n);
      this.im[j] = 0;
    }
    fft(this.re, this.im);
    this.re[this.n / 2] = this.im[this.n / 2] = 0;
    this.t = 0;
  }

  /** u on the grid. */
  values(): Float64Array {
    const r = this.re.slice();
    const i = this.im.slice();
    ifft(r, i);
    return r;
  }

  /** ∂ₓu on the grid (spectral derivative). */
  slope(): Float64Array {
    const r = new Float64Array(this.n);
    const i = new Float64Array(this.n);
    for (let j = 0; j < this.n; j++) {
      r[j] = -this.k[j] * this.im[j];
      i[j] = this.k[j] * this.re[j];
    }
    ifft(r, i);
    return r;
  }

  maxSlope(): number {
    const s = this.slope();
    let m = 0;
    for (let j = 0; j < s.length; j++) m = Math.max(m, Math.abs(s[j]));
    return m;
  }

  /** Energy ½⟨u²⟩. */
  energy(): number {
    let s = 0;
    for (let j = 0; j < this.n; j++) s += this.re[j] ** 2 + this.im[j] ** 2;
    return s / (2 * this.n * this.n);
  }

  /**
   * Share of the energy in the top third of the resolved wavenumbers: when it is no longer tiny,
   * the solution has outrun the grid and the computed slope is a lower bound only.
   */
  tailShare(): number {
    let top = 0;
    let all = 0;
    const cut = this.n / 3;
    for (let j = 0; j < this.n; j++) {
      const e = this.re[j] ** 2 + this.im[j] ** 2;
      all += e;
      if (Math.abs(this.k[j]) >= (2 * cut) / 3 && Math.abs(this.k[j]) < cut) top += e;
    }
    return all > 0 ? top / all : 0;
  }

  private rhs(sr: Float64Array, si: Float64Array, or: Float64Array, oi: Float64Array): number {
    const n = this.n;
    const [ur, ui] = [this.w[10], this.w[11]];
    ur.set(sr);
    ui.set(si);
    ifft(ur, ui);
    let m = 0;
    for (let j = 0; j < n; j++) {
      m = Math.max(m, Math.abs(ur[j]));
      ur[j] = (ur[j] * ur[j]) / 2;
      ui[j] = 0;
    }
    fft(ur, ui);
    for (let j = 0; j < n; j++) {
      if (!this.keep[j]) {
        or[j] = oi[j] = 0;
        continue;
      }
      // −i k (u²/2)^
      or[j] = this.k[j] * ui[j];
      oi[j] = -this.k[j] * ur[j];
    }
    return m;
  }

  maxSpeed(): number {
    const v = this.values();
    let m = 0;
    for (let j = 0; j < v.length; j++) m = Math.max(m, Math.abs(v[j]));
    return m;
  }

  step(dt?: number): number {
    const n = this.n;
    const h = dt ?? Math.min(this.dtMax, (this.cfl * TAU) / n / Math.max(1e-9, this.maxSpeed()));
    const [a1, a2, b1, b2, c1, c2, d1, d2, sr, si] = this.w;
    const { re, im } = this;
    const half = new Float64Array(n);
    for (let j = 0; j < n; j++) half[j] = Math.exp((-this.nu * Math.abs(this.k[j]) ** (2 * this.alpha) * h) / 2);
    this.rhs(re, im, a1, a2);
    for (let j = 0; j < n; j++) {
      sr[j] = half[j] * (re[j] + (h / 2) * a1[j]);
      si[j] = half[j] * (im[j] + (h / 2) * a2[j]);
    }
    this.rhs(sr, si, b1, b2);
    for (let j = 0; j < n; j++) {
      sr[j] = half[j] * re[j] + (h / 2) * b1[j];
      si[j] = half[j] * im[j] + (h / 2) * b2[j];
    }
    this.rhs(sr, si, c1, c2);
    for (let j = 0; j < n; j++) {
      const e = half[j] * half[j];
      sr[j] = e * re[j] + h * half[j] * c1[j];
      si[j] = e * im[j] + h * half[j] * c2[j];
    }
    this.rhs(sr, si, d1, d2);
    for (let j = 0; j < n; j++) {
      const e2 = half[j];
      const e = e2 * e2;
      re[j] = e * re[j] + (h / 6) * (e * a1[j] + 2 * e2 * (b1[j] + c1[j]) + d1[j]);
      im[j] = e * im[j] + (h / 6) * (e * a2[j] + 2 * e2 * (b2[j] + c2[j]) + d2[j]);
    }
    this.t += h;
    return h;
  }

  advance(duration: number, maxSteps = 100_000): number {
    const end = this.t + Math.max(0, duration);
    let count = 0;
    while (this.t < end - 1e-12 && count < maxSteps) {
      const dt = Math.min(this.dtMax, (this.cfl * TAU) / this.n / Math.max(1e-9, this.maxSpeed()), end - this.t);
      this.step(dt);
      count++;
    }
    return count;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Weak solutions of the Riemann problem u(x, 0) = uL for x < 0, uR for x > 0.
 * ---------------------------------------------------------------------------------------------- */

export type RiemannKind = 'entropy' | 'shock' | 'wrong-speed';

/**
 * A candidate solution of the Riemann problem:
 *  - 'entropy': the physical solution (a shock at speed (uL + uR)/2 if uL > uR, otherwise a fan);
 *  - 'shock': a jump at the Rankine–Hugoniot speed (uL + uR)/2 whatever the signs (when uL < uR it
 *    is an expansion shock: a weak solution, but not the physical one);
 *  - 'wrong-speed': a jump at speed `speed`, which is not a weak solution unless the speed is right.
 */
export function riemannSolution(uL: number, uR: number, kind: RiemannKind, speed = 0): (x: number, t: number) => number {
  const s = (uL + uR) / 2;
  if (kind === 'wrong-speed') return (x, t) => (x < speed * t ? uL : uR);
  if (kind === 'shock' || uL >= uR) return (x, t) => (x < s * t ? uL : uR);
  return (x, t) => {
    if (t <= 0) return x < 0 ? uL : uR;
    const c = x / t;
    return c <= uL ? uL : c >= uR ? uR : c;
  };
}

/**
 * The weak-form residual of u_t + (u²/2)_x = 0 against the smooth test function
 * φ(x, t) = bump((x − x₀)/a) · bump((t − t₀)/b):
 *   R = ∬ (u φ_t + ½u² φ_x) dx dt,
 * which vanishes (up to quadrature error) for a weak solution, because φ is zero at t = 0 here.
 */
export function weakResidual(
  u: (x: number, t: number) => number,
  test: { x0: number; t0: number; a: number; b: number },
  grid = 400,
): number {
  const { x0, t0, a, b } = test;
  // φ = ψ(ξ)ψ(τ) with ψ(s) = exp(−1/(1 − s²)) on |s| < 1: smooth and compactly supported.
  const psi = (s: number) => (Math.abs(s) < 1 ? Math.exp(-1 / (1 - s * s)) : 0);
  const dpsi = (s: number) => (Math.abs(s) < 1 ? psi(s) * ((-2 * s) / (1 - s * s) ** 2) : 0);
  const dx = (2 * a) / grid;
  const dt = (2 * b) / grid;
  let sum = 0;
  let scale = 0;
  for (let i = 0; i < grid; i++) {
    const xi = -1 + (i + 0.5) * (2 / grid);
    const x = x0 + a * xi;
    for (let j = 0; j < grid; j++) {
      const tau = -1 + (j + 0.5) * (2 / grid);
      const t = t0 + b * tau;
      const val = u(x, t);
      const phiT = (psi(xi) * dpsi(tau)) / b;
      const phiX = (dpsi(xi) * psi(tau)) / a;
      const term = val * phiT + 0.5 * val * val * phiX;
      sum += term;
      scale += Math.abs(val * phiT) + Math.abs(0.5 * val * val * phiX);
    }
  }
  // Return the residual relative to the size of the terms, so it is comparable across tests.
  return scale > 0 ? sum / scale : 0;
}

/**
 * Entropy production at a jump from uL to uR moving at speed s, for the entropy η = u²/2 with flux
 * q = u³/3: −s[η] + [q]. Admissible (physical) jumps have it ≤ 0; it equals −(uL − uR)³/12 at the
 * Rankine–Hugoniot speed.
 */
export function jumpEntropyProduction(uL: number, uR: number, s: number): number {
  return -s * (uR * uR - uL * uL) / 2 + (uR ** 3 - uL ** 3) / 3;
}

/**
 * Energy ∫₀^{2π} ½u² dx of the inviscid entropy solution of Burgers' equation that starts from
 * u₀ = sin x. Before the shock (t ≤ 1) it is π/2. Afterwards a shock stands at x = π and swallows the
 * characteristics that reach it: those from ξ* onward, where ξ* + t sin ξ* = π, and the energy is
 *   2 ∫₀^{ξ*} ½ sin²ξ (1 + t cos ξ) dξ = (ξ* − ½ sin 2ξ*)/2 + (t/3) sin³ξ*.
 * It falls at the rate Δ³/12, with Δ = 2 sin ξ* the jump, although there is no viscosity at all.
 */
export function sineShockEnergy(t: number): { energy: number; jump: number } {
  if (t <= 1) return { energy: Math.PI / 2, jump: 0 };
  let lo = Math.acos(-1 / t); // where ξ + t sin ξ is largest: the folded branch lies beyond it
  let hi = 0;
  // On (0, acos(−1/t)) the map ξ ↦ ξ + t sin ξ increases from 0 past π.
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (mid + t * Math.sin(mid) > Math.PI) lo = mid;
    else hi = mid;
  }
  const xi = (lo + hi) / 2;
  const s = Math.sin(xi);
  return { energy: (xi - 0.5 * Math.sin(2 * xi)) / 2 + (t / 3) * s ** 3, jump: 2 * s };
}

/** Energy ∫₀^{2π} ½u² dx of the exact viscous solution from u₀ = sin x, by Cole–Hopf on a grid fine enough for the shock. */
export function sineViscousEnergy(nu: number, t: number, points = 400): number {
  const profile: Profile = { id: 'sine', label: 'sine', u: Math.sin, du: Math.cos };
  // Cluster points at x = π, where the shock forms: x = π − π(1 − y)³ for y in [0, 1], by symmetry.
  const ys = Array.from({ length: points }, (_, i) => (i + 0.5) / points);
  const xs = ys.map((y) => Math.PI - Math.PI * (1 - y) ** 3);
  const u = coleHopf(profile, nu, t, xs);
  let s = 0;
  for (let i = 0; i < points; i++) s += 0.5 * u[i] * u[i] * 3 * Math.PI * (1 - ys[i]) ** 2;
  return (2 * s) / points;
}
