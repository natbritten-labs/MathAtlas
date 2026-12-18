/**
 * Historical measurements of the speed of light, in km/s, from the table "Measurements of the
 * speed of light" in the Wikipedia article "Speed of light" (retrieved 2026-12-18, text available
 * under CC BY-SA 4.0), which cites the original papers. Rømer's own work gave a light time, not a
 * speed: the 220 000 km/s is Huygens's 1690 conversion of it. Since 1983 the speed is exact by the
 * definition of the metre.
 */

export interface LightMeasurement {
  year: number;
  who: string;
  method: string;
  /** km/s */
  value: number;
  /** One-sigma uncertainty in km/s where the source gives one. */
  uncertainty?: number;
}

export const SPEED_OF_LIGHT_HISTORY: readonly LightMeasurement[] = [
  { year: 1676, who: 'Rømer and Huygens', method: 'eclipses of Jupiter’s moon Io', value: 220000 },
  { year: 1729, who: 'James Bradley', method: 'aberration of starlight', value: 301000 },
  { year: 1849, who: 'Hippolyte Fizeau', method: 'toothed wheel', value: 315000 },
  { year: 1862, who: 'Léon Foucault', method: 'rotating mirror', value: 298000, uncertainty: 500 },
  { year: 1907, who: 'Rosa and Dorsey', method: 'ratio of electromagnetic units', value: 299710, uncertainty: 30 },
  { year: 1926, who: 'Albert Michelson', method: 'rotating mirror, Mount Wilson', value: 299796, uncertainty: 4 },
  { year: 1950, who: 'Essen and Gordon-Smith', method: 'microwave cavity resonator', value: 299792.5, uncertainty: 3 },
  { year: 1972, who: 'Evenson and colleagues', method: 'laser frequency and wavelength', value: 299792.4562, uncertainty: 0.0011 },
];

/** Exact since 1983, by the definition of the metre. */
export const SPEED_OF_LIGHT = 299792458;
