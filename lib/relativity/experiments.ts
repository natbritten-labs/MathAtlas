import { C, GM_EARTH, R_EARTH } from './constants';

/** Clocks, muons and falling light: the numbers behind the classic tests. */
export const EARTH_SPIN = 7.292115e-5;
/** By how much a clock on the geoid (mean sea level) runs slow compared with one far away: a defining constant, L_G. */
export const GEOID_RATE = 6.969290134e-10;
export const DAY = 86400;
export const GPS_RADIUS = 2.656176e7;

/** Clock rates in a circular orbit of radius r (metres), compared with a clock at sea level; fractions, positive is fast. */
export function orbitClock(r: number) {
  const v = Math.sqrt(GM_EARTH / r);
  const speed = -(v * v) / (2 * C * C);
  const height = GEOID_RATE - GM_EARTH / (r * C * C);
  return { v, speed, height, total: speed + height, period: (2 * Math.PI * r) / v };
}
export const perDay = (rate: number) => rate * DAY * 1e6;
/** Radius of the orbit where the two effects cancel: 3/2 of the Earth's radius, nearly. */
export const evenOrbit = () => (1.5 * GM_EARTH) / (GEOID_RATE * C * C);

/** GPS on a flat map: a receiver compares the arrival of signals from satellites whose clocks have run fast for `seconds`. Range error in metres. */
export const rangeError = (rate: number, seconds: number) => rate * seconds * C;

export interface Flight {
  /** Metres per second over the ground; positive eastwards. */
  speed: number;
  /** Metres. */
  altitude: number;
  /** Degrees. */
  latitude: number;
}
/** Nanoseconds gained by a clock flown once round the world along a circle of latitude, against one left on the ground there. */
export function roundTheWorldGain({ speed, altitude, latitude }: Flight) {
  const ring = 2 * Math.PI * (R_EARTH + altitude) * Math.cos((latitude * Math.PI) / 180);
  const time = ring / Math.abs(speed);
  const ground = EARTH_SPIN * R_EARTH * Math.cos((latitude * Math.PI) / 180);
  const air = EARTH_SPIN * (R_EARTH + altitude) * Math.cos((latitude * Math.PI) / 180) + speed;
  const height = ((GM_EARTH / R_EARTH - GM_EARTH / (R_EARTH + altitude)) / C ** 2) * time * 1e9;
  const motion = (-(air * air - ground * ground) / (2 * C ** 2)) * time * 1e9;
  return { hours: time / 3600, height, motion, total: height + motion };
}
/**
 * J. C. Hafele and R. E. Keating, "Around-the-World Atomic Clocks", Science 177, 166-170 (1972):
 * nanoseconds gained by the flown caesium clocks, predicted from the flight logs and observed.
 */
export const HAFELE_KEATING = {
  east: { height: [144, 14], motion: [-184, 18], predicted: [-40, 23], observed: [-59, 10] },
  west: { height: [179, 18], motion: [96, 10], predicted: [275, 21], observed: [273, 7] },
} as const;

/** Muons at rest live this long on average, seconds. */
export const MUON_LIFE = 2.1969811e-6;
/** Fraction of muons at speed β that survive a fall of `height` metres, with or without time dilation. */
export function muonSurvival(height: number, beta: number, dilation = true): number {
  const g = dilation ? 1 / Math.sqrt(1 - beta * beta) : 1;
  return Math.exp(-height / (g * beta * C * MUON_LIFE));
}
/** D. H. Frisch and J. H. Smith, Am. J. Phys. 31, 342 (1963): muons per hour on Mount Washington and at Cambridge, Massachusetts. */
export const FRISCH_SMITH = { top: 563, bottom: 408, height: 1907, beta: 0.9952, expectedWithout: 27, factor: 8.8, factorError: 0.8 } as const;

/** Fractional change of frequency for light falling through `height` metres near the ground. */
export const fallShift = (height: number, g = 9.80665) => (g * height) / (C * C);
/** Iron-57: half the full width of the resonance seen when one foil absorbs another's gamma rays, as a fraction of its 14.4 keV energy. */
export const IRON_HALF_WIDTH = 5.6e-13;
/** Fraction of the gamma rays absorbed when source and absorber differ by `shift` (a fraction of the frequency). */
export const absorption = (shift: number, depth = 0.3) => depth / (1 + (shift / IRON_HALF_WIDTH) ** 2);

/** Gravity Probe B: C. W. F. Everitt et al., Phys. Rev. Lett. 106, 221101 (2011), milliarcseconds per year. */
export const GRAVITY_PROBE_B = { height: 642e3, geodetic: { predicted: 6606.1, observed: 6601.8, error: 18.3 }, dragging: { predicted: 39.2, observed: 37.2, error: 7.2 } } as const;

/** Orbit of Gravity Probe B, metres from the Earth's centre, and the Earth's angular momentum, kg m²/s. */
export const GPB_RADIUS = 7.0274e6;
const EARTH_ANGULAR_MOMENTUM = 5.86e33;
/** Declination of its guide star, IM Pegasi: the drag turns the axis about the Earth's own axis. */
const GUIDE_STAR = (16.84 * Math.PI) / 180;
const MAS = Math.PI / (180 * 3600 * 1000);
/**
 * Turning of a gyroscope in a polar orbit, milliarcseconds per year. `space` is the share of curved space
 * switched on (1 is Einstein) and `spin` the Earth's rotation compared with the real one.
 */
export function gyroYear(r: number, space = 1, spin = 1): { geodetic: number; dragging: number } {
  const year = 365.25 * DAY;
  const geodetic = ((0.5 + space) * GM_EARTH ** 1.5) / (C * C * r ** 2.5);
  const dragging = (spin * 6.6743e-11 * EARTH_ANGULAR_MOMENTUM * Math.cos(GUIDE_STAR)) / (2 * C * C * r ** 3);
  return { geodetic: (geodetic * year) / MAS, dragging: (dragging * year) / MAS };
}

/** Bodies a radar signal can be sent past the Sun to: distance (AU), period (days), and nearest approach of the line of sight (solar radii). */
export const ECHOES = [
  { id: 'venus', name: 'Venus', a: 0.723, days: 224.7, nearest: 1.3 },
  { id: 'mars', name: 'Mars', a: 1.524, days: 687, nearest: 1.3 },
  { id: 'cassini', name: 'Cassini', a: 7.43, days: 7390, nearest: 1.6 },
] as const;
/** Positions (AU) of the Earth and the target `t` days after they stand on opposite sides of the Sun, and how far from the Sun the signal passes. */
export function echoGeometry(target: (typeof ECHOES)[number], t: number) {
  const e = (2 * Math.PI * t) / 365.256;
  const p = Math.PI + (2 * Math.PI * t) / target.days;
  const earth = [Math.cos(e), Math.sin(e)] as const;
  const body = [target.a * Math.cos(p), target.a * Math.sin(p)] as const;
  const dx = body[0] - earth[0];
  const dy = body[1] - earth[1];
  const flat = Math.abs(earth[0] * dy - earth[1] * dx) / Math.hypot(dx, dy) / 0.00465047;
  return { earth, body, pass: Math.hypot(flat, target.nearest) };
}
