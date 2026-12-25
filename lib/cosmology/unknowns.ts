import { OURS, yearsAt } from './universe';

/** Three loose threads: the weight of neutrinos, black holes that came too early, and having one sky only. */

/** Differences of squared masses, eV², from oscillations: NuFIT 6.0, I. Esteban et al., arXiv:2410.05380. */
export const SPLIT = { small: 7.49e-5, normal: 2.513e-3, inverted: 2.484e-3 } as const;
/** Shares of the electron neutrino in the three masses (same source). */
const ELECTRON = [0.68, 0.298, 0.022] as const;
export type Order = 'normal' | 'inverted';
/** The three masses in eV, in the usual order 1, 2, 3, if the lightest one is `lightest`. */
export function neutrinos(lightest: number, order: Order): { masses: [number, number, number]; sum: number; lab: number } {
  const l2 = lightest * lightest;
  let masses: [number, number, number];
  if (order === 'normal') masses = [lightest, Math.sqrt(l2 + SPLIT.small), Math.sqrt(l2 + SPLIT.normal)];
  else {
    // Here the second is the heaviest and the third the lightest.
    const two = l2 + SPLIT.inverted;
    masses = [Math.sqrt(two - SPLIT.small), Math.sqrt(two), lightest];
  }
  return { masses, sum: masses[0] + masses[1] + masses[2], lab: Math.sqrt(masses.reduce((s, m, i) => s + ELECTRON[i] * m * m, 0)) };
}
/** Upper limits: KATRIN on the mass seen in beta decay (90%, arXiv:2406.13516) and DESI with the microwave background on the sum (95%, arXiv:2503.14744). */
export const NEUTRINO_LIMITS = { lab: 0.45, sky: 0.0642 } as const;
/** Share of all matter that is neutrinos, and how much weaker small structures are for it (−8 times the share, a common rule of thumb). */
export function neutrinoEffect(sum: number): { share: number; loss: number } {
  const share = sum / 93.14 / 0.143;
  return { share, loss: 1 - Math.exp(-8 * share) };
}

/** Time in years in which a feeding black hole grows by a factor e at the greatest steady rate, if a share `glow` of what falls in is shone away. */
export const foldTime = (glow: number) => (4.5e8 * glow) / (1 - glow);
/** log₁₀ of the mass at a time (years after the bang) of a seed that started feeding at `start`. */
export const grown = (seed: number, start: number, t: number, pace: number, glow = 0.1) => seed + (Math.max(0, t - start) * pace) / foldTime(glow) / Math.LN10;
/** Years after the bang at redshift z. */
export const timeAtRedshift = (z: number) => yearsAt(OURS, 1 / (1 + z));

/**
 * What the standard model expects for the largest patterns in the microwave sky: D_l in μK² for
 * l = 0…29, computed with `sky(PLANCK)` in boltzmann.ts (a test does it again).
 */
export const EXPECTED_LOW = [0, 0, 1016, 966.7, 917, 879.1, 852.6, 835.4, 825.5, 820.9, 820.2, 822.3, 826.7, 833, 841, 850.2, 860.3, 871.3, 882.9, 895.2, 908, 921.4, 935.2, 949.5, 964.1, 979, 994.3, 1010, 1026, 1042] as const;
