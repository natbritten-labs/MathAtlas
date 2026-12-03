/**
 * Cosmology utilities — Friedmann equation integration and related calculations.
 */

import type { CosmologyParams, ScaleFactorPoint } from './types';

/** Default cosmological parameters (Planck 2018 ΛCDM) */
const DEFAULT_COSMOLOGY: CosmologyParams = {
  omegaMatter: 0.315,
  omegaRadiation: 0.0001,
  omegaLambda: 0.685,
  omegaCurvature: 0,
  H0: 67.4,
};

/** Some interesting cosmological models for presets */
export const COSMOLOGY_PRESETS: { name: string; description: string; params: CosmologyParams }[] = [
  {
    name: 'Our Universe',
    description: 'ΛCDM concordance model (Planck 2018)',
    params: DEFAULT_COSMOLOGY,
  },
  {
    name: 'Einstein-de Sitter',
    description: 'Matter-dominated flat universe (no dark energy)',
    params: { ...DEFAULT_COSMOLOGY, omegaMatter: 1, omegaLambda: 0, omegaRadiation: 0 },
  },
  {
    name: 'de Sitter',
    description: 'Empty universe with only dark energy — exponential expansion',
    params: { ...DEFAULT_COSMOLOGY, omegaMatter: 0, omegaLambda: 1, omegaRadiation: 0 },
  },
  {
    name: 'Big Crunch',
    description: 'Matter-dominated closed universe — expands then recollapses',
    params: { ...DEFAULT_COSMOLOGY, omegaMatter: 3, omegaLambda: 0, omegaRadiation: 0, omegaCurvature: -2 },
  },
  {
    name: 'Open Universe',
    description: 'Low-density open universe — expands forever, decelerating',
    params: { ...DEFAULT_COSMOLOGY, omegaMatter: 0.2, omegaLambda: 0, omegaRadiation: 0, omegaCurvature: 0.8 },
  },
  {
    name: 'Radiation-dominated',
    description: 'Early universe dominated by radiation',
    params: { ...DEFAULT_COSMOLOGY, omegaMatter: 0, omegaLambda: 0, omegaRadiation: 1, omegaCurvature: 0 },
  },
];

/**
 * Hubble parameter H(a) / H0 for a given scale factor.
 * H²(a)/H0² = Ω_r/a⁴ + Ω_m/a³ + Ω_k/a² + Ω_Λ
 */
function hubbleRatio(a: number, params: CosmologyParams): number {
  const { omegaMatter, omegaRadiation, omegaLambda, omegaCurvature } = params;
  const sum =
    omegaRadiation / (a * a * a * a) +
    omegaMatter / (a * a * a) +
    omegaCurvature / (a * a) +
    omegaLambda;
  return Math.sqrt(Math.max(0, sum));
}

/**
 * da/dt in units where H0 = 1 (so time is in units of 1/H0).
 * da/dt = a * H(a)
 */
function dadt(a: number, params: CosmologyParams): number {
  return a * hubbleRatio(a, params);
}

/**
 * Integrate the Friedmann equation to get a(t).
 *
 * @param params - cosmological parameters
 * @param tMin - start time (units of 1/H0, negative = before present)
 * @param tMax - end time
 * @param nPoints - number of output points
 * @param H0InGyr - Hubble constant converted to 1/Gyr for output
 * @returns array of (t_Gyr, a) points
 */
export function integrateFriedmann(
  params: CosmologyParams = DEFAULT_COSMOLOGY,
  tMin: number = -0.99,
  tMax: number = 2.0,
  nPoints: number = 1000,
): ScaleFactorPoint[] {
  // Integrate forward and backward from a=1 (present)
  const dt = 0.001;
  const hubbleTime = 14.4; // 1/H0 in Gyr (approximate for H0=67.4)

  // Forward integration from a=1
  const forwardPoints: ScaleFactorPoint[] = [];
  let a = 1.0;
  let t = 0;
  while (t < tMax && a > 0.001 && a < 100) {
    forwardPoints.push({ t: t * hubbleTime, a });
    const k1 = dadt(a, params);
    const k2 = dadt(a + 0.5 * dt * k1, params);
    const k3 = dadt(a + 0.5 * dt * k2, params);
    const k4 = dadt(a + dt * k3, params);
    a += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    t += dt;
    if (!isFinite(a)) break;
  }

  // Backward integration from a=1
  const backwardPoints: ScaleFactorPoint[] = [];
  a = 1.0;
  t = 0;
  while (t > tMin && a > 0.001 && a < 100) {
    backwardPoints.push({ t: t * hubbleTime, a });
    const k1 = dadt(a, params);
    const k2 = dadt(a - 0.5 * dt * k1, params);
    const k3 = dadt(a - 0.5 * dt * k2, params);
    const k4 = dadt(a - dt * k3, params);
    a -= (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    t -= dt;
    if (!isFinite(a) || a <= 0) break;
  }

  // Combine and sort
  const allPoints = [...backwardPoints.reverse(), ...forwardPoints.slice(1)];

  // Downsample to nPoints
  if (allPoints.length <= nPoints) return allPoints;
  const step = Math.floor(allPoints.length / nPoints);
  return allPoints.filter((_, i) => i % step === 0);
}

