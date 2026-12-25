/**
 * The total solar eclipse of 29 May 1919 as measured on the seven 4-inch plates from Sobral, Brazil.
 *
 * Source: F. W. Dyson, A. S. Eddington and C. Davidson, "A Determination of the Deflection of Light
 * by the Sun's Gravitational Field, from Observations Made at the Total Eclipse of May 29, 1919",
 * Phil. Trans. R. Soc. A 220, 291-333 (1920), Table I (positions, page 293) and the table on page
 * 309 (observed displacements, mean of seven plates). Public domain; read from the scan at
 * https://zenodo.org/records/1432106, retrieved 2026-12-25.
 */
export interface EclipseStar {
  no: number;
  name: string;
  magnitude: number;
  /** Position on the plate, units of 50 arcminutes, x along right ascension and y along declination. */
  x: number;
  y: number;
  /** Displacement calculated in the paper for 1.75″ at the limb, arcseconds, for Sobral. */
  calc: readonly [number, number];
  /** Observed displacement, arcseconds. Only seven stars were measured. */
  seen?: readonly [number, number];
}
export const ECLIPSE_STARS: readonly EclipseStar[] = [
  { no: 1, name: 'BD +21° 641', magnitude: 7.0, x: 0.026, y: -0.2, calc: [-1.31, 0.2] },
  { no: 2, name: 'Piazzi IV 82', magnitude: 5.8, x: 1.079, y: -0.328, calc: [0.85, -0.09], seen: [0.95, -0.27] },
  { no: 3, name: 'κ² Tauri', magnitude: 5.5, x: 0.348, y: 0.36, calc: [-0.12, 0.87], seen: [-0.2, 1.0] },
  { no: 4, name: 'κ¹ Tauri', magnitude: 4.5, x: 0.334, y: 0.472, calc: [-0.1, 0.73], seen: [-0.11, 0.83] },
  { no: 5, name: 'Piazzi IV 61', magnitude: 6.0, x: -0.16, y: -1.107, calc: [-0.31, -0.43], seen: [-0.29, -0.46] },
  { no: 6, name: 'υ Tauri', magnitude: 4.5, x: 0.587, y: 1.099, calc: [0.04, 0.4], seen: [0.1, 0.57] },
  { no: 7, name: 'BD +20° 741', magnitude: 7.0, x: -0.707, y: -0.864, calc: [-0.38, -0.2] },
  { no: 8, name: 'BD +20° 740', magnitude: 7.0, x: -0.727, y: -1.04, calc: [-0.33, -0.22] },
  { no: 9, name: 'Piazzi IV 53', magnitude: 7.0, x: -0.483, y: -1.303, calc: [-0.26, -0.3] },
  { no: 10, name: '72 Tauri', magnitude: 5.5, x: 0.86, y: 1.321, calc: [0.09, 0.32], seen: [-0.08, 0.35] },
  { no: 11, name: '66 Tauri', magnitude: 5.5, x: -1.261, y: -0.16, calc: [-0.32, 0.02], seen: [-0.19, 0.16] },
  { no: 12, name: '53 Tauri', magnitude: 5.5, x: -1.311, y: -0.918, calc: [-0.28, -0.1] },
  { no: 13, name: 'BD +22° 688', magnitude: 8.0, x: 0.089, y: 1.007, calc: [-0.17, 0.4] },
];
/** Published deflections at the Sun's edge, arcseconds, with the paper's probable errors where it gives them. */
export const PUBLISHED_1919 = [
  { place: 'Sobral, 4-inch lens', value: 1.98, error: 0.12 },
  { place: 'Príncipe', value: 1.61, error: 0.3 },
  { place: 'Sobral, astrographic lens (out of focus)', value: 0.93, error: null },
] as const;
