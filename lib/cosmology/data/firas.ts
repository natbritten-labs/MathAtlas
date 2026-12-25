/**
 * The spectrum of the cosmic microwave background measured by COBE's FIRAS instrument.
 *
 * Source: D. J. Fixsen et al., ApJ 473, 576 (1996), Table 4, as file firas_monopole_spec_v1.txt at
 * NASA's LAMBDA archive (https://lambda.gsfc.nasa.gov, retrieved 2026-12-25). Work of the US
 * government. Rows: waves per centimetre, brightness in MJy/sr, one standard error in kJy/sr.
 * In this file the brightness is that of a 2.725 K black body plus the measured difference from it.
 */
export const FIRAS: readonly (readonly [number, number, number])[] = [
  [2.27, 200.723, 14], [2.72, 249.508, 19], [3.18, 293.024, 25], [3.63, 327.77, 23], [4.08, 354.081, 22], [4.54, 372.079, 21],
  [4.99, 381.493, 18], [5.45, 383.478, 18], [5.9, 378.901, 16], [6.35, 368.833, 14], [6.81, 354.063, 13], [7.26, 336.278, 12],
  [7.71, 316.076, 11], [8.17, 293.924, 10], [8.62, 271.432, 11], [9.08, 248.239, 12], [9.53, 225.94, 14], [9.98, 204.327, 16],
  [10.44, 183.262, 18], [10.89, 163.83, 22], [11.34, 145.75, 22], [11.8, 128.835, 23], [12.25, 113.568, 23], [12.71, 99.451, 23],
  [13.16, 87.036, 22], [13.61, 75.876, 21], [14.07, 65.766, 20], [14.52, 57.008, 19], [14.97, 49.223, 19], [15.43, 42.267, 19],
  [15.88, 36.352, 21], [16.34, 31.062, 23], [16.79, 26.58, 26], [17.24, 22.644, 28], [17.7, 19.255, 30], [18.15, 16.391, 32],
  [18.61, 13.811, 33], [19.06, 11.716, 35], [19.51, 9.921, 41], [19.97, 8.364, 55], [20.42, 7.087, 88], [20.87, 5.801, 155],
  [21.33, 4.523, 282],
];
