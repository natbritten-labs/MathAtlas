/**
 * Schwarzschild geometry calculations.
 *
 * All functions use geometrized units: G = c = 1, lengths in units of M.
 * The Schwarzschild radius is r_s = 2M, so for M = 1, r_s = 2.
 */

import type { PotentialPoint } from './types';

/**
 * Schwarzschild effective potential for massive particles.
 * V_eff(r) = (1 - r_s/r)(1 + L²/r²)
 *
 * where r_s = 2M and L is the specific angular momentum.
 * Normalized so that V_eff → 1 as r → ∞ for bound orbits.
 *
 * @param r - radial coordinate
 * @param L - specific angular momentum
 * @param M - central mass (default 1)
 */
export function effectivePotentialGR(
  r: number,
  L: number,
  M: number = 1,
): number {
  const rs = 2 * M;
  if (r <= rs) return Infinity;
  return (1 - rs / r) * (1 + (L * L) / (r * r));
}

/**
 * Newtonian effective potential for comparison.
 * V_eff(r) = -2M/r + L²/r²  (shifted to match GR normalization)
 *
 * Actually: the GR potential is for (dr/dtau)² = E² - V_eff,
 * so for Newtonian we use: V_N = 1 - 2M/r + L²/r²
 * which gives circular orbits at dV/dr = 0.
 */
function effectivePotentialNewton(
  r: number,
  L: number,
  M: number = 1,
): number {
  return 1 - (2 * M) / r + (L * L) / (r * r);
}

/**
 * Generate effective potential curves for a range of radii.
 */
export function effectivePotentialCurve(
  L: number,
  M: number = 1,
  rMin: number = 2.1,
  rMax: number = 30,
  nPoints: number = 500,
): PotentialPoint[] {
  const rs = 2 * M;
  const points: PotentialPoint[] = [];
  for (let i = 0; i < nPoints; i++) {
    const r = rMin * M + ((rMax * M - rMin * M) * i) / (nPoints - 1);
    if (r <= rs) continue;
    points.push({
      r,
      V_gr: effectivePotentialGR(r, L, M),
      V_newton: effectivePotentialNewton(r, L, M),
    });
  }
  return points;
}

/**
 * ISCO angular momentum: L_isco = 2*sqrt(3)*M for Schwarzschild.
 */
export function iscoAngularMomentum(M: number = 1): number {
  return 2 * Math.sqrt(3) * M;
}

/**
 * Circular orbit angular momentum at radius r.
 * L² = M*r² / (r - 3M) for the Schwarzschild metric.
 * Only valid for r > 3M (outside photon sphere).
 */
export function circularOrbitL(r: number, M: number = 1): number {
  if (r <= 3 * M) return NaN;
  return Math.sqrt((M * r * r) / (r - 3 * M));
}
