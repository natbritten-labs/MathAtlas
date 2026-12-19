/**
 * Measured speeds of sound, in m/s, compiled in the Wikipedia article "Speed of sound" (retrieved
 * 2026-12-18, text available under CC BY-SA 4.0) from the sources named on each entry. Solids carry
 * longitudinal (compressional) waves; the values are for bulk material, not thin rods.
 */

export interface SoundSpeed {
  medium: string;
  /** m/s */
  speed: number;
  /** Conditions and source. */
  note: string;
}

export const SPEEDS_OF_SOUND: readonly SoundSpeed[] = [
  { medium: 'Dry air, 0 °C', speed: 331.45, note: 'CO₂-free air at standard pressure; Smith and Harlow (1963)' },
  { medium: 'Dry air, 20 °C', speed: 343.2, note: 'standard atmosphere' },
  { medium: 'Lake Geneva water, 8 °C', speed: 1437.8, note: 'Colladon and Sturm (1826), timing a bell struck under water' },
  { medium: 'Fresh water, 20 °C', speed: 1481, note: 'McGraw-Hill Encyclopedia of Science and Technology' },
  { medium: 'Copper', speed: 4664, note: 'longitudinal' },
  { medium: 'Fused quartz', speed: 5512, note: 'longitudinal' },
  { medium: 'Stainless steel 304', speed: 5912, note: 'longitudinal' },
  { medium: 'Aluminium 1100', speed: 6313, note: 'longitudinal' },
  { medium: 'Diamond', speed: 12000, note: 'HyperPhysics' },
];
