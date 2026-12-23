/**
 * Alpha decay as tunnelling (G. Gamow, 1928; R. W. Gurney and E. U. Condon, 1928). The alpha particle
 * is held in a flat well of the nucleus's radius, then faces the Coulomb repulsion of the other
 * protons. Lengths in femtometres, energies in MeV, times in seconds.
 */
import type { AlphaEmitter } from './data/alpha-emitters';

const HBARC = 197.3269804;
/** e²/4πε₀, MeV·fm. */
const COULOMB = 1.439964548;
const DALTON = 931.49410372;
const ALPHA_MASS = 4.001506179129 * DALTON;
/** fm/s */
const LIGHT = 2.99792458e23;

/** One radius for every nucleus, r₀A^(1/3) summed over daughter and alpha particle. */
export const RADIUS = 1.12;
/** How deep the flat well is taken to be: it sets only how often the particle meets the wall. */
export const WELL_DEPTH = 35;

export interface Barrier {
  /** Charge of the daughter nucleus. */
  Z: number;
  /** Radius where the well ends, fm. */
  R: number;
  /** Radius where the repulsion has fallen to Q and the particle is free, fm. */
  b: number;
  /** Height of the barrier at R, MeV. */
  top: number;
  mass: number;
}

export function barrierOf(Z: number, A: number, Q: number, r0 = RADIUS): Barrier {
  const daughter = A - 4;
  const R = r0 * (Math.cbrt(daughter) + Math.cbrt(4));
  const mass = (ALPHA_MASS * daughter * DALTON) / (ALPHA_MASS + daughter * DALTON);
  return { Z: Z - 2, R, b: (2 * (Z - 2) * COULOMB) / Q, top: (2 * (Z - 2) * COULOMB) / R, mass };
}

/**
 * Gamow's exponent G = 2∫κ dr from R to b, done exactly:
 * G = (2b√(2mQ)/ħ)·[arccos√x − √(x(1 − x))] with x = R/b.
 */
export function gamow(b: Barrier, Q: number): number {
  const x = Math.min(1, b.R / b.b);
  return ((2 * b.b * Math.sqrt(2 * b.mass * Q)) / HBARC) * (Math.acos(Math.sqrt(x)) - Math.sqrt(x * (1 - x)));
}

/** The half-life the model gives, in seconds, with the numbers that make it up. */
export function decay(Z: number, A: number, Q: number, r0 = RADIUS): { halfLife: number; log10: number; G: number; attempts: number; barrier: Barrier } {
  const barrier = barrierOf(Z, A, Q, r0);
  const G = gamow(barrier, Q);
  const speed = LIGHT * Math.sqrt((2 * (Q + WELL_DEPTH)) / barrier.mass);
  const attempts = speed / (2 * barrier.R);
  const log10 = Math.log10(Math.LN2 / attempts) + G * Math.LOG10E;
  return { halfLife: 10 ** log10, log10, G, attempts, barrier };
}

/** Measured half-life for alpha decay alone. */
export const alphaHalfLife = (e: AlphaEmitter) => e.halfLife / e.alphaShare;

/** A time in words, from yoctoseconds to many ages of the universe. */
export function timeInWords(seconds: number): string {
  const units: [number, string][] = [
    [3.15576e16, 'billion years'], [3.15576e13, 'million years'], [3.15576e7, 'years'], [86400, 'days'], [3600, 'hours'], [60, 'minutes'],
    [1, 'seconds'], [1e-3, 'milliseconds'], [1e-6, 'microseconds'], [1e-9, 'nanoseconds'],
  ];
  for (const [size, name] of units) {
    if (seconds >= size) {
      const v = seconds / size;
      if (v >= 1e4 && name !== 'years') return `10^{${Math.round(Math.log10(seconds / 3.15576e7))}} years`;
      return `${v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toPrecision(2)} ${name}`;
    }
  }
  return `10^{${Math.round(Math.log10(seconds)).toString().replace('-', '−')}} seconds`;
}
