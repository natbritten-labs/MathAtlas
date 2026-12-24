/**
 * Measured constants of diatomic molecules in their ground states, and the lines of carbon monoxide.
 *
 * Vibration and rotation constants: K. P. Huber and G. Herzberg, "Constants of Diatomic Molecules",
 * in NIST Chemistry WebBook, NIST Standard Reference Database Number 69 (webbook.nist.gov, DOI
 * 10.18434/T4D303), retrieved 23 December 2026. NIST claims copyright in its Standard Reference Data compilations; the few measured
 * values quoted here are facts, given with their citation.
 *
 * CO lines: H. S. P. Müller et al., Cologne Database for Molecular Spectroscopy (cdms.astro.uni-koeln.de),
 * J. Mol. Struct. 742, 215 (2005), retrieved 23 December 2026. The database asks users to cite it and
 * the original measurements. Its documentation is CC BY-SA 4.0; no licence is stated for the catalogue
 * itself. Eight line frequencies are quoted here.
 */
export interface Diatomic {
  name: string;
  formula: string;
  /** Vibration constants ωₑ and ωₑxₑ, cm⁻¹. */
  we: number;
  wexe: number;
  /** Rotation constants Bₑ and αₑ, cm⁻¹. */
  Be: number;
  ae: number;
  /** Distance between the nuclei at the bottom of the well, nm. */
  re: number;
}

export const DIATOMICS: Diatomic[] = [
  { name: 'Hydrogen', formula: 'H_2', we: 4401.213, wexe: 121.336, Be: 60.853, ae: 3.0622, re: 0.074144 },
  { name: 'Deuterium', formula: 'D_2', we: 3115.5, wexe: 61.82, Be: 30.4436, ae: 1.0786, re: 0.074152 },
  { name: 'Hydrogen chloride', formula: 'HCl', we: 2990.9463, wexe: 52.8186, Be: 10.593416, ae: 0.307181, re: 0.1274552 },
  { name: 'Deuterium chloride', formula: 'DCl', we: 2145.163, wexe: 27.1825, Be: 5.448794, ae: 0.113291, re: 0.1274581 },
  { name: 'Carbon monoxide', formula: 'CO', we: 2169.81358, wexe: 13.28831, Be: 1.93128087, ae: 0.01750441, re: 0.1128323 },
  { name: 'Nitrogen', formula: 'N_2', we: 2358.57, wexe: 14.324, Be: 1.998241, ae: 0.017318, re: 0.1097685 },
];

/** Lines of ¹²C¹⁶O, J → J − 1 for J = 1, 2, …, in GHz. */
export const CO_LINES = [115.2712018, 230.538, 345.7959899, 461.0407682, 576.2679305, 691.4730763, 806.651806, 921.7997];

/**
 * H₂⁺: first vibration step, cm⁻¹, from I. Doran, N. Hölsch, M. Beyer and F. Merkt (arXiv 2401.09194,
 * 2024), and distance between the protons at the minimum (Huber and Herzberg), nm.
 */
export const H2_PLUS = { fundamental: 2191.126614, re: 0.1052 };

/** Atomic masses in daltons, 2020 Atomic Mass Evaluation (M. Wang et al., Chinese Physics C 45, 030003, 2021). */
export const ATOM_MASS = { H: 1.007825032, D: 2.014101778, C12: 12, O16: 15.994914619, Cl35: 34.968852694 };
