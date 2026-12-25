/**
 * Distances from baryon acoustic oscillations, the standard ruler in the spread of galaxies.
 *
 * Source: DESI Collaboration, "DESI DR2 Results II: Measurements of Baryon Acoustic Oscillations and
 * Cosmological Constraints", arXiv:2503.14738 (2025), Table IV; numbers and covariances from
 * https://github.com/CobayaSampler/bao_data (desi_bao_dr2/desi_gaussian_bao_ALL_GCcomb_*.txt),
 * retrieved 2026-12-25. Published measurements, quoted with citation. Each is a distance divided by
 * the ruler's length r_d: DM across the line of sight, DH = c/H along it, DV a blend of both.
 */
export interface RulerPoint {
  z: number;
  kind: 'DM' | 'DH' | 'DV';
  value: number;
  variance: number;
  /** Index of the measurement at the same redshift, and their covariance. */
  partner?: number;
  covariance?: number;
}
export const DESI_DR2: readonly RulerPoint[] = [
  { z: 0.295, kind: 'DV', value: 7.94167639, variance: 5.78998687e-3 },
  { z: 0.51, kind: 'DM', value: 13.58758434, variance: 2.83473742e-2, partner: 2, covariance: -3.26062007e-2 },
  { z: 0.51, kind: 'DH', value: 21.86294686, variance: 1.8392804e-1, partner: 1, covariance: -3.26062007e-2 },
  { z: 0.706, kind: 'DM', value: 17.35069094, variance: 3.23752442e-2, partner: 4, covariance: -2.37445646e-2 },
  { z: 0.706, kind: 'DH', value: 19.45534918, variance: 1.11469198e-1, partner: 3, covariance: -2.37445646e-2 },
  { z: 0.934, kind: 'DM', value: 21.57563956, variance: 2.61732816e-2, partner: 6, covariance: -1.12938006e-2 },
  { z: 0.934, kind: 'DH', value: 17.64149464, variance: 4.04183878e-2, partner: 5, covariance: -1.12938006e-2 },
  { z: 1.321, kind: 'DM', value: 27.60085612, variance: 1.05336516e-1, partner: 8, covariance: -2.90308418e-2 },
  { z: 1.321, kind: 'DH', value: 14.17602155, variance: 5.04233092e-2, partner: 7, covariance: -2.90308418e-2 },
  { z: 1.484, kind: 'DM', value: 30.51190063, variance: 5.83020277e-1, partner: 10, covariance: -1.95215562e-1 },
  { z: 1.484, kind: 'DH', value: 12.81699964, variance: 2.68336193e-1, partner: 9, covariance: -1.95215562e-1 },
  { z: 2.33, kind: 'DH', value: 8.631545674846294, variance: 1.02136194e-2, partner: 12, covariance: -2.31395216e-2 },
  { z: 2.33, kind: 'DM', value: 38.988973961958784, variance: 2.82685779e-1, partner: 11, covariance: -2.31395216e-2 },
];
/**
 * The angle of the spots in the cosmic microwave background as one more distance at z = 1090:
 * DM/r_d = (r_*⁄r_d)/θ_* with 100 θ_* = 1.0411, r_* = 144.43 Mpc and r_d = 147.09 Mpc (Planck
 * Collaboration 2018 VI, arXiv:1807.06209, Table 2). The error allows for the ratio of the two
 * sound horizons as well as the angle.
 */
export const CMB_ANGLE = { z: 1089.92, value: 144.43 / 147.09 / 0.010411, error: 0.05 } as const;
