/**
 * Where classical mechanics ends: the relativistic and quantum formulas beside
 * their Newtonian counterparts, written so that the difference between the two
 * keeps its accuracy even when it is one part in 10²⁰, and a sourced catalogue
 * of real systems with the dimensionless numbers that decide which theory each
 * one needs.
 *
 * Constants: CODATA 2022 (https://physics.nist.gov/cuu/Constants/).
 */
import { type Derivative, G_NEWTON, rk4Step, verletStep } from './integrators';
import { integrate } from './numerics';

export const LIGHT = 299_792_458;
const PLANCK = 6.62607015e-34;
export const HBAR = PLANCK / (2 * Math.PI);
export const BOLTZMANN = 1.380649e-23;
const ELECTRON_VOLT = 1.602176634e-19;
export const ELECTRON_MASS = 9.1093837139e-31;
export const PROTON_MASS = 1.67262192595e-27;
export const NEUTRON_MASS = 1.67492750056e-27;
const DALTON = 1.66053906892e-27;
const FINE_STRUCTURE = 7.2973525643e-3;
const BOHR_RADIUS = 5.29177210544e-11;

/** Geocentric and heliocentric gravitational constants GM, m³/s². */
const GM_EARTH = 3.986004418e14;
const GM_SUN = 1.32712440018e20;
const SOLAR_MASS = GM_SUN / G_NEWTON;
export const EARTH_RADIUS = 6.371e6;
/**
 * How much slower a clock on the geoid (mean sea level) runs than one far
 * away: the IAU's defining constant L_G. It includes the Earth's bulge and the
 * speed of its rotation as well as its gravity.
 */
const GEOID_RATE = 6.969290134e-10;
export const DAY = 86_400;
/** A Julian year, s. */
export const YEAR = 365.25 * DAY;
export const AGE_OF_UNIVERSE = 13.8e9 * YEAR;

// ---------------------------------------------------------------------------
// Too fast: special relativity
// ---------------------------------------------------------------------------

/**
 * A speed is described by x = p/mc = γv/c, which runs from 0 to ∞ and keeps
 * its accuracy at both ends, where v/c is too close to 0 or to 1.
 */
export const momentumFromBeta = (beta: number) => beta / Math.sqrt((1 - beta) * (1 + beta));
export const betaFromMomentum = (x: number) => x / Math.sqrt(1 + x * x);
export const gammaFromMomentum = (x: number) => Math.sqrt(1 + x * x);

/** 1 − v/c, accurate even when v/c rounds to 1. */
export function shortOfLight(x: number): number {
  const g = Math.sqrt(1 + x * x);
  return 1 / (g * (g + x));
}

/** γ − 1: the kinetic energy in units of mc², without cancellation at low speed. */
export const gammaMinusOne = (x: number) => (x * x) / (gammaFromMomentum(x) + 1);

/** p/mc for a particle whose total energy is `energy` electronvolts. */
export function momentumFromEnergy(energyEv: number, mass: number): number {
  const g = (energyEv * ELECTRON_VOLT) / (mass * LIGHT * LIGHT);
  return Math.sqrt((g - 1) * (g + 1));
}

/** Fraction by which Newton’s mv falls short of the true momentum: 1 − 1/γ ≈ ½v²/c². */
export const momentumError = (x: number) => gammaMinusOne(x) / gammaFromMomentum(x);

/** Fraction by which Newton’s ½mv² falls short of the true kinetic energy: ≈ ¾v²/c². */
export function kineticError(x: number): number {
  const d = momentumError(x);
  return (d * (3 - d)) / 2;
}

/** The v/c at which Newton’s momentum or kinetic energy is off by the fraction `error`. */
export function speedAtError(quantity: 'momentum' | 'kinetic', error: number): number {
  // With d = 1 − 1/γ the momentum error is d and the kinetic error (3d − d²)/2.
  const d = quantity === 'momentum' ? error : (4 * error) / (3 + Math.sqrt(9 - 8 * error));
  return Math.sqrt(d * (2 - d));
}

/** Speed after a constant force per unit mass `a` has acted for a time t from rest. */
export function pushedSpeed(a: number, t: number): { newton: number; einstein: number } {
  const x = (a * t) / LIGHT;
  return { newton: a * t, einstein: LIGHT * betaFromMomentum(x) };
}

/** Distance covered meanwhile: ½at², and (c²/a)(γ − 1). */
export function pushedDistance(a: number, t: number): { newton: number; einstein: number } {
  return { newton: 0.5 * a * t * t, einstein: ((LIGHT * LIGHT) / a) * gammaMinusOne((a * t) / LIGHT) };
}

/**
 * dp/dt = F for the two theories side by side, in units where c = 1 and the
 * push per unit mass is `a`. State [x_N, p_N, x_E, p_E], p per unit mass.
 */
export function pushEquations(a: number): Derivative {
  return (_t, y, out) => {
    out[0] = y[1];
    out[1] = a;
    out[2] = betaFromMomentum(y[3]);
    out[3] = a;
  };
}

/** Two velocities along a line, in units of c, combined Einstein’s way. */
export const addVelocities = (u: number, v: number) => (u + v) / (1 + u * v);

/** How much Newton’s u + v exceeds it, without cancellation. */
export const velocityExcess = (u: number, v: number) => ((u + v) * u * v) / (1 + u * v);

// ---------------------------------------------------------------------------
// Clocks in orbit
// ---------------------------------------------------------------------------

export interface ClockRates {
  /** Orbital speed, m/s. */
  speed: number;
  /** Fractional rates relative to a clock at sea level; positive runs fast. */
  velocity: number;
  gravity: number;
  net: number;
}

/** A clock in a circular orbit of radius r round the Earth, to first order in v²/c² and GM/rc². */
export function orbitingClock(r: number): ClockRates {
  const c2 = LIGHT * LIGHT;
  const speed = Math.sqrt(GM_EARTH / r);
  const velocity = -(speed * speed) / (2 * c2);
  const gravity = GEOID_RATE - GM_EARTH / (r * c2);
  return { speed, velocity, gravity, net: velocity + gravity };
}

/** A fractional rate as microseconds gained per day. */
export const microsecondsPerDay = (rate: number) => rate * DAY * 1e6;

/** The orbit whose clocks keep time with sea level: 3GM/2rc² = L_G. */
export const agreeingOrbit = () => (1.5 * GM_EARTH) / (LIGHT * LIGHT * GEOID_RATE);

/** Radius of the orbits of the GPS satellites, m. */
export const GPS_RADIUS = 26.56e6;

// ---------------------------------------------------------------------------
// Strong gravity: the turning ellipse
// ---------------------------------------------------------------------------

/** Einstein’s 1915 formula, 6πGM/(c²a(1 − e²)): radians per orbit. */
export const perihelionAdvance = (gm: number, a: number, e: number) =>
  (6 * Math.PI * gm) / (LIGHT * LIGHT * a * (1 - e * e));

export const ARCSECOND = Math.PI / (180 * 3600);

/** Radians per orbit as arcseconds per (Julian) century. */
export const arcsecondsPerCentury = (perOrbit: number, period: number) =>
  ((perOrbit / ARCSECOND) * 100 * YEAR) / period;

export interface TurningOrbit {
  name: string;
  gm: number;
  /** Semi-major axis, m; eccentricity; period, s. */
  a: number;
  e: number;
  period: number;
}

/** NASA’s Mercury fact sheet: https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html */
export const MERCURY: TurningOrbit = { name: 'Mercury', gm: GM_SUN, a: 57.909e9, e: 0.2056, period: 87.969 * DAY };

/** The size p = a(1 − e²) of an orbit in units of the Schwarzschild radius 2GM/c². */
export const orbitInSchwarzschild = (o: TurningOrbit) => (o.a * (1 - o.e * o.e) * LIGHT * LIGHT) / (2 * o.gm);

/** An orbit with p in Schwarzschild radii is bound only above this: p = 3 + e. */
export const innermost = (e: number) => 3 + e;

/**
 * The exact advance per orbit round a black hole (a Schwarzschild geodesic):
 * the integral of (1 − (6 + 2e cos χ)/P)^(−½) − 1 round one turn of χ, where
 * the distance is r = P/(1 + e cos χ) and P = 2p is in units of GM/c².
 */
export function exactAdvance(p: number, e: number): number {
  if (!(p > innermost(e))) return Infinity;
  const excess = (chi: number) => {
    const q = (6 + 2 * e * Math.cos(chi)) / (2 * p);
    const s = Math.sqrt(1 - q);
    return q / (s * (1 + s));
  };
  return 2 * integrate(excess, 0, Math.PI, 600);
}

/** Einstein’s formula in the same units: 3π/p. */
export const weakAdvance = (p: number) => (3 * Math.PI) / p;

/**
 * The path of a bound orbit, starting from its farthest point, as x, y pairs
 * in units of p. Newton’s ellipse is the same without the stretching of angle.
 */
export function turningPath(p: number, e: number, turns: number, perTurn = 240): number[] {
  const out: number[] = [];
  const h = (2 * Math.PI) / perTurn;
  const rate = (chi: number) => 1 / Math.sqrt(1 - (6 + 2 * e * Math.cos(chi)) / (2 * p));
  let phi = Math.PI;
  for (let i = 0; i <= turns * perTurn; i++) {
    const chi = Math.PI + i * h;
    const r = 1 / (1 + e * Math.cos(chi));
    out.push(r * Math.cos(phi), r * Math.sin(phi));
    phi += (h / 6) * (rate(chi) + 4 * rate(chi + h / 2) + rate(chi + h));
  }
  return out;
}

/**
 * The fate of a body started sideways from the farthest point of Newton’s
 * ellipse (p, e) with that ellipse’s angular momentum, when no bound orbit
 * exists: u″ + u = 1/L² + 3u² (u = GM/c²r) by RK4, until it crosses the
 * Schwarzschild radius. Units of p, as above.
 */
export function plungingPath(p: number, e: number): number[] {
  const P = 2 * p;
  const f: Derivative = (_phi, y, out) => {
    out[0] = y[1];
    out[1] = 1 / P + 3 * y[0] * y[0] - y[0];
  };
  let y = [(1 - e) / P, 0];
  const h = 0.01;
  const out: number[] = [];
  for (let i = 0; i < 6000 && y[0] < 0.5 && y[0] > 0; i++) {
    const phi = Math.PI + i * h;
    const r = 1 / (y[0] * P);
    out.push(r * Math.cos(phi), r * Math.sin(phi));
    y = rk4Step(f, phi, y, h);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Too small: matter waves
// ---------------------------------------------------------------------------

/** λ = h/p, with the relativistic momentum. */
export const deBroglie = (mass: number, speed: number) => PLANCK / (mass * LIGHT * momentumFromBeta(speed / LIGHT));

/** The speed of a particle of charge e accelerated from rest through `volts`. */
export function acceleratedSpeed(mass: number, volts: number): number {
  return LIGHT * betaFromMomentum(momentumFromEnergy(volts + (mass * LIGHT * LIGHT) / ELECTRON_VOLT, mass));
}

/** Fresnel integrals C(x), S(x) = ∫₀ˣ cos, sin(πt²/2) dt: power series, then a continued fraction. */
export function fresnel(x: number): [number, number] {
  const ax = Math.abs(x);
  let c: number;
  let s: number;
  if (ax < 1e-30) return [x, 0];
  if (ax <= 1.6) {
    const q = (Math.PI / 2) * ax * ax;
    c = 0;
    s = 0;
    let term = ax;
    for (let k = 0; k < 40; k++) {
      // term = ax·q^k/k!, alternating between the two series.
      const part = term / (2 * k + 1);
      const sign = k % 4 < 2 ? 1 : -1;
      if (k % 2 === 0) c += sign * part;
      else s += sign * part;
      term *= q / (k + 1);
      if (term < 1e-17) break;
    }
  } else {
    // Lentz’s method for erfc((1 − i)√π x/2), as in Numerical Recipes.
    const pix2 = Math.PI * ax * ax;
    let br = 1;
    const bi = -pix2;
    let cr = 1e30;
    let ci = 0;
    const inv = (re: number, im: number): [number, number] => {
      const n = re * re + im * im;
      return [re / n, -im / n];
    };
    let [dr, di] = inv(br, bi);
    let hr = dr;
    let hi = di;
    for (let k = 2, n = -1; k < 200; k++) {
      n += 2;
      const a = -n * (n + 1);
      br += 4;
      [dr, di] = inv(a * dr + br, a * di + bi);
      const [ir, ii] = inv(cr, ci);
      cr = br + a * ir;
      ci = bi + a * ii;
      const pr = cr * dr - ci * di;
      const pi = cr * di + ci * dr;
      [hr, hi] = [hr * pr - hi * pi, hr * pi + hi * pr];
      if (Math.abs(pr - 1) + Math.abs(pi) < 1e-13) break;
    }
    // h ← (x − i x)·h, then C + iS = ½(1 + i)(1 − e^{iπx²/2} h).
    const tr = ax * (hr + hi);
    const ti = ax * (hi - hr);
    const cos = Math.cos(pix2 / 2);
    const sin = Math.sin(pix2 / 2);
    const er = 1 - (cos * tr - sin * ti);
    const ei = -(cos * ti + sin * tr);
    c = 0.5 * (er - ei);
    s = 0.5 * (er + ei);
  }
  return x < 0 ? [-c, -s] : [c, s];
}

/** Two slits a distance `gap` apart (centre to centre), each `width` wide, and a screen `screen` away, in metres. */
export interface Slits {
  gap: number;
  width: number;
  screen: number;
}

/** Spacing of the fringes far from the slits. */
export const fringeSpacing = (lambda: number, slits: Slits) => (lambda * slits.screen) / slits.gap;

/**
 * Brightness on the screen at x, relative to an open doorway, for a parallel
 * beam of wavelength λ (Fresnel diffraction). It covers the whole range: far
 * fringes when λ is large, the two straight-line bands when it is small.
 */
export function twoSlitIntensity(x: number, lambda: number, slits: Slits): number {
  const k = Math.sqrt(2 / (lambda * slits.screen));
  let re = 0;
  let im = 0;
  for (const side of [-1, 1]) {
    const centre = (side * slits.gap) / 2;
    const [c1, s1] = fresnel((centre - slits.width / 2 - x) * k);
    const [c2, s2] = fresnel((centre + slits.width / 2 - x) * k);
    re += c2 - c1;
    im += s2 - s1;
  }
  return (re * re + im * im) / 2;
}

/** The same for particles that travel in straight lines. */
export function straightLineIntensity(x: number, slits: Slits): number {
  return Math.abs(Math.abs(x) - slits.gap / 2) <= slits.width / 2 ? 1 : 0;
}

/** How much of the stretch from a to b the two straight-line bands cover, as a length. Exact, however narrow the bands. */
export function straightLineCover(a: number, b: number, slits: Slits): number {
  let covered = 0;
  for (const side of [-1, 1]) {
    const centre = (side * slits.gap) / 2;
    covered += Math.max(0, Math.min(b, centre + slits.width / 2) - Math.max(a, centre - slits.width / 2));
  }
  return covered;
}

/** A sampler for straight-line arrivals on −w ≤ x ≤ w: a uniform random number gives a position, or null if no band is in view. */
export function straightLineSampler(w: number, slits: Slits): (uniform: number) => number | null {
  const left = straightLineCover(-w, 0, slits);
  const right = straightLineCover(0, w, slits);
  // Only meant for slits that do not overlap the axis, as all the ones here are.
  const inner = slits.gap / 2 - slits.width / 2;
  return (uniform) => {
    if (!(left + right > 0)) return null;
    const along = uniform * (left + right);
    return along < left ? -(inner + (left - along)) : inner + (along - left);
  };
}

/** How much screen to show: the bands, or the central patch of fringes if that is wider. */
export const screenHalfWidth = (lambda: number, slits: Slits) =>
  Math.max(slits.gap / 2 + 1.5 * slits.width, (1.15 * lambda * slits.screen) / slits.width);

/** A sampler for arrivals on −w ≤ x ≤ w: give it a uniform random number, get a position, or null if nothing lands there. */
export function arrivalSampler(intensity: (x: number) => number, w: number, n = 2400): (uniform: number) => number | null {
  const h = (2 * w) / n;
  const sums = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sums[i + 1] = sums[i] + intensity(-w + (i + 0.5) * h);
  return (uniform) => {
    if (!(sums[n] > 0)) return null;
    const target = uniform * sums[n];
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (sums[mid] <= target) lo = mid;
      else hi = mid;
    }
    const step = sums[lo + 1] - sums[lo];
    return -w + (lo + (step > 0 ? (target - sums[lo]) / step : 0.5)) * h;
  };
}

export interface Particle {
  id: string;
  name: string;
  /** kg, m. */
  mass: number;
  size: number;
  /** Slowest and fastest speeds offered, and the one to start from, m/s. */
  speeds: [number, number, number];
  slits: Slits;
}

const MICRO: Slits = { gap: 2e-6, width: 0.5e-6, screen: 1 };

export const PARTICLES: Particle[] = [
  { id: 'electron', name: 'electron', mass: ELECTRON_MASS, size: 0, speeds: [1e6, 2e8, 5.93e6], slits: MICRO },
  { id: 'neutron', name: 'neutron', mass: NEUTRON_MASS, size: 1.7e-15, speeds: [200, 2e5, 1000], slits: MICRO },
  { id: 'helium', name: 'helium atom', mass: 4.002602 * DALTON, size: 2.8e-10, speeds: [100, 1e5, 1000], slits: MICRO },
  { id: 'c60', name: 'C₆₀ molecule', mass: 12 * 60 * DALTON, size: 1e-9, speeds: [20, 2e4, 200], slits: MICRO },
  { id: 'cluster', name: 'sodium cluster', mass: 172_000 * DALTON, size: 8e-9, speeds: [0.2, 400, 160], slits: MICRO },
  { id: 'dust', name: '1 µg dust grain', mass: 1e-9, size: 1e-4, speeds: [1e-3, 10, 0.1], slits: { gap: 2e-3, width: 5e-4, screen: 1 } },
  { id: 'ball', name: 'tennis ball', mass: 0.057, size: 0.067, speeds: [1, 70, 50], slits: { gap: 0.8, width: 0.2, screen: 10 } },
];

// ---------------------------------------------------------------------------
// Energy comes in steps
// ---------------------------------------------------------------------------

/** The step between allowed energies of an oscillator of frequency f. */
export const levelSpacing = (f: number) => PLANCK * f;
/** E_n = (n + ½)hf. */
export const oscillatorLevel = (n: number, f: number) => (n + 0.5) * PLANCK * f;
/** E_n = n²h²/8mL² for a particle in a box of length L, n = 1, 2, 3 … */
export const boxLevel = (n: number, mass: number, length: number) => (n * n * PLANCK * PLANCK) / (8 * mass * length * length);

/** hf/kT: how many times the typical thermal energy one step costs. */
export const stepsAgainstHeat = (f: number, temperature: number) => levelSpacing(f) / (BOLTZMANN * temperature);

/** Heat capacity of one oscillator in units of k (Einstein, 1907); 1 is the classical value. */
export function oscillatorHeatCapacity(f: number, temperature: number): number {
  const half = stepsAgainstHeat(f, temperature) / 2;
  if (half > 350) return 0;
  const r = half < 1e-8 ? 1 : half / Math.sinh(half);
  return r * r;
}

/** The probability of being found on level n at a temperature. */
export function levelPopulation(n: number, f: number, temperature: number): number {
  const y = stepsAgainstHeat(f, temperature);
  return Math.exp(-n * y) * -Math.expm1(-y);
}

export interface Oscillator {
  id: string;
  name: string;
  frequency: number;
  /** Energy of its motion, J; null for a molecule, which has kT. */
  energy: number | null;
  about: string;
}

/** Wavenumber in cm⁻¹ → frequency in Hz. */
const fromWavenumber = (nu: number) => nu * 100 * LIGHT;

export const OSCILLATORS: Oscillator[] = [
  {
    id: 'nitrogen',
    name: 'N₂ molecule',
    // NIST Chemistry WebBook, ω_e of the ground state.
    frequency: fromWavenumber(2358.57),
    energy: null,
    about: 'the two atoms of a nitrogen molecule in the air, vibrating like balls on a spring',
  },
  {
    id: 'iodine',
    name: 'I₂ molecule',
    frequency: fromWavenumber(214.502),
    energy: null,
    about: 'a heavy molecule with a soft bond, vibrating eleven times more slowly',
  },
  {
    id: 'fork',
    name: 'tuning fork',
    frequency: 440,
    energy: 1e-3,
    about: 'a fork sounding A, with about a thousandth of a joule in its prongs',
  },
  {
    id: 'swing',
    name: 'child on a swing',
    // 25 kg on 2.2 m ropes swinging to 30°: mgl(1 − cos 30°).
    frequency: Math.sqrt(9.80665 / 2.2) / (2 * Math.PI),
    energy: 25 * 9.80665 * 2.2 * (1 - Math.cos(Math.PI / 6)),
    about: 'a 25 kg child on 2.2 m ropes, swinging 30° each way',
  },
];

// ---------------------------------------------------------------------------
// The blur
// ---------------------------------------------------------------------------

/** Heisenberg’s floor: the least spread of speed for a spread of position, ħ/2mΔx. */
export const leastSpeedSpread = (mass: number, dx: number) => HBAR / (2 * mass * dx);

/** Width at time t of a free packet that began at its narrowest, dx. */
export function spreadWidth(mass: number, dx: number, t: number): number {
  return Math.hypot(dx, leastSpeedSpread(mass, dx) * t);
}

/** Time for a free packet to grow from dx to a width `size` (dx < size). */
export function timeToSpread(mass: number, dx: number, size: number): number {
  return Math.sqrt((size - dx) * (size + dx)) / leastSpeedSpread(mass, dx);
}

export interface Blurred {
  id: string;
  name: string;
  mass: number;
  size: number;
}

export const BLURRED: Blurred[] = [
  { id: 'electron', name: 'electron (in an atom’s width)', mass: ELECTRON_MASS, size: 1e-10 },
  { id: 'atom', name: 'helium atom', mass: 4.002602 * DALTON, size: 2.8e-10 },
  { id: 'sand', name: 'grain of sand', mass: 3.5e-7, size: 6.3e-4 },
  { id: 'ball', name: 'tennis ball', mass: 0.057, size: 0.067 },
];

// ---------------------------------------------------------------------------
// How the classical world comes back: a wave packet in a well
// ---------------------------------------------------------------------------

/** In-place radix-2 FFT (forward: e^{−ikx}). Length a power of two. */
function fft(re: Float64Array, im: Float64Array, inverse: boolean): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / len;
    const half = len >> 1;
    for (let k = 0; k < half; k++) {
      const wr = Math.cos(angle * k);
      const wi = Math.sin(angle * k);
      for (let i = k; i < n; i += len) {
        const j = i + half;
        const tr = re[j] * wr - im[j] * wi;
        const ti = re[j] * wi + im[j] * wr;
        re[j] = re[i] - tr;
        im[j] = im[i] - ti;
        re[i] += tr;
        im[i] += ti;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/**
 * A wave packet in the well V = ½x² + ¼βx⁴, in units of the classical
 * amplitude and of the radian of small swings. The one number left over is
 * ħ in those units, ħ/(mωA²): the heavier the particle, the smaller it is.
 */
export interface Packet {
  hbar: number;
  beta: number;
  x0: number;
  dx: number;
  n: number;
  dt: number;
  t: number;
  re: Float64Array;
  im: Float64Array;
  /** Phases of half a potential step and a whole kinetic step. */
  vRe: Float64Array;
  vIm: Float64Array;
  kRe: Float64Array;
  kIm: Float64Array;
}

const wellForce = (beta: number, x: number) => -x - beta * x * x * x;

/**
 * A Gaussian at rest at x = 1. `squeeze` = 1 is the width of the ground state,
 * which never changes in a harmonic well; anything else makes the packet breathe.
 */
export function newPacket({
  hbar,
  beta = 0,
  squeeze = 1,
  n = 1024,
  dt = Math.PI / 600,
}: {
  hbar: number;
  beta?: number;
  squeeze?: number;
  n?: number;
  dt?: number;
}): Packet {
  const sigma = squeeze * Math.sqrt(hbar / 2);
  // Wide enough for the packet’s tails, and fine enough for its momentum.
  const reach = 1 + 8 * Math.max(Math.sqrt(hbar / 2), sigma, hbar / (2 * sigma));
  const dx = (2 * reach) / n;
  const x0 = -reach;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  let norm = 0;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * dx;
    re[i] = Math.exp(-((x - 1) ** 2) / (4 * sigma * sigma));
    norm += re[i] * re[i] * dx;
  }
  for (let i = 0; i < n; i++) re[i] /= Math.sqrt(norm);
  const vRe = new Float64Array(n);
  const vIm = new Float64Array(n);
  const kRe = new Float64Array(n);
  const kIm = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * dx;
    const v = (-(0.5 * x * x + 0.25 * beta * x ** 4) * dt) / (2 * hbar);
    vRe[i] = Math.cos(v);
    vIm[i] = Math.sin(v);
    const k = ((i < n / 2 ? i : i - n) * 2 * Math.PI) / (n * dx);
    const phase = (-hbar * k * k * dt) / 2;
    kRe[i] = Math.cos(phase);
    kIm[i] = Math.sin(phase);
  }
  return { hbar, beta, x0, dx, n, dt, t: 0, re, im, vRe, vIm, kRe, kIm };
}

function rotatePhases(p: Packet, cos: Float64Array, sin: Float64Array): void {
  const { re, im } = p;
  for (let i = 0; i < p.n; i++) {
    const r = re[i];
    re[i] = r * cos[i] - im[i] * sin[i];
    im[i] = r * sin[i] + im[i] * cos[i];
  }
}

/** One split-step (Strang) of Schrödinger’s equation: unitary, second order in dt. */
export function stepPacket(p: Packet): void {
  rotatePhases(p, p.vRe, p.vIm);
  fft(p.re, p.im, false);
  rotatePhases(p, p.kRe, p.kIm);
  fft(p.re, p.im, true);
  rotatePhases(p, p.vRe, p.vIm);
  p.t += p.dt;
}

export interface PacketReading {
  norm: number;
  mean: number;
  width: number;
  /** The force averaged over the packet, and the force at its centre. */
  meanForce: number;
  forceAtMean: number;
}

export function readPacket(p: Packet): PacketReading {
  let norm = 0;
  let mean = 0;
  let square = 0;
  let force = 0;
  for (let i = 0; i < p.n; i++) {
    const x = p.x0 + i * p.dx;
    const w = (p.re[i] * p.re[i] + p.im[i] * p.im[i]) * p.dx;
    norm += w;
    mean += w * x;
    square += w * x * x;
    force += w * wellForce(p.beta, x);
  }
  mean /= norm;
  return {
    norm,
    mean,
    width: Math.sqrt(Math.max(0, square / norm - mean * mean)),
    meanForce: force / norm,
    forceAtMean: wellForce(p.beta, mean),
  };
}

/** The classical particle released at rest from x = 1 in the same well, by one velocity-Verlet step. */
export function stepClassical(q: number[], v: number[], beta: number, h: number): void {
  verletStep(
    (at, out) => {
      out[0] = wellForce(beta, at[0]);
    },
    q,
    v,
    h,
  );
}

/** The trap of the demo: a 10 kHz well with a swing of one micrometre. */
export const TRAP = { frequency: 10_000, amplitude: 1e-6 };

/** ħ in the trap’s own units, for a particle of `daltons`. */
export const trapHbar = (daltons: number) =>
  HBAR / (daltons * DALTON * 2 * Math.PI * TRAP.frequency * TRAP.amplitude ** 2);

// ---------------------------------------------------------------------------
// The map of mechanics
// ---------------------------------------------------------------------------

export type Regime = 'classical' | 'relativistic' | 'quantum' | 'field';

export interface MapEntry {
  id: string;
  name: string;
  /** kg, m/s, m. */
  mass: number;
  speed: number;
  length: number;
  /** What the length and the speed are of. */
  lengthOf: string;
  speedOf: string;
  /** The gravity it feels: GM of the source (m³/s²), the distance from its centre (m), and its name. */
  gm: number;
  distance: number;
  gravityOf: string;
  /** Which theory it needs at the default tolerance, and whether that includes general relativity. */
  regime: Regime;
  strongGravity: boolean;
  why: string;
  /** Lessons of this module that describe it. */
  lessons: string[];
  source: string;
  sourceName: string;
}

export interface MapNumbers {
  beta: number;
  /** Error of Newton’s kinetic energy: ¾v²/c² when small. */
  fast: number;
  /** ħ/(momentum × length): one over the number of quanta of action in the motion. */
  small: number;
  /** GM/rc². */
  compact: number;
}

export function mapNumbers(entry: Pick<MapEntry, 'mass' | 'speed' | 'length' | 'gm' | 'distance'>): MapNumbers {
  const beta = entry.speed / LIGHT;
  const x = momentumFromBeta(beta);
  return {
    beta,
    fast: kineticError(x),
    small: HBAR / (entry.mass * LIGHT * x * entry.length),
    compact: entry.gm / (entry.distance * LIGHT * LIGHT),
  };
}

export function classify(numbers: MapNumbers, tolerance: number): { regime: Regime; strongGravity: boolean } {
  const fast = numbers.fast > tolerance;
  const small = numbers.small > tolerance;
  return {
    regime: fast ? (small ? 'field' : 'relativistic') : small ? 'quantum' : 'classical',
    strongGravity: numbers.compact > tolerance,
  };
}

export const DEFAULT_TOLERANCE = 1e-4;

/** The speed (as a fraction of c) below which a body of mass m and length L is quantum at a tolerance. */
export const quantumBoundary = (mass: number, length: number, tolerance: number) =>
  betaFromMomentum(HBAR / (tolerance * mass * LIGHT * length));

/** Mass of a lump of ordinary matter (the density of water) of a given size. */
export const lumpMass = (length: number) => 1000 * length ** 3;

/** GM/rc² at the surface of a ball of that matter of radius `length`. */
export const lumpCompactness = (length: number) =>
  (G_NEWTON * (4 / 3) * Math.PI * 1000 * length * length) / (LIGHT * LIGHT);

const CODATA = 'https://physics.nist.gov/cuu/Constants/';
const EARTH_SURFACE = { gm: GM_EARTH, distance: EARTH_RADIUS, gravityOf: 'the Earth’s, at its surface' };
const AU = 1.495978707e11;
const LHC_MOMENTUM = momentumFromEnergy(6.8e12, PROTON_MASS);
const LHC_SPEED = LIGHT * betaFromMomentum(LHC_MOMENTUM);
const KILOPARSEC = 3.0856775814913673e19;
const ISS_RADIUS = EARTH_RADIUS + 4.1e5;

export const CATALOGUE: MapEntry[] = [
  {
    id: 'lhc-collision',
    name: 'Making a Higgs boson in the LHC',
    mass: PROTON_MASS,
    speed: LHC_SPEED,
    length: (HBAR * LIGHT) / (125e9 * ELECTRON_VOLT),
    lengthOf: 'ħc over the energy of a Higgs boson, 125 GeV',
    speedOf: 'of the colliding protons, at 6.8 TeV',
    ...EARTH_SURFACE,
    regime: 'field',
    strongGravity: false,
    why: 'Both small and fast: the violent collisions probe lengths hundreds of times shorter than a proton. New particles are made from the energy, which only quantum field theory can describe. The conservation laws of energy and momentum still hold to the last digit anyone can measure, and are how the debris is read.',
    lessons: ['momentum-and-collisions', 'symmetry-and-conservation'],
    source: 'https://home.cern/science/accelerators/large-hadron-collider/',
    sourceName: 'CERN, the Large Hadron Collider',
  },
  {
    id: 'lhc-ring',
    name: 'A proton going round the LHC',
    mass: PROTON_MASS,
    speed: LHC_SPEED,
    length: 26_659 / (2 * Math.PI),
    lengthOf: 'radius of the ring',
    speedOf: 'at 6.8 TeV',
    ...EARTH_SURFACE,
    regime: 'relativistic',
    strongGravity: false,
    why: 'The same proton, asked a different question. Steering it round a 27-kilometre ring needs no quantum mechanics at all: it follows a definite path, with Einstein’s momentum in place of mv.',
    lessons: ['rotation', 'momentum-and-collisions'],
    source: 'https://home.cern/science/accelerators/large-hadron-collider/',
    sourceName: 'CERN, the Large Hadron Collider',
  },
  {
    id: 'hydrogen',
    name: 'The electron in a hydrogen atom',
    mass: ELECTRON_MASS,
    speed: FINE_STRUCTURE * LIGHT,
    length: BOHR_RADIUS,
    lengthOf: 'Bohr radius',
    speedOf: 'typical speed, αc',
    ...EARTH_SURFACE,
    regime: 'quantum',
    strongGravity: false,
    why: 'Its momentum times its distance from the proton is one ħ: the motion is a single quantum of action, and no classical orbit survives. It is also fast enough that at a tolerance of one part in a million relativity shows, as the fine structure of its spectrum.',
    lessons: ['gravity-and-orbits', 'phase-space'],
    source: CODATA,
    sourceName: 'CODATA 2022 constants, NIST',
  },
  {
    id: 'c60',
    name: 'A C₆₀ molecule in an interferometer',
    mass: 1.2e-24,
    speed: 200,
    length: 1e-9,
    lengthOf: 'diameter of the molecule',
    speedOf: 'most probable speed in the beam',
    ...EARTH_SURFACE,
    regime: 'quantum',
    strongGravity: false,
    why: 'Sixty carbon atoms, 700 times heavier than a hydrogen atom, and still seen to pass a grating as a wave. Its wavelength of 2.8 picometres is several hundred times smaller than the molecule itself.',
    lessons: ['describing-motion', 'least-action'],
    source: 'https://doi.org/10.1038/44348',
    sourceName: 'Arndt et al., Nature 401, 680 (1999)',
  },
  {
    id: 'cluster',
    name: 'A sodium cluster in an interferometer',
    mass: 172_000 * DALTON,
    speed: 160,
    length: 8e-9,
    lengthOf: 'diameter of the cluster',
    speedOf: 'speed in the beam',
    ...EARTH_SURFACE,
    regime: 'classical',
    strongGravity: false,
    why: 'More than 7,000 atoms, and the heaviest thing yet shown to interfere, in an experiment reported in January 2026. By this chart’s rough measure it is classical to a few parts in ten million; the interferometer was built to notice the rest. Where the line falls depends on how hard you look.',
    lessons: ['describing-motion', 'least-action'],
    source: 'https://doi.org/10.1038/s41586-025-09917-9',
    sourceName: 'Pedalino et al., Nature 649, 866 (2026)',
  },
  {
    id: 'bacterium',
    name: 'A swimming bacterium',
    mass: 1e-15,
    speed: 3e-5,
    length: 2e-6,
    lengthOf: 'length of the cell',
    speedOf: 'swimming speed of E. coli',
    ...EARTH_SURFACE,
    regime: 'classical',
    strongGravity: false,
    why: 'Small to us, but its motion already holds hundreds of millions of quanta of action. What disturbs a bacterium’s path is the jostling of water molecules, not quantum mechanics.',
    lessons: ['force-and-newtons-laws', 'work-and-energy'],
    source: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=109418',
    sourceName: 'BioNumbers 109418 (speed), 101789 (mass)',
  },
  {
    id: 'cricket',
    name: 'The fastest cricket ball',
    mass: 0.16,
    speed: 161.3 / 3.6,
    length: 0.072,
    lengthOf: 'diameter of the ball',
    speedOf: 'record delivery, 2003',
    ...EARTH_SURFACE,
    regime: 'classical',
    strongGravity: false,
    why: 'Newton’s home ground. Air resistance and swing matter enormously; relativity and quantum mechanics change nothing in the first thirteen digits.',
    lessons: ['describing-motion', 'force-and-newtons-laws', 'work-and-energy', 'momentum-and-collisions'],
    source: 'https://www.guinnessworldrecords.com/world-records/fastest-bowl-of-a-cricket-ball',
    sourceName: 'Guinness World Records',
  },
  {
    id: 'car',
    name: 'A car on a motorway',
    mass: 1500,
    speed: 31.3,
    length: 4.5,
    lengthOf: 'length of a typical car',
    speedOf: '70 mph',
    ...EARTH_SURFACE,
    regime: 'classical',
    strongGravity: false,
    why: 'Newton’s error in its kinetic energy is below one part in a hundred million million. No measurement of a car could ever show it.',
    lessons: ['describing-motion', 'force-and-newtons-laws', 'work-and-energy', 'momentum-and-collisions', 'rotation'],
    source: 'https://www.gov.uk/speed-limits',
    sourceName: 'UK speed limits (mass and length are typical)',
  },
  {
    id: 'airliner',
    name: 'A jet airliner',
    mass: 79_000,
    speed: 230,
    length: 37.57,
    lengthOf: 'length of an A320neo',
    speedOf: 'cruise, about Mach 0.78',
    ...EARTH_SURFACE,
    regime: 'classical',
    strongGravity: false,
    why: 'Designed, flown and navigated with Newton’s laws. Even so, atomic clocks carried round the world on airliners in 1971 came back tens to hundreds of nanoseconds out, as relativity said they would.',
    lessons: ['force-and-newtons-laws', 'work-and-energy', 'moving-frames'],
    source: 'https://aircraft.airbus.com/en/aircraft/a320-the-most-successful-aircraft-family-ever/a320neo',
    sourceName: 'Airbus, A320neo',
  },
  {
    id: 'iss',
    name: 'The International Space Station',
    mass: 419_725,
    speed: Math.sqrt(GM_EARTH / ISS_RADIUS),
    length: 109,
    lengthOf: 'end to end',
    speedOf: 'circular orbit 410 km up',
    gm: GM_EARTH,
    distance: ISS_RADIUS,
    gravityOf: 'the Earth’s, in orbit',
    regime: 'classical',
    strongGravity: false,
    why: 'Newton’s law of gravity flies it. Its clocks lose a few tens of microseconds a day: easily measured, and far too little to matter to its path.',
    lessons: ['gravity-and-orbits', 'rotation', 'spinning-bodies', 'moving-frames'],
    source: 'https://www.nasa.gov/international-space-station/space-station-facts-and-figures/',
    sourceName: 'NASA, station facts and figures',
  },
  {
    id: 'gps',
    name: 'A GPS satellite',
    mass: 1500,
    speed: Math.sqrt(GM_EARTH / GPS_RADIUS),
    length: GPS_RADIUS,
    lengthOf: 'radius of its orbit',
    speedOf: 'in its orbit',
    gm: GM_EARTH,
    distance: GPS_RADIUS,
    gravityOf: 'the Earth’s, in orbit',
    regime: 'classical',
    strongGravity: false,
    why: 'Newton gets its position right; its clock is another matter. The system’s timekeeping is good to parts in 10¹³, and at that tolerance a correction of 4.5 parts in 10¹⁰ is enormous.',
    lessons: ['gravity-and-orbits', 'rotation'],
    source: 'https://physicstoday.aip.org/features/relativity-and-the-global-positioning-system',
    sourceName: 'Ashby, Physics Today (mass: GPS IIF, rounded)',
  },
  {
    id: 'moon',
    name: 'The Moon',
    mass: 7.346e22,
    speed: 1022,
    length: 1.7374e6,
    lengthOf: 'radius of the Moon',
    speedOf: 'in its orbit',
    gm: GM_EARTH,
    distance: 3.844e8,
    gravityOf: 'the Earth’s, at the Moon',
    regime: 'classical',
    strongGravity: false,
    why: 'The body Newton tested his law on. Its distance is now measured by laser to millimetres, and at that precision the small relativistic terms have to be included.',
    lessons: ['gravity-and-orbits', 'rotation', 'symmetry-and-conservation'],
    source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
    sourceName: 'NASA, Moon fact sheet',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    mass: 3.301e23,
    speed: 47_360,
    length: 2.4397e6,
    lengthOf: 'radius of the planet',
    speedOf: 'mean orbital speed',
    gm: GM_SUN,
    distance: MERCURY.a,
    gravityOf: 'the Sun’s, at Mercury',
    regime: 'classical',
    strongGravity: false,
    why: 'Off by a few parts in a hundred million: nothing in one orbit, but the error adds up, and after a century it is 43 arcseconds. That was the first crack anyone found in Newton’s gravity.',
    lessons: ['gravity-and-orbits', 'symmetry-and-conservation'],
    source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html',
    sourceName: 'NASA, Mercury fact sheet',
  },
  {
    id: 'parker',
    name: 'The Parker Solar Probe',
    mass: 685,
    speed: 430_000 * 0.44704,
    length: 3,
    lengthOf: 'about the size of a small car',
    speedOf: 'record speed, 24 December 2024, matched since',
    gm: GM_SUN,
    distance: 6.957e8 + 6.2e9,
    gravityOf: 'the Sun’s, at closest approach',
    regime: 'classical',
    strongGravity: false,
    why: 'The fastest thing people have built moves at a fifteen-hundredth of the speed of light, where Newton’s kinetic energy is out by three parts in ten million.',
    lessons: ['gravity-and-orbits', 'work-and-energy', 'momentum-and-collisions'],
    source: 'https://science.nasa.gov/blogs/parker-solar-probe/2026/09/10/after-latest-swing-past-sun-nasas-parker-solar-probe-checks-in/',
    sourceName: 'NASA, Parker Solar Probe, September 2026',
  },
  {
    id: 'galaxy',
    name: 'The Milky Way, at the Sun',
    mass: 1.5e12 * SOLAR_MASS,
    speed: 229_000,
    length: 8.122 * KILOPARSEC,
    lengthOf: 'the Sun’s distance from the centre',
    speedOf: 'speed of the Sun’s circular orbit',
    gm: 229_000 ** 2 * 8.122 * KILOPARSEC,
    distance: 8.122 * KILOPARSEC,
    gravityOf: 'that needed to hold the Sun in orbit',
    regime: 'classical',
    strongGravity: false,
    why: 'Slow and diffuse, so Newton’s gravity should be good to a part in a million. It then demands far more mass than can be seen, which is the case for dark matter (or, some argue, for changing the law).',
    lessons: ['gravity-and-orbits', 'phase-space', 'rotation'],
    source: 'https://arxiv.org/abs/1810.09466',
    sourceName: 'Eilers et al. (2019); total mass, NASA/ESA 2019',
  },
  {
    id: 's2',
    name: 'The star S2 near the Galaxy’s black hole',
    mass: 10 * SOLAR_MASS,
    speed: 7.65e6,
    length: 120 * AU,
    lengthOf: 'closest approach to the black hole',
    speedOf: 'at closest approach, 2018',
    gm: 4e6 * GM_SUN,
    distance: 120 * AU,
    gravityOf: 'the black hole’s, at closest approach',
    regime: 'relativistic',
    strongGravity: true,
    why: 'At closest approach it passes 2.5% of the speed of light. Its ellipse turns by about 12 arcminutes every orbit, measured in 2020: Mercury’s effect, thousands of times larger.',
    lessons: ['gravity-and-orbits', 'symmetry-and-conservation'],
    source: 'https://arxiv.org/abs/1807.09409',
    sourceName: 'GRAVITY Collaboration (2018, 2020); star’s mass approximate',
  },
  {
    id: 'surface',
    name: 'The surface of a neutron star',
    mass: 2.08 * SOLAR_MASS,
    speed: 2 * Math.PI * 12.4e3 * 346.5,
    length: 12.4e3,
    lengthOf: 'radius of PSR J0740+6620',
    speedOf: 'equator, at 346.5 turns a second',
    gm: 2.08 * GM_SUN,
    distance: 12.4e3,
    gravityOf: 'its own, at the surface',
    regime: 'relativistic',
    strongGravity: true,
    why: 'Two Suns’ mass in a ball the size of a city. GM/rc² is a quarter; a black hole would be a half. Newton’s gravity is not a small error here, it is the wrong theory.',
    lessons: ['rotation', 'gravity-and-orbits'],
    source: 'https://arxiv.org/abs/2406.14466',
    sourceName: 'Salmi et al. (2024); spin, Cromartie et al. (2019)',
  },
  {
    id: 'pulsar',
    name: 'The fastest-spinning pulsar',
    mass: 1.4 * SOLAR_MASS,
    speed: 2 * Math.PI * 12e3 * 716,
    length: 12e3,
    lengthOf: 'assumed radius (measured: under 16 km)',
    speedOf: 'equator, at 716 turns a second',
    gm: 1.4 * GM_SUN,
    distance: 12e3,
    gravityOf: 'its own, at the surface',
    regime: 'relativistic',
    strongGravity: true,
    why: 'PSR J1748−2446ad turns 716 times a second, so its equator moves at about a sixth of the speed of light. Conservation of angular momentum, unchanged, is how it came to spin so fast.',
    lessons: ['rotation', 'symmetry-and-conservation'],
    source: 'https://arxiv.org/abs/astro-ph/0601337',
    sourceName: 'Hessels et al. (2006); mass typical',
  },
];

// ---------------------------------------------------------------------------
// What gave way, what survived, what is still open
// ---------------------------------------------------------------------------

interface Place {
  name: string;
  route: string;
}

export interface Idea {
  idea: string;
  fate: string;
  /** The lesson of this module where the reader met it. */
  lesson: string;
  /** Where it lives on. */
  elsewhere: Place;
}

const RELATIVITY: Place = { name: 'Relativity', route: '/relativity/lorentz' };

export const GAVE_WAY: Idea[] = [
  {
    idea: 'One time for everyone',
    fate: 'Moving clocks and clocks deep in gravity run slow.',
    lesson: 'describing-motion',
    elsewhere: RELATIVITY,
  },
  {
    idea: 'Velocities add',
    fate: 'They combine as (u + v)/(1 + uv/c²), and nothing overtakes light.',
    lesson: 'moving-frames',
    elsewhere: { name: 'Relativity', route: '/relativity/speed-of-light' },
  },
  {
    idea: 'Force acting instantly at a distance',
    fate: 'Influences travel through fields, no faster than light.',
    lesson: 'gravity-and-orbits',
    elsewhere: { name: 'Electromagnetism', route: '/electromagnetism/em-waves' },
  },
  {
    idea: 'A particle has a definite path',
    fate: 'It has a wave that takes every path; one path stands out when the action is large.',
    lesson: 'describing-motion',
    elsewhere: { name: 'Quantum Mechanics', route: '/quantum-mechanics/the-wave-function' },
  },
  {
    idea: 'Mass is fixed, and separate from energy',
    fate: 'A body’s mass counts the energy inside it: E = mc².',
    lesson: 'momentum-and-collisions',
    elsewhere: { name: 'Particle Physics', route: '/particle-physics/collider-physics' },
  },
];

export const SURVIVED: Idea[] = [
  {
    idea: 'Conservation of energy, momentum and angular momentum',
    fate: 'Exact in quantum mechanics and in special relativity. In the curved, expanding universe of general relativity they hold locally, and a total energy for everything cannot always be defined.',
    lesson: 'symmetry-and-conservation',
    elsewhere: { name: 'Particle Physics', route: '/particle-physics/conservation-laws' },
  },
  {
    idea: 'Symmetry implies conservation',
    fate: 'Noether’s theorem became the way theories of matter are built.',
    lesson: 'symmetry-and-conservation',
    elsewhere: { name: 'Quantum Field Theory', route: '/quantum-field-theory/gauge-symmetry' },
  },
  {
    idea: 'The action principle',
    fate: 'Every fundamental theory we have is written as an action.',
    lesson: 'least-action',
    elsewhere: { name: 'Quantum Field Theory', route: '/quantum-field-theory/the-path-integral' },
  },
  {
    idea: 'Phase space',
    fate: 'Its cells have the size of Planck’s constant, which is how quantum states are counted.',
    lesson: 'phase-space',
    elsewhere: { name: 'Quantum Mechanics', route: '/quantum-mechanics/position-and-momentum' },
  },
  {
    idea: 'The Hamiltonian',
    fate: 'The same function of position and momentum drives Schrödinger’s equation.',
    lesson: 'phase-space',
    elsewhere: { name: 'Quantum Field Theory', route: '/quantum-field-theory/fields-from-oscillators' },
  },
];

export interface OpenQuestion {
  title: string;
  text: string;
  lesson: string;
  elsewhere?: Place;
  source: string;
  sourceName: string;
}

export const OPEN: OpenQuestion[] = [
  {
    title: 'Turbulence',
    text: 'The equations of a flowing liquid are Newton’s second law, complete by the 1840s. Nobody can derive from them, without fitted numbers, how strongly a fast river or a pipe will resist or mix.',
    lesson: 'force-and-newtons-laws',
    elsewhere: { name: 'Fluids', route: '/fluids/turbulence' },
    source: 'https://arxiv.org/abs/2404.10084',
    sourceName: 'Eyink, Onsager’s ideal turbulence theory (2024)',
  },
  {
    title: 'The long-term fate of the solar system',
    text: 'The inner planets are chaotic over millions of years. In a study of 2,501 nearly identical starts run for 5 billion years, about 1% ended with Mercury’s orbit stretched so far that collisions became possible. Relativity’s small correction was included, and it steadies Mercury; the chaos is Newton’s.',
    lesson: 'chaos',
    source: 'https://doi.org/10.1038/nature08096',
    sourceName: 'Laskar and Gastineau, Nature 459, 817 (2009)',
  },
  {
    title: 'Sand, snow and grain',
    text: 'Each grain obeys Newton’s laws. There is still no agreed law for a heap of them, which can be solid, liquid and gas within a metre, and can jam without warning.',
    lesson: 'force-and-newtons-laws',
    source: 'https://doi.org/10.1016/j.crhy.2015.02.001',
    sourceName: 'Behringer, Comptes Rendus Physique 16, 10 (2015)',
  },
  {
    title: 'Three bodies and more',
    text: 'Two bodies under gravity trace conics; for three there is no general formula, and new kinds of motion are still being found. In 2020 it was proved that four bodies can fling themselves to infinity in a finite time without ever colliding.',
    lesson: 'gravity-and-orbits',
    source: 'https://doi.org/10.4310/ACTA.2020.v224.n2.a2',
    sourceName: 'Xue, Acta Mathematica 224, 253 (2020)',
  },
];
