/**
 * Mass gaps in models that can be solved: chains of spins, the quantum Ising chain, a chain of
 * coupled pendulums driven at one end, and the energies of waves in a box.
 */
import { besselI } from '@/lib/qft/lattice-gauge';
import type { Rng } from '@/lib/qft/numerics';

// --- 1. Classical spin chains ------------------------------------------------------------------------

export type ChainModel = 'ising' | 'rotor' | 'sphere' | 'su2';

export const CHAINS: { id: ChainModel; name: string; spins: string }[] = [
  { id: 'ising', name: 'Ising: up or down', spins: '±1' },
  { id: 'rotor', name: 'Rotors: a circle', spins: 'unit vectors in the plane' },
  { id: 'sphere', name: 'Heisenberg: a sphere', spins: 'unit vectors in space' },
  { id: 'su2', name: 'SU(2): a 3-sphere', spins: 'SU(2) matrices' },
];

const CHAIN_DIM: Record<ChainModel, number> = { ising: 1, rotor: 2, sphere: 3, su2: 4 };

/**
 * Neighbouring spins have weight e^{βs·s′}, so ⟨s₀·s_r⟩ = λ^r where λ is the ratio of the two
 * largest eigenvalues of the transfer matrix: I_{d/2}(β)/I_{d/2−1}(β) for spins on the sphere in ℝᵈ.
 */
export function chainRatio(model: ChainModel, beta: number): number {
  if (beta <= 0) return 0;
  if (model === 'ising') return Math.tanh(beta);
  if (model === 'rotor') return besselI(1, beta) / besselI(0, beta);
  if (model === 'sphere') return 1 / Math.tanh(beta) - 1 / beta;
  return besselI(2, beta) / besselI(1, beta);
}

/** The gap of the chain, −ln λ, whose inverse is the correlation length. */
export function chainGap(model: ChainModel, beta: number): number {
  // −ln tanh β, written so that it survives rounding when tanh β is nearly 1.
  if (model === 'ising') return Math.log1p(2 / Math.expm1(2 * beta));
  return -Math.log(chainRatio(model, beta));
}

/** Draw s·s′ from its exact distribution on the sphere in ℝᵈ. */
function sampleCosine(d: number, beta: number, rng: Rng): number {
  if (d === 1) return rng.uniform() < 1 / (1 + Math.exp(-2 * beta)) ? 1 : -1;
  if (d === 3) return 1 + Math.log(1 - rng.uniform() * (1 - Math.exp(-2 * beta))) / beta;
  // Rejection from the exponential with the (1 − c²)^{(d−3)/2} factor; d = 2 uses its angle directly.
  for (;;) {
    if (d === 2) {
      const a = Math.PI * rng.uniform();
      if (rng.uniform() < Math.exp(beta * (Math.cos(a) - 1))) return Math.cos(a);
    } else {
      const c = 1 + Math.log(1 - rng.uniform() * (1 - Math.exp(-2 * beta))) / beta;
      if (rng.uniform() < Math.sqrt(Math.max(0, 1 - c * c))) return c;
    }
  }
}

/** A chain of n spins drawn exactly, as n × d coordinates. */
export function sampleChain(model: ChainModel, beta: number, n: number, rng: Rng): Float64Array {
  const d = CHAIN_DIM[model];
  const out = new Float64Array(n * d);
  out[0] = 1;
  const t = new Array<number>(d).fill(0);
  for (let i = 1; i < n; i++) {
    const p = (i - 1) * d;
    const c = sampleCosine(d, Math.max(beta, 1e-6), rng);
    if (d === 1) {
      out[i] = c * out[p];
      continue;
    }
    // A uniformly random direction perpendicular to the previous spin.
    let dot = 0;
    for (let k = 0; k < d; k++) {
      t[k] = rng.gaussian();
      dot += t[k] * out[p + k];
    }
    let len = 0;
    for (let k = 0; k < d; k++) {
      t[k] -= dot * out[p + k];
      len += t[k] * t[k];
    }
    len = Math.sqrt(len) || 1;
    const s = Math.sqrt(Math.max(0, 1 - c * c));
    for (let k = 0; k < d; k++) out[i * d + k] = c * out[p + k] + (s * t[k]) / len;
  }
  return out;
}

/** Average of s_i·s_{i+r} along a chain, r = 0 … maxR. */
export function chainCorrelation(model: ChainModel, spins: Float64Array, maxR: number): number[] {
  const d = CHAIN_DIM[model];
  const n = spins.length / d;
  return Array.from({ length: maxR + 1 }, (_, r) => {
    let s = 0;
    for (let i = 0; i + r < n; i++) for (let k = 0; k < d; k++) s += spins[i * d + k] * spins[(i + r) * d + k];
    return s / (n - r);
  });
}

// --- 2. The quantum Ising chain ------------------------------------------------------------------------

/** H|s⟩ for H = −Σ Z_iZ_{i+1} − h Σ X_i on a ring of n spins. */
function isingApply(n: number, h: number, v: Float64Array, out: Float64Array): void {
  const size = 1 << n;
  for (let s = 0; s < size; s++) {
    let bonds = 0;
    for (let i = 0; i < n; i++) bonds += ((s >> i) & 1) === ((s >> ((i + 1) % n)) & 1) ? 1 : -1;
    let x = -bonds * v[s];
    for (let i = 0; i < n; i++) x -= h * v[s ^ (1 << i)];
    out[s] = x;
  }
}

/** Eigenvalues of a symmetric tridiagonal matrix by bisection on Sturm counts, the lowest `k`. */
export function tridiagonalLowest(diag: number[], off: number[], k: number): number[] {
  const n = diag.length;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < n; i++) {
    const r = Math.abs(off[i - 1] ?? 0) + Math.abs(off[i] ?? 0);
    lo = Math.min(lo, diag[i] - r);
    hi = Math.max(hi, diag[i] + r);
  }
  const below = (x: number) => {
    let c = 0;
    let q = 1;
    for (let i = 0; i < n; i++) {
      const b = i === 0 ? 0 : off[i - 1];
      q = diag[i] - x - (i === 0 ? 0 : (b * b) / (q === 0 ? 1e-300 : q));
      if (q < 0) c++;
    }
    return c;
  };
  return Array.from({ length: Math.min(k, n) }, (_, j) => {
    let a = lo;
    let b = hi;
    for (let it = 0; it < 70; it++) {
      const m = (a + b) / 2;
      if (below(m) > j) b = m;
      else a = m;
    }
    return (a + b) / 2;
  });
}

/**
 * The lowest energies of the quantum Ising ring by Lanczos iteration in the sector that is even
 * (+1) or odd (−1) under flipping every spin, with full reorthogonalisation.
 */
export function isingLowest(n: number, h: number, parity: 1 | -1, k = 2, iterations = 60): number[] {
  const size = 1 << n;
  const mask = size - 1;
  const basis: Float64Array[] = [];
  let v = new Float64Array(size);
  for (let s = 0; s < size; s++) v[s] = Math.sin(1 + 1.7 * s) + 1.3;
  for (let s = 0; s < size; s++) if (s < (s ^ mask)) {
    const a = v[s] + parity * v[s ^ mask];
    v[s] = a;
    v[s ^ mask] = parity * a;
  }
  const diag: number[] = [];
  const off: number[] = [];
  const dot = (a: Float64Array, b: Float64Array) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  };
  let norm = Math.sqrt(dot(v, v));
  for (let it = 0; it < Math.min(iterations, size / 2); it++) {
    if (norm < 1e-10) break;
    for (let i = 0; i < size; i++) v[i] /= norm;
    if (it > 0) off.push(norm);
    basis.push(v);
    const w = new Float64Array(size);
    isingApply(n, h, v, w);
    diag.push(dot(v, w));
    for (let pass = 0; pass < 2; pass++) {
      for (const b of basis) {
        const c = dot(b, w);
        for (let i = 0; i < size; i++) w[i] -= c * b[i];
      }
    }
    v = w;
    norm = Math.sqrt(dot(v, v));
  }
  return tridiagonalLowest(diag, off, k);
}

/** Energy of one fermion mode, 2√(1 + h² − 2h cos k), from Pfeuty's exact solution (1970). */
export const isingMode = (h: number, k: number): number => 2 * Math.sqrt(Math.max(0, 1 + h * h - 2 * h * Math.cos(k)));

/**
 * Correlation length of the infinite chain at zero temperature, in sites. A single flip carries the
 * correlation when h > 1. When h < 1 it takes a pair, so the length is half as long.
 */
export function isingLength(h: number): number {
  if (h <= 0) return 0;
  if (h === 1) return Infinity;
  return 1 / (Math.abs(Math.log(h)) * (h < 1 ? 2 : 1));
}

/** Ground energies of the even and odd sectors of an n-site ring, summed over the exact modes. */
export function isingSectors(n: number, h: number): { even: number; odd: number } {
  let even = 0;
  let odd = 0;
  for (let m = 0; m < n; m++) {
    even -= isingMode(h, (Math.PI * (2 * m + 1)) / n) / 2;
    odd -= m === 0 ? 0 : isingMode(h, (2 * Math.PI * m) / n) / 2;
  }
  // In the odd sector the k = 0 mode must be filled, and costs 2(h − 1), with its sign.
  return { even, odd: odd + (h - 1) };
}

// --- 3. Coupled pendulums driven at one end -----------------------------------------------------------

export interface DrivenChain {
  n: number;
  mass: number;
  omega: number;
  u: Float64Array;
  v: Float64Array;
  time: number;
  /** Largest |u| at each site over the last stretch of time, the envelope of the motion. */
  envelope: Float64Array;
}

export function makeDrivenChain(n: number, mass: number, omega: number): DrivenChain {
  return { n, mass, omega, u: new Float64Array(n), v: new Float64Array(n), time: 0, envelope: new Float64Array(n) };
}

const DRIVE_STEP = 0.05;

/** Leapfrog for ü = u_{i+1} − 2u_i + u_{i−1} − m²u_i − damping, with u₀ held to sin ωt. */
export function stepDrivenChain(s: DrivenChain): void {
  const { n, u, v, mass, omega } = s;
  const dt = DRIVE_STEP;
  const m2 = mass * mass;
  for (let i = 1; i < n; i++) {
    const right = i + 1 < n ? u[i + 1] : u[i];
    // Friction grows over the last quarter, so that waves leave instead of returning.
    const x = (i - 0.75 * n) / (0.25 * n);
    const friction = x > 0 ? 0.6 * x * x : 0;
    v[i] += dt * (u[i - 1] - 2 * u[i] + right - m2 * u[i] - friction * v[i]);
  }
  s.time += dt;
  for (let i = 1; i < n; i++) u[i] += dt * v[i];
  // Switch the drive on gently, so that the start does not ring at every frequency.
  u[0] = Math.sin(omega * s.time) * Math.min(1, s.time / 25);
  for (let i = 0; i < n; i++) s.envelope[i] = Math.max(Math.abs(u[i]), s.envelope[i] * (1 - dt / 12));
}

/** Where the drive frequency falls: decays with rate κ per site, travels with wavenumber k, or is above the band. */
export function chainResponse(mass: number, omega: number): { kind: 'decays' | 'travels' | 'above'; rate: number } {
  const x = (omega * omega - mass * mass) / 4;
  if (x < 0) return { kind: 'decays', rate: 2 * Math.asinh(Math.sqrt(-x)) };
  if (x > 1) return { kind: 'above', rate: 2 * Math.acosh(Math.sqrt(x)) };
  return { kind: 'travels', rate: 2 * Math.asin(Math.sqrt(x)) };
}

// --- 4. Waves in a box ------------------------------------------------------------------------------------

export interface BoxLevel {
  energy: number;
  /** How many states share this energy. */
  count: number;
  label: string;
}

/**
 * The lowest one-particle energies √(m² + p²) in a periodic cubic box of side L, p = 2πn/L. A
 * massless particle needs n ≠ 0; a massive one can sit still.
 */
export function boxLevels(mass: number, L: number, max: number): BoxLevel[] {
  const nMax = Math.min(40, Math.ceil((max * L) / (2 * Math.PI)));
  const byNorm = new Map<number, number>();
  for (let a = -nMax; a <= nMax; a++) for (let b = -nMax; b <= nMax; b++) for (let c = -nMax; c <= nMax; c++) {
    const q = a * a + b * b + c * c;
    if (q <= nMax * nMax) byNorm.set(q, (byNorm.get(q) ?? 0) + 1);
  }
  if (mass === 0) byNorm.delete(0);
  return [...byNorm.entries()]
    .sort((x, y) => x[0] - y[0])
    .map(([q, count]) => ({ energy: Math.sqrt(mass * mass + (4 * Math.PI ** 2 * q) / (L * L)), count, label: `|n|² = ${q}` }))
    .filter((l) => l.energy <= max);
}
