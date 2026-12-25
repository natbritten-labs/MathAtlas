/**
 * Charged particles in electric and magnetic fields, by the relativistic Boris push. In a pure
 * magnetic field the push is a rotation, so the energy is kept to rounding error however long the
 * run. u = γv/c throughout.
 */
import { C, E_CHARGE, M_ELECTRON, M_PROTON } from './constants';
import { loopField } from './biot';
import { type V3, cross, dot, norm } from './vec';

export interface Particle {
  x: V3;
  u: V3;
}

/** q/m in C/kg, dt in s, E in V/m, B in T. Position is advanced half before and half after the kick. */
export function boris(p: Particle, qm: number, dt: number, E: (x: V3) => V3 | null, B: (x: V3) => V3): void {
  const { x, u } = p;
  let g = Math.sqrt(1 + dot(u, u));
  for (let i = 0; i < 3; i++) x[i] += (0.5 * dt * C * u[i]) / g;
  const e = E(x);
  const k = (0.5 * qm * dt) / C;
  if (e) for (let i = 0; i < 3; i++) u[i] += k * e[i];
  g = Math.sqrt(1 + dot(u, u));
  const b = B(x);
  // tan of half the angle, so that the rotation is right for any step.
  const size = norm(b);
  if (size > 0) {
    const f = Math.tan((0.5 * qm * dt * size) / g) / size;
    const t: V3 = [b[0] * f, b[1] * f, b[2] * f];
    const c1 = cross(u, t);
    const v: V3 = [u[0] + c1[0], u[1] + c1[1], u[2] + c1[2]];
    const s = 2 / (1 + dot(t, t));
    const c2 = cross(v, t);
    for (let i = 0; i < 3; i++) u[i] += s * c2[i];
  }
  if (e) for (let i = 0; i < 3; i++) u[i] += k * e[i];
  g = Math.sqrt(1 + dot(u, u));
  for (let i = 0; i < 3; i++) x[i] += (0.5 * dt * C * u[i]) / g;
}

export const SPECIES = { proton: { q: E_CHARGE, m: M_PROTON }, electron: { q: -E_CHARGE, m: M_ELECTRON } } as const;
export type Species = keyof typeof SPECIES;
export const restEnergyMeV = (s: Species) => (SPECIES[s].m * C * C) / E_CHARGE / 1e6;
/** γv/c for a kinetic energy in MeV. */
export function momentumOf(s: Species, MeV: number): number {
  const g = 1 + MeV / restEnergyMeV(s);
  return Math.sqrt(g * g - 1);
}
export const kineticMeV = (s: Species, u: V3) => (Math.sqrt(1 + dot(u, u)) - 1) * restEnergyMeV(s);

/* ---- The Earth as a dipole ---- */
export const EARTH_RADIUS = 6.3712e6;
/** Field on the magnetic equator at the surface, T (IGRF dipole term, about 2025). */
export const EARTH_FIELD = 2.97e-5;

/** Dipole field with the axis along z, pointing north at the equator, distances in Earth radii. */
export function earthField(x: V3): V3 {
  const r2 = Math.max(0.25, dot(x, x));
  const r5 = r2 * r2 * Math.sqrt(r2);
  const k = -EARTH_FIELD / r5;
  return [3 * x[0] * x[2] * k, 3 * x[1] * x[2] * k, (3 * x[2] * x[2] - r2) * k];
}

/** Latitude (radians) at which a particle with equatorial pitch angle α turns back: B(λ) = B₀/sin²α. */
export function mirrorLatitude(alpha: number): number {
  const target = 1 / Math.sin(alpha) ** 2;
  let lo = 0;
  let hi = Math.PI / 2 - 1e-6;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (Math.sqrt(1 + 3 * Math.sin(m) ** 2) / Math.cos(m) ** 6 < target) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
/** Pitch angle at the equator below which a particle on the line that crosses it at L Earth radii hits the ground. */
export const lossCone = (L: number) => Math.asin(Math.sqrt(L ** -3 / Math.sqrt(4 - 3 / L)));

/** Rigidity pc/q in GV. */
export const rigidityGV = (s: Species, MeV: number) => (momentumOf(s, MeV) * restEnergyMeV(s)) / 1000;
/** Størmer's vertical cutoff at magnetic latitude λ, GV: what a particle needs to arrive straight down. */
export const stormerCutoff = (lat: number) => ((EARTH_FIELD * EARTH_RADIUS * C) / 1e9 / 4) * Math.cos(lat) ** 4;

/**
 * The path of a cosmic ray of rigidity R (GV) that arrives at `end` (Earth radii) flying along `dir`,
 * followed backwards until it has come from `far` radii away, or has been shown not to come from
 * outside: it runs into the ground, or is still wandering after `most` steps. Arc length is the
 * variable, since the speed never changes.
 */
export function traceArrival(R: number, end: V3, dir: V3, far = 14, most = 5000): { path: V3[]; from: 'space' | 'ground' | 'nowhere' } {
  // Time reversed is the same as a negative charge going the other way.
  const k = (-C * EARTH_RADIUS) / (R * 1e9);
  const x: V3 = [...end];
  const n = norm(dir);
  const u: V3 = [-dir[0] / n, -dir[1] / n, -dir[2] / n];
  const path: V3[] = [[...x]];
  for (let i = 0; i < most; i++) {
    const r = norm(x);
    const b = earthField(x);
    const size = Math.abs(k) * norm(b);
    const ds = Math.min(0.06 * r, 0.12 / size);
    for (let q = 0; q < 3; q++) x[q] += 0.5 * ds * u[q];
    const m = earthField(x);
    const bend = norm(m);
    const f = (Math.tan(0.5 * k * ds * bend) / bend) || 0;
    const t: V3 = [m[0] * f, m[1] * f, m[2] * f];
    const c1 = cross(u, t);
    const c2 = cross([u[0] + c1[0], u[1] + c1[1], u[2] + c1[2]], t);
    const s = 2 / (1 + dot(t, t));
    for (let q = 0; q < 3; q++) {
      u[q] += s * c2[q];
      x[q] += 0.5 * ds * u[q];
    }
    path.push([...x]);
    const d = norm(x);
    if (d < 1) return { path, from: 'ground' };
    if (d > far) return { path, from: 'space' };
  }
  return { path, from: 'nowhere' };
}

/* ---- A magnetic bottle: two loops on one axis ---- */
export interface Bottle {
  /** Loop radius and half their separation, m. */
  a: number;
  half: number;
  /** Ampere-turns in each. */
  I: number;
}
export function bottleField(b: Bottle, x: V3): V3 {
  const rho = Math.hypot(x[0], x[1]);
  const [r1, z1] = loopField(b.a, b.I, rho, x[2] - b.half);
  const [r2, z2] = loopField(b.a, b.I, rho, x[2] + b.half);
  const s = rho > 0 ? (r1 + r2) / rho : 0;
  return [s * x[0], s * x[1], z1 + z2];
}
/** Field at the throats over the field in the middle, on the axis. */
export function mirrorRatio(b: Bottle): number {
  return bottleField(b, [0, 0, b.half])[2] / bottleField(b, [0, 0, 0])[2];
}
/** Magnetic moment ½mv⊥²/B in units where m c² = 1, conserved when the field changes slowly. */
export function moment(u: V3, B: V3): number {
  const size = norm(B);
  const par = dot(u, B) / size;
  return (dot(u, u) - par * par) / (2 * size);
}

/* ---- A cyclotron ---- */
export interface Cyclotron {
  B: number;
  /** Peak voltage across the gap, V, and its frequency, Hz. */
  volts: number;
  hertz: number;
  /** Width of the gap and radius of the dees, m. */
  gap: number;
  radius: number;
}
export const cyclotronHertz = (B: number, s: Species = 'proton') => (E_CHARGE * B) / (2 * Math.PI * SPECIES[s].m);

/** One proton released at the middle at the given phase of the voltage; stops at the rim or after `turns` half-turns. */
export function runCyclotron(c: Cyclotron, phase: number, maxSteps = 60000): { path: [number, number][]; MeV: number[]; out: boolean; crossings: number } {
  const w = 2 * Math.PI * c.hertz;
  const qm = SPECIES.proton.q / SPECIES.proton.m;
  const dt = 1 / cyclotronHertz(c.B) / 240;
  const p: Particle = { x: [0, 0, 0], u: [1e-5, 0, 0] };
  const path: [number, number][] = [[0, 0]];
  const MeV = [0];
  let crossings = 0;
  let side = 1;
  const B: V3 = [0, 0, -c.B];
  for (let n = 0; n < maxSteps; n++) {
    const t = (n + 0.5) * dt;
    const E = (c.volts / c.gap) * Math.cos(w * t + phase);
    boris(p, qm, dt, (x) => (Math.abs(x[0]) < c.gap / 2 ? [E, 0, 0] : null), () => B);
    if (p.x[0] * side < 0) {
      side = -side;
      crossings++;
    }
    if (n % 4 === 0) {
      path.push([p.x[0], p.x[1]]);
      MeV.push(kineticMeV('proton', p.u));
    }
    if (Math.hypot(p.x[0], p.x[1]) > c.radius) return { path, MeV, out: true, crossings };
  }
  return { path, MeV, out: false, crossings };
}

