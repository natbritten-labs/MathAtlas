/**
 * Mean distance from the Sun (million kilometres) and orbital period (days) of the planets.
 *
 * Source: NASA Space Science Data Coordinated Archive, Planetary Fact Sheet (metric),
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (retrieved 2026-12-18). Public domain.
 */
export const PLANETS: readonly { name: string; distance: number; period: number }[] = [
  { name: 'Mercury', distance: 57.9, period: 88.0 },
  { name: 'Venus', distance: 108.2, period: 224.7 },
  { name: 'Earth', distance: 149.6, period: 365.2 },
  { name: 'Mars', distance: 228.0, period: 687.0 },
  { name: 'Jupiter', distance: 778.5, period: 4331 },
  { name: 'Saturn', distance: 1432.0, period: 10747 },
  { name: 'Uranus', distance: 2867.0, period: 30589 },
  { name: 'Neptune', distance: 4515.0, period: 59800 },
];
