/**
 * Models of vortex stretching, the term ω·∇u that exists in three dimensions and vanishes in two.
 *
 * - A vortex tube in a straining flow (u_r = −γr/2, u_z = γz): its vorticity obeys
 *     ∂ω/∂t = γω + (γr/2) ∂ω/∂r + ν (∂²ω/∂r² + (1/r) ∂ω/∂r),
 *   which keeps the circulation Γ = 2π∫ωr dr fixed. A Gaussian core of width δ stays Gaussian
 *   with δ²(t) = 4ν/γ + (δ₀² − 4ν/γ) e^{−γt}: without viscosity it thins and its peak vorticity
 *   grows like e^{γt}; with viscosity it settles on Burgers' vortex (1948), δ² = 4ν/γ.
 *   A finite-difference radial solver handles any starting profile.
 * - The restricted Euler equations (Vieillefosse, 1982), dA/dt = −A² + (tr A²/d) I, for the
 *   velocity-gradient matrix A following a fluid particle when the non-local part of the pressure
 *   is dropped. In 2D the right side is zero (A² is a multiple of I for traceless 2 × 2 A); in 3D
 *   it blows up in finite time for almost every start.
 */

/** Peak vorticity Γ/(πδ²) and width δ of the stretched Gaussian tube at time t. */
export function gaussianTube(circulation: number, delta0: number, gamma: number, nu: number, t: number): { delta: number; peak: number } {
  const d0 = delta0 * delta0;
  let d2: number;
  if (gamma === 0) d2 = d0 + 4 * nu * t;
  else d2 = (4 * nu) / gamma + (d0 - (4 * nu) / gamma) * Math.exp(-gamma * t);
  d2 = Math.max(1e-300, d2);
  return { delta: Math.sqrt(d2), peak: circulation / (Math.PI * d2) };
}

/** Burgers' vortex: the steady width √(4ν/γ) and peak Γγ/(4πν). */
export function burgersVortex(circulation: number, gamma: number, nu: number): { delta: number; peak: number } {
  return { delta: Math.sqrt((4 * nu) / gamma), peak: (circulation * gamma) / (4 * Math.PI * nu) };
}

/**
 * Explicit finite-volume solver for the stretched-tube equation on 0 ≤ r ≤ R, written in
 * conservation form ∂ω/∂t = (1/r) ∂/∂r [ r (γrω/2 + ν ∂ω/∂r) ] so that the circulation is kept to
 * rounding error.
 */
export class StretchedTube {
  readonly cells: number;
  readonly radius: number;
  gamma: number;
  nu: number;
  t = 0;
  /** Vorticity at cell centres rᵢ = (i + ½)Δr. */
  readonly omega: Float64Array;
  readonly dr: number;

  constructor(cells: number, radius: number, gamma: number, nu: number) {
    this.cells = Math.max(20, Math.min(4000, Math.round(cells)));
    this.radius = radius;
    this.gamma = gamma;
    this.nu = Math.max(0, nu);
    this.dr = radius / this.cells;
    this.omega = new Float64Array(this.cells);
  }

  r(i: number): number {
    return (i + 0.5) * this.dr;
  }

  set(profile: (r: number) => number): void {
    for (let i = 0; i < this.cells; i++) this.omega[i] = profile(this.r(i));
    this.t = 0;
  }

  circulation(): number {
    let s = 0;
    for (let i = 0; i < this.cells; i++) s += this.omega[i] * this.r(i) * this.dr;
    return 2 * Math.PI * s;
  }

  peak(): number {
    let m = 0;
    for (let i = 0; i < this.cells; i++) m = Math.max(m, Math.abs(this.omega[i]));
    return m;
  }

  /** The largest stable explicit step. */
  stableDt(): number {
    const adv = (Math.abs(this.gamma) * this.radius) / 2;
    const lim1 = adv > 0 ? (0.4 * this.dr) / adv : Infinity;
    const lim2 = this.nu > 0 ? (0.2 * this.dr * this.dr) / this.nu : Infinity;
    return Math.min(lim1, lim2, 0.05);
  }

  step(dt?: number): number {
    const h = dt ?? this.stableDt();
    const n = this.cells;
    const w = this.omega;
    const dr = this.dr;
    // Fluxes at faces r_{i+½} = (i + 1)Δr, i = 0..n−1 (the face at r = 0 carries no flux).
    const flux = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) {
      const rf = (i + 1) * dr;
      const right = i + 1 < n ? w[i + 1] : 0;
      // Advection by u_r = −γr/2: central where viscosity keeps the cell Péclet number small,
      // upwind (from the side the flow comes from) otherwise, which is stable without viscosity.
      const vel = (-this.gamma * rf) / 2;
      const central = this.nu > 0 && Math.abs(vel) * dr < 1.5 * this.nu;
      const upwind = central ? (w[i] + right) / 2 : vel < 0 ? right : w[i];
      const diff = this.nu * ((right - w[i]) / dr);
      // Flux F = r(−u_r ω + ν ∂ω/∂r) through the face, outward positive.
      flux[i + 1] = rf * (vel * upwind - diff);
    }
    const next = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const ri = this.r(i);
      next[i] = w[i] - (h / (ri * dr)) * (flux[i + 1] - flux[i]);
    }
    w.set(next);
    this.t += h;
    return h;
  }

  advance(duration: number, maxSteps = 200_000): number {
    const end = this.t + duration;
    let c = 0;
    while (this.t < end - 1e-12 && c < maxSteps) {
      this.step(Math.min(this.stableDt(), end - this.t));
      c++;
    }
    return c;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Restricted Euler
 * ---------------------------------------------------------------------------------------------- */

export type Matrix = number[][];

function mul(a: Matrix, b: Matrix): Matrix {
  const d = a.length;
  return Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => a[i].reduce((s, _v, k) => s + a[i][k] * b[k][j], 0)));
}

function trace(a: Matrix): number {
  return a.reduce((s, row, i) => s + row[i], 0);
}

/** The right side −A² + (tr A²/d) I. */
export function restrictedEulerRhs(a: Matrix): Matrix {
  const d = a.length;
  const a2 = mul(a, a);
  const tr = trace(a2) / d;
  return a2.map((row, i) => row.map((v, j) => -v + (i === j ? tr : 0)));
}

/** Q = −tr(A²)/2 and R = −tr(A³)/3: the invariants that classify the local flow. */
export function invariants(a: Matrix): { q: number; r: number } {
  const a2 = mul(a, a);
  return { q: -trace(a2) / 2, r: -trace(mul(a2, a)) / 3 };
}

/** Frobenius norm of A. */
export function norm(a: Matrix): number {
  return Math.sqrt(a.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0));
}

/** Remove the trace, so the matrix describes an incompressible flow. */
export function traceless(a: Matrix): Matrix {
  const d = a.length;
  const tr = trace(a) / d;
  return a.map((row, i) => row.map((v, j) => v - (i === j ? tr : 0)));
}

export interface RestrictedEulerRun {
  path: { t: number; q: number; r: number; norm: number }[];
  /** Time at which |A| passed the cap (an estimate of the blow-up time), or null if it never did. */
  blowUp: number | null;
  final: Matrix;
}

/**
 * Integrate the restricted Euler equations with RK4 and a step that shrinks as |A| grows, until
 * time `until` or until |A| exceeds `cap`.
 */
export function runRestrictedEuler(a0: Matrix, until = 10, cap = 1e6): RestrictedEulerRun {
  let a = a0.map((row) => row.slice());
  let t = 0;
  const path: RestrictedEulerRun['path'] = [];
  const add = (x: Matrix, y: Matrix, s: number) => x.map((row, i) => row.map((v, j) => v + s * y[i][j]));
  let steps = 0;
  while (t < until && steps < 200_000) {
    const nm = norm(a);
    const inv = invariants(a);
    if (steps % 4 === 0) path.push({ t, q: inv.q, r: inv.r, norm: nm });
    if (nm > cap) return { path, blowUp: t, final: a };
    const h = Math.min(0.01, until - t, 0.01 / Math.max(1e-9, nm));
    const k1 = restrictedEulerRhs(a);
    const k2 = restrictedEulerRhs(add(a, k1, h / 2));
    const k3 = restrictedEulerRhs(add(a, k2, h / 2));
    const k4 = restrictedEulerRhs(add(a, k3, h));
    a = a.map((row, i) => row.map((v, j) => v + (h / 6) * (k1[i][j] + 2 * k2[i][j] + 2 * k3[i][j] + k4[i][j])));
    t += h;
    steps++;
    if (!Number.isFinite(norm(a))) return { path, blowUp: t, final: a };
  }
  const inv = invariants(a);
  path.push({ t, q: inv.q, r: inv.r, norm: norm(a) });
  return { path, blowUp: null, final: a };
}
