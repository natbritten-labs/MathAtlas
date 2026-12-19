/**
 * Refractive index data, as Sellmeier dispersion formulas: n² − 1 = Σ Bᵢλ² / (λ² − Cᵢ), with λ in
 * micrometres and Cᵢ in µm².
 *
 * Retrieved 2026-12-18 from the refractiveindex.info database (M. N. Polyanskiy, "Refractiveindex.info
 * database of optical constants", Scientific Data 11, 94, 2024), which is dedicated to the public
 * domain under CC0 1.0.
 */

export interface Sellmeier {
  B: readonly number[];
  C: readonly number[];
  /** Wavelength range of validity in nanometres. */
  range: [number, number];
  source: string;
}

/**
 * Distilled water at 20.0 °C. M. Daimon and A. Masumura, "Measurement of the refractive index of
 * distilled water from the near-infrared region to the ultraviolet region", Applied Optics 46,
 * 3811–3820 (2007), doi:10.1364/AO.46.003811. Valid 182–1129 nm.
 */
export const WATER_DAIMON_20C: Sellmeier = {
  B: [5.684027565e-1, 1.726177391e-1, 2.086189578e-2, 1.130748688e-1],
  C: [5.101829712e-3, 1.821153936e-2, 2.620722293e-2, 1.069792721e1],
  range: [182, 1129],
  source: 'Daimon and Masumura, Applied Optics 46, 3811 (2007), via refractiveindex.info',
};

/** N-BK7 optical glass. SCHOTT Zemax catalogue 2017-01-20b. Valid 300–2500 nm. */
export const BK7_SCHOTT: Sellmeier = {
  B: [1.03961212, 0.231792344, 1.01046945],
  C: [0.00600069867, 0.0200179144, 103.560653],
  range: [300, 2500],
  source: 'SCHOTT optical glass catalogue (N-BK7), via refractiveindex.info',
};
