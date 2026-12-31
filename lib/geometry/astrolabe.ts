/**
 * The mathematics of the astrolabe: the sky drawn on a plane by straight lines from its south pole.
 *
 * A direction in the sky is a unit vector with z to the north celestial pole and x to right ascension 0.
 * The plane is the one of the equator, and its circle has radius 1. Angles are in degrees.
 */
import { dot3, v3, type V3 } from './sphere';

export const RAD = Math.PI / 180;
/** Tilt of the ecliptic, the yearly path of the Sun, at J2000 */
export const OBLIQUITY = 23.4393;

export interface Star { name: string; ra: number; dec: number; mag: number; bv: number }

/** Name, right ascension and declination in degrees (J2000), brightness and colour (B−V), from the Yale Bright Star Catalogue, 5th edition */
const TABLE: [string, number, number, number, number][] = [
  ['Sirius', 101.29, -16.72, -1.46, 0],
  ['Canopus', 95.99, -52.70, -0.72, 0.15],
  ['Arcturus', 213.92, 19.18, -0.04, 1.23],
  ['Vega', 279.23, 38.78, 0.03, 0],
  ['Capella', 79.17, 46.00, 0.08, 0.8],
  ['Rigel', 78.63, -8.20, 0.12, -0.03],
  ['Procyon', 114.83, 5.23, 0.38, 0.42],
  ['Betelgeuse', 88.79, 7.41, 0.5, 1.85],
  ['Altair', 297.70, 8.87, 0.77, 0.22],
  ['Aldebaran', 68.98, 16.51, 0.85, 1.54],
  ['Antares', 247.35, -26.43, 0.96, 1.83],
  ['Spica', 201.30, -11.16, 0.98, -0.23],
  ['Pollux', 116.33, 28.03, 1.14, 1],
  ['Fomalhaut', 344.41, -29.62, 1.16, 0.09],
  ['Deneb', 310.36, 45.28, 1.25, 0.09],
  ['Regulus', 152.09, 11.97, 1.35, -0.11],
  ['Adhara', 104.66, -28.97, 1.5, -0.21],
  ['Castor', 113.65, 31.89, 1.98, 0.03],
  ['Shaula', 263.40, -37.10, 1.63, -0.22],
  ['Bellatrix', 81.28, 6.35, 1.64, -0.22],
  ['Elnath', 81.57, 28.61, 1.65, -0.13],
  ['Alnilam', 84.05, -1.20, 1.7, -0.19],
  ['Alnitak', 85.19, -1.94, 2.05, -0.21],
  ['Alioth', 193.51, 55.96, 1.77, -0.02],
  ['Dubhe', 165.93, 61.75, 1.79, 1.07],
  ['Mirfak', 51.08, 49.86, 1.79, 0.48],
  ['Wezen', 107.10, -26.39, 1.84, 0.68],
  ['Alkaid', 206.88, 49.31, 1.86, -0.19],
  ['Menkalinan', 89.88, 44.95, 1.9, 0.03],
  ['Alhena', 99.43, 16.40, 1.93, 0],
  ['Mirzam', 95.67, -17.96, 1.98, -0.23],
  ['Alphard', 141.90, -8.66, 1.98, 1.44],
  ['Hamal', 31.79, 23.46, 2, 1.15],
  ['Polaris', 37.95, 89.26, 2.02, 0.6],
  ['Nunki', 283.82, -26.30, 2.02, -0.22],
  ['Diphda', 10.90, -17.99, 2.04, 1.02],
  ['Alpheratz', 2.10, 29.09, 2.06, -0.11],
  ['Mirach', 17.43, 35.62, 2.06, 1.58],
  ['Saiph', 86.94, -9.67, 2.06, -0.17],
  ['Rasalhague', 263.73, 12.56, 2.08, 0.15],
  ['Kochab', 222.68, 74.16, 2.08, 1.47],
  ['Algol', 47.04, 40.96, 2.12, -0.05],
  ['Denebola', 177.26, 14.57, 2.14, 0.09],
  ['Mintaka', 83.00, -0.30, 2.23, -0.22],
  ['Sadr', 305.56, 40.26, 2.2, 0.68],
  ['Schedar', 10.13, 56.54, 2.23, 1.17],
  ['Alphecca', 233.67, 26.71, 2.23, -0.02],
  ['Eltanin', 269.15, 51.49, 2.23, 1.52],
  ['Almach', 30.97, 42.33, 2.26, 1.37],
  ['Caph', 2.29, 59.15, 2.27, 0.34],
  ['Mizar', 200.98, 54.93, 2.27, 0.02],
  ['Dschubba', 240.08, -22.62, 2.32, -0.12],
  ['Merak', 165.46, 56.38, 2.37, -0.02],
  ['Enif', 326.05, 9.88, 2.39, 1.53],
  ['Scheat', 345.94, 28.08, 2.42, 1.67],
  ['Sabik', 257.59, -15.72, 2.43, 0.06],
  ['Phecda', 178.46, 53.69, 2.44, 0],
  ['Alderamin', 319.65, 62.59, 2.44, 0.22],
  ['Markab', 346.19, 15.21, 2.49, -0.04],
  ['Menkar', 45.57, 4.09, 2.53, 1.64],
  ['Arneb', 83.18, -17.82, 2.58, 0.21],
  ['Gienah', 183.95, -17.54, 2.59, -0.11],
  ['Zubeneschamali', 229.25, -9.38, 2.61, -0.11],
  ['Unukalhai', 236.07, 6.43, 2.65, 1.17],
  ['Tarazed', 296.56, 10.61, 2.72, 1.52],
  ['Vindemiatrix', 195.54, 10.96, 2.83, 0.94],
  ['Alcyone', 56.87, 24.11, 2.87, -0.09],
  ['Sadalsuud', 322.89, -5.57, 2.91, 0.83],
  ['Algorab', 187.47, -16.52, 2.95, -0.05],
  ['Albireo', 292.68, 27.96, 3.08, 1.13],
];
export const STARS: Star[] = TABLE.map(([name, ra, dec, mag, bv]) => ({ name, ra, dec, mag, bv }));

export const direction = (ra: number, dec: number): V3 =>
  v3(Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD));

/** Where the line from the south pole to this direction crosses the plane of the equator */
export const project = (v: V3): [number, number] => [v.x / (1 + v.z), v.y / (1 + v.z)];

/** How far from the centre of the brass a declination lies */
export const reach = (dec: number): number => Math.tan(((90 - dec) * RAD) / 2);

/** The outer edge of the drawing: the Tropic of Capricorn */
export const EDGE = reach(-OBLIQUITY);

/** The image of the circle of directions v with v · pole = level, unless that circle passes through the south pole and becomes a line */
export function circleImage(pole: V3, level: number): { x: number; y: number; radius: number } | null {
  const s = level + pole.z;
  if (Math.abs(s) < 1e-9) return null;
  return { x: pole.x / s, y: pole.y / s, radius: Math.sqrt(1 - level * level) / Math.abs(s) };
}

export const ECLIPTIC_POLE = v3(0, -Math.sin(OBLIQUITY * RAD), Math.cos(OBLIQUITY * RAD));
/** The Sun's direction when it is this far along its yearly path */
export const onEcliptic = (longitude: number): V3 =>
  v3(Math.cos(longitude * RAD), Math.sin(longitude * RAD) * Math.cos(OBLIQUITY * RAD), Math.sin(longitude * RAD) * Math.sin(OBLIQUITY * RAD));

/** The point overhead at a latitude when the sky has turned by `turn`, the right ascension then due south */
export const zenith = (latitude: number, turn: number): V3 => direction(turn, latitude);

/** Height of a direction above the horizon */
export const height = (v: V3, latitude: number, turn: number): number =>
  Math.asin(Math.max(-1, Math.min(1, dot3(v, zenith(latitude, turn))))) / RAD;

/** How far a star turns between rising and standing due south, or null if it never rises or never sets here */
export function halfDay(dec: number, latitude: number): number | null {
  const c = -Math.tan(dec * RAD) * Math.tan(latitude * RAD);
  return Math.abs(c) >= 1 ? null : Math.acos(c) / RAD;
}

/** The Sun's right ascension at midnight before each day of 2027, by the short formula of the Astronomical Almanac */
const SUN = Array.from({ length: 365 }, (_, day) => {
  const n = 9861.5 + day; // days since J2000
  const g = (357.529 + 0.98560028 * n) * RAD;
  const s = onEcliptic(280.459 + 0.98564736 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  return (Math.atan2(s.y, s.x) / RAD + 360) % 360;
});

/** Day of the year, from 0, when the sky at midnight by the Sun has this turn: the Sun is then opposite the meridian */
export function midnightDay(turn: number): number {
  let best = 0;
  let near = 360;
  SUN.forEach((ra, day) => {
    const d = Math.abs((((turn - 180 - ra) % 360) + 540) % 360 - 180);
    if (d < near) { near = d; best = day; }
  });
  return best;
}
