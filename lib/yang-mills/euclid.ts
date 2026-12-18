/**
 * Two demonstrations of the Euclidean turn: imaginary-time evolution, which wears every state down
 * to the ground state at a rate set by the gap, and the reflection-positivity test that decides
 * whether a Euclidean correlation function comes from a quantum theory at all.
 */
import { symmetricEigen } from '@/lib/qft/numerics';
import { tridiagonalLowest } from './chains';

export type Well = 'harmonic' | 'double' | 'box' | 'quartic';

export const WELLS: { id: Well; name: string }[] = [
  { id: 'harmonic', name: 'Spring' },
  { id: 'double', name: 'Double well' },
  { id: 'quartic', name: 'Quartic' },
  { id: 'box', name: 'Flat box' },
];

export const GRID = { n: 161, half: 5 };
const step = (2 * GRID.half) / (GRID.n + 1);
export const gridX = (i: number): number => -GRID.half + (i + 1) * step;

export function wellPotential(w: Well, x: number): number {
  if (w === 'harmonic') return 0.5 * x * x;
  if (w === 'double') return 0.12 * (x * x - 6) ** 2 / 2;
  if (w === 'quartic') return 0.25 * x ** 4;
  return 0;
}

/** H = −½ d²/dx² + V on a grid with walls at the ends, as a tridiagonal matrix. */
export function hamiltonian(w: Well): { diag: number[]; off: number } {
  const k = 1 / (step * step);
  return { diag: Array.from({ length: GRID.n }, (_, i) => k + wellPotential(w, gridX(i))), off: -k / 2 };
}

export function wellLevels(w: Well, count: number): number[] {
  const { diag, off } = hamiltonian(w);
  return tridiagonalLowest(diag, new Array(GRID.n - 1).fill(off), count);
}

/** The eigenvector for a known eigenvalue, by two steps of inverse iteration; unit norm, first lobe positive. */
export function wellState(w: Well, energy: number): number[] {
  const { diag, off } = hamiltonian(w);
  let v = Array.from({ length: GRID.n }, (_, i) => Math.cos(0.9 * i) + 1.1);
  for (let pass = 0; pass < 3; pass++) v = normaliseState(solveTridiagonal(diag.map((d) => d - energy - 1e-7), off, v));
  const lead = v.find((x) => Math.abs(x) > 0.02) ?? 1;
  return lead < 0 ? v.map((x) => -x) : v;
}

/** Solve (diag + constant off-diagonals) x = b by elimination. */
function solveTridiagonal(diag: number[], off: number, b: readonly number[]): number[] {
  const n = diag.length;
  const c = new Array<number>(n);
  const d = new Array<number>(n);
  let m = diag[0] || 1e-300;
  c[0] = off / m;
  d[0] = b[0] / m;
  for (let i = 1; i < n; i++) {
    m = diag[i] - off * c[i - 1];
    if (Math.abs(m) < 1e-300) m = 1e-300;
    c[i] = off / m;
    d[i] = (b[i] - off * d[i - 1]) / m;
  }
  for (let i = n - 2; i >= 0; i--) d[i] -= c[i] * d[i + 1];
  return d;
}

export function normaliseState(v: readonly number[]): number[] {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

/** One implicit step of ψ′ = −(H − E₀)ψ (backward Euler), followed by renormalising. */
export function imaginaryStep(w: Well, psi: readonly number[], dtau: number): number[] {
  const { diag, off } = hamiltonian(w);
  return normaliseState(solveTridiagonal(diag.map((d) => 1 + dtau * d), dtau * off, psi));
}

/** One Crank–Nicolson step of iψ′ = Hψ, real time, which keeps the norm. */
export function realStep(w: Well, re: readonly number[], im: readonly number[], dt: number): { re: number[]; im: number[] } {
  const { diag, off } = hamiltonian(w);
  const n = diag.length;
  const h = dt / 2;
  // (1 + ihH)ψ′ = (1 − ihH)ψ, solved as a complex tridiagonal system.
  const br = new Array<number>(n);
  const bi = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const hr = diag[i] * re[i] + off * ((re[i - 1] ?? 0) + (re[i + 1] ?? 0));
    const hi = diag[i] * im[i] + off * ((im[i - 1] ?? 0) + (im[i + 1] ?? 0));
    br[i] = re[i] + h * hi;
    bi[i] = im[i] - h * hr;
  }
  const o = h * off;
  const cr = new Array<number>(n).fill(0);
  const ci = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    // m = 1 + ih·diag − (i·o)·c_{i−1}
    const pr = i ? cr[i - 1] : 0;
    const pi = i ? ci[i - 1] : 0;
    const mr = 1 + o * pi;
    const mi = h * diag[i] - o * pr;
    const q = mr * mr + mi * mi;
    cr[i] = (o * mi) / q;
    ci[i] = (o * mr) / q;
    const xr = br[i] + o * (i ? bi[i - 1] : 0);
    const xi = bi[i] - o * (i ? br[i - 1] : 0);
    br[i] = (xr * mr + xi * mi) / q;
    bi[i] = (xi * mr - xr * mi) / q;
  }
  for (let i = n - 2; i >= 0; i--) {
    const r = cr[i] * br[i + 1] - ci[i] * bi[i + 1];
    const s = cr[i] * bi[i + 1] + ci[i] * br[i + 1];
    br[i] -= r;
    bi[i] -= s;
  }
  return { re: br, im: bi };
}

export function meanEnergy(w: Well, psi: readonly number[]): number {
  const { diag, off } = hamiltonian(w);
  let e = 0;
  let n = 0;
  for (let i = 0; i < psi.length; i++) {
    e += diag[i] * psi[i] ** 2 + 2 * off * psi[i] * (psi[i + 1] ?? 0);
    n += psi[i] ** 2;
  }
  return e / n;
}

// --- Reflection positivity -----------------------------------------------------------------------------------

export type Candidate = 'particle' | 'two' | 'power' | 'gauss' | 'ring' | 'negative';

export interface CandidateInfo {
  id: Candidate;
  name: string;
  formula: string;
  /** G(τ) for τ ≥ 0. `m` is the mass scale and `w` a second knob in [0, 1]. */
  g: (tau: number, m: number, w: number) => number;
  /** What the second knob does, if anything. */
  knob?: string;
}

export const CANDIDATES: readonly CandidateInfo[] = [
  { id: 'particle', name: 'One particle', formula: 'e^(−mτ)', g: (t, m) => Math.exp(-m * t) },
  { id: 'two', name: 'Two particles', formula: '(1 − w)e^(−mτ) + w e^(−3mτ)', g: (t, m, w) => (1 - w) * Math.exp(-m * t) + w * Math.exp(-3 * m * t), knob: 'Share of the heavier one, w' },
  { id: 'power', name: 'No gap', formula: '1/(1 + mτ)²', g: (t, m) => 1 / (1 + m * t) ** 2 },
  { id: 'gauss', name: 'Bell curve', formula: 'e^(−m²τ²)', g: (t, m) => Math.exp(-m * m * t * t) },
  { id: 'ring', name: 'Ringing', formula: 'e^(−mτ) cos(6wτ)', g: (t, m, w) => Math.exp(-m * t) * Math.cos(6 * w * t), knob: 'How fast it rings, w' },
  { id: 'negative', name: 'Negative weight', formula: '(1 + w)e^(−mτ) − w e^(−3mτ)', g: (t, m, w) => (1 + w) * Math.exp(-m * t) - w * Math.exp(-3 * m * t), knob: 'Size of the negative part, w' },
];

/**
 * The matrix G(τᵢ + τⱼ) on times τᵢ = i·δ. Reflection positivity says it has no negative
 * eigenvalue: each is the squared length of a state ∫f(τ)φ(τ)Ω built from fields at positive times.
 */
export function reflectionMatrix(g: (tau: number) => number, size = 6, delta = 0.35): number[][] {
  return Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => g((i + j) * delta)));
}

export interface PositivityReport {
  lowest: number;
  largest: number;
  /** The combination of times with the lowest "squared length". */
  worst: number[];
  positive: boolean;
}

export function positivity(g: (tau: number) => number, size = 6, delta = 0.35): PositivityReport {
  const e = symmetricEigen(reflectionMatrix(g, size, delta));
  const lowest = e.values[0];
  const largest = e.values[size - 1];
  // Anything below rounding error counts as zero.
  return { lowest, largest, worst: e.vectors[0], positive: lowest > -1e-12 * Math.max(1, largest) };
}
