/**
 * Physical constants and unit helpers for the relativity module.
 *
 * Most simulations use geometrized units where G = c = 1,
 * with lengths measured in units of M (the central mass).
 * These constants are provided for real-world calculations
 * (GPS, Shapiro delay, etc.) and unit conversions.
 */

/** Speed of light in vacuum (m/s) */
const C = 299_792_458;

/** Gravitational constant (m³ kg⁻¹ s⁻²) */
const G = 6.674_30e-11;

/** Earth mass (kg) */
const M_EARTH = 5.972e24;

/** Earth radius (m) */
export const R_EARTH = 6.371e6;

/** Schwarzschild radius of Earth (m) */
export const RS_EARTH = (2 * G * M_EARTH) / (C * C); // ~8.87 mm

/**
 * Lorentz factor gamma for a given velocity (in units of c).
 * @param beta - v/c, must be in [0, 1)
 */
export function gamma(beta: number): number {
  if (beta >= 1) return Infinity;
  if (beta <= 0) return 1;
  return 1 / Math.sqrt(1 - beta * beta);
}

/**
 * Convert proper distance to coordinate time at a given Schwarzschild radius.
 * Time dilation factor: dtau/dt = sqrt(1 - r_s/r)
 */
export function gravitationalTimeDilation(r: number, rs: number): number {
  if (r <= rs) return 0;
  return Math.sqrt(1 - rs / r);
}
