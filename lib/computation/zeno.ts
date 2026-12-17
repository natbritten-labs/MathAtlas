/**
 * A Zeno machine (the idea goes back to Hermann Weyl, 1927; studied as "accelerating Turing
 * machines" by Jack Copeland, Minds and Machines 12, 2002) takes 1/2 second for its first step,
 * 1/4 for the second, and so on, so it finishes infinitely many steps within one second and could
 * settle any halting question by watching. This module does the arithmetic of what physics
 * allows: step k (counting from 1) takes 2⁻ᵏ seconds, and the steps fall below the Planck time
 * (about 5.391 × 10⁻⁴⁴ s, CODATA 2018) after about 144 of them, where known physics stops
 * describing anything. The Margolus–Levitin theorem (Physica D 120, 1998) adds that a step of
 * duration τ needs average energy at least πħ/(2τ).
 */

/** The Planck time in seconds (CODATA 2018 recommended value). */
export const PLANCK_TIME = 5.391247e-44;
/** The reduced Planck constant ħ in joule seconds (exact in the 2019 SI). */
const HBAR = 1.054571817e-34;

/** Duration of step k (k ≥ 1) in seconds. */
export const stepDuration = (k: number) => 2 ** -k;

/** Steps completed by time t (0 ≤ t < 1 second): the largest k with 1 − 2⁻ᵏ ≤ t. */
export function stepsBy(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return Infinity;
  return Math.floor(-Math.log2(1 - t) + 1e-12);
}

/** The first step shorter than the Planck time. */
export const PLANCK_STEP = Math.ceil(-Math.log2(PLANCK_TIME));

/** Minimum average energy, in joules, for a step lasting τ seconds (Margolus–Levitin). */
export const minEnergy = (tau: number) => (Math.PI * HBAR) / (2 * tau);

/** Time elapsed when step k ends: 1 − 2⁻ᵏ seconds. */
export const timeAfter = (k: number) => 1 - 2 ** -k;
