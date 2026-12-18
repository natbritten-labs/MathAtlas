/**
 * Light as an electromagnetic wave: the speed Maxwell predicted from the electric and magnetic
 * constants, a one-dimensional finite-difference time-domain (Yee) solver for Maxwell's equations,
 * Fizeau's toothed wheel, and wave packets with phase and group velocity for several dispersion
 * relations.
 */

/** Vacuum permittivity ε₀ in F/m (CODATA 2018). */
export const EPSILON_0 = 8.8541878128e-12;
/** Vacuum permeability μ₀ in H/m (CODATA 2018). */
export const MU_0 = 1.25663706212e-6;

/** Maxwell's prediction: electromagnetic waves travel at 1/√(εμ). */
export function waveSpeed(epsilon: number, mu: number): number {
  return 1 / Math.sqrt(epsilon * mu);
}

// ---------------------------------------------------------------------------
// FDTD: Maxwell's equations on a line
// ---------------------------------------------------------------------------

/**
 * Yee's scheme (1966) in one dimension, in units where c = 1 in vacuum and Δx = 1: E lives on whole
 * cells and H between them, and each is updated from the curl of the other half a step apart.
 * A cell of relative permittivity εᵣ slows light to 1/√εᵣ. Mur absorbing ends.
 */
export class Fdtd1D {
  readonly n: number;
  readonly courant: number;
  E: Float64Array;
  H: Float64Array;
  epsR: Float64Array;
  t = 0;
  private eLeft = [0, 0];
  private eRight = [0, 0];

  constructor(n: number, courant = 0.5) {
    this.n = Math.max(8, Math.floor(n));
    // Stable for S ≤ 1 in vacuum; dielectrics only slow the wave down.
    this.courant = Math.min(1, Math.max(0.05, courant));
    this.E = new Float64Array(this.n);
    this.H = new Float64Array(this.n);
    this.epsR = new Float64Array(this.n).fill(1);
  }

  /** A pulse of E (with matching H so it moves right only), centred at cell `centre`. */
  pulse(centre: number, width: number, carrier = 0) {
    for (let i = 0; i < this.n; i++) {
      const g = Math.exp(-(((i - centre) / width) ** 2)) * (carrier ? Math.cos(carrier * (i - centre)) : 1);
      this.E[i] = g;
    }
    for (let i = 0; i < this.n; i++) {
      const x = i + 0.5 + this.courant * 0.5;
      const g = Math.exp(-(((x - centre) / width) ** 2)) * (carrier ? Math.cos(carrier * (x - centre)) : 1);
      // A right-moving wave has H = −√εᵣ E with this sign convention (H_{i+½} at time −½).
      this.H[i] = -g * Math.sqrt(this.epsR[i]);
    }
    this.t = 0;
  }

  step() {
    const { n, E, H, epsR, courant: S } = this;
    for (let i = 0; i < n - 1; i++) H[i] += S * (E[i + 1] - E[i]);
    for (let i = 1; i < n - 1; i++) E[i] += (S / epsR[i]) * (H[i] - H[i - 1]);
    // Mur's first-order absorbing condition at each end, with the local wave speed.
    const kl = (S / Math.sqrt(epsR[0]) - 1) / (S / Math.sqrt(epsR[0]) + 1);
    const kr = (S / Math.sqrt(epsR[n - 1]) - 1) / (S / Math.sqrt(epsR[n - 1]) + 1);
    E[0] = this.eLeft[1] + kl * (E[1] - this.eLeft[0]);
    E[n - 1] = this.eRight[1] + kr * (E[n - 2] - this.eRight[0]);
    this.eLeft = [E[0], E[1]];
    this.eRight = [E[n - 1], E[n - 2]];
    this.t += S;
  }

  /** Electromagnetic energy ½Σ(εᵣE² + H²). */
  energy(): number {
    let e = 0;
    for (let i = 0; i < this.n; i++) e += 0.5 * (this.epsR[i] * this.E[i] ** 2 + this.H[i] ** 2);
    return e;
  }

  /** Cell of largest |E| within [from, to). */
  peak(from = 0, to = this.n): number {
    let best = from;
    for (let i = from; i < to; i++) if (Math.abs(this.E[i]) > Math.abs(this.E[best])) best = i;
    return best;
  }
}

// ---------------------------------------------------------------------------
// Fizeau's toothed wheel
// ---------------------------------------------------------------------------

/**
 * Fizeau's wheel with N teeth (and N gaps) turning f times a second, the mirror a distance L away:
 * light that left through a gap returns after 2L/c. It is first blocked when that time equals the
 * time for a tooth to replace the gap, 1/(2Nf), so c = 4NfL at the first eclipse.
 */
export function fizeauSpeed(teeth: number, eclipseRevsPerSecond: number, distance: number): number {
  return 4 * teeth * eclipseRevsPerSecond * distance;
}

/**
 * Fraction of the returning light that gets back through the wheel, for a wheel whose teeth and
 * gaps are equally wide: the overlap between where the gap was when the light left and where the
 * gaps are when it returns. 1 when the wheel is still, 0 at the first eclipse.
 */
export function fizeauTransmission(teeth: number, revsPerSecond: number, distance: number, c: number): number {
  const turn = revsPerSecond * ((2 * distance) / c) * teeth; // in tooth periods
  const frac = ((turn % 1) + 1) % 1;
  // Overlap of two square waves of duty ½ shifted by `frac` of a period.
  return 1 - 2 * Math.min(frac, 1 - frac);
}

// ---------------------------------------------------------------------------
// Wave packets: phase and group velocity
// ---------------------------------------------------------------------------

export type Dispersion = 'light' | 'deep-water' | 'plasma' | 'matter';

/** ω(k) in arbitrary units for each kind of wave. */
export function omegaOf(kind: Dispersion, k: number): number {
  switch (kind) {
    case 'light':
      return k; // ω = ck, no dispersion
    case 'deep-water':
      return Math.sqrt(Math.abs(k)) * 2; // ω = √(gk)
    case 'plasma':
      return Math.sqrt(4 + k * k); // ω² = ω_p² + c²k²
    case 'matter':
      return 0.1 * k * k; // ω = ħk²/2m
  }
}

export function phaseVelocity(kind: Dispersion, k: number): number {
  return omegaOf(kind, k) / k;
}

/** dω/dk by a central difference. */
export function groupVelocity(kind: Dispersion, k: number): number {
  const h = 1e-5 * Math.max(1, Math.abs(k));
  return (omegaOf(kind, k + h) - omegaOf(kind, k - h)) / (2 * h);
}

/**
 * A wave packet: a Gaussian spread of wavenumbers around k₀ (width σ in k), each component moving
 * with its own ω(k). Returns the wave and its envelope (the modulus of the complex sum) at x, t.
 */
export function packet(kind: Dispersion, k0: number, sigma: number, x: number, t: number, components = 41): { value: number; envelope: number } {
  let re = 0;
  let im = 0;
  let norm = 0;
  for (let j = 0; j < components; j++) {
    const k = k0 + sigma * 3 * ((2 * j) / (components - 1) - 1);
    const w = Math.exp(-0.5 * ((k - k0) / sigma) ** 2);
    const phase = k * x - omegaOf(kind, k) * t;
    re += w * Math.cos(phase);
    im += w * Math.sin(phase);
    norm += w;
  }
  return { value: re / norm, envelope: Math.hypot(re, im) / norm };
}
