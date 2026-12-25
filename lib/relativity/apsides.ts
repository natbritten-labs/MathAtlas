import { ARCSEC, AU, C, GM_SUN, R_SUN } from './constants';
import { arcsecPerCentury, type Planet } from './gravity';

/** How a small extra force turns a planet's ellipse, and four explanations for Mercury's extra 43 arcseconds. */

/**
 * Turn of the ellipse per orbit (radians) caused by a small extra outward pull `extra(r)`, in units where
 * the Sun's own pull is 1/r². First-order theory: 2πa√(1−e²)/e times the time average of −a cos ν · extra.
 */
export function apsidalTurn(extra: (r: number) => number, a: number, e: number, n = 720): number {
  let s = 0;
  for (let k = 0; k < n; k++) {
    // Uniform steps in eccentric anomaly E; time runs as (1 − e cos E) dE.
    const E = (2 * Math.PI * (k + 0.5)) / n;
    const r = a * (1 - e * Math.cos(E));
    s += extra(r) * -(Math.cos(E) - e) * a;
  }
  return ((2 * Math.PI * a * Math.sqrt(1 - e * e)) / e) * (s / n);
}

/** Outward pull of a ring of radius R and unit mass on a point of its own plane, by direct integration. */
export function ringPull(r: number, R: number): number {
  let s = 0;
  const n = 360;
  for (let k = 0; k < n; k++) {
    const c = Math.cos((2 * Math.PI * (k + 0.5)) / n);
    s += (R * c - r) / (r * r + R * R - 2 * r * R * c) ** 1.5;
  }
  return s / n;
}

export type Idea = 'vulcan' | 'flat-sun' | 'exponent' | 'einstein';
export interface Tuning {
  /** Hidden planet's mass in Earth masses, and its distance in AU. */
  mass: number;
  distance: number;
  /** The Sun's flattening, J₂. */
  j2: number;
  /** Gravity falls as 1/r^(2 + delta). */
  delta: number;
}
const EARTH_MASS = 3.0035e-6;
/** Predicted extra advance in arcseconds per century; null if the hidden planet's orbit is crossed. */
export function explain(idea: Idea, t: Tuning, p: Planet): number | null {
  if (idea === 'einstein') return arcsecPerCentury(p);
  const century = 36525 / p.days / ARCSEC;
  if (idea === 'vulcan') {
    if (p.a * (1 - p.e) < t.distance * 1.05) return null;
    // Pulls that go as 1/r² belong to the Sun's own; only the rest turns the ellipse.
    return apsidalTurn((r) => t.mass * EARTH_MASS * (ringPull(r, t.distance) + 1 / (r * r)), p.a, p.e) * century;
  }
  if (idea === 'flat-sun') return apsidalTurn((r) => -1.5 * t.j2 * (R_SUN / AU) ** 2 / r ** 4, p.a, p.e) * century;
  return apsidalTurn((r) => (t.delta * Math.log(r / p.a)) / (r * r), p.a, p.e) * century;
}
/** Extra pull of Einstein's theory on an orbit of size a and eccentricity e, for checking apsidalTurn. */
export const einsteinPull = (a: number, e: number) => (r: number) => (-3 * (GM_SUN / (C * C * AU)) * a * (1 - e * e)) / r ** 4;

/** Measured excess over Newton, arcseconds per century: the values A. P. French collected in "Einstein: a centenary volume" (1979), as reprinted in Table 3 of arXiv:2402.04643. */
export const EXCESS: Readonly<Record<string, readonly [number, number]>> = { Mercury: [43.11, 0.45], Venus: [8.4, 4.8], Earth: [5.0, 1.2], Icarus: [9.8, 0.8] };
