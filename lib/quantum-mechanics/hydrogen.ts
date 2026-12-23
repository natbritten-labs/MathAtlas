/**
 * Hydrogen, solved exactly. Lengths are in Bohr radii unless a name says otherwise; the nucleus's
 * finite mass enters the energies through the reduced mass. Spin, relativity and the fine
 * structure they cause (parts in 100,000 of an energy) are left out.
 */
import { ALPHA, HARTREE, HC, PROTON, RYDBERG } from './units';
import { realHarmonic, thetaPart } from './angular';

const factorial = (n: number) => {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
};

/** Reduced mass of an electron and a nucleus of this mass, in electron masses. */
export const reducedMass = (nucleus: number) => nucleus / (1 + nucleus);

/** Eₙ in eV for nuclear charge Z. */
export const energy = (n: number, nucleus = PROTON, Z = 1) => (-RYDBERG * reducedMass(nucleus) * Z * Z) / (n * n);

/** Vacuum wavelength (nm) of the light given out in a jump from level `upper` to level `lower`. */
export const lineWavelength = (upper: number, lower: number, nucleus = PROTON) => HC / (energy(upper, nucleus) - energy(lower, nucleus));

/** Rₙₗ(r), normalised so that ∫R²r² dr = 1, positive near the nucleus. */
export function radial(n: number, l: number, r: number, Z = 1): number {
  if (l >= n || l < 0) return 0;
  const rho = (2 * Z * r) / n;
  const a = 2 * l + 1;
  // Associated Laguerre polynomial L_{n−l−1}^{2l+1}(ρ) by its recurrence.
  let p0 = 1;
  let p1 = 1 + a - rho;
  const k = n - l - 1;
  let L = k === 0 ? p0 : p1;
  for (let i = 1; i < k; i++) {
    L = ((2 * i + 1 + a - rho) * p1 - (i + a) * p0) / (i + 1);
    p0 = p1;
    p1 = L;
  }
  const N = Math.sqrt(((2 * Z) / n) ** 3 * (factorial(k) / (2 * n * factorial(n + l))));
  return N * Math.exp(-rho / 2) * rho ** l * L;
}

/** ⟨r⟩ in Bohr radii: (3n² − l(l+1))/2Z. */
export const meanRadius = (n: number, l: number, Z = 1) => (3 * n * n - l * (l + 1)) / (2 * Z);

/** A radius holding all but about a thousandth of the electron: where to stop drawing. */
export const drawRadius = (n: number) => 2.2 * n * n + 6 * n - 2;

export interface Orbital {
  n: number;
  l: number;
  m: number;
  /** Real combination (px, dxy…) instead of a state of definite Lz. */
  real: boolean;
}

/** ψ(x, y, z) at time zero as [re, im], in units of a₀^(−3/2). */
export function orbital({ n, l, m, real }: Orbital, x: number, y: number, z: number): [number, number] {
  const r = Math.hypot(x, y, z);
  const R = radial(n, l, r);
  const c = r > 0 ? z / r : 1;
  const phi = Math.atan2(y, x);
  if (real) return [R * realHarmonic(l, m, c, phi), 0];
  const p = R * thetaPart(l, m, c) * (m > 0 && m % 2 !== 0 ? -1 : 1);
  return [p * Math.cos(m * phi), p * Math.sin(m * phi)];
}

const LETTERS = ['s', 'p', 'd', 'f', 'g', 'h'];
const REAL_NAMES: Record<string, string> = {
  '1,0': 'p_z', '1,1': 'p_x', '1,-1': 'p_y',
  '2,0': 'd_{z²}', '2,1': 'd_{xz}', '2,-1': 'd_{yz}', '2,2': 'd_{x²−y²}', '2,-2': 'd_{xy}',
};

export function orbitalName({ n, l, m, real }: Orbital): string {
  if (l === 0) return `${n}s`;
  if (real && REAL_NAMES[`${l},${m}`]) return `${n}${REAL_NAMES[`${l},${m}`]}`;
  const sign = m < 0 ? `−${-m}` : `${m}`;
  return `${n}${LETTERS[l]}, m = ${sign}${real && m !== 0 ? ' (real)' : ''}`;
}
export const shellName = (n: number, l: number) => `${n}${LETTERS[l]}`;

/** Simpson's rule for f(r) on [0, b]. */
function simpson(f: (r: number) => number, b: number, n = 4000): number {
  const h = b / n;
  let s = f(0) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h);
  return (s * h) / 3;
}

/** ∫ R_{n₁l₁} r³ R_{n₂l₂} dr, in Bohr radii: the radial part of the dipole. */
export function radialDipole(n1: number, l1: number, n2: number, l2: number): number {
  const b = Math.max(drawRadius(n1), drawRadius(n2)) * 1.6 + 20;
  return simpson((r) => radial(n1, l1, r) * radial(n2, l2, r) * r ** 3, b);
}

/** Angular part ⟨l₁m₁| direction |l₂m₂⟩² summed over the three directions, by quadrature over the sphere. */
export function angularDipole(l1: number, m1: number, l2: number, m2: number): number {
  const dm = m1 - m2;
  if (Math.abs(dm) > 1) return 0;
  // ∫ over φ is done by hand: z needs Δm = 0; (x ± iy)/√2 need Δm = ±1.
  const N = 400;
  let s = 0;
  for (let i = 0; i < N; i++) {
    const c = -1 + (2 * (i + 0.5)) / N;
    const w = dm === 0 ? c : Math.sqrt((1 - c * c) / 2);
    s += thetaPart(l1, m1, c) * w * thetaPart(l2, m2, c) * (2 / N) * 2 * Math.PI;
  }
  return s * s;
}

/** Whether the electric dipole lets an electron jump between two states: Δl = ±1 and Δm = 0 or ±1. */
export const dipoleAllowed = (a: Pick<Orbital, 'l' | 'm'>, b: Pick<Orbital, 'l' | 'm'>) => Math.abs(a.l - b.l) === 1 && Math.abs(a.m - b.m) <= 1;

/**
 * Rate of spontaneous emission n₁l₁ → n₂l₂, per second, averaged over the starting m:
 * A = (4/3) α³ (ΔE/E_h)³ · max(l₁, l₂)/(2l₁+1) · |∫R₁r³R₂dr|² / (atomic unit of time).
 */
export function emissionRate(n1: number, l1: number, n2: number, l2: number): number {
  if (Math.abs(l1 - l2) !== 1 || n1 <= n2) return 0;
  const w = (energy(n1) - energy(n2)) / HARTREE;
  const ATOMIC_TIME = 2.4188843265864e-17;
  return ((4 / 3) * ALPHA ** 3 * w ** 3 * (Math.max(l1, l2) / (2 * l1 + 1)) * radialDipole(n1, l1, n2, l2) ** 2) / ATOMIC_TIME;
}
