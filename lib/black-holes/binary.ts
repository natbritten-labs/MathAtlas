import { AU, GM_SUN, PARSEC } from './units';
import { eccentricAnomaly } from './kepler';

/**
 * A visible star of mass M1 orbiting an unseen companion of mass M2 (solar masses), period P (days),
 * eccentricity e, inclination i (degrees, 90 is edge-on) and argument of pericentre ω (degrees).
 * Spectra give the star's radial velocity; from its amplitude K and the period follows the mass
 * function f = PK³(1 − e²)^{3/2}/(2πG) = (M2 sin i)³/(M1 + M2)², a lower limit on M2.
 */
export interface Binary {
  M1: number;
  M2: number;
  Pdays: number;
  e: number;
  iDeg: number;
  periDeg: number;
}

const DAY = 86_400;

/** Semi-major axis of the relative orbit, au. */
export function relativeAxis(b: Binary): number {
  const P = b.Pdays * DAY;
  return Math.cbrt((GM_SUN * (b.M1 + b.M2) * P * P) / (4 * Math.PI * Math.PI)) / AU;
}

/** The star's radial-velocity semi-amplitude K, km/s. */
export function semiAmplitude(b: Binary): number {
  const P = b.Pdays * DAY;
  const factor = Math.cbrt((2 * Math.PI * GM_SUN) / P);
  return (factor * b.M2 * Math.sin((b.iDeg * Math.PI) / 180)) / ((b.M1 + b.M2) ** (2 / 3) * Math.sqrt(1 - b.e * b.e)) / 1000;
}

/** The star's radial velocity (km/s) at phase φ ∈ [0, 1) after pericentre. */
export function radialVelocity(b: Binary, phase: number): number {
  const E = eccentricAnomaly(2 * Math.PI * phase, b.e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + b.e) * Math.sin(E / 2), Math.sqrt(1 - b.e) * Math.cos(E / 2));
  const w = (b.periDeg * Math.PI) / 180;
  return semiAmplitude(b) * (Math.cos(w + nu) + b.e * Math.cos(w));
}

/** Mass function from the observables P (days), K (km/s) and e, in solar masses. */
export function massFunction(Pdays: number, K: number, e: number): number {
  return (Pdays * DAY * (K * 1000) ** 3 * (1 - e * e) ** 1.5) / (2 * Math.PI * GM_SUN);
}

/** The smallest M2 consistent with a mass function f and a star of mass M1 (i = 90°), by bisection. */
export function minimumCompanionMass(f: number, M1: number): number {
  let lo = 0;
  let hi = 1;
  const g = (m: number) => m ** 3 / (M1 + m) ** 2 - f;
  while (g(hi) < 0) hi *= 2;
  for (let k = 0; k < 100; k++) {
    const mid = (lo + hi) / 2;
    if (g(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Angular semi-major axis of the visible star's own orbit, seen from distance d (parsecs), in milliarcseconds. */
export function starWobble(b: Binary, dPc: number): number {
  const a1 = (relativeAxis(b) * b.M2) / (b.M1 + b.M2);
  return ((a1 * AU) / (dPc * PARSEC)) * (180 / Math.PI) * 3600 * 1000;
}
