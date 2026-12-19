/**
 * Robert Boyle's table of the condensation of air: equal divisions of trapped air in the short leg of
 * a J-shaped tube against the total pressure on it, in inches of mercury.
 *
 * Source: R. Boyle, A Defence of the Doctrine Touching the Spring and Weight of the Air (1662), columns
 * A and D, as transcribed at https://www.chemteam.info/GasLaw/Gas-Boyle-Data.html (retrieved
 * 2026-12-18). Boyle printed the pressures in sixteenths of an inch, kept here as [inches, sixteenths].
 */
const TABLE: readonly (readonly [number, number, number])[] = [
  [48, 29, 2], [46, 30, 9], [44, 31, 15], [42, 33, 8], [40, 35, 5], [38, 37, 0], [36, 39, 5],
  [34, 41, 10], [32, 44, 3], [30, 47, 1], [28, 50, 5], [26, 54, 5], [24, 58, 13], [23, 61, 5],
  [22, 64, 1], [21, 67, 1], [20, 70, 11], [19, 74, 2], [18, 77, 14], [17, 82, 12], [16, 87, 14],
  [15, 93, 1], [14, 100, 7], [13, 107, 13], [12, 117, 9],
];

/** [volume in tube divisions, pressure in inches of mercury]. */
export const BOYLE_1662: readonly (readonly [number, number])[] = TABLE.map(([v, inches, sixteenths]) => [v, inches + sixteenths / 16]);
