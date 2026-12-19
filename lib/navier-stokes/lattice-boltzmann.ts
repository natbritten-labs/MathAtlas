/**
 * Flow past a cylinder by the lattice Boltzmann method (D2Q9 lattice, BGK collision), a different
 * solver from the spectral one used elsewhere in this module, chosen because a solid obstacle in a
 * channel is awkward for Fourier methods. Fluid particles' velocity distributions stream along nine
 * lattice directions and relax towards a local equilibrium; at low Mach number the density and
 * momentum obey the incompressible Navier–Stokes equations with viscosity ν = (τ − ½)/3 in lattice
 * units.
 *
 * Boundaries: equilibrium inflow at speed U on the left, zero-gradient outflow on the right,
 * periodic top and bottom, and bounce-back (no slip) on the cylinder. The Reynolds number is
 * Re = U D/ν with D the cylinder diameter. A probe behind the cylinder records the cross-stream
 * velocity, whose oscillation gives the shedding frequency f and the Strouhal number St = f D/U.
 */

const EX = [0, 1, 0, -1, 0, 1, -1, -1, 1];
const EY = [0, 0, 1, 0, -1, 1, 1, -1, -1];
const W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6];

export interface CylinderOptions {
  nx?: number;
  ny?: number;
  /** Cylinder diameter in lattice cells. */
  diameter?: number;
  /** Inflow speed in lattice units (keep below about 0.1 for low Mach number). */
  speed?: number;
  reynolds: number;
}

/** Roshko's fit (NACA Report 1191, 1954) for 50 < Re < 150: St = 0.212 (1 − 21.2/Re). */
export function roshkoStrouhal(re: number): number {
  return 0.212 * (1 - 21.2 / re);
}

export class CylinderFlow {
  readonly nx: number;
  readonly ny: number;
  readonly diameter: number;
  readonly speed: number;
  readonly reynolds: number;
  readonly tau: number;
  readonly cx: number;
  readonly cy: number;
  readonly solid: Uint8Array;
  private f: Float64Array;
  private g: Float64Array;
  steps = 0;
  /** Probe history: cross-stream velocity behind the cylinder, one sample per step. */
  readonly probe: number[] = [];
  /** Lift-like force history (cross-stream momentum exchanged with the cylinder). */
  readonly lift: number[] = [];
  readonly probeX: number;
  readonly probeY: number;

  constructor(options: CylinderOptions) {
    this.nx = Math.max(60, Math.round(options.nx ?? 220));
    this.ny = Math.max(30, Math.round(options.ny ?? 80));
    this.diameter = Math.max(4, options.diameter ?? 12);
    this.speed = Math.min(0.15, Math.max(0.01, options.speed ?? 0.08));
    this.reynolds = Math.max(1, Math.min(400, options.reynolds));
    const nu = (this.speed * this.diameter) / this.reynolds;
    this.tau = 3 * nu + 0.5;
    this.cx = Math.round(this.nx / 5);
    // A slight offset from the centre line breaks the symmetry so shedding starts on its own.
    this.cy = this.ny / 2 + 0.5;
    this.probeX = Math.min(this.nx - 2, Math.round(this.cx + 2.5 * this.diameter));
    this.probeY = Math.round(this.ny / 2);
    const n = this.nx * this.ny;
    this.solid = new Uint8Array(n);
    const r = this.diameter / 2;
    for (let y = 0; y < this.ny; y++)
      for (let x = 0; x < this.nx; x++) if ((x - this.cx) ** 2 + (y - this.cy) ** 2 <= r * r) this.solid[y * this.nx + x] = 1;
    this.f = new Float64Array(9 * n);
    this.g = new Float64Array(9 * n);
    // Start from uniform flow with a small cross-stream kick behind the cylinder, so that shedding
    // starts within a few periods instead of waiting for rounding errors to grow.
    for (let y = 0; y < this.ny; y++)
      for (let x = 0; x < this.nx; x++) {
        const i = y * this.nx + x;
        const dx = (x - this.cx - this.diameter) / this.diameter;
        const dy = (y - this.cy) / this.diameter;
        const kick = 0.3 * this.speed * Math.exp(-(dx * dx + dy * dy));
        this.setEquilibrium(this.f, i, 1, this.solid[i] ? 0 : this.speed, this.solid[i] ? 0 : kick);
      }
  }

  private setEquilibrium(arr: Float64Array, i: number, rho: number, ux: number, uy: number): void {
    const usq = ux * ux + uy * uy;
    for (let q = 0; q < 9; q++) {
      const eu = EX[q] * ux + EY[q] * uy;
      arr[q * this.nx * this.ny + i] = W[q] * rho * (1 + 3 * eu + 4.5 * eu * eu - 1.5 * usq);
    }
  }

  /** Viscosity in lattice units. */
  get nu(): number {
    return (this.tau - 0.5) / 3;
  }

  step(): void {
    const { nx, ny, f, g, solid } = this;
    const n = nx * ny;
    const omega = 1 / this.tau;
    let liftNow = 0;
    // Collide and stream (pull scheme into g).
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const i = y * nx + x;
        if (solid[i]) continue;
        let rho = 0;
        let ux = 0;
        let uy = 0;
        for (let q = 0; q < 9; q++) {
          const v = f[q * n + i];
          rho += v;
          ux += EX[q] * v;
          uy += EY[q] * v;
        }
        ux /= rho;
        uy /= rho;
        const usq = ux * ux + uy * uy;
        for (let q = 0; q < 9; q++) {
          const eu = EX[q] * ux + EY[q] * uy;
          const feq = W[q] * rho * (1 + 3 * eu + 4.5 * eu * eu - 1.5 * usq);
          const post = f[q * n + i] + omega * (feq - f[q * n + i]);
          // Stream to the neighbour, periodic in y.
          const xn = x + EX[q];
          const yn = (y + EY[q] + ny) % ny;
          if (xn < 0 || xn >= nx) continue;
          const j = yn * nx + xn;
          if (solid[j]) {
            // Bounce back into this cell in the opposite direction; record momentum exchanged.
            g[OPP[q] * n + i] = post;
            liftNow += 2 * EY[q] * post;
          } else {
            g[q * n + j] = post;
          }
        }
      }
    }
    // Inflow: equilibrium at the inflow speed; outflow: copy the neighbour column.
    for (let y = 0; y < ny; y++) {
      this.setEquilibrium(g, y * nx, 1, this.speed, 0);
      const last = y * nx + nx - 1;
      const prev = last - 1;
      for (let q = 0; q < 9; q++) g[q * n + last] = g[q * n + prev];
    }
    this.f = g;
    this.g = f;
    this.steps++;
    const vel = this.velocityAt(this.probeX, this.probeY);
    this.probe.push(vel.uy / this.speed);
    this.lift.push(liftNow);
    if (this.probe.length > 60_000) {
      this.probe.splice(0, 20_000);
      this.lift.splice(0, 20_000);
    }
  }

  velocityAt(x: number, y: number): { ux: number; uy: number; rho: number } {
    const n = this.nx * this.ny;
    const i = y * this.nx + x;
    if (this.solid[i]) return { ux: 0, uy: 0, rho: 1 };
    let rho = 0;
    let ux = 0;
    let uy = 0;
    for (let q = 0; q < 9; q++) {
      const v = this.f[q * n + i];
      rho += v;
      ux += EX[q] * v;
      uy += EY[q] * v;
    }
    return { ux: ux / rho, uy: uy / rho, rho };
  }

  /** Vorticity ∂uy/∂x − ∂ux/∂y on the lattice (central differences), in units of U/D. */
  vorticity(): Float32Array {
    const { nx, ny } = this;
    const n = nx * ny;
    const ux = new Float32Array(n);
    const uy = new Float32Array(n);
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const v = this.velocityAt(x, y);
        ux[y * nx + x] = v.ux;
        uy[y * nx + x] = v.uy;
      }
    const w = new Float32Array(n);
    const scale = this.diameter / this.speed;
    for (let y = 0; y < ny; y++)
      for (let x = 1; x < nx - 1; x++) {
        const yp = ((y + 1) % ny) * nx;
        const ym = ((y - 1 + ny) % ny) * nx;
        const i = y * nx + x;
        if (this.solid[i]) continue;
        w[i] = (((uy[i + 1] - uy[i - 1]) - (ux[yp + x] - ux[ym + x])) / 2) * scale;
      }
    return w;
  }

  /** True if any value has become non-finite (the scheme went unstable). */
  get unstable(): boolean {
    const v = this.velocityAt(this.probeX, this.probeY);
    return !Number.isFinite(v.ux) || !Number.isFinite(v.uy) || Math.abs(v.ux) > 1;
  }

  /**
   * The Strouhal number from the probe signal: the mean period between upward zero crossings
   * of the (mean-removed) signal over the last `window` steps. null until at least three
   * oscillations of meaningful size have been seen.
   */
  strouhal(window = 8000): { st: number; periods: number; amplitude: number } | null {
    const s = this.probe.slice(-window);
    if (s.length < 200) return null;
    const mean = s.reduce((a, b) => a + b, 0) / s.length;
    let amp = 0;
    for (const v of s) amp = Math.max(amp, Math.abs(v - mean));
    if (amp < 0.02) return null;
    const crossings: number[] = [];
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1] - mean;
      const b = s[i] - mean;
      if (a < 0 && b >= 0) crossings.push(i - 1 + a / (a - b));
    }
    if (crossings.length < 4) return null;
    const period = (crossings[crossings.length - 1] - crossings[0]) / (crossings.length - 1);
    return { st: (this.diameter / period) / this.speed, periods: crossings.length - 1, amplitude: amp };
  }
}
