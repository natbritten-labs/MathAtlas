/**
 * Physical constants and Planck units used throughout the Loop Quantum Gravity module.
 *
 * SI values are CODATA 2018. Everything the demos actually compute is done in
 * Planck units; the SI numbers exist so pages can quote how absurdly small the
 * scale is without hard-coding magic numbers in JSX.
 */

/** Speed of light, m/s (exact by definition). */
export const C_LIGHT = 299792458;

/** Newton's constant, m^3 kg^-1 s^-2. */
export const G_NEWTON = 6.6743e-11;

/** Reduced Planck constant, J s. */
export const H_BAR = 1.054571817e-34;

/** Planck length, metres. */
export const PLANCK_LENGTH = 1.616255e-35;

/** Planck area, square metres. */
export const PLANCK_AREA = PLANCK_LENGTH * PLANCK_LENGTH;

/** Planck volume, cubic metres. */
export const PLANCK_VOLUME = PLANCK_LENGTH ** 3;

/** Planck time, seconds. */
export const PLANCK_TIME = 5.391247e-44;

/** Planck energy, GeV. */
export const PLANCK_ENERGY_GEV = 1.220890e19;

/**
 * The Barbero-Immirzi parameter.
 *
 * It is a free real parameter of the classical Ashtekar-Barbero formulation
 * that drops out of the classical equations of motion but rescales every
 * quantum geometric spectrum. Its value is fixed by demanding that the
 * horizon-state count reproduce the Bekenstein-Hawking entropy.
 */
export const BARBERO_IMMIRZI = 0.2375;

/**
 * The Barbero-Immirzi value obtained from the simplified horizon count in
 * which every puncture carries the smallest spin, j = 1/2: gamma = ln2/(pi*sqrt3).
 * The full count over all admissible spin configurations shifts it to roughly
 * {@link BARBERO_IMMIRZI}.
 */
export const GAMMA_SPIN_HALF_COUNT = Math.LN2 / (Math.PI * Math.sqrt(3));

/** 8*pi*gamma, the coefficient that appears in front of every area eigenvalue. */
export function areaCoefficient(gamma: number = BARBERO_IMMIRZI): number {
  return 8 * Math.PI * gamma;
}

/**
 * Critical density of loop quantum cosmology, in Planck densities.
 *
 * rho_c = sqrt(3) / (32 * pi^2 * gamma^3) in Planck units. At the standard
 * gamma this is about 0.41 rho_Planck, roughly 2.1e96 kg/m^3 -- a good fraction
 * of a Planck mass in a Planck volume.
 */
export function criticalDensity(gamma: number = BARBERO_IMMIRZI): number {
  return Math.sqrt(3) / (32 * Math.PI * Math.PI * gamma ** 3);
}

/** Planck density in kg/m^3, for quoting rho_c in familiar units. */
export const PLANCK_DENSITY = 5.155e96;
