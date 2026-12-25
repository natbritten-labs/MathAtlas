/** Voltages made by moving magnets: a magnet shaken in a coil, and one falling down a metal pipe. SI. */
import { MU0 } from './constants';

/** Flux of a small magnet of moment m (A·m²) through a coaxial circle of radius a, a distance z along the axis, Wb. */
export const dipoleFlux = (m: number, a: number, z: number) => (MU0 * m * a * a) / (2 * (a * a + z * z) ** 1.5);
/** Its slope with z. */
export const dipoleFluxSlope = (m: number, a: number, z: number) => (-3 * MU0 * m * a * a * z) / (2 * (a * a + z * z) ** 2.5);

/** Flux linked with a coil of N turns, radius a and length L centred on the origin (exact integral along it), Wb-turns. */
export function coilLinkage(m: number, N: number, a: number, L: number, z: number): number {
  const g = (u: number) => u / Math.hypot(u, a);
  return ((MU0 * m * N) / (2 * L)) * (g(z + L / 2) - g(z - L / 2));
}
/** Its slope with z: the voltage is −v times this. */
export function coilLinkageSlope(m: number, N: number, a: number, L: number, z: number): number {
  const g = (u: number) => (a * a) / Math.hypot(u, a) ** 3;
  return ((MU0 * m * N) / (2 * L)) * (g(z + L / 2) - g(z - L / 2));
}

export interface Pipe {
  /** Mean radius, wall thickness and length, m. */
  a: number;
  wall: number;
  length: number;
  /** Resistivity, Ω·m; Infinity for a plastic pipe or one with a slit all the way down. */
  rho: number;
}

/**
 * Drag per unit speed, N·s/m, on a small magnet at height z in the pipe (0 at the top, negative
 * inside). Every ring of wall is a circuit: its voltage is v dΦ/dz, and the power it burns is paid
 * for by the drag.
 */
export function pipeDrag(p: Pipe, m: number, z: number): number {
  if (!Number.isFinite(p.rho)) return 0;
  const n = 240;
  const reach = 8 * p.a;
  const lo = Math.max(-p.length, z - reach);
  const hi = Math.min(0, z + reach);
  if (hi <= lo) return 0;
  const h = (hi - lo) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += dipoleFluxSlope(m, p.a, z - (lo + (i + 0.5) * h)) ** 2 * h;
  return (s * p.wall) / (2 * Math.PI * p.a * p.rho);
}
/** The same for an endless pipe, in closed form. */
export const endlessPipeDrag = (p: Pipe, m: number) => (45 * MU0 * MU0 * m * m * p.wall) / (1024 * p.rho * p.a ** 4);
/** Current in the ring of wall of height dz at `ring`, per metre of height, A/m, for a magnet at z moving at v. */
export const ringCurrent = (p: Pipe, m: number, z: number, v: number, ring: number) => (Number.isFinite(p.rho) ? (v * dipoleFluxSlope(m, p.a, z - ring) * p.wall) / (2 * Math.PI * p.a * p.rho) : 0);

export interface Fall {
  z: number;
  v: number;
  t: number;
}
/** One step of the fall under gravity and the drag of the rings, exact for a drag that is constant over the step. */
export function stepFall(f: Fall, p: Pipe, m: number, mass: number, dt: number): Fall {
  const g = 9.80665;
  const k = pipeDrag(p, m, f.z) / mass;
  // v counted downwards.
  const e = Math.exp(-k * dt);
  const vt = k > 0 ? g / k : 0;
  const v = k > 1e-9 ? vt + (f.v - vt) * e : f.v + g * dt;
  const dz = k > 1e-9 ? vt * dt + ((f.v - vt) * (1 - e)) / k : f.v * dt + (g * dt * dt) / 2;
  return { z: f.z - dz, v, t: f.t + dt };
}
/** How long the magnet takes to come out of the bottom, s, released at the top. */
export function fallTime(p: Pipe, m: number, mass: number, cap = 60): number {
  let f: Fall = { z: 0, v: 0, t: 0 };
  while (f.z > -p.length && f.t < cap) f = stepFall(f, p, m, mass, 1e-3);
  return f.t;
}
