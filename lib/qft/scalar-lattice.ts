/**
 * A real scalar field on a periodic lattice in Euclidean (imaginary) time, in
 * lattice units (spacing a = 1, ħ = c = 1).
 *
 * Action:  S[φ] = Σ_x [ ½ Σ_μ (φ(x+μ) − φ(x))² + ½ m² φ(x)² + (λ/4!) φ(x)⁴ ]
 *
 * With λ = 0 this is the free field, whose every expectation value is known
 * exactly; `freePropagator` and `sampleFreeField` use that. With λ > 0 the
 * path integral is sampled by the Metropolis algorithm.
 *
 * Sites are indexed row-major: index = x₀ + L₀·(x₁ + L₁·x₂ …).
 */
import { fft, fft2, type Rng } from './numerics';

export interface ScalarParams {
  /** Bare mass squared (may be negative when λ > 0). */
  m2: number;
  /** Quartic coupling λ in the convention (λ/4!) φ⁴. */
  lambda: number;
}

export interface Lattice {
  dims: number[];
  volume: number;
  /** neighbours[2·μ + 0][i] is the site one step forward in direction μ; + 1 is backward. */
  neighbours: Int32Array[];
}

export function makeLattice(dims: number[]): Lattice {
  const volume = dims.reduce((a, b) => a * b, 1);
  const neighbours: Int32Array[] = [];
  let stride = 1;
  for (let mu = 0; mu < dims.length; mu++) {
    const L = dims[mu];
    const fwd = new Int32Array(volume);
    const bwd = new Int32Array(volume);
    for (let i = 0; i < volume; i++) {
      const x = Math.floor(i / stride) % L;
      fwd[i] = i + (((x + 1) % L) - x) * stride;
      bwd[i] = i + (((x + L - 1) % L) - x) * stride;
    }
    neighbours.push(fwd, bwd);
    stride *= L;
  }
  return { dims, volume, neighbours };
}

/** The Euclidean action of a configuration. */
export function action(lat: Lattice, phi: Float64Array, p: ScalarParams): number {
  let s = 0;
  for (let i = 0; i < lat.volume; i++) {
    const f = phi[i];
    for (let mu = 0; mu < lat.dims.length; mu++) {
      const d = phi[lat.neighbours[2 * mu][i]] - f;
      s += 0.5 * d * d;
    }
    s += 0.5 * p.m2 * f * f + (p.lambda / 24) * f * f * f * f;
  }
  return s;
}

/** The part of the action that depends on the value v at site i. */
function localAction(lat: Lattice, phi: Float64Array, p: ScalarParams, i: number, v: number): number {
  const d = lat.dims.length;
  let nb = 0;
  for (let k = 0; k < 2 * d; k++) nb += phi[lat.neighbours[k][i]];
  return (d + 0.5 * p.m2) * v * v - v * nb + (p.lambda / 24) * v * v * v * v;
}

/**
 * One Metropolis sweep: propose φ(x) → φ(x) + δ·u at every site in turn,
 * accept with probability min(1, e^(−ΔS)). Returns the acceptance rate.
 */
export function metropolisSweep(
  lat: Lattice,
  phi: Float64Array,
  p: ScalarParams,
  rng: Rng,
  delta = 1.5,
): number {
  let accepted = 0;
  for (let i = 0; i < lat.volume; i++) {
    const old = phi[i];
    const next = old + delta * (2 * rng.uniform() - 1);
    const dS = localAction(lat, phi, p, i, next) - localAction(lat, phi, p, i, old);
    if (dS <= 0 || rng.uniform() < Math.exp(-dS)) {
      phi[i] = next;
      accepted++;
    }
  }
  return accepted / lat.volume;
}

/** The lattice momentum squared, p̂² = Σ_μ 4 sin²(p_μ/2), for integer mode numbers n_μ. */
function latticeMomentumSquared(dims: number[], n: number[]): number {
  let s = 0;
  for (let mu = 0; mu < dims.length; mu++) {
    const h = Math.sin((Math.PI * n[mu]) / dims[mu]);
    s += 4 * h * h;
  }
  return s;
}

function forEachMode(dims: number[], visit: (n: number[], index: number) => void): void {
  const volume = dims.reduce((a, b) => a * b, 1);
  const n = new Array<number>(dims.length).fill(0);
  for (let i = 0; i < volume; i++) {
    let r = i;
    for (let mu = 0; mu < dims.length; mu++) {
      n[mu] = r % dims[mu];
      r = Math.floor(r / dims[mu]);
    }
    visit(n, i);
  }
}

/**
 * The exact free two-point function ⟨φ(0) φ(x)⟩ on a periodic lattice:
 * G(x) = (1/V) Σ_p e^(ip·x) / (p̂² + m²). Requires m² > 0.
 */
export function freePropagator(dims: number[], m2: number, x: number[]): number {
  const volume = dims.reduce((a, b) => a * b, 1);
  let s = 0;
  forEachMode(dims, (n) => {
    let phase = 0;
    for (let mu = 0; mu < dims.length; mu++) phase += (2 * Math.PI * n[mu] * x[mu]) / dims[mu];
    s += Math.cos(phase) / (latticeMomentumSquared(dims, n) + m2);
  });
  return s / volume;
}

/**
 * The exact free correlator of zero-momentum time slices: with
 * φ̄(t) = (1/V_s) Σ_x φ(x, t), returns V_s ⟨φ̄(0) φ̄(t)⟩ =
 * (1/T) Σ_ω e^(iωt)/(ω̂² + m²) = cosh(E(t − T/2)) / (2 sinh(E) sinh(ET/2)),
 * where cosh E = 1 + m²/2. E is the particle's energy at rest on the lattice.
 */
export function freeSliceCorrelator(T: number, m2: number, t: number): number {
  const E = latticeEnergy(m2, 0);
  return Math.cosh(E * (t - T / 2)) / (2 * Math.sinh(E) * Math.sinh((E * T) / 2));
}

/** Energy of a free lattice particle with spatial p̂² given: cosh E = 1 + (m² + p̂²)/2. */
export function latticeEnergy(m2: number, pHat2: number): number {
  return Math.acosh(1 + (m2 + pHat2) / 2);
}

/**
 * Draw one configuration of the free field exactly, by giving each Fourier
 * mode an independent Gaussian amplitude of variance 1/(p̂² + m²). Supports
 * one- and two-dimensional lattices whose sides are powers of two.
 */
export function sampleFreeField(dims: number[], m2: number, rng: Rng): Float64Array {
  const volume = dims.reduce((a, b) => a * b, 1);
  const re = new Float64Array(volume);
  const im = new Float64Array(volume);
  for (let i = 0; i < volume; i++) re[i] = rng.gaussian();
  const transform = (inverse: boolean) => {
    if (dims.length === 1) fft(re, im, inverse);
    else if (dims.length === 2) fft2(re, im, dims[0], dims[1], inverse);
    else throw new Error('sampleFreeField: one or two dimensions only');
  };
  transform(false);
  forEachMode(dims, (n, i) => {
    const w = 1 / Math.sqrt(latticeMomentumSquared(dims, n) + m2);
    re[i] *= w;
    im[i] *= w;
  });
  transform(true);
  return re;
}

/**
 * Measured two-point function along direction μ, averaged over every site:
 * C(r) = (1/V) Σ_x φ(x) φ(x + r·μ̂), for r = 0 … L_μ − 1.
 */
export function correlatorAlong(lat: Lattice, phi: Float64Array, mu = 0): number[] {
  const L = lat.dims[mu];
  const fwd = lat.neighbours[2 * mu];
  const out = new Array<number>(L).fill(0);
  const shifted = Int32Array.from({ length: lat.volume }, (_, i) => i);
  for (let r = 0; r < L; r++) {
    let s = 0;
    for (let i = 0; i < lat.volume; i++) s += phi[i] * phi[shifted[i]];
    out[r] = s / lat.volume;
    for (let i = 0; i < lat.volume; i++) shifted[i] = fwd[shifted[i]];
  }
  return out;
}

/**
 * Measured correlator of zero-momentum time slices, time being the last
 * direction: V_s · (1/T) Σ_t φ̄(t) φ̄(t + τ). Compare with `freeSliceCorrelator`.
 */
export function sliceCorrelator(lat: Lattice, phi: Float64Array): number[] {
  const T = lat.dims[lat.dims.length - 1];
  const vs = lat.volume / T;
  const slice = new Float64Array(T);
  for (let i = 0; i < lat.volume; i++) slice[Math.floor(i / vs)] += phi[i] / vs;
  const out = new Array<number>(T).fill(0);
  for (let tau = 0; tau < T; tau++) {
    let s = 0;
    for (let t = 0; t < T; t++) s += slice[t] * slice[(t + tau) % T];
    out[tau] = (vs * s) / T;
  }
  return out;
}

/**
 * Effective mass from a periodic correlator: the E solving
 * C(t)/C(t+1) = cosh(E(t − T/2)) / cosh(E(t + 1 − T/2)), found by bisection.
 * Returns NaN when the ratio is not in the range a cosh can produce.
 */
export function effectiveMass(c: number[], t: number): number {
  const T = c.length;
  const ratio = c[t] / c[t + 1];
  if (!(ratio > 0) || !Number.isFinite(ratio)) return NaN;
  const g = (E: number) => Math.cosh(E * (t - T / 2)) / Math.cosh(E * (t + 1 - T / 2)) - ratio;
  let lo = 1e-9;
  let hi = 20;
  if (g(lo) * g(hi) > 0) return NaN;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (g(lo) * g(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}
