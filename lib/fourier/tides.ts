/**
 * Harmonic tide prediction, as Kelvin's tide-predicting machines did it with pulleys:
 *
 *   h(t) = Σ f_i H_i cos(V_i(t) + u_i(t) − G_i)
 *
 * Each constituent i is a cosine whose speed is a whole-number combination of six astronomical
 * rates: the mean solar time angle T, the Moon's mean longitude s, the Sun's h, the lunar perigee p, the lunar node N and the solar perigee p₁.
 * H and G (amplitude and phase lag) are fitted to years of measurements at one place and
 * published by NOAA; V is the constituent's astronomical argument now; f and u are the nodal
 * corrections for the 18.6-year cycle of the Moon's orbit.
 *
 * Conventions follow Schureman, "Manual of Harmonic Analysis and Prediction of Tides" (US Coast
 * and Geodetic Survey Special Publication 98, 1940), which NOAA uses: T is the hour angle of the
 * mean Sun at Greenwich plus 180°, so that S2 = 2T. The mean longitudes are the standard linear
 * formulas in Julian centuries from J2000 (as in Meeus, "Astronomical Algorithms"). The nodal
 * factors are short cosine and sine series in N of the kind tabulated in Pugh, "Tides, Surges and
 * Mean Sea-Level" (1987), for the main lunar constituents and their overtides; the rest use
 * f = 1, u = 0. The library's tests
 * check every constituent's speed against NOAA's and the sum against NOAA's own predictions.
 */

import type { TideConstituent } from './tide-data';

/** Doodson-style multipliers of (T, s, h, p, N, p₁) and a constant phase in degrees. */
type Argument = [number, number, number, number, number, number, number];

export const ARGUMENTS: Record<string, Argument> = {
  M2: [2, -2, 2, 0, 0, 0, 0],
  S2: [2, 0, 0, 0, 0, 0, 0],
  N2: [2, -3, 2, 1, 0, 0, 0],
  K2: [2, 0, 2, 0, 0, 0, 0],
  K1: [1, 0, 1, 0, 0, 0, -90],
  O1: [1, -2, 1, 0, 0, 0, 90],
  P1: [1, 0, -1, 0, 0, 0, 90],
  Q1: [1, -3, 1, 1, 0, 0, 90],
  M4: [4, -4, 4, 0, 0, 0, 0],
  MS4: [4, -2, 2, 0, 0, 0, 0],
  MN4: [4, -5, 4, 1, 0, 0, 0],
  M6: [6, -6, 6, 0, 0, 0, 0],
  M8: [8, -8, 8, 0, 0, 0, 0],
  MK3: [3, -2, 3, 0, 0, 0, -90],
  '2MK3': [3, -4, 3, 0, 0, 0, 90],
  M3: [3, -3, 3, 0, 0, 0, 0],
  NU2: [2, -3, 4, -1, 0, 0, 0],
  MU2: [2, -4, 4, 0, 0, 0, 0],
  '2N2': [2, -4, 2, 2, 0, 0, 0],
  L2: [2, -1, 2, -1, 0, 0, 180],
  LAM2: [2, -1, 0, 1, 0, 0, 180],
  T2: [2, 0, -1, 0, 0, 1, 0],
  R2: [2, 0, 1, 0, 0, -1, 180],
  '2SM2': [2, 2, -2, 0, 0, 0, 0],
  J1: [1, 1, 1, -1, 0, 0, -90],
  OO1: [1, 2, 1, 0, 0, 0, -90],
  RHO: [1, -3, 3, -1, 0, 0, 90],
  '2Q1': [1, -4, 1, 2, 0, 0, 90],
  S1: [1, 0, 0, 0, 0, 0, 180],
  SA: [0, 0, 1, 0, 0, 0, 0],
  SSA: [0, 0, 2, 0, 0, 0, 0],
  MF: [0, 2, 0, 0, 0, 0, 0],
};

/** Rates of T, s, h, p, N, p₁ in degrees per hour. */
export const RATES = [15, 0.54901653, 0.04106864, 0.00464183, -0.00220641, 0.00000196];

const DEG = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);

/** The six astronomical angles in degrees at a time given in milliseconds since 1970 (UTC). */
export function astronomicalAngles(ms: number): number[] {
  const T = (ms - J2000) / (864e5 * 36525);
  const hours = (((ms / 36e5) % 24) + 24) % 24;
  return [
    180 + 15 * hours,
    218.3164477 + 481267.88123421 * T,
    280.46646 + 36000.76983 * T,
    83.3532465 + 4069.0137287 * T,
    125.04452 - 1934.136261 * T,
    282.93768193 + 1.71945766 * T,
  ];
}

/** The speed in degrees per hour implied by a constituent's multipliers. */
export function argumentSpeed(name: string): number {
  const a = ARGUMENTS[name];
  if (!a) return NaN;
  return a.slice(0, 6).reduce((s, k, i) => s + k * RATES[i], 0);
}

interface Nodal {
  f: number;
  u: number;
}

/** Nodal factor f and phase correction u (degrees) for a constituent, given the node N in degrees. */
export function nodal(name: string, N: number): Nodal {
  const n = N * DEG;
  const c = Math.cos;
  const s = Math.sin;
  const M2: Nodal = { f: 1.0004 - 0.0373 * c(n) + 0.0002 * c(2 * n), u: -2.14 * s(n) };
  const K1: Nodal = { f: 1.006 + 0.115 * c(n) - 0.0088 * c(2 * n) + 0.0006 * c(3 * n), u: -8.86 * s(n) + 0.68 * s(2 * n) - 0.07 * s(3 * n) };
  const O1: Nodal = { f: 1.0089 + 0.1871 * c(n) - 0.0147 * c(2 * n) + 0.0014 * c(3 * n), u: 10.8 * s(n) - 1.34 * s(2 * n) + 0.19 * s(3 * n) };
  const K2: Nodal = { f: 1.0241 + 0.2863 * c(n) + 0.0083 * c(2 * n) - 0.0015 * c(3 * n), u: -17.74 * s(n) + 0.68 * s(2 * n) - 0.04 * s(3 * n) };
  const MF: Nodal = { f: 1.043 + 0.414 * c(n), u: -23.7 * s(n) + 2.7 * s(2 * n) - 0.4 * s(3 * n) };
  const pow = (a: Nodal, k: number): Nodal => ({ f: a.f ** k, u: a.u * k });
  const mul = (a: Nodal, b: Nodal): Nodal => ({ f: a.f * b.f, u: a.u + b.u });
  switch (name) {
    case 'M2':
    case 'N2':
    case '2N2':
    case 'NU2':
    case 'MU2':
    case 'LAM2':
    case 'MS4':
      return M2;
    case '2SM2':
      return { f: M2.f, u: -M2.u };
    case 'K1':
      return K1;
    case 'O1':
    case 'Q1':
    case 'RHO':
    case '2Q1':
      return O1;
    case 'K2':
      return K2;
    case 'MF':
      return MF;
    case 'M4':
    case 'MN4':
      return pow(M2, 2);
    case 'M6':
      return pow(M2, 3);
    case 'M8':
      return pow(M2, 4);
    case 'M3':
      return pow(M2, 1.5);
    case 'MK3':
      return mul(M2, K1);
    case '2MK3':
      return mul(pow(M2, 2), { f: K1.f, u: -K1.u });
    default:
      return { f: 1, u: 0 };
  }
}

/** One constituent's contribution at time ms (metres). Unknown constituents contribute 0. */
export function constituentHeight(c: TideConstituent, ms: number, angles = astronomicalAngles(ms)): number {
  const a = ARGUMENTS[c.name];
  if (!a) return 0;
  let V = a[6];
  for (let i = 0; i < 6; i++) V += a[i] * angles[i];
  const { f, u } = nodal(c.name, angles[4]);
  return f * c.amplitude * Math.cos((V + u - c.phase) * DEG);
}

/** The phase angle (degrees, 0–360) of a constituent's crank at time ms, for drawing the machine. */
export function constituentAngle(c: TideConstituent, ms: number, angles = astronomicalAngles(ms)): number {
  const a = ARGUMENTS[c.name];
  if (!a) return 0;
  let V = a[6];
  for (let i = 0; i < 6; i++) V += a[i] * angles[i];
  const { u } = nodal(c.name, angles[4]);
  return (((V + u - c.phase) % 360) + 360) % 360;
}

/** The predicted tide (metres above mean sea level) from the given constituents. */
export function predictTide(constituents: readonly TideConstituent[], ms: number): number {
  const angles = astronomicalAngles(ms);
  let h = 0;
  for (const c of constituents) h += constituentHeight(c, ms, angles);
  return h;
}

/** Root-mean-square difference between two series. */
export function rms(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let s = 0;
  for (let i = 0; i < n; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s / n);
}

/** Period in hours of a constituent of the given speed (degrees per hour). */
export const periodHours = (speed: number) => (speed > 0 ? 360 / speed : Infinity);
