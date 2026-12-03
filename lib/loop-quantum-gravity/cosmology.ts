/**
 * Loop quantum cosmology: what the discreteness of geometry does to the Big Bang.
 *
 * Freeze all but the homogeneous degrees of freedom, quantise those with loop
 * variables, and the Wheeler-DeWitt differential equation is replaced by a
 * difference equation in the volume. The effective dynamics that follows adds a
 * single term to the Friedmann equation,
 *
 *     H^2 = (8 pi G / 3) rho (1 - rho / rho_c),
 *
 * and that minus sign is the whole story: the expansion rate is forced to vanish
 * at rho = rho_c instead of running away, so a contracting universe bounces.
 *
 * All functions work in Planck units (G = c = hbar = 1).
 */

import { BARBERO_IMMIRZI, criticalDensity } from './constants';

/** The effective Friedmann equation. Returns H^2, which the classical theory never lets go negative. */
export function hubbleSquared(density: number, rhoC: number): number {
  return ((8 * Math.PI) / 3) * density * (1 - density / rhoC);
}

/** The classical Friedmann equation, for comparison. */
export function classicalHubbleSquared(density: number): number {
  return ((8 * Math.PI) / 3) * density;
}

export interface BounceSolution {
  /** Proper time in Planck times, zero at the bounce. */
  t: number;
  /** Scale factor of the quantum-corrected solution. */
  a: number;
  /** Scale factor of the classical solution, which reaches zero at t = 0. */
  aClassical: number;
  /** Energy density in Planck densities. */
  density: number;
  /** Hubble rate. */
  hubble: number;
}

/**
 * The exact solution for a universe filled with a massless scalar field, the
 * case loop quantum cosmology solves in closed form.
 *
 * A massless scalar has rho proportional to a^-6, so writing v = a^3 the
 * effective equation becomes v_dot^2 = 24 pi G C (1 - v_b^2 / v^2), whose
 * solution is v^2 = v_b^2 + 24 pi G C t^2. In terms of the scale factor,
 *
 *     a(t) = a_b (1 + 24 pi G rho_c t^2)^(1/6).
 *
 * The universe never reaches zero size; it turns around at a_b. The classical
 * solution is the same expression with the 1 removed, a proportional to t^(1/3),
 * and it hits the singularity.
 */
export function masslessScalarBounce(
  t: number,
  aBounce: number,
  gamma: number = BARBERO_IMMIRZI
): BounceSolution {
  const rhoC = criticalDensity(gamma);
  const s = 24 * Math.PI * rhoC * t * t;
  const a = aBounce * Math.pow(1 + s, 1 / 6);
  const aClassical = aBounce * Math.pow(s, 1 / 6);
  const density = rhoC / (1 + s);
  const h2 = hubbleSquared(density, rhoC);
  const hubble = Math.sign(t) * Math.sqrt(Math.max(0, h2));
  return { t, a, aClassical, density, hubble };
}

/** Sample the bounce solution over a symmetric time window. */
export function bounceTrajectory(
  tMax: number,
  samples: number,
  aBounce = 1,
  gamma: number = BARBERO_IMMIRZI
): BounceSolution[] {
  const out: BounceSolution[] = [];
  for (let i = 0; i < samples; i++) {
    const t = -tMax + (2 * tMax * i) / (samples - 1);
    out.push(masslessScalarBounce(t, aBounce, gamma));
  }
  return out;
}

/**
 * The bounce for a general barotropic fluid with equation of state w, in closed
 * form. The massless scalar is the special case w = 1.
 *
 * With rho = rho_c (a_b/a)^n and n = 3(1+w), substituting u = (a/a_b)^n turns the
 * effective Friedmann equation into u_dot^2 = n^2 (8 pi / 3) rho_c (u - 1), whose
 * solution is a parabola in time:
 *
 *     u = 1 + (2 pi / 3) n^2 rho_c t^2,      a(t) = a_b u^(1/n).
 *
 * Drop the 1 and you have the classical solution, a proportional to t^(2/n),
 * which reaches zero. Keeping it is what makes the universe turn around at a_b
 * instead. Every equation of state bounces; only the sharpness changes.
 *
 * Solving this exactly rather than integrating matters here: the bounce is the
 * point where a_dot vanishes, so a Runge-Kutta step started there never leaves it.
 */
export function barotropicBounce(
  t: number,
  w: number,
  aBounce = 1,
  rhoC: number = criticalDensity()
): BounceSolution {
  const n = 3 * (1 + w);
  const c = ((2 * Math.PI) / 3) * n * n * rhoC;
  const u = 1 + c * t * t;
  const a = aBounce * Math.pow(u, 1 / n);
  const aClassical = aBounce * Math.pow(c * t * t, 1 / n);
  const density = rhoC / u;
  const hubble = (2 * c * t) / (n * u);
  return { t, a, aClassical, density, hubble };
}

/** Sample the barotropic bounce over a symmetric time window. */
export function barotropicTrajectory(options: {
  w: number;
  tMax: number;
  samples: number;
  aBounce?: number;
  rhoC?: number;
}): BounceSolution[] {
  const { w, tMax, samples } = options;
  const aBounce = options.aBounce ?? 1;
  const rhoC = options.rhoC ?? criticalDensity();
  const out: BounceSolution[] = [];
  for (let i = 0; i < samples; i++) {
    const t = -tMax + (2 * tMax * i) / (samples - 1);
    out.push(barotropicBounce(t, w, aBounce, rhoC));
  }
  return out;
}

/**
 * How far a computed point strays from the effective Friedmann equation it is
 * supposed to satisfy, relative to the size of the terms.
 */
export function friedmannResidual(point: BounceSolution, rhoC: number): number {
  const target = hubbleSquared(point.density, rhoC);
  const scale = Math.max(Math.abs(target), ((8 * Math.PI) / 3) * point.density, 1e-30);
  return Math.abs(point.hubble * point.hubble - target) / scale;
}
