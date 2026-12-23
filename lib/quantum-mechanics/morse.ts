/**
 * A bond as P. M. Morse's potential of 1929, D(1 − e^(−a(r − r₀)))² − D, whose levels are known exactly:
 * E(v) = ωₑ(v + ½) − ωₑxₑ(v + ½)² above the bottom. The two measured constants fix D and a.
 */
import type { Diatomic } from './data/molecules';
import { H2M, WAVENUMBERS } from './units';

export interface Morse {
  /** Depth, eV. */
  D: number;
  /** 1/nm. */
  a: number;
  /** nm. */
  r0: number;
  /** Reduced mass, electron masses. */
  mass: number;
}

/** Reduced mass from the measured rotation constant: Bₑ = ħ²/2μrₑ². */
export const massFromRotation = (d: Diatomic) => H2M / ((d.Be / WAVENUMBERS) * d.re * d.re);

export function morseOf(d: Diatomic): Morse {
  const mass = massFromRotation(d);
  const anharmonic = d.wexe / WAVENUMBERS;
  // ωₑxₑ = a²ħ²/2μ and D = ωₑ²/4ωₑxₑ.
  return { D: (d.we / WAVENUMBERS) ** 2 / (4 * anharmonic), a: Math.sqrt((anharmonic * mass) / H2M), r0: d.re, mass };
}

/** Potential in eV measured from the bottom of the well. */
export const morsePotential = (m: Morse, r: number) => m.D * (1 - Math.exp(-m.a * (r - m.r0))) ** 2;

/** Level v above the bottom, eV. */
export const morseLevel = (m: Morse, v: number) => {
  const step = (H2M / m.mass) * m.a * m.a;
  const w = 2 * Math.sqrt(m.D * step);
  return w * (v + 0.5) - step * (v + 0.5) ** 2;
};

/** How many levels the well holds. */
export const morseCount = (m: Morse) => Math.floor(Math.sqrt((m.D * m.mass) / H2M) / m.a + 0.5);

/** Curvature of the well at its bottom, eV/nm²: the spring constant of the bond. */
export const stiffness = (m: Morse) => 2 * m.D * m.a * m.a;
