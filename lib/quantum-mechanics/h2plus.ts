/**
 * One electron and two protons a distance R apart, in atomic units (Bohr radii, hartrees).
 *
 * Exact: with the protons held still the Schrödinger equation separates in spheroidal coordinates
 * ξ = (r₁+r₂)/R, η = (r₁−r₂)/R (Ø. Burrau, 1927). Both separated equations become tridiagonal
 * matrices, Legendre functions in η and G. Jaffé's series in ξ, and the energy is where their two
 * separation constants agree.
 *
 * Simple: a sum or difference of two hydrogen 1s waves, the first guess of every bond.
 */
import { eigenvalue, eigenvector, levels, makeLine } from './line';
import { BOHR, HARTREE, PROTON, WAVENUMBERS } from './units';

export type Symmetry = 'bonding' | 'antibonding';

const ETA_TERMS = 24;
const XI_TERMS = 60;

function etaMatrix(p: number, sym: Symmetry): { diag: Float64Array; off: Float64Array } {
  const diag = new Float64Array(ETA_TERMS);
  const off = new Float64Array(ETA_TERMS - 1);
  const start = sym === 'bonding' ? 0 : 1;
  for (let i = 0; i < ETA_TERMS; i++) {
    const l = start + 2 * i;
    diag[i] = l * (l + 1) - (p * p * (2 * l * l + 2 * l - 1)) / ((2 * l - 1) * (2 * l + 3));
    if (i + 1 < ETA_TERMS) off[i] = (-p * p * (l + 1) * (l + 2)) / ((2 * l + 3) * Math.sqrt((2 * l + 1) * (2 * l + 5)));
  }
  return { diag, off };
}

const beta = (n: number, p: number, s: number) => 2 * n * n + (4 * p - 2 * s) * n + p * p - 2 * p * s - s;

function separationXi(p: number, R: number): number {
  const s = R / p - 1;
  const diag = new Float64Array(XI_TERMS);
  const off = new Float64Array(XI_TERMS - 1);
  for (let n = 0; n < XI_TERMS; n++) {
    diag[n] = beta(n, p, s);
    if (n + 1 < XI_TERMS) off[n] = (n + 1) * Math.abs(n - s);
  }
  return eigenvalue(diag, off, 0);
}

function solveP(R: number, sym: Symmetry): number {
  const gap = (p: number) => {
    const { diag, off } = etaMatrix(p, sym);
    return separationXi(p, R) + eigenvalue(diag, off, 0);
  };
  // p² = −E R²/2 with E between the united atom (−2 or −1/2) and beyond the separated one.
  let lo = R * Math.sqrt((sym === 'bonding' ? 0.5 : 0.4) / 2);
  let hi = R * Math.sqrt(2 / 2);
  const s = Math.sign(gap(lo));
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (Math.sign(gap(mid)) === s) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/** Energy of the electron alone, hartrees. Valid for 0.2 ≤ R ≤ 20. */
export function electronEnergy(R: number, sym: Symmetry): number {
  const p = solveP(R, sym);
  return (-2 * p * p) / (R * R);
}

/** Energy of the whole molecule less that of a hydrogen atom and a distant proton, eV. */
export const bindingEnergy = (R: number, sym: Symmetry) => (electronEnergy(R, sym) + 1 / R + 0.5) * HARTREE;

/** The same from the simple sum (or difference) of two 1s waves. */
export function simpleEnergy(R: number, sym: Symmetry): number {
  const e = Math.exp(-R);
  const S = e * (1 + R + (R * R) / 3);
  const J = 1 / R - e * e * (1 + 1 / R);
  const K = e * (1 + R);
  const s = sym === 'bonding' ? 1 : -1;
  return (1 / R - (J + s * K) / (1 + s * S)) * HARTREE;
}

export interface MolecularOrbital {
  R: number;
  /** ψ at a point (x across, z along the axis; the midpoint is the origin), normalised. */
  at: (x: number, z: number) => number;
}

/** The exact wave, normalised over all space. */
export function exactOrbital(R: number, sym: Symmetry): MolecularOrbital {
  const p = solveP(R, sym);
  const s = R / p - 1;
  const { diag, off } = etaMatrix(p, sym);
  const mu = eigenvalue(diag, off, 0);
  const c = eigenvector(diag, off, mu);
  const sep = -mu;
  // Jaffé's coefficients from the recurrence run backwards, which picks the decaying solution.
  const ratio = new Float64Array(XI_TERMS + 1);
  for (let n = XI_TERMS - 1; n >= 0; n--) ratio[n] = (n - s) ** 2 / (beta(n + 1, p, s) - sep - (n + 2) ** 2 * ratio[n + 1]);
  const g = new Float64Array(XI_TERMS);
  g[0] = 1;
  for (let n = 1; n < XI_TERMS; n++) g[n] = g[n - 1] * ratio[n - 1];
  const start = sym === 'bonding' ? 0 : 1;
  const xi = (u: number) => {
    const z = (u - 1) / (u + 1);
    let sum = 0;
    for (let n = XI_TERMS - 1; n >= 0; n--) sum = sum * z + g[n];
    return Math.exp(-p * (u - 1)) * ((u + 1) / 2) ** s * sum;
  };
  const eta = (v: number) => {
    let a = 1;
    let b = v;
    let sum = 0;
    for (let l = 0; l < start + 2 * 12; l++) {
      if ((l - start) % 2 === 0 && l >= start) sum += c[(l - start) / 2] * Math.sqrt((2 * l + 1) / 2) * a;
      [a, b] = [b, ((2 * l + 3) * v * b - (l + 1) * a) / (l + 2)];
    }
    return sum;
  };
  // ∫|ψ|² dV = 2π(R/2)³ ∫∫ X²Y²(ξ² − η²) dξ dη
  const NX = 400;
  const top = 1 + 24 / p;
  let x0 = 0;
  let x2 = 0;
  for (let i = 0; i < NX; i++) {
    // Substituting ξ = 1 + t² spends the points near the protons.
    const t = ((i + 0.5) / NX) * Math.sqrt(top - 1);
    const u = 1 + t * t;
    const w = xi(u) ** 2 * 2 * t;
    x0 += w;
    x2 += w * u * u;
  }
  let y0 = 0;
  let y2 = 0;
  for (let i = 0; i < 200; i++) {
    const v = -1 + (i + 0.5) / 100;
    const w = eta(v) ** 2;
    y0 += w;
    y2 += w * v * v;
  }
  const dx = Math.sqrt(top - 1) / NX;
  const N = 1 / Math.sqrt(2 * Math.PI * (R / 2) ** 3 * (x2 * y0 - x0 * y2) * dx * 0.01);
  const sign = eta(1) < 0 ? -1 : 1;
  return {
    R,
    at: (x, z) => {
      const r1 = Math.hypot(x, z + R / 2);
      const r2 = Math.hypot(x, z - R / 2);
      return sign * N * xi(Math.max(1, (r1 + r2) / R)) * eta(Math.max(-1, Math.min(1, (r1 - r2) / R)));
    },
  };
}

/** The simple wave: two hydrogen 1s waves added or subtracted, normalised. */
export function simpleOrbital(R: number, sym: Symmetry): MolecularOrbital {
  const S = Math.exp(-R) * (1 + R + (R * R) / 3);
  const s = sym === 'bonding' ? 1 : -1;
  const N = 1 / Math.sqrt(2 * Math.PI * (1 + s * S));
  return { R, at: (x, z) => N * (Math.exp(-Math.hypot(x, z - R / 2)) + s * Math.exp(-Math.hypot(x, z + R / 2))) };
}

/**
 * The vibrations of the two protons on the bonding curve: levels in eV measured from a separated
 * atom and proton. The curve is worked out at about 90 distances and splined.
 * Far out it is the pull of a proton on the atom it polarises, −9/4R⁴ hartree. The last level is so
 * loosely held that the line has to reach 60 Bohr radii to have room for it.
 */
export function vibrations(count: number, nucleus = PROTON): { levels: { E: number; psi: Float64Array }[]; x: Float64Array; V: Float64Array } {
  const spline = bondingCurve();
  const V = (R: number) => (R < 16 ? spline(R) : (-2.25 / R ** 4) * HARTREE);
  const line = makeLine(0.4 * BOHR, 60 * BOHR, 6400, (x) => V(x / BOHR), nucleus / 2);
  return { levels: levels(line, count, 0), x: line.x, V: line.V };
}

let cached: ((R: number) => number) | null = null;

/** The bonding curve in eV as a smooth function of R, from a natural cubic spline in ln R. */
export function bondingCurve(): (R: number) => number {
  if (cached) return cached;
  const n = 90;
  const a = Math.log(0.35);
  const h = (Math.log(16) - a) / (n - 1);
  const y = Array.from({ length: n }, (_, i) => bindingEnergy(Math.exp(a + i * h), 'bonding'));
  // Second derivatives by the Thomas algorithm.
  const m = new Float64Array(n);
  const c = new Float64Array(n);
  const d = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const w = 4 - c[i - 1];
    c[i] = 1 / w;
    d[i] = ((6 * (y[i + 1] - 2 * y[i] + y[i - 1])) / (h * h) - d[i - 1]) / w;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  cached = (R) => {
    const t = (Math.log(R) - a) / h;
    const i = Math.max(0, Math.min(n - 2, Math.floor(t)));
    const u = t - i;
    const v = 1 - u;
    return v * y[i] + u * y[i + 1] + ((v ** 3 - v) * m[i] + (u ** 3 - u) * m[i + 1]) * ((h * h) / 6);
  };
  return cached;
}

/** An energy in eV as the wavenumber spectroscopists quote, cm⁻¹. */
export const inWavenumbers = (eV: number) => eV * WAVENUMBERS;
