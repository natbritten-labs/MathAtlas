/**
 * Orbits for testing Kepler's third law, a³/P² = M (au, years, solar masses).
 *
 * Planets: semi-major axes and sidereal periods from NASA's Planetary Fact Sheet
 * (nssdc.gsfc.nasa.gov/planetary/factsheet), retrieved 2026-12-20; US government work, public domain.
 *
 * Gaia BH1: a Sun-like star of about 0.93 M☉ orbiting a 9.62 ± 0.18 M☉ black hole every 185.6 days,
 * with e = 0.45 (K. El-Badry et al., MNRAS 518, 1057, 2023); the inclination of about 127° and the
 * semi-major axis of 1.40 au are from the Gaia DR3 astrometric orbit as summarised there.
 *
 * S2: Gillessen et al. 2017, as in ./s2.
 */

export interface OrbitPoint {
  name: string;
  /** Semi-major axis, au. */
  a: number;
  /** Period, years. */
  P: number;
  /** What it orbits. */
  around: string;
}

export const PLANETS: readonly OrbitPoint[] = [
  { name: 'Mercury', a: 0.387, P: 0.2408, around: 'the Sun' },
  { name: 'Venus', a: 0.723, P: 0.6152, around: 'the Sun' },
  { name: 'Earth', a: 1.0, P: 1.0, around: 'the Sun' },
  { name: 'Mars', a: 1.524, P: 1.881, around: 'the Sun' },
  { name: 'Jupiter', a: 5.203, P: 11.86, around: 'the Sun' },
  { name: 'Saturn', a: 9.537, P: 29.45, around: 'the Sun' },
  { name: 'Uranus', a: 19.19, P: 84.02, around: 'the Sun' },
  { name: 'Neptune', a: 30.07, P: 164.8, around: 'the Sun' },
];

export const GAIA_BH1 = { starMass: 0.93, holeMass: 9.62, Pdays: 185.6, e: 0.45, iDeg: 126.6, aAu: 1.4, distancePc: 478 } as const;
