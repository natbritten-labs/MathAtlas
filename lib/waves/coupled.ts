/**
 * Coupled oscillators: two pendulums joined by a weak spring, a line of N masses between fixed
 * walls whose normal modes are the eigenvectors of its stiffness matrix, and a long chain of
 * masses in which a wave travels at a speed set by the springs and masses.
 */
import { symmetricEigen } from '@/lib/linear-algebra/decompositions';

// ---------------------------------------------------------------------------
// Two coupled pendulums (small swings)
// ---------------------------------------------------------------------------

/** The two normal-mode angular frequencies: swinging together (ω₀) and opposite (√(ω₀² + 2κ)). */
export function pairModes(omega0: number, kappa: number): { together: number; opposite: number } {
  return { together: omega0, opposite: Math.sqrt(omega0 * omega0 + 2 * kappa) };
}

/**
 * Exact motion of x₁'' = −ω₀²x₁ − κ(x₁ − x₂), x₂'' = −ω₀²x₂ − κ(x₂ − x₁) from rest at (a, b):
 * the sum swings at ω₀, the difference at √(ω₀² + 2κ).
 */
export function pairMotion(a: number, b: number, omega0: number, kappa: number, t: number): { x1: number; x2: number; v1: number; v2: number } {
  const { together, opposite } = pairModes(omega0, kappa);
  const s = (a + b) / 2;
  const d = (a - b) / 2;
  const cs = Math.cos(together * t);
  const cd = Math.cos(opposite * t);
  const vs = -s * together * Math.sin(together * t);
  const vd = -d * opposite * Math.sin(opposite * t);
  return { x1: s * cs + d * cd, x2: s * cs - d * cd, v1: vs + vd, v2: vs - vd };
}

/** Time for the energy to pass completely from one pendulum to the other: π / (ω₂ − ω₁). */
export function transferTime(omega0: number, kappa: number): number {
  const { together, opposite } = pairModes(omega0, kappa);
  return Math.PI / (opposite - together);
}

/** Energy of each pendulum (mass 1), counting half of the coupling spring's energy to each. */
export function pairEnergies(x1: number, x2: number, v1: number, v2: number, omega0: number, kappa: number): [number, number] {
  const spring = 0.25 * kappa * (x1 - x2) ** 2;
  return [0.5 * v1 * v1 + 0.5 * omega0 * omega0 * x1 * x1 + spring, 0.5 * v2 * v2 + 0.5 * omega0 * omega0 * x2 * x2 + spring];
}

// ---------------------------------------------------------------------------
// N masses between two walls
// ---------------------------------------------------------------------------

/** The stiffness matrix of N equal masses joined by equal springs (k/m = 1) between fixed walls. */
export function chainStiffness(n: number): number[][] {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0)));
}

/** Closed form for the mode frequencies of the fixed chain: ωₙ = 2 sin(nπ / (2(N + 1))), n = 1…N. */
export function chainModeFrequency(n: number, N: number): number {
  return 2 * Math.sin((n * Math.PI) / (2 * (N + 1)));
}

export interface Modes {
  /** Angular frequencies, lowest first. */
  omegas: number[];
  /** shapes[m][i]: displacement of mass i in mode m, normalised to unit length. */
  shapes: number[][];
}

/** Normal modes of the fixed chain, computed as eigenvectors of its stiffness matrix. */
export function chainModes(n: number): Modes {
  const { values, vectors } = symmetricEigen(chainStiffness(n));
  const order = values.map((v, i) => ({ v, i })).sort((p, q) => p.v - q.v);
  const omegas = order.map(({ v }) => Math.sqrt(Math.max(0, v)));
  const shapes = order.map(({ i }) => {
    const shape = vectors.map((row) => row[i]);
    // Fix the sign so the first nonzero entry is positive, for a steady picture.
    const first = shape.find((x) => Math.abs(x) > 1e-9) ?? 1;
    return first < 0 ? shape.map((x) => -x) : shape;
  });
  return { omegas, shapes };
}

/** Coordinates of a displacement in the mode basis (the modes are orthonormal, so these are dot products). */
export function modeCoefficients(modes: Modes, x: readonly number[]): number[] {
  return modes.shapes.map((shape) => shape.reduce((s, v, i) => s + v * (x[i] ?? 0), 0));
}

/** Exact motion from rest at displacement x0: each mode swings at its own frequency. */
export function chainMotion(modes: Modes, x0: readonly number[], t: number): number[] {
  const c = modeCoefficients(modes, x0);
  const n = x0.length;
  const out = new Array<number>(n).fill(0);
  modes.shapes.forEach((shape, m) => {
    const amp = c[m] * Math.cos(modes.omegas[m] * t);
    for (let i = 0; i < n; i++) out[i] += amp * shape[i];
  });
  return out;
}

// ---------------------------------------------------------------------------
// A long chain: from masses to a wave
// ---------------------------------------------------------------------------

/** Dispersion of a chain with spacing a: ω(k) = 2√(K/m) |sin(ka/2)|. */
export function chainDispersion(k: number, stiffness: number, mass: number, spacing = 1): number {
  return 2 * Math.sqrt(stiffness / mass) * Math.abs(Math.sin((k * spacing) / 2));
}

/** Long-wavelength wave speed a√(K/m): the chain behaves like a string. */
export function chainWaveSpeed(stiffness: number, mass: number, spacing = 1): number {
  return spacing * Math.sqrt(stiffness / mass);
}

/**
 * A chain of masses (displacements u, velocities v) between fixed walls, stepped with velocity
 * Verlet, which keeps the energy bounded for any number of steps.
 */
export class Chain {
  u: Float64Array;
  v: Float64Array;
  private acc: Float64Array;
  t = 0;
  constructor(
    readonly n: number,
    readonly stiffness = 1,
    readonly mass = 1,
  ) {
    this.u = new Float64Array(n);
    this.v = new Float64Array(n);
    this.acc = new Float64Array(n);
  }

  private accelerations(out: Float64Array) {
    const { u, n } = this;
    const w = this.stiffness / this.mass;
    for (let i = 0; i < n; i++) {
      const left = i > 0 ? u[i - 1] : 0;
      const right = i < n - 1 ? u[i + 1] : 0;
      out[i] = w * (left - 2 * u[i] + right);
    }
  }

  /** Largest stable Verlet step: 2/ω_max with ω_max = 2√(K/m). */
  maxStep(): number {
    return 1 / Math.sqrt(this.stiffness / this.mass);
  }

  step(h: number) {
    const dt = Math.min(h, 0.9 * this.maxStep());
    const { u, v, acc, n } = this;
    this.accelerations(acc);
    for (let i = 0; i < n; i++) {
      v[i] += 0.5 * dt * acc[i];
      u[i] += dt * v[i];
    }
    this.accelerations(acc);
    for (let i = 0; i < n; i++) v[i] += 0.5 * dt * acc[i];
    this.t += dt;
    return dt;
  }

  energy(): number {
    const { u, v, n } = this;
    let e = 0;
    for (let i = 0; i < n; i++) e += 0.5 * this.mass * v[i] * v[i];
    for (let i = 0; i <= n; i++) {
      const left = i > 0 ? u[i - 1] : 0;
      const right = i < n ? u[i] : 0;
      e += 0.5 * this.stiffness * (right - left) ** 2;
    }
    return e;
  }

  /** Set a Gaussian bump centred on mass `centre`, at rest or moving to the right as a single pulse. */
  bump(centre: number, width: number, height = 1, travelling = false) {
    const c = chainWaveSpeed(this.stiffness, this.mass);
    for (let i = 0; i < this.n; i++) {
      const g = height * Math.exp(-(((i - centre) / width) ** 2));
      this.u[i] = g;
      // u = f(x − ct) has u_t = −c f′(x − ct).
      this.v[i] = travelling ? c * ((2 * (i - centre)) / (width * width)) * g : 0;
    }
    this.t = 0;
  }

  /** Index of the mass with the largest displacement (where the pulse is). */
  peakIndex(from = 0, to = this.n): number {
    let best = from;
    for (let i = from; i < to; i++) if (Math.abs(this.u[i]) > Math.abs(this.u[best])) best = i;
    return best;
  }
}
