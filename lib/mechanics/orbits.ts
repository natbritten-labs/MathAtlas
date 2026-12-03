/**
 * Gravity and orbits: the two-body problem in a plane, Kepler's laws, Hohmann
 * transfers and gravity assists.
 *
 * The functions are unit-agnostic: a gravitational parameter μ = GM is passed
 * in, and lengths and times come out in whatever units it carries. The lesson
 * uses kilometres and seconds near the Earth and past a planet, and
 * astronomical units and years round the Sun (μ = 4π² AU³/yr²). Energies and
 * angular momenta are per unit mass of the orbiting body. Anticlockwise is
 * positive. Every number the "Gravity and Orbits" demos display comes from a
 * function in this file.
 */
import { type Acceleration, type Derivative, G_EARTH, G_NEWTON, integrateAdaptive, verletStep } from './integrators';
import { findRoot } from './numerics';
import { type Vec2, add2, length2, rotate2, scale2, sub2, unit2, vec2 } from './vec';

const TWO_PI = 2 * Math.PI;

// ---------------------------------------------------------------------------
// Constants and solar-system data
// ---------------------------------------------------------------------------

/** GM of the Earth, km³/s². */
export const GM_EARTH = 398600.4418;
/** Mean radius of the Earth, km. */
export const EARTH_RADIUS_KM = 6371;
/** Mean distance of the Moon, km, and its period against the stars, days. */
export const MOON_DISTANCE_KM = 384400;
const MOON_PERIOD_DAYS = 27.3217;
/** Time for one turn of the Earth against the stars, s. */
export const SIDEREAL_DAY_S = 86164.0905;
/** The astronomical unit, km (exact by definition). */
export const AU_KM = 149597870.7;
/** The sidereal year used throughout, days. */
export const YEAR_DAYS = 365.256;
/** GM of the Sun in AU³/yr²: a circle of 1 AU takes one year. */
export const GM_SUN = 4 * Math.PI * Math.PI;
/** Multiply a speed in AU/yr by this to get km/s. */
export const AU_PER_YEAR_IN_KM_S = AU_KM / (YEAR_DAYS * 86400);
/** Multiply a specific energy in AU²/yr² by this to get MJ/kg (1 km²/s² = 1 MJ/kg). */
export const AU2_PER_YEAR2_IN_MJ = AU_PER_YEAR_IN_KM_S ** 2;

export interface PlanetData {
  name: string;
  /** Semi-major axis, AU. */
  a: number;
  /** Period against the stars, years of 365.256 days. */
  period: number;
  eccentricity: number;
  /** Mass, kg. */
  mass: number;
  /** GM, km³/s². */
  gm: number;
  /** Equatorial radius, km. */
  radius: number;
  /** Mean longitude at noon on 1 January 2000, longitude of perihelion, degrees. */
  longitude: number;
  perihelion: number;
  /** Mean motion in longitude, degrees per Julian century. */
  rate: number;
}

const planet = (
  name: string,
  a: number,
  periodDays: number,
  eccentricity: number,
  mass24: number,
  gm: number,
  radius: number,
  longitude: number,
  perihelion: number,
  rate: number,
): PlanetData => ({
  name,
  a,
  period: periodDays / YEAR_DAYS,
  eccentricity,
  mass: mass24 * 1e24,
  gm,
  radius,
  longitude,
  perihelion,
  rate,
});

/**
 * Semi-major axes and eccentricities (J2000 mean elements), periods, masses,
 * GM and equatorial radii: NASA planetary fact sheets,
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (read November 2026).
 * Longitudes and their rates: JPL "Approximate Positions of the Planets",
 * https://ssd.jpl.nasa.gov/planets/approx_pos.html, Table 1.
 */
export const PLANETS: PlanetData[] = [
  planet('Mercury', 0.38709893, 87.969, 0.20563069, 0.3301, 22032, 2440.5, 252.2503235, 77.45779628, 149472.67411175),
  planet('Venus', 0.72333199, 224.701, 0.00677323, 4.8673, 324860, 6051.8, 181.9790995, 131.60246718, 58517.81538729),
  planet('Earth', 1.00000011, 365.256, 0.01671022, 5.9722, GM_EARTH, 6378.137, 100.46457166, 102.93768193, 35999.37244981),
  planet('Mars', 1.52366231, 686.98, 0.09341233, 0.64169, 42828, 3396.2, -4.55343205, -23.94362959, 19140.30268499),
  planet('Jupiter', 5.20336301, 4332.589, 0.04839266, 1898.13, 126687000, 71492, 34.39644051, 14.72847983, 3034.74612775),
  planet('Saturn', 9.53707032, 10755.699, 0.0541506, 568.32, 37931000, 60268, 49.95424423, 92.59887831, 1222.49362201),
  planet('Uranus', 19.19126393, 30685.4, 0.04716771, 86.811, 5794000, 25559, 313.23810451, 170.9542763, 428.48202785),
  planet('Neptune', 30.06896348, 60189.018, 0.00858587, 102.409, 6835100, 24764, -55.12002969, 44.96476227, 218.45945325),
];

export function planetByName(name: string): PlanetData {
  const found = PLANETS.find((p) => p.name === name);
  if (!found) throw new Error(`Unknown planet ${name}`);
  return found;
}

/**
 * Halley's comet. a and e: JPL Small-Body Database, 1P/Halley (orbit at epoch
 * 1968). The period is the time between its perihelion passages of 20 April
 * 1910 and 9 February 1986, so it is independent of a.
 */
export const HALLEY = { name: 'Halley’s comet', a: 17.92864, eccentricity: 0.967936, period: 75.81 };

export interface Weighing {
  body: string;
  satellite: string;
  /** Orbit of the satellite: semi-major axis in km and period in days. */
  aKm: number;
  periodDays: number;
  /** Accepted mass of the central body, kg (NASA fact sheets). */
  accepted: number;
}

export const WEIGHINGS: Weighing[] = [
  { body: 'the Sun', satellite: 'the Earth', aKm: AU_KM, periodDays: YEAR_DAYS, accepted: 1.9884e30 },
  { body: 'the Earth', satellite: 'the Moon', aKm: MOON_DISTANCE_KM, periodDays: MOON_PERIOD_DAYS, accepted: 5.9722e24 },
  { body: 'Jupiter', satellite: 'Io', aKm: 421700, periodDays: 1.769138, accepted: 1.89813e27 },
];

/** Mass of the Moon, kg. */
export const MOON_MASS = 7.346e22;

/** The mass a satellite's orbit reveals: M = 4π²a³/GT², with a in metres and T in seconds. */
export function massFromOrbit(aMetres: number, periodSeconds: number): number {
  return (TWO_PI * TWO_PI * aMetres ** 3) / (G_NEWTON * periodSeconds ** 2);
}

/** T²/a³; equal to 1 in years and AU for anything light going round the Sun. */
export function keplerRatio(a: number, period: number): number {
  return (period * period) / (a * a * a);
}

/**
 * Newton's Moon test, in m/s²: the acceleration of the Moon towards the Earth
 * from its distance and period (v²/r), beside g divided by the square of the
 * distance in Earth radii, and g/60².
 */
export function moonTest(): { measured: number; predicted: number; over3600: number; ratio: number } {
  const r = MOON_DISTANCE_KM * 1000;
  const speed = (TWO_PI * r) / (MOON_PERIOD_DAYS * 86400);
  const ratio = MOON_DISTANCE_KM / EARTH_RADIUS_KM;
  return { measured: (speed * speed) / r, predicted: G_EARTH / (ratio * ratio), over3600: G_EARTH / 3600, ratio };
}

/** Radius of the circular orbit with a given period: (μT²/4π²)^{1/3}. */
export function radiusForPeriod(mu: number, period: number): number {
  return Math.cbrt((mu * period * period) / (TWO_PI * TWO_PI));
}

// ---------------------------------------------------------------------------
// Central forces
// ---------------------------------------------------------------------------

export interface CentralForce {
  /** Acceleration towards the centre at distance r. */
  pull(r: number): number;
  /** Potential energy per unit mass: zero at infinity, or at the centre for a spring. */
  potential(r: number): number;
}

/**
 * A pull falling off as 1/rⁿ (n > 1). It is μ/r₀² at distance r₀ whatever n
 * is, so changing n keeps the same pull at r₀; n = 2 is gravity.
 */
export function powerForce(mu: number, n = 2, r0 = 1): CentralForce {
  if (n === 2) return { pull: (r) => mu / (r * r), potential: (r) => -mu / r };
  const g0 = mu / (r0 * r0);
  return {
    pull: (r) => g0 * (r0 / r) ** n,
    potential: (r) => (-g0 * r0 * (r0 / r) ** (n - 1)) / (n - 1),
  };
}

/** A spring to the centre, pulling with kr. */
export function springForce(k: number): CentralForce {
  return { pull: (r) => k * r, potential: (r) => 0.5 * k * r * r };
}

/** The acceleration function for the steppers, for a centre at the origin. */
export function centralAcceleration(force: CentralForce): Acceleration {
  return (q, out) => {
    const r = Math.hypot(q[0], q[1]);
    const f = -force.pull(r) / r;
    out[0] = f * q[0];
    out[1] = f * q[1];
  };
}

/** Speed of a circular orbit: v²/r equals the pull. For gravity, √(μ/r). */
export function circularSpeed(force: CentralForce, r: number): number {
  return Math.sqrt(force.pull(r) * r);
}

/** Speed at which the total energy is zero: √(−2V). For gravity, √(2μ/r). */
export function escapeSpeed(force: CentralForce, r: number): number {
  return Math.sqrt(Math.max(0, -2 * force.potential(r)));
}

export interface OrbitEnergy {
  kinetic: number;
  potential: number;
  total: number;
}

/** Energies per unit mass. */
export function orbitEnergy(force: CentralForce, q: ArrayLike<number>, v: ArrayLike<number>): OrbitEnergy {
  const kinetic = 0.5 * (v[0] * v[0] + v[1] * v[1]);
  const potential = force.potential(Math.hypot(q[0], q[1]));
  return { kinetic, potential, total: kinetic + potential };
}

/** Angular momentum per unit mass about the centre, anticlockwise positive. */
export function orbitAngularMomentum(q: ArrayLike<number>, v: ArrayLike<number>): number {
  return q[0] * v[1] - q[1] * v[0];
}

/** L²/2r² + V(r): the hill on which the distance r alone slides back and forth. */
export function effectivePotential(force: CentralForce, L: number, r: number): number {
  return (L * L) / (2 * r * r) + force.potential(r);
}

/** Distance of the circular orbit with angular momentum L: the bottom of the effective potential. */
export function circularRadius(force: CentralForce, L: number, guess: number): number {
  const f = (s: number) => {
    const r = Math.exp(s);
    return force.pull(r) * r ** 3 - L * L;
  };
  let lo = Math.log(guess);
  let hi = lo;
  for (let i = 0; i < 80 && f(lo) > 0; i++) lo -= 0.5;
  for (let i = 0; i < 80 && f(hi) < 0; i++) hi += 0.5;
  return lo === hi ? guess : Math.exp(findRoot(f, lo, hi, 1e-13));
}

/**
 * The nearest and farthest distances allowed at energy E and angular momentum
 * L, where E equals the effective potential. `outer` is Infinity for an orbit
 * that escapes. For forces less steep than 1/r³.
 */
export function turningPoints(force: CentralForce, E: number, L: number, guess: number): { inner: number; outer: number } {
  const bottom = circularRadius(force, L, guess);
  const f = (s: number) => effectivePotential(force, L, Math.exp(s)) - E;
  const sb = Math.log(bottom);
  if (f(sb) >= 0) return { inner: bottom, outer: bottom };
  let lo = sb;
  for (let i = 0; i < 200 && f(lo) < 0; i++) lo -= 0.25;
  let hi = sb;
  for (let i = 0; i < 80 && f(hi) < 0; i++) hi += 0.25;
  return {
    inner: Math.exp(findRoot(f, lo, lo + 0.25, 1e-13)),
    outer: f(hi) < 0 ? Infinity : Math.exp(findRoot(f, hi - 0.25, hi, 1e-13)),
  };
}

// ---------------------------------------------------------------------------
// Stepping
// ---------------------------------------------------------------------------

const W1 = 1 / (2 - Math.cbrt(2));
const W0 = 1 - 2 * W1;

/**
 * One fourth-order symplectic step (Yoshida 1990): three velocity-Verlet steps
 * of cleverly chosen lengths. Like Verlet it keeps the angular momentum
 * exactly and the energy error bounded for ever, but the error is far smaller.
 */
export function symplecticStep(a: Acceleration, q: number[], v: number[], h: number): void {
  verletStep(a, q, v, W1 * h);
  verletStep(a, q, v, W0 * h);
  verletStep(a, q, v, W1 * h);
}

/** A step of `perLap` per circular lap at the closest distance, which keeps the fast part of an eccentric orbit accurate. */
export function orbitStep(mu: number, closest: number, perLap = 1200): number {
  return (TWO_PI * Math.sqrt(closest ** 3 / mu)) / perLap;
}

/** Angle from direction `from` to direction `to`, in (−π, π]. */
function turn(from: ArrayLike<number>, to: ArrayLike<number>): number {
  return Math.atan2(from[0] * to[1] - from[1] * to[0], from[0] * to[0] + from[1] * to[1]);
}

export interface OrbitClock {
  /** Angle swept so far, radians, signed. */
  angle: number;
  t: number;
  lastQ: [number, number];
  /** Time of the last completed turn, and how long it took (NaN before the first). */
  lapAt: number;
  period: number;
  laps: number;
  /** Time, angle and distance at each nearest approach. */
  periapses: { t: number; angle: number; r: number }[];
  lastRadial: number;
  nearest: number;
  farthest: number;
}

/** A stopwatch and tape measure for a running orbit, started at (q, v). */
export function newOrbitClock(q: ArrayLike<number>, v: ArrayLike<number>): OrbitClock {
  const r = Math.hypot(q[0], q[1]);
  return {
    angle: 0,
    t: 0,
    lastQ: [q[0], q[1]],
    lapAt: 0,
    period: NaN,
    laps: 0,
    periapses: [],
    lastRadial: q[0] * v[0] + q[1] * v[1],
    nearest: r,
    farthest: r,
  };
}

/** Feed the stopwatch the state after a step of length h. Returns true when a turn has just been completed. */
export function tickOrbitClock(clock: OrbitClock, q: ArrayLike<number>, v: ArrayLike<number>, h: number): boolean {
  const step = turn(clock.lastQ, q);
  const before = Math.abs(clock.angle);
  const t0 = clock.t;
  clock.t += h;
  const radial = q[0] * v[0] + q[1] * v[1];
  const r = Math.hypot(q[0], q[1]);
  if (clock.lastRadial < 0 && radial >= 0) {
    const f = clock.lastRadial / (clock.lastRadial - radial);
    const r0 = Math.hypot(clock.lastQ[0], clock.lastQ[1]);
    clock.periapses.push({ t: t0 + f * h, angle: clock.angle + f * step, r: Math.min(r0, r) });
  }
  clock.lastRadial = radial;
  clock.angle += step;
  clock.lastQ[0] = q[0];
  clock.lastQ[1] = q[1];
  clock.nearest = Math.min(clock.nearest, r);
  clock.farthest = Math.max(clock.farthest, r);
  const after = Math.abs(clock.angle);
  const goal = TWO_PI * (clock.laps + 1);
  if (before < goal && after >= goal) {
    const at = t0 + (h * (goal - before)) / (after - before);
    clock.period = at - clock.lapAt;
    clock.lapAt = at;
    clock.laps++;
    return true;
  }
  return false;
}

/** Run one full turn of a bound orbit by simulation and report what a stopwatch and a tape measure would say. */
export function measureOrbit(mu: number, q0: number[], v0: number[], perLap = 1200): { period: number; a: number } {
  const el = orbitElements(mu, q0, v0);
  const h = orbitStep(mu, el.periapsis, perLap);
  const acc = centralAcceleration(powerForce(mu));
  const q = q0.slice();
  const v = v0.slice();
  const clock = newOrbitClock(q, v);
  for (let i = 0; i < 2_000_000; i++) {
    symplecticStep(acc, q, v, h);
    if (tickOrbitClock(clock, q, v, h)) break;
  }
  return { period: clock.period, a: (clock.nearest + clock.farthest) / 2 };
}

/** Area of the thin triangle between the centre and two successive positions, signed. */
export function sweptTriangle(q0: ArrayLike<number>, q1: ArrayLike<number>): number {
  return 0.5 * (q0[0] * q1[1] - q0[1] * q1[0]);
}

// ---------------------------------------------------------------------------
// Conic sections
// ---------------------------------------------------------------------------

export type OrbitKind = 'circle' | 'ellipse' | 'parabola' | 'hyperbola';

export interface OrbitElements {
  kind: OrbitKind;
  energy: number;
  L: number;
  eccentricity: number;
  /** Semi-latus rectum L²/μ. */
  p: number;
  /** Semi-major axis −μ/2E: negative for a hyperbola, Infinity for a parabola. */
  a: number;
  periapsis: number;
  /** Infinity unless bound. */
  apoapsis: number;
  /** Infinity unless bound. */
  period: number;
  /** Direction of the periapsis, radians from the x axis. */
  argument: number;
  /** Angle from the periapsis to the body in its direction of travel, (−π, π]. */
  anomaly: number;
}

/** The conic a body is on, from where it is and how it is moving (inverse-square pull μ). */
export function orbitElements(mu: number, q: ArrayLike<number>, v: ArrayLike<number>): OrbitElements {
  const r = Math.hypot(q[0], q[1]);
  const v2 = v[0] * v[0] + v[1] * v[1];
  const rv = q[0] * v[0] + q[1] * v[1];
  const L = orbitAngularMomentum(q, v);
  const energy = v2 / 2 - mu / r;
  // The eccentricity vector points from the centre to the periapsis.
  const ex = ((v2 - mu / r) * q[0] - rv * v[0]) / mu;
  const ey = ((v2 - mu / r) * q[1] - rv * v[1]) / mu;
  const e = Math.hypot(ex, ey);
  const p = (L * L) / mu;
  // Energies within rounding of zero are parabolas; the scale is μ/r.
  const parabolic = Math.abs(energy) < 1e-9 * (mu / r);
  const bound = !parabolic && energy < 0;
  const a = parabolic ? Infinity : -mu / (2 * energy);
  const kind: OrbitKind = parabolic ? 'parabola' : energy > 0 ? 'hyperbola' : e < 1e-6 ? 'circle' : 'ellipse';
  const argument = e < 1e-12 ? Math.atan2(q[1], q[0]) : Math.atan2(ey, ex);
  const sense = L < 0 ? -1 : 1;
  const anomaly = sense * turn([Math.cos(argument), Math.sin(argument)], q);
  return {
    kind,
    energy,
    L,
    eccentricity: e,
    p,
    a,
    periapsis: p / (1 + e),
    apoapsis: bound ? a * (1 + e) : Infinity,
    period: bound ? TWO_PI * Math.sqrt(a ** 3 / mu) : Infinity,
    argument,
    anomaly,
  };
}

/** Points of the conic, for drawing, out to distance rMax. */
export function conicPoints(el: OrbitElements, rMax: number, n = 240): Vec2[] {
  const { p, eccentricity: e, argument } = el;
  // r ≤ rMax where cos ν ≥ (p/rMax − 1)/e.
  const c = e < 1e-9 ? -1 : (p / rMax - 1) / e;
  if (c >= 1) return [];
  const limit = c <= -1 ? Math.PI : Math.acos(c);
  const out: Vec2[] = [];
  for (let i = 0; i <= n; i++) {
    const nu = -limit + (2 * limit * i) / n;
    const r = p / (1 + e * Math.cos(nu));
    out.push(vec2(r * Math.cos(argument + nu), r * Math.sin(argument + nu)));
  }
  return out;
}

/** Solve Kepler's equation E − e sin E = M for the eccentric anomaly E by Newton's method. */
export function solveKepler(M: number, e: number): number {
  const turns = Math.round(M / TWO_PI);
  const m = M - turns * TWO_PI; // in [−π, π]
  // For m of this sign E lies beyond m; starting at ±π makes the iteration monotone.
  let E = e > 0.8 ? (m < 0 ? -Math.PI : Math.PI) : m + e * Math.sin(m);
  for (let i = 0; i < 60; i++) {
    const step = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= step;
    if (Math.abs(step) < 1e-15) break;
  }
  return E + turns * TWO_PI;
}

/** Position and velocity on an anticlockwise ellipse at mean anomaly M (2π × the fraction of a period since periapsis). */
export function stateOnEllipse(mu: number, a: number, e: number, argument: number, M: number): { q: Vec2; v: Vec2 } {
  const E = solveKepler(M, e);
  const b = a * Math.sqrt(1 - e * e);
  const rate = Math.sqrt(mu / a ** 3) / (1 - e * Math.cos(E)); // dE/dt
  const q = vec2(a * (Math.cos(E) - e), b * Math.sin(E));
  const v = vec2(-a * Math.sin(E) * rate, b * Math.cos(E) * rate);
  return { q: rotate2(q, argument), v: rotate2(v, argument) };
}

/** Area swept from the centre since periapsis on an ellipse, at mean anomaly M: the same fraction of πab. */
export function ellipseSector(a: number, e: number, M: number): number {
  return (Math.PI * a * a * Math.sqrt(1 - e * e) * M) / TWO_PI;
}

export interface FittedEllipse {
  a: number;
  eccentricity: number;
  centre: Vec2;
  /** The second focus; the first is the origin. */
  otherFocus: Vec2;
  argument: number;
  /** Root-mean-square misfit in distance, as a fraction of a. */
  misfit: number;
}

/**
 * Fit a conic with one focus at the origin to measured points by least
 * squares. Such a conic obeys r + e·x = p, which is linear in the unknowns p
 * and the eccentricity vector e. Returns null until the points pin it down.
 */
export function fitEllipse(points: ArrayLike<Vec2>): FittedEllipse | null {
  const n = points.length;
  if (n < 5) return null;
  // Normal equations for r = p − ex·x − ey·y.
  const m = [0, 0, 0, 0, 0, 0]; // 11, 1x, 1y, xx, xy, yy
  const s = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const { x, y } = points[i];
    const r = Math.hypot(x, y);
    m[0] += 1;
    m[1] += x;
    m[2] += y;
    m[3] += x * x;
    m[4] += x * y;
    m[5] += y * y;
    s[0] += r;
    s[1] += x * r;
    s[2] += y * r;
  }
  const det3 = (a: number[]) =>
    a[0] * (a[4] * a[8] - a[5] * a[7]) - a[1] * (a[3] * a[8] - a[5] * a[6]) + a[2] * (a[3] * a[7] - a[4] * a[6]);
  const d = det3([m[0], m[1], m[2], m[1], m[3], m[4], m[2], m[4], m[5]]);
  if (!(Math.abs(d) > 1e-12 * m[0] * (m[3] + m[5]) ** 2)) return null;
  const p = det3([s[0], m[1], m[2], s[1], m[3], m[4], s[2], m[4], m[5]]) / d;
  const ex = -det3([m[0], s[0], m[2], m[1], s[1], m[4], m[2], s[2], m[5]]) / d;
  const ey = -det3([m[0], m[1], s[0], m[1], m[3], s[1], m[2], m[4], s[2]]) / d;
  const e = Math.hypot(ex, ey);
  if (!(e < 1) || !(p > 0)) return null;
  const a = p / (1 - e * e);
  let squares = 0;
  for (let i = 0; i < n; i++) {
    const { x, y } = points[i];
    squares += (Math.hypot(x, y) - p + ex * x + ey * y) ** 2;
  }
  return {
    a,
    eccentricity: e,
    centre: vec2(-a * ex, -a * ey),
    otherFocus: vec2(-2 * a * ex, -2 * a * ey),
    argument: Math.atan2(ey, ex),
    misfit: Math.sqrt(squares / n) / a,
  };
}

/** Sum of the distances from a point to the two foci: the string's length, 2a. */
export function focalSum(point: Vec2, otherFocus: Vec2): number {
  return length2(point) + length2(sub2(point, otherFocus));
}

/** Slope of the least-squares straight line through (x, y) pairs. */
export function slope(points: [number, number][]): number {
  const n = points.length;
  let mx = 0;
  let my = 0;
  for (const [x, y] of points) {
    mx += x / n;
    my += y / n;
  }
  let sxy = 0;
  let sxx = 0;
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
  }
  return sxy / sxx;
}

/** Speed at distance r on an orbit of semi-major axis a ("vis-viva"): √(μ(2/r − 1/a)). */
export function visViva(mu: number, r: number, a: number): number {
  return Math.sqrt(Math.max(0, mu * (2 / r - 1 / a)));
}

// ---------------------------------------------------------------------------
// Transfers between planets
// ---------------------------------------------------------------------------

export interface HohmannTransfer {
  /** Semi-major axis of the transfer ellipse. */
  a: number;
  /** Speeds on the two circles, and on the ellipse where it touches them. */
  v1: number;
  v2: number;
  departSpeed: number;
  arriveSpeed: number;
  /** Signed changes of speed: positive to speed up. */
  dv1: number;
  dv2: number;
  /** Half the period of the ellipse. */
  time: number;
  /** How far ahead of the departure point the target must be at launch, radians in (−π, π]. */
  lead: number;
}

/** The half-ellipse touching circular orbits of radius r1 (departure) and r2 (arrival). */
export function hohmann(mu: number, r1: number, r2: number): HohmannTransfer {
  const a = (r1 + r2) / 2;
  const v1 = Math.sqrt(mu / r1);
  const v2 = Math.sqrt(mu / r2);
  const departSpeed = visViva(mu, r1, a);
  const arriveSpeed = visViva(mu, r2, a);
  const time = Math.PI * Math.sqrt(a ** 3 / mu);
  return {
    a,
    v1,
    v2,
    departSpeed,
    arriveSpeed,
    dv1: departSpeed - v1,
    dv2: v2 - arriveSpeed,
    time,
    lead: wrapAngle(Math.PI - time * Math.sqrt(mu / r2 ** 3)),
  };
}

/** The same angle in (−π, π]. */
export function wrapAngle(angle: number): number {
  const w = angle - TWO_PI * Math.round(angle / TWO_PI);
  return w <= -Math.PI ? w + TWO_PI : w;
}

/** Time for two planets to return to the same relative position. */
export function synodicPeriod(t1: number, t2: number): number {
  return 1 / Math.abs(1 / t1 - 1 / t2);
}

/** Day 0 of the mission planner is 0 h on 1 January 2026, this many days after noon on 1 January 2000. */
const EPOCH_DAYS = 9496.5;

/** Longitude, radians, of a planet on the idealised circular orbit, `t` years after day 0. */
export function circularLongitude(p: PlanetData, t: number): number {
  const start = ((p.longitude + (p.rate * EPOCH_DAYS) / 36525) * Math.PI) / 180;
  return wrapAngle(start) + t * Math.sqrt(GM_SUN / p.a ** 3);
}

/** Position and velocity on that circle. */
export function circularPlanetState(p: PlanetData, t: number): { q: Vec2; v: Vec2 } {
  const angle = circularLongitude(p, t);
  const speed = Math.sqrt(GM_SUN / p.a);
  return {
    q: vec2(p.a * Math.cos(angle), p.a * Math.sin(angle)),
    v: vec2(-speed * Math.sin(angle), speed * Math.cos(angle)),
  };
}

/** Position on the real, eccentric ellipse (its small tilt ignored), `t` years after day 0. */
export function ellipticalPlanetPosition(p: PlanetData, t: number): Vec2 {
  const perihelion = (p.perihelion * Math.PI) / 180;
  return stateOnEllipse(GM_SUN, p.a, p.eccentricity, perihelion, circularLongitude(p, t) - perihelion).q;
}

/** How far ahead of the Earth the target is at time t, radians in (−π, π]. */
export function leadAngle(target: PlanetData, t: number): number {
  return wrapAngle(circularLongitude(target, t) - circularLongitude(planetByName('Earth'), t));
}

/** Times between `from` and `to` (years after day 0) at which the target has a given lead on the Earth. */
function timesOfLead(target: PlanetData, lead: number, from: number, to: number): number[] {
  const rate = Math.sqrt(GM_SUN / target.a ** 3) - Math.sqrt(GM_SUN / planetByName('Earth').a ** 3);
  const synodic = TWO_PI / Math.abs(rate);
  const first = wrapAngle(lead - leadAngle(target, 0)) / rate;
  const out: number[] = [];
  for (let k = Math.ceil((from - first) / synodic); first + k * synodic <= to; k++) out.push(first + k * synodic);
  return out;
}

/** Times at which the target passes closest to the Earth, on the same side of the Sun. */
export function nearestTimes(target: PlanetData, from: number, to: number): number[] {
  return timesOfLead(target, 0, from, to);
}

/** Departure times between `from` and `to` (years after day 0) at which a Hohmann transfer meets the target. */
export function launchWindows(target: PlanetData, from: number, to: number): number[] {
  const need = hohmann(GM_SUN, planetByName('Earth').a, target.a).lead;
  return timesOfLead(target, need, from, to);
}

export type Aim = 'along' | 'target';

export interface Voyage {
  /** Time since launch, years. */
  t: number;
  q: number[];
  v: number[];
  launch: number;
  target: PlanetData;
  /** Closest approach to the target so far: distance (AU) and when (years since launch). */
  closest: number;
  closestAt: number;
}

/** Step for the voyages, years: a quarter of a day. */
export const VOYAGE_STEP = 0.25 / YEAR_DAYS;

/**
 * Leave the Earth's orbit at time `launch` with a burn of `dv` (AU/yr) either
 * along the Earth's motion (negative is backwards) or straight at the target.
 */
export function newVoyage(target: PlanetData, launch: number, dv: number, aim: Aim): Voyage {
  const earth = circularPlanetState(planetByName('Earth'), launch);
  const direction = aim === 'along' ? unit2(earth.v) : unit2(sub2(circularPlanetState(target, launch).q, earth.q));
  const v = add2(earth.v, scale2(direction, aim === 'along' ? dv : Math.abs(dv)));
  const distance = length2(sub2(circularPlanetState(target, launch).q, earth.q));
  return { t: 0, q: [earth.q.x, earth.q.y], v: [v.x, v.y], launch, target, closest: distance, closestAt: 0 };
}

const sunPull = centralAcceleration(powerForce(GM_SUN));

/** Coast for one step under the Sun's pull alone, keeping note of the closest approach to the target. */
export function stepVoyage(voyage: Voyage, h = VOYAGE_STEP): void {
  symplecticStep(sunPull, voyage.q, voyage.v, h);
  voyage.t += h;
  const p = circularPlanetState(voyage.target, voyage.launch + voyage.t).q;
  const d = Math.hypot(voyage.q[0] - p.x, voyage.q[1] - p.y);
  if (d < voyage.closest) {
    voyage.closest = d;
    voyage.closestAt = voyage.t;
  }
}

// ---------------------------------------------------------------------------
// Gravity assist
// ---------------------------------------------------------------------------

/** Speed (km/s) of a planet on a circular orbit of its semi-major axis. */
export function planetSpeed(p: PlanetData): number {
  return Math.sqrt(GM_SUN / p.a) * AU_PER_YEAR_IN_KM_S;
}

/** The angle through which a flyby turns a craft: 2 arctan(μ/b v²), for miss distance b and speed v far away. */
export function flybyTurn(mu: number, b: number, speed: number): number {
  return 2 * Math.atan2(mu, Math.abs(b) * speed * speed);
}

/** Closest approach to the planet's centre for miss distance b. */
export function flybyPeriapsis(mu: number, b: number, speed: number): number {
  const k = mu / (speed * speed);
  return Math.hypot(k, b) - k;
}

/**
 * State on an incoming hyperbola at distance D: `approach` is the velocity far
 * away, and the line of approach is offset by b to the left of it.
 */
function hyperbolaState(mu: number, approach: Vec2, b: number, D: number): { q: Vec2; v: Vec2 } {
  const speed = length2(approach);
  const L = -b * speed;
  const sense = L < 0 ? -1 : 1;
  const p = (L * L) / mu;
  const e = Math.sqrt(1 + (p * speed * speed) / mu);
  const incoming = Math.atan2(-approach.y, -approach.x);
  const argument = incoming + sense * Math.acos(-1 / e);
  const nu = -Math.acos((p / D - 1) / e);
  const angle = argument + sense * nu;
  const radial = vec2(Math.cos(angle), Math.sin(angle));
  const across = vec2(-radial.y, radial.x);
  const vt = L / D;
  const vr = -Math.sqrt(speed * speed + (2 * mu) / D - vt * vt);
  return { q: scale2(radial, D), v: add2(scale2(radial, vr), scale2(across, vt)) };
}

/** Velocity far away, before and after, of a craft on the hyperbola through this state (planet's frame). */
export function asymptoticVelocities(mu: number, q: Vec2, v: Vec2): { incoming: Vec2; outgoing: Vec2 } {
  const el = orbitElements(mu, [q.x, q.y], [v.x, v.y]);
  const speed = Math.sqrt(Math.max(0, 2 * el.energy));
  const sense = el.L < 0 ? -1 : 1;
  const open = Math.acos(-1 / el.eccentricity);
  const at = (angle: number) => vec2(Math.cos(angle), Math.sin(angle));
  return {
    incoming: scale2(at(el.argument - sense * open), -speed),
    outgoing: scale2(at(el.argument + sense * open), speed),
  };
}

export interface FlybySetup {
  planet: PlanetData;
  /** The craft's velocity in the Sun's frame on approach, km/s; the planet moves along +y and the Sun lies towards −x. */
  approach: Vec2;
  /** Offset of the line of approach to the left of the craft's motion relative to the planet, km. */
  b: number;
  /** Distance from the planet at which the simulation starts and ends, km. */
  start: number;
  /** Include the Sun's pull on craft and planet (the restricted three-body problem), or leave it out. */
  sun: boolean;
}

export interface FlybySample {
  t: number;
  /** Position and velocity relative to the planet. */
  q: Vec2;
  v: Vec2;
  /** The planet's own displacement since the start, and its velocity, in the Sun's frame. */
  planet: Vec2;
  planetV: Vec2;
}

export interface Flyby {
  samples: FlybySample[];
  /** Nearest distance to the planet's centre in the simulation. */
  nearest: number;
  nearestIndex: number;
  hits: boolean;
  /** Speeds far from the planet, before and after, in its frame and in the Sun's, km/s. */
  relativeBefore: number;
  relativeAfter: number;
  sunBefore: number;
  sunAfter: number;
  /** Change of the craft's velocity, Sun's frame, km/s. */
  kick: Vec2;
}

/**
 * Fly a craft past a planet on a circular orbit about the Sun. The equations
 * are solved for the position relative to the planet, so no precision is lost
 * to the huge distances from the Sun: the Sun contributes only the difference
 * between its pull on the craft and its pull on the planet. Adaptive
 * Dormand–Prince, because the closest approach is so much faster than the rest.
 */
export function flyby(setup: FlybySetup): Flyby {
  const mu = setup.planet.gm;
  const R = setup.planet.a * AU_KM;
  const V = planetSpeed(setup.planet);
  const omega = V / R;
  const gmSun = V * V * R;
  const planetV0 = vec2(0, V);
  const planetAt = (t: number) =>
    setup.sun ? vec2(R * (Math.cos(omega * t) - 1), R * Math.sin(omega * t)) : vec2(0, V * t);
  const planetVAt = (t: number) => (setup.sun ? vec2(-V * Math.sin(omega * t), V * Math.cos(omega * t)) : planetV0);

  const derivative: Derivative = (t, y, out) => {
    const r = Math.hypot(y[0], y[1]);
    const k = -mu / (r * r * r);
    out[0] = y[2];
    out[1] = y[3];
    out[2] = k * y[0];
    out[3] = k * y[1];
    if (setup.sun) {
      const px = R * Math.cos(omega * t);
      const py = R * Math.sin(omega * t);
      const sx = px + y[0];
      const sy = py + y[1];
      const s3 = Math.hypot(sx, sy) ** 3;
      out[2] += -gmSun * (sx / s3 - px / R ** 3);
      out[3] += -gmSun * (sy / s3 - py / R ** 3);
    }
  };

  const first = hyperbolaState(mu, sub2(setup.approach, planetV0), setup.b, setup.start);
  const sample = (t: number, y: ArrayLike<number>): FlybySample => ({
    t,
    q: vec2(y[0], y[1]),
    v: vec2(y[2], y[3]),
    planet: planetAt(t),
    planetV: planetVAt(t),
  });
  let y = [first.q.x, first.q.y, first.v.x, first.v.y];
  let t = 0;
  let h: number | undefined;
  const samples = [sample(0, y)];
  let nearest = setup.start;
  let nearestIndex = 0;
  for (let i = 0; i < 3000; i++) {
    const r = Math.hypot(y[0], y[1]);
    if (r > setup.start && y[0] * y[2] + y[1] * y[3] > 0) break;
    // Short enough that the path is smooth to draw near the planet.
    const dt = (0.03 * r) / Math.hypot(y[2], y[3]);
    const result = integrateAdaptive(derivative, t, y, t + dt, { tolerance: 1e-12, h });
    t = result.t;
    y = result.y;
    h = result.h;
    samples.push(sample(t, y));
    const now = Math.hypot(y[0], y[1]);
    if (now < nearest) {
      nearest = now;
      nearestIndex = samples.length - 1;
    }
  }

  const last = samples[samples.length - 1];
  const before = asymptoticVelocities(mu, first.q, first.v).incoming;
  const after = asymptoticVelocities(mu, last.q, last.v).outgoing;
  const sunBefore = add2(before, planetV0);
  const sunAfter = add2(after, last.planetV);
  return {
    samples,
    nearest,
    nearestIndex,
    hits: flybyPeriapsis(mu, setup.b, length2(before)) < setup.planet.radius,
    relativeBefore: length2(before),
    relativeAfter: length2(after),
    sunBefore: length2(sunBefore),
    sunAfter: length2(sunAfter),
    kick: sub2(sunAfter, sunBefore),
  };
}

/** The speed in the Sun's frame after a flyby with the Sun's pull left out, from the turning-angle formula. */
export function flybyExitSpeed(p: PlanetData, approach: Vec2, b: number): number {
  const planetV = vec2(0, planetSpeed(p));
  const relative = sub2(approach, planetV);
  // Passing with the planet on the right (b > 0) bends the path to the right, and the other way about.
  const delta = -Math.sign(b) * flybyTurn(p.gm, b, length2(relative));
  return length2(add2(rotate2(relative, delta), planetV));
}

/** Recoil of the planet, km/s: momentum conservation, M ΔV = −m Δv. */
export function planetRecoil(p: PlanetData, craftMass: number, kick: Vec2): number {
  return (craftMass * length2(kick)) / p.mass;
}

/** Interpolated position, velocity and planet position at time t of a flyby. */
export function flybyAt(flight: Flyby, t: number): FlybySample {
  const { samples } = flight;
  let lo = 0;
  let hi = samples.length - 1;
  if (t <= 0) return samples[0];
  if (t >= samples[hi].t) return samples[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const f = (t - a.t) / (b.t - a.t);
  const mix = (p: Vec2, q: Vec2) => add2(scale2(p, 1 - f), scale2(q, f));
  return { t, q: mix(a.q, b.q), v: mix(a.v, b.v), planet: mix(a.planet, b.planet), planetV: mix(a.planetV, b.planetV) };
}
