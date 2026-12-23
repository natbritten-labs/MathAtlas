/** Electrons filling the bands of a crystal, and the gaps of some real ones. */
import { BOLTZMANN, HC } from './units';

/** Chance that a state at energy E is occupied at temperature T, with the Fermi level at mu (eV). */
export function occupation(E: number, mu: number, kelvin: number): number {
  if (!(kelvin > 0)) return E < mu ? 1 : E > mu ? 0 : 0.5;
  return 1 / (1 + Math.exp(Math.min(700, (E - mu) / (BOLTZMANN * kelvin))));
}

/** The Fermi level that makes the occupations of these states add up to `electrons` (two per state). */
export function fermiLevel(states: ArrayLike<number>, electrons: number, kelvin: number): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < states.length; i++) {
    lo = Math.min(lo, states[i]);
    hi = Math.max(hi, states[i]);
  }
  lo -= 10;
  hi += 10;
  const count = (mu: number) => {
    let s = 0;
    for (let i = 0; i < states.length; i++) s += 2 * occupation(states[i], mu, kelvin);
    return s;
  };
  for (let i = 0; i < 100; i++) {
    const mid = 0.5 * (lo + hi);
    if (count(mid) < electrons) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/** The Boltzmann factor that rules how many electrons cross a gap, exp(−gap/2kT). */
export const gapFactor = (gap: number, kelvin: number) => Math.exp(-gap / (2 * BOLTZMANN * kelvin));

/** Longest wavelength (nm) of light with enough energy to lift an electron across a gap. */
export const absorptionEdge = (gap: number) => HC / gap;

/**
 * Gaps at 300 K, eV: Ioffe Institute, "New Semiconductor Materials" archive (ioffe.ru/SVA/NSM),
 * retrieved 23 December 2026. Facts quoted with that citation.
 */
export const REAL_GAPS: { name: string; gap: number }[] = [
  { name: 'Germanium', gap: 0.66 },
  { name: 'Silicon', gap: 1.12 },
  { name: 'Gallium arsenide', gap: 1.42 },
  { name: 'Diamond', gap: 5.5 },
];
