/**
 * Measured masses and radii of compact stars, for comparison with the models in ../collapse.
 *
 * White dwarfs: H. E. Bond et al., "The Sirius System and its Astrophysical Puzzles", ApJ 840, 70
 * (2017), arXiv:1703.10625: Sirius B 1.018 ± 0.011 M☉, 0.008098 ± 0.000046 R☉. 40 Eridani B:
 * mass 0.573 ± 0.018 M☉ (B. D. Mason et al. 2017) and radius 0.01308 ± 0.00020 R☉ (H. E. Bond,
 * P. Bergeron and A. Bédard, "Astrophysical Implications of a New Dynamical Mass for the Nearby White
 * Dwarf 40 Eridani B", 2017, arXiv:1709.00478). Retrieved 2026-12-20. Measurements are facts and not under copyright.
 *
 * Neutron star: PSR J0740+6620, 2.08 ± 0.07 M☉ from Shapiro delay (E. Fonseca et al., ApJL 915,
 * L12, 2021), the heaviest neutron star with a precisely measured mass.
 */

const R_SUN_KM = 695_700;

export interface CompactStar {
  name: string;
  mass: number;
  massError: number;
  radiusKm: number;
  radiusErrorKm: number;
}

export const WHITE_DWARFS: readonly CompactStar[] = [
  { name: 'Sirius B', mass: 1.018, massError: 0.011, radiusKm: 0.008098 * R_SUN_KM, radiusErrorKm: 0.000046 * R_SUN_KM },
  { name: '40 Eridani B', mass: 0.573, massError: 0.018, radiusKm: 0.01308 * R_SUN_KM, radiusErrorKm: 0.0002 * R_SUN_KM },
];

export const HEAVIEST_NEUTRON_STAR = { name: 'PSR J0740+6620', mass: 2.08, massError: 0.07 };
