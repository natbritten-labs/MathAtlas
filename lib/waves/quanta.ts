/**
 * Where waves meet quanta: photon energies and the photoelectric effect, single particles landing
 * one at a time with the probabilities a wave predicts, and de Broglie wavelengths of matter.
 */
import { apertureIntensity } from './interference';

/** Planck constant (J s), elementary charge (C), electron mass (kg), atomic mass unit (kg): SI 2019 / CODATA 2018. */
export const PLANCK = 6.62607015e-34;
export const ELEMENTARY_CHARGE = 1.602176634e-19;
export const ELECTRON_MASS = 9.1093837015e-31;
export const NEUTRON_MASS = 1.67492749804e-27;
export const ATOMIC_MASS_UNIT = 1.6605390666e-27;
const C = 299792458;

/** Energy of a photon of wavelength λ (nm) in electronvolts: hc/λ ≈ 1239.84 / λ. */
export function photonEnergyEv(nm: number): number {
  return (PLANCK * C) / (nm * 1e-9) / ELEMENTARY_CHARGE;
}

/** Longest wavelength (nm) that can free an electron from a metal of work function φ (eV). */
export function thresholdWavelength(phi: number): number {
  return (PLANCK * C) / (phi * ELEMENTARY_CHARGE) / 1e-9;
}

/**
 * Einstein's photoelectric equation: the most energetic electrons leave with E = hf − φ (eV), or
 * none leave if that is negative, whatever the intensity.
 */
export function maxKineticEnergy(nm: number, phi: number): number {
  return Math.max(0, photonEnergyEv(nm) - phi);
}

/** Photons per second in a beam of the given power (W) and wavelength (nm). */
export function photonRate(watts: number, nm: number): number {
  return watts / (photonEnergyEv(nm) * ELEMENTARY_CHARGE);
}

/**
 * Least-squares line through points (x, y): slope and intercept. Used to recover h/e from stopping
 * voltages against frequency, as Millikan did in 1916.
 */
export function fitLine(points: readonly [number, number][]): { slope: number; intercept: number } {
  const n = points.length;
  if (n < 2) return { slope: NaN, intercept: NaN };
  const mx = points.reduce((s, p) => s + p[0], 0) / n;
  const my = points.reduce((s, p) => s + p[1], 0) / n;
  let num = 0;
  let den = 0;
  for (const [x, y] of points) {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  }
  const slope = den > 0 ? num / den : NaN;
  return { slope, intercept: my - slope * mx };
}

// ---------------------------------------------------------------------------
// One particle at a time
// ---------------------------------------------------------------------------

/**
 * Probability density on a far screen for a double slit (slit width a, separation d, wavelength
 * λ), as a table over `bins` equal steps of sin θ from −range to range. With `whichPath` the
 * particle's path is known, the two slits no longer interfere, and the density is the sum of the
 * two single-slit patterns.
 */
export function doubleSlitDensity(a: number, d: number, wavelength: number, range: number, bins: number, whichPath: boolean): Float64Array {
  const out = new Float64Array(bins);
  const left: [number, number][] = [[-d / 2 - a / 2, -d / 2 + a / 2]];
  const right: [number, number][] = [[d / 2 - a / 2, d / 2 + a / 2]];
  let total = 0;
  for (let b = 0; b < bins; b++) {
    const s = -range + ((b + 0.5) * 2 * range) / bins;
    const theta = Math.asin(Math.max(-1, Math.min(1, s)));
    const v = whichPath
      ? apertureIntensity(theta, wavelength, left) + apertureIntensity(theta, wavelength, right)
      : apertureIntensity(theta, wavelength, [...left, ...right]);
    out[b] = v;
    total += v;
  }
  for (let b = 0; b < bins; b++) out[b] /= total;
  return out;
}

/** Cumulative table for sampling from a discrete density. */
export function cumulative(density: ArrayLike<number>): Float64Array {
  const out = new Float64Array(density.length);
  let s = 0;
  for (let i = 0; i < density.length; i++) {
    s += density[i];
    out[i] = s;
  }
  for (let i = 0; i < out.length; i++) out[i] /= s || 1;
  return out;
}

/** Draw a bin from a cumulative table with a uniform random number u in [0, 1). */
export function sampleBin(cdf: ArrayLike<number>, u: number): number {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cdf[mid] < u) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// ---------------------------------------------------------------------------
// Matter waves
// ---------------------------------------------------------------------------

/** de Broglie wavelength h/p in metres for mass m (kg) and speed v (m/s), non-relativistic. */
export function deBroglie(mass: number, speed: number): number {
  return PLANCK / (mass * speed);
}

/** Wavelength (m) of a particle of mass m accelerated through V volts with charge e (non-relativistic). */
export function deBroglieFromVoltage(mass: number, volts: number): number {
  return PLANCK / Math.sqrt(2 * mass * ELEMENTARY_CHARGE * volts);
}

/** Relativistically correct electron wavelength (m) after acceleration through V volts. */
export function electronWavelength(volts: number): number {
  const E = ELEMENTARY_CHARGE * volts;
  return PLANCK / Math.sqrt(2 * ELECTRON_MASS * E * (1 + E / (2 * ELECTRON_MASS * C * C)));
}

/** Angle of the first-order peak from a row of scatterers with spacing d: sin θ = λ/d. NaN if none. */
export function firstOrderAngle(wavelength: number, spacing: number): number {
  const s = wavelength / spacing;
  return s > 1 ? NaN : Math.asin(s);
}
