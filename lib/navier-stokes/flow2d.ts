/**
 * A pseudo-spectral solver for the two-dimensional Navier–Stokes equations on the periodic square
 * [0, 2π)², written in velocity form so that each term can be switched off:
 *
 *   ∂u/∂t + (u·∇)u = −∇p + ν Δu − μ u + f,   ∇·u = 0.
 *
 * Why pseudo-spectral: on a periodic domain the Fourier basis diagonalises the viscous term and the
 * pressure, so viscosity is applied exactly (by an integrating factor) and incompressibility is
 * imposed exactly, mode by mode, by the Leray projector P(û) = û − k(k·û)/|k|². Derivatives are
 * exact for the resolved modes, which is what lets the tests check exact solutions and the energy
 * and enstrophy budgets to many digits. Only the product (u·∇)u is formed on the grid, with the
 * 2/3 rule removing the aliased modes it creates.
 *
 * Time stepping is the fourth-order Runge–Kutta method with an integrating factor for −νk² − μ,
 * with the step chosen by a CFL condition. Switching `pressure` off drops the projection, so the
 * flow is no longer incompressible; switching `advection` off drops (u·∇)u.
 *
 * Fourier coefficients use the unnormalised FFT: û_k = Σ_x u(x) e^{−ik·x}, so the grid mean of
 * |u|² is Σ_k |û_k|² / n⁴.
 */
import { fft2, ifft2, isPowerOfTwo, wavenumber } from './fft';

export interface FlowOptions {
  /** Grid points per side: a power of two from 8 to 512. */
  n: number;
  /** Kinematic viscosity ν ≥ 0. */
  nu: number;
  /** Linear drag μ ≥ 0 (friction with a bottom or the air), used to drain energy in 2D turbulence. */
  drag?: number;
  advection?: boolean;
  pressure?: boolean;
  /** Steady forcing: none, or Kolmogorov forcing f = (A sin(k y), 0). */
  forcing?: { kind: 'none' } | { kind: 'kolmogorov'; k: number; amplitude: number };
  /** Largest allowed time step. */
  dtMax?: number;
  /** CFL number: the step is at most cfl · (grid spacing) / max|u|. */
  cfl?: number;
}

export interface FlowDiagnostics {
  t: number;
  /** Mean kinetic energy per unit area, E = ½⟨|u|²⟩. */
  energy: number;
  /** Enstrophy Z = ½⟨ω²⟩. */
  enstrophy: number;
  /** Palinstrophy P = ½⟨|∇ω|²⟩. */
  palinstrophy: number;
  /** ½⟨|∇u|²⟩, which equals the enstrophy for an incompressible flow. */
  gradient: number;
  /** Root-mean-square divergence, ⟨(∇·u)²⟩^½. */
  divergence: number;
  maxVorticity: number;
  maxSpeed: number;
  /** ∫₀ᵗ max|ω| dt, the Beale–Kato–Majda integral, accumulated step by step. */
  bkm: number;
  /** Energy injected by forcing and stirring so far. */
  injected: number;
  /** Energy dissipated by viscosity and drag so far (turned into heat). */
  dissipated: number;
}

const TAU = 2 * Math.PI;

/** A small seeded random number generator (mulberry32), so random flows are reproducible. */
export function seededRandom(seed: number): () => number {
  let a = (Math.floor(seed) >>> 0) + 0x6d2b79f5;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Flow2D {
  readonly n: number;
  nu: number;
  drag: number;
  advection: boolean;
  pressure: boolean;
  forcing: NonNullable<FlowOptions['forcing']>;
  dtMax: number;
  cfl: number;

  /** Spectral velocity: û (ur, ui) and v̂ (vr, vi). */
  readonly ur: Float64Array;
  readonly ui: Float64Array;
  readonly vr: Float64Array;
  readonly vi: Float64Array;
  t = 0;
  bkm = 0;
  injected = 0;
  dissipated = 0;
  steps = 0;
  /** Set when the run has gone non-finite (only possible with pressure off and tiny viscosity). */
  broken = false;

  /** Integer wavenumbers per FFT index, and the 2/3-rule mask. */
  private readonly k: Float64Array;
  private readonly keep: Uint8Array;
  // Work arrays.
  private readonly ar: Float64Array;
  private readonly ai: Float64Array;
  private readonly br: Float64Array;
  private readonly bi: Float64Array;
  private readonly cr: Float64Array;
  private readonly ci: Float64Array;
  private readonly s: Float64Array[];
  private lastMaxSpeed = 0;
  /** max|ω| at the current state, when known, so each step computes it only once. */
  private wCache: number | null = null;

  constructor(options: FlowOptions) {
    const n = options.n;
    if (!isPowerOfTwo(n) || n < 8 || n > 512) throw new Error('Grid size must be a power of two from 8 to 512');
    this.n = n;
    this.nu = Math.max(0, options.nu);
    this.drag = Math.max(0, options.drag ?? 0);
    this.advection = options.advection ?? true;
    this.pressure = options.pressure ?? true;
    this.forcing = options.forcing ?? { kind: 'none' };
    this.dtMax = options.dtMax ?? 0.05;
    this.cfl = options.cfl ?? 0.5;
    const size = n * n;
    const arr = () => new Float64Array(size);
    this.ur = arr();
    this.ui = arr();
    this.vr = arr();
    this.vi = arr();
    this.ar = arr();
    this.ai = arr();
    this.br = arr();
    this.bi = arr();
    this.cr = arr();
    this.ci = arr();
    // Runge–Kutta storage: 4 stage nonlinear terms (u and v, re and im) and a stage state.
    this.s = Array.from({ length: 4 * 4 + 4 }, arr);
    this.k = new Float64Array(n);
    for (let j = 0; j < n; j++) this.k[j] = wavenumber(j, n);
    this.keep = new Uint8Array(size);
    const cut = n / 3;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const kx = this.k[x];
        const ky = this.k[y];
        this.keep[y * n + x] = Math.abs(kx) < cut && Math.abs(ky) < cut ? 1 : 0;
      }
  }

  /** Grid spacing 2π/n. */
  get h(): number {
    return TAU / this.n;
  }

  /** Set the velocity from physical grids u, v (row-major, index y·n + x). Projected when pressure is on. */
  setVelocity(u: ArrayLike<number>, v: ArrayLike<number>): void {
    const n2 = this.n * this.n;
    for (let i = 0; i < n2; i++) {
      this.ur[i] = u[i];
      this.ui[i] = 0;
      this.vr[i] = v[i];
      this.vi[i] = 0;
    }
    fft2(this.ur, this.ui, this.n);
    fft2(this.vr, this.vi, this.n);
    this.clean(this.ur, this.ui, this.vr, this.vi);
    this.t = 0;
    this.bkm = 0;
    this.injected = 0;
    this.dissipated = 0;
    this.steps = 0;
    this.broken = false;
    this.wCache = null;
  }

  /** Set an incompressible velocity from a vorticity grid ω, via the stream function ψ̂ = ω̂/|k|². */
  setVorticity(w: ArrayLike<number>): void {
    const n = this.n;
    const { ar, ai } = this;
    for (let i = 0; i < n * n; i++) {
      ar[i] = w[i];
      ai[i] = 0;
    }
    fft2(ar, ai, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const kx = this.k[x];
        const ky = this.k[y];
        const k2 = kx * kx + ky * ky;
        if (k2 === 0) {
          this.ur[i] = this.ui[i] = this.vr[i] = this.vi[i] = 0;
          continue;
        }
        const pr = ar[i] / k2;
        const pi = ai[i] / k2;
        // u = ∂ψ/∂y → û = i ky ψ̂; v = −∂ψ/∂x → v̂ = −i kx ψ̂.
        this.ur[i] = -ky * pi;
        this.ui[i] = ky * pr;
        this.vr[i] = kx * pi;
        this.vi[i] = -kx * pr;
      }
    this.clean(this.ur, this.ui, this.vr, this.vi);
    this.t = 0;
    this.bkm = 0;
    this.injected = 0;
    this.dissipated = 0;
    this.steps = 0;
    this.broken = false;
    this.wCache = null;
  }

  /** Copy the full state (velocity, clock and running totals) from another flow of the same size. */
  copyFrom(other: Flow2D): void {
    if (other.n !== this.n) throw new Error('Grid sizes differ');
    this.ur.set(other.ur);
    this.ui.set(other.ui);
    this.vr.set(other.vr);
    this.vi.set(other.vi);
    this.t = other.t;
    this.bkm = other.bkm;
    this.injected = other.injected;
    this.dissipated = other.dissipated;
    this.wCache = null;
  }

  /** Zero the Nyquist modes (and, with pressure on, project out the divergence). */
  private clean(ur: Float64Array, ui: Float64Array, vr: Float64Array, vi: Float64Array): void {
    const n = this.n;
    const half = n / 2;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        if (x === half || y === half) {
          ur[i] = ui[i] = vr[i] = vi[i] = 0;
        }
      }
    if (this.pressure) this.project(ur, ui, vr, vi);
  }

  /** Leray projection onto divergence-free fields, in place. */
  private project(ur: Float64Array, ui: Float64Array, vr: Float64Array, vi: Float64Array): void {
    const n = this.n;
    for (let y = 0; y < n; y++) {
      const ky = this.k[y];
      for (let x = 0; x < n; x++) {
        const kx = this.k[x];
        const k2 = kx * kx + ky * ky;
        if (k2 === 0) continue;
        const i = y * n + x;
        const dr = (kx * ur[i] + ky * vr[i]) / k2;
        const di = (kx * ui[i] + ky * vi[i]) / k2;
        ur[i] -= kx * dr;
        ui[i] -= kx * di;
        vr[i] -= ky * dr;
        vi[i] -= ky * di;
      }
    }
  }

  /**
   * The right-hand side without the linear damping: N = P[−(u·∇)u + f] (or without P), written
   * into (nur, nui, nvr, nvi). Also records the largest speed seen on the grid.
   */
  private nonlinear(
    ur: Float64Array,
    ui: Float64Array,
    vr: Float64Array,
    vi: Float64Array,
    nur: Float64Array,
    nui: Float64Array,
    nvr: Float64Array,
    nvi: Float64Array,
  ): void {
    const n = this.n;
    const n2 = n * n;
    const { ar, ai, br, bi, cr, ci, k, keep } = this;
    nur.fill(0);
    nui.fill(0);
    nvr.fill(0);
    nvi.fill(0);
    let maxSpeed = 0;
    if (this.advection) {
      // a = u + i v, b = ∂x u + i ∂y u, c = ∂x v + i ∂y v, each by one complex inverse FFT.
      for (let y = 0; y < n; y++) {
        const ky = k[y];
        for (let x = 0; x < n; x++) {
          const kx = k[x];
          const i = y * n + x;
          // a = û + i v̂
          ar[i] = ur[i] - vi[i];
          ai[i] = ui[i] + vr[i];
          // ∂x û = i kx û, ∂y û = i ky û; b = ∂x û + i ∂y û = i kx û − ky û
          br[i] = -kx * ui[i] - ky * ur[i];
          bi[i] = kx * ur[i] - ky * ui[i];
          cr[i] = -kx * vi[i] - ky * vr[i];
          ci[i] = kx * vr[i] - ky * vi[i];
        }
      }
      ifft2(ar, ai, n);
      ifft2(br, bi, n);
      ifft2(cr, ci, n);
      // Products on the grid: N1 = u ux + v uy, N2 = u vx + v vy; store N1 + i N2 in a.
      for (let i = 0; i < n2; i++) {
        const u = ar[i];
        const v = ai[i];
        const sp = u * u + v * v;
        if (sp > maxSpeed) maxSpeed = sp;
        const n1 = u * br[i] + v * bi[i];
        const n2v = u * cr[i] + v * ci[i];
        ar[i] = n1;
        ai[i] = n2v;
      }
      fft2(ar, ai, n);
      // Separate the two real transforms: N̂1_k = (X_k + conj X_{−k})/2, N̂2_k = (X_k − conj X_{−k})/(2i).
      for (let y = 0; y < n; y++) {
        const my = (n - y) % n;
        for (let x = 0; x < n; x++) {
          const i = y * n + x;
          if (!keep[i]) continue;
          const j = my * n + ((n - x) % n);
          const xr = ar[i];
          const xi = ai[i];
          const yr = ar[j];
          const yi = -ai[j];
          nur[i] = -(xr + yr) / 2;
          nui[i] = -(xi + yi) / 2;
          // (X − conj X₋)/(2i) = (dr + i di)/(2i) = di/2 − i dr/2
          nvr[i] = -(xi - yi) / 2;
          nvi[i] = (xr - yr) / 2;
        }
      }
    } else {
      for (let i = 0; i < n2; i++) {
        ar[i] = ur[i] - vi[i];
        ai[i] = ui[i] + vr[i];
      }
      ifft2(ar, ai, n);
      for (let i = 0; i < n2; i++) {
        const sp = ar[i] * ar[i] + ai[i] * ai[i];
        if (sp > maxSpeed) maxSpeed = sp;
      }
    }
    if (this.forcing.kind === 'kolmogorov') {
      // f = (A sin(k y), 0): û gets A n² /(2i) at (0, k) and −A n²/(2i) at (0, −k).
      const kf = Math.max(1, Math.min(Math.floor(n / 3) - 1, Math.round(this.forcing.k)));
      const amp = (this.forcing.amplitude * n2) / 2;
      const ip = kf * n;
      const im = (n - kf) * n;
      nui[ip] += -amp;
      nui[im] += amp;
    }
    if (this.pressure) this.project(nur, nui, nvr, nvi);
    this.lastMaxSpeed = Math.sqrt(maxSpeed);
  }

  /** Largest speed on the grid at the current state. */
  maxSpeed(): number {
    const { n, ar, ai } = this;
    for (let i = 0; i < n * n; i++) {
      ar[i] = this.ur[i] - this.vi[i];
      ai[i] = this.ui[i] + this.vr[i];
    }
    ifft2(ar, ai, n);
    let m = 0;
    for (let i = 0; i < n * n; i++) m = Math.max(m, ar[i] * ar[i] + ai[i] * ai[i]);
    return Math.sqrt(m);
  }

  /** The time step the CFL condition allows now. */
  stableDt(): number {
    const speed = this.maxSpeed();
    const dt = speed > 0 ? (this.cfl * this.h) / speed : this.dtMax;
    return Math.min(this.dtMax, dt);
  }

  /**
   * Advance by one step of size dt (default: the CFL step). Returns the step taken. Energy
   * dissipated and injected are accumulated from the energy budget of the step.
   */
  step(dt?: number): number {
    if (this.broken) return 0;
    const h = dt ?? this.stableDt();
    const n = this.n;
    const n2 = n * n;
    const before = this.energy();
    const injectedRate0 = this.injectionRate();
    const wmax = this.wCache ?? this.maxVorticity();
    const [a1, a2, a3, a4, b1, b2, b3, b4, c1, c2, c3, c4, d1, d2, d3, d4, sr, si, tr, ti] = this.s;
    const { ur, ui, vr, vi } = this;
    // Integrating factor e^{L h/2} per mode, L = −(ν|k|² + μ).
    const half = this.halfFactor(h);
    // Stage 1.
    this.nonlinear(ur, ui, vr, vi, a1, a2, a3, a4);
    for (let i = 0; i < n2; i++) {
      const e = half[i];
      sr[i] = e * (ur[i] + (h / 2) * a1[i]);
      si[i] = e * (ui[i] + (h / 2) * a2[i]);
      tr[i] = e * (vr[i] + (h / 2) * a3[i]);
      ti[i] = e * (vi[i] + (h / 2) * a4[i]);
    }
    // Stage 2.
    this.nonlinear(sr, si, tr, ti, b1, b2, b3, b4);
    for (let i = 0; i < n2; i++) {
      const e = half[i];
      sr[i] = e * ur[i] + (h / 2) * b1[i];
      si[i] = e * ui[i] + (h / 2) * b2[i];
      tr[i] = e * vr[i] + (h / 2) * b3[i];
      ti[i] = e * vi[i] + (h / 2) * b4[i];
    }
    // Stage 3.
    this.nonlinear(sr, si, tr, ti, c1, c2, c3, c4);
    for (let i = 0; i < n2; i++) {
      const e2 = half[i];
      const e = e2 * e2;
      sr[i] = e * ur[i] + h * e2 * c1[i];
      si[i] = e * ui[i] + h * e2 * c2[i];
      tr[i] = e * vr[i] + h * e2 * c3[i];
      ti[i] = e * vi[i] + h * e2 * c4[i];
    }
    // Stage 4, reusing the b arrays' partners: d = N(stage 3).
    this.nonlinear(sr, si, tr, ti, d1, d2, d3, d4);
    let finite = true;
    for (let i = 0; i < n2; i++) {
      const e2 = half[i];
      const e = e2 * e2;
      const nur = e * ur[i] + (h / 6) * (e * a1[i] + 2 * e2 * (b1[i] + c1[i]) + d1[i]);
      const nui = e * ui[i] + (h / 6) * (e * a2[i] + 2 * e2 * (b2[i] + c2[i]) + d2[i]);
      const nvr = e * vr[i] + (h / 6) * (e * a3[i] + 2 * e2 * (b3[i] + c3[i]) + d3[i]);
      const nvi = e * vi[i] + (h / 6) * (e * a4[i] + 2 * e2 * (b4[i] + c4[i]) + d4[i]);
      ur[i] = nur;
      ui[i] = nui;
      vr[i] = nvr;
      vi[i] = nvi;
      if (!Number.isFinite(nur + nui + nvr + nvi)) finite = false;
    }
    if (!finite) {
      this.broken = true;
      return 0;
    }
    this.t += h;
    this.steps++;
    const wEnd = this.maxVorticity();
    this.wCache = wEnd;
    this.bkm += (h * (wmax + wEnd)) / 2;
    const injected = (h * (injectedRate0 + this.injectionRate())) / 2;
    this.injected += injected;
    // Whatever energy is neither still present nor accounted for by forcing has been dissipated.
    this.dissipated += Math.max(0, before + injected - this.energy());
    return h;
  }

  private halfCache: { h: number; nu: number; drag: number; values: Float64Array } | null = null;

  /** e^{−(ν|k|² + μ) h/2} for every mode, cached while h, ν and μ are unchanged. */
  private halfFactor(h: number): Float64Array {
    const c = this.halfCache;
    if (c && c.h === h && c.nu === this.nu && c.drag === this.drag) return c.values;
    const n = this.n;
    const values = c?.values ?? new Float64Array(n * n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k2 = this.k[x] ** 2 + this.k[y] ** 2;
        values[y * n + x] = Math.exp((-(this.nu * k2 + this.drag) * h) / 2);
      }
    this.halfCache = { h, nu: this.nu, drag: this.drag, values };
    return values;
  }

  /** Advance until time t + duration (at most maxSteps steps). Returns the number of steps taken. */
  advance(duration: number, maxSteps = 10_000): number {
    const end = this.t + Math.max(0, duration);
    let count = 0;
    while (this.t < end - 1e-12 && count < maxSteps && !this.broken) {
      const dt = Math.min(this.stableDt(), end - this.t);
      this.step(dt);
      count++;
    }
    return count;
  }

  /** Rate at which the steady forcing does work, ⟨f·u⟩. */
  private injectionRate(): number {
    if (this.forcing.kind !== 'kolmogorov') return 0;
    const n = this.n;
    const kf = Math.max(1, Math.min(Math.floor(n / 3) - 1, Math.round(this.forcing.k)));
    // ⟨f·u⟩ = Σ f̂ conj(û) / n⁴, with f̂ = ∓ i A n²/2 at (0, ±k).
    const amp = (this.forcing.amplitude * n * n) / 2;
    const ip = kf * n;
    const im = (n - kf) * n;
    const s = -amp * this.ui[ip] + amp * this.ui[im];
    return s / (n * n * n * n);
  }

  /** Add a velocity kick: a Gaussian blob of width `radius` centred at (x, y), moving (dx, dy). */
  stir(x: number, y: number, dx: number, dy: number, radius = 0.35): void {
    const n = this.n;
    const { ar, ai, br, bi } = this;
    const before = this.energy();
    const r2 = Math.max(1e-4, radius * radius);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const px = (i * TAU) / n;
        const py = (j * TAU) / n;
        let ddx = px - x;
        let ddy = py - y;
        ddx -= TAU * Math.round(ddx / TAU);
        ddy -= TAU * Math.round(ddy / TAU);
        const g = Math.exp(-(ddx * ddx + ddy * ddy) / r2);
        ar[j * n + i] = dx * g;
        ai[j * n + i] = 0;
        br[j * n + i] = dy * g;
        bi[j * n + i] = 0;
      }
    }
    fft2(ar, ai, n);
    fft2(br, bi, n);
    for (let i = 0; i < n * n; i++)
      if (!this.keep[i]) {
        ar[i] = ai[i] = br[i] = bi[i] = 0;
      }
    if (this.pressure) this.project(ar, ai, br, bi);
    for (let i = 0; i < n * n; i++) {
      this.ur[i] += ar[i];
      this.ui[i] += ai[i];
      this.vr[i] += br[i];
      this.vi[i] += bi[i];
    }
    this.injected += Math.max(0, this.energy() - before);
    this.wCache = null;
  }

  /** Mean kinetic energy E = ½⟨|u|²⟩. */
  energy(): number {
    let s = 0;
    for (let i = 0; i < this.ur.length; i++) s += this.ur[i] ** 2 + this.ui[i] ** 2 + this.vr[i] ** 2 + this.vi[i] ** 2;
    return s / (2 * this.n ** 4);
  }

  /** Spectral vorticity ω̂ = i kx v̂ − i ky û, written into (re, im). */
  vorticityHat(re: Float64Array, im: Float64Array): void {
    const n = this.n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const kx = this.k[x];
        const ky = this.k[y];
        re[i] = -kx * this.vi[i] + ky * this.ui[i];
        im[i] = kx * this.vr[i] - ky * this.ur[i];
      }
  }

  /** Vorticity on the grid (row-major), into `out` if given. */
  vorticity(out?: Float64Array): Float64Array {
    const n = this.n;
    const re = out ?? new Float64Array(n * n);
    const im = this.ai;
    this.vorticityHat(re, im);
    ifft2(re, im, n);
    return re;
  }

  /** Velocity components on the grid. */
  velocity(): { u: Float64Array; v: Float64Array } {
    const n = this.n;
    const u = new Float64Array(n * n);
    const v = new Float64Array(n * n);
    const { ai } = this;
    for (let i = 0; i < n * n; i++) {
      u[i] = this.ur[i] - this.vi[i];
      ai[i] = this.ui[i] + this.vr[i];
    }
    ifft2(u, ai, n);
    v.set(ai);
    return { u, v };
  }

  /** Divergence ∇·u on the grid (zero to rounding error while the pressure term is on). */
  divergence(): Float64Array {
    const n = this.n;
    const re = new Float64Array(n * n);
    const im = new Float64Array(n * n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const kx = this.k[x];
        const ky = this.k[y];
        // i(kx û + ky v̂)
        re[i] = -(kx * this.ui[i] + ky * this.vi[i]);
        im[i] = kx * this.ur[i] + ky * this.vr[i];
      }
    ifft2(re, im, n);
    return re;
  }

  /** Largest |∇ω| on the grid, from spectral derivatives. */
  maxVorticityGradient(): number {
    const n = this.n;
    const wr = new Float64Array(n * n);
    const wi = new Float64Array(n * n);
    this.vorticityHat(wr, wi);
    // a = ∂x ω + i ∂y ω (both real fields), from one complex inverse transform.
    const ar = new Float64Array(n * n);
    const ai = new Float64Array(n * n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const kx = this.k[x];
        const ky = this.k[y];
        ar[i] = -kx * wi[i] - ky * wr[i];
        ai[i] = kx * wr[i] - ky * wi[i];
      }
    ifft2(ar, ai, n);
    let m = 0;
    for (let i = 0; i < n * n; i++) m = Math.max(m, ar[i] * ar[i] + ai[i] * ai[i]);
    return Math.sqrt(m);
  }

  /**
   * Share of the energy in the outer third of the resolved wavenumbers: once it is no longer
   * tiny, the flow has structure finer than the grid can represent and the run should not be
   * trusted further.
   */
  tailShare(): number {
    const n = this.n;
    const cut = n / 3;
    let all = 0;
    let top = 0;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const e = this.ur[i] ** 2 + this.ui[i] ** 2 + this.vr[i] ** 2 + this.vi[i] ** 2;
        all += e;
        const k = Math.max(Math.abs(this.k[x]), Math.abs(this.k[y]));
        if (k >= (2 * cut) / 3 && k < cut) top += e;
      }
    return all > 0 ? top / all : 0;
  }

  /** Largest |ω| on the grid. */
  maxVorticity(): number {
    const w = this.vorticity(this.cr);
    let m = 0;
    for (let i = 0; i < w.length; i++) m = Math.max(m, Math.abs(w[i]));
    return m;
  }

  /** All the diagnostics at the current time. */
  diagnostics(): FlowDiagnostics {
    const n = this.n;
    const n4 = n ** 4;
    let e = 0;
    let z = 0;
    let p = 0;
    let g = 0;
    let d = 0;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const kx = this.k[x];
        const ky = this.k[y];
        const k2 = kx * kx + ky * ky;
        const u2 = this.ur[i] ** 2 + this.ui[i] ** 2;
        const v2 = this.vr[i] ** 2 + this.vi[i] ** 2;
        e += u2 + v2;
        g += k2 * (u2 + v2);
        const wr = -kx * this.vi[i] + ky * this.ui[i];
        const wi = kx * this.vr[i] - ky * this.ur[i];
        const w2 = wr * wr + wi * wi;
        z += w2;
        p += k2 * w2;
        const dr = kx * this.ur[i] + ky * this.vr[i];
        const di = kx * this.ui[i] + ky * this.vi[i];
        d += dr * dr + di * di;
      }
    return {
      t: this.t,
      energy: e / (2 * n4),
      enstrophy: z / (2 * n4),
      palinstrophy: p / (2 * n4),
      gradient: g / (2 * n4),
      divergence: Math.sqrt(d / n4),
      maxVorticity: this.maxVorticity(),
      maxSpeed: this.maxSpeed(),
      bkm: this.bkm,
      injected: this.injected,
      dissipated: this.dissipated,
    };
  }

  /** Shell-averaged energy spectrum: E[k] is the energy in modes with k − ½ ≤ |k| < k + ½. */
  spectrum(): Float64Array {
    const n = this.n;
    const out = new Float64Array(Math.floor(n / 2) + 1);
    const n4 = n ** 4;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const kk = Math.round(Math.hypot(this.k[x], this.k[y]));
        if (kk >= out.length) continue;
        out[kk] += (this.ur[i] ** 2 + this.ui[i] ** 2 + this.vr[i] ** 2 + this.vi[i] ** 2) / (2 * n4);
      }
    return out;
  }

  /** The largest speed found during the last right-hand-side evaluation. */
  get recentMaxSpeed(): number {
    return this.lastMaxSpeed;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Initial conditions, all on the periodic square [0, 2π)² sampled at x = 2πi/n, y = 2πj/n.
 * ---------------------------------------------------------------------------------------------- */

/** Sample f(x, y) on the n × n grid, row-major. */
export function sampleGrid(n: number, f: (x: number, y: number) => number): Float64Array {
  const out = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[j * n + i] = f((i * TAU) / n, (j * TAU) / n);
  return out;
}

/** The Taylor–Green vortex u = A sin(mx) cos(my), v = −A cos(mx) sin(my): it decays as e^{−2νm²t} exactly. */
export function taylorGreen(n: number, amplitude = 1, m = 1): { u: Float64Array; v: Float64Array } {
  return {
    u: sampleGrid(n, (x, y) => amplitude * Math.sin(m * x) * Math.cos(m * y)),
    v: sampleGrid(n, (x, y) => -amplitude * Math.cos(m * x) * Math.sin(m * y)),
  };
}

/** Periodic distance-squared between two points of the torus. */
function torusDist2(x: number, y: number, cx: number, cy: number): number {
  let dx = x - cx;
  let dy = y - cy;
  dx -= TAU * Math.round(dx / TAU);
  dy -= TAU * Math.round(dy / TAU);
  return dx * dx + dy * dy;
}

export interface Vortex {
  x: number;
  y: number;
  /** Peak vorticity (positive: anticlockwise). */
  strength: number;
  radius: number;
}

/** Vorticity of a set of Gaussian vortices, with the mean removed (a periodic flow has zero net vorticity). */
export function gaussianVortices(n: number, vortices: readonly Vortex[]): Float64Array {
  const w = sampleGrid(n, (x, y) => {
    let s = 0;
    for (const v of vortices) s += v.strength * Math.exp(-torusDist2(x, y, v.x, v.y) / Math.max(1e-4, v.radius * v.radius));
    return s;
  });
  let mean = 0;
  for (let i = 0; i < w.length; i++) mean += w[i];
  mean /= w.length;
  for (let i = 0; i < w.length; i++) w[i] -= mean;
  return w;
}

/** A double shear layer (two jets) with a small wave on it, which rolls up into vortices (Kelvin–Helmholtz). */
export function shearLayers(n: number, thickness = 0.15, wave = 0.05): { u: Float64Array; v: Float64Array } {
  const d = Math.max(0.02, thickness);
  return {
    u: sampleGrid(n, (_x, y) => (y <= Math.PI ? Math.tanh((y - Math.PI / 2) / d) : Math.tanh((1.5 * Math.PI - y) / d))),
    v: sampleGrid(n, (x) => wave * Math.sin(x)),
  };
}

/**
 * A random vorticity field with energy concentrated near wavenumber k0 (seeded), scaled to the
 * given root-mean-square velocity.
 */
export function randomVorticity(n: number, seed: number, k0 = 4, rmsVelocity = 1): Float64Array {
  const rand = seededRandom(seed);
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  const cut = n / 3;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const kx = wavenumber(x, n);
      const ky = wavenumber(y, n);
      const k = Math.hypot(kx, ky);
      if (k === 0 || Math.abs(kx) >= cut || Math.abs(ky) >= cut) continue;
      // Energy spectrum ∝ k⁴ e^{−2(k/k0)²}; vorticity amplitude ∝ k·sqrt(E(k)/k).
      const amp = k * Math.sqrt(k ** 3 * Math.exp(-2 * (k / k0) ** 2));
      const phase = TAU * rand();
      re[y * n + x] = amp * Math.cos(phase);
      im[y * n + x] = amp * Math.sin(phase);
    }
  ifft2(re, im, n);
  // Take the real part (a real field with the same spectrum shape), then normalise.
  const flow = new Flow2D({ n, nu: 0 });
  flow.setVorticity(re);
  const e = flow.energy();
  const scale = e > 0 ? rmsVelocity / Math.sqrt(2 * e) : 0;
  for (let i = 0; i < re.length; i++) re[i] *= scale;
  return re;
}

/**
 * The flow rescaled by an integer factor λ: u_λ(x) = λ u(λx), the Navier–Stokes scaling. On the
 * torus this tiles λ × λ copies of the flow, shrunk, and multiplies speeds by λ.
 */
export function rescaled(flow: Flow2D, lambda: number): Flow2D {
  const n = flow.n;
  const L = Math.max(1, Math.round(lambda));
  const out = new Flow2D({ n, nu: flow.nu, drag: flow.drag, advection: flow.advection, pressure: flow.pressure, dtMax: flow.dtMax, cfl: flow.cfl });
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const kx = wavenumber(x, n);
      const ky = wavenumber(y, n);
      const sx = kx * L;
      const sy = ky * L;
      if (Math.abs(sx) >= n / 2 || Math.abs(sy) >= n / 2) continue;
      const j = ((sy + n) % n) * n + ((sx + n) % n);
      const i = y * n + x;
      out.ur[j] = L * flow.ur[i];
      out.ui[j] = L * flow.ui[i];
      out.vr[j] = L * flow.vr[i];
      out.vi[j] = L * flow.vi[i];
    }
  return out;
}

/** The finest wavenumber the solver resolves without aliasing (the 2/3 rule). */
export function resolvedWavenumber(n: number): number {
  return Math.ceil(n / 3) - 1;
}

/**
 * Split a periodic velocity field into a divergence-free part and a gradient part (the Helmholtz
 * decomposition, which is what the pressure does in the equations): u = w + ∇φ with ∇·w = 0. The
 * mean flow goes with the divergence-free part.
 */
export function helmholtz(
  u: ArrayLike<number>,
  v: ArrayLike<number>,
  n: number,
): { free: { u: Float64Array; v: Float64Array }; gradient: { u: Float64Array; v: Float64Array } } {
  if (!isPowerOfTwo(n) || u.length !== n * n || v.length !== n * n) throw new RangeError('helmholtz: n must be a power of two matching the fields');
  const ur = Float64Array.from(u);
  const ui = new Float64Array(n * n);
  const vr = Float64Array.from(v);
  const vi = new Float64Array(n * n);
  fft2(ur, ui, n);
  fft2(vr, vi, n);
  const gur = new Float64Array(n * n);
  const gui = new Float64Array(n * n);
  const gvr = new Float64Array(n * n);
  const gvi = new Float64Array(n * n);
  for (let y = 0; y < n; y++) {
    const ky = wavenumber(y, n);
    for (let x = 0; x < n; x++) {
      const kx = wavenumber(x, n);
      const k2 = kx * kx + ky * ky;
      if (k2 === 0) continue;
      const i = y * n + x;
      const dr = (kx * ur[i] + ky * vr[i]) / k2;
      const di = (kx * ui[i] + ky * vi[i]) / k2;
      gur[i] = kx * dr;
      gui[i] = kx * di;
      gvr[i] = ky * dr;
      gvi[i] = ky * di;
      ur[i] -= gur[i];
      ui[i] -= gui[i];
      vr[i] -= gvr[i];
      vi[i] -= gvi[i];
    }
  }
  ifft2(ur, ui, n);
  ifft2(vr, vi, n);
  ifft2(gur, gui, n);
  ifft2(gvr, gvi, n);
  return { free: { u: ur, v: vr }, gradient: { u: gur, v: gvr } };
}
