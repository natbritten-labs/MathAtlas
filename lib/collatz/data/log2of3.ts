/**
 * Published data for the lessons on cycles and verification.
 *
 * OEIS A028507, "Continued fraction expansion for log_2(3)": the first 200 terms a₀, a₁, …
 * Source: https://oeis.org/A028507/b028507.txt, retrieved 2026-12-13.
 * OEIS A076227, "Number of surviving Collatz residues mod 2^n", n = 0..40.
 * Source: https://oeis.org/A076227/b076227.txt, retrieved 2026-12-13.
 * The On-Line Encyclopedia of Integer Sequences, licensed under CC BY-SA 4.0 (https://oeis.org).
 */

/** OEIS A028507: the continued fraction of log₂ 3, terms 0..199. */
export const LOG2_3_CF_OEIS: readonly number[] = [1, 1, 1, 2, 2, 3, 1, 5, 2, 23, 2, 2, 1, 1, 55, 1, 4, 3, 1, 1, 15, 1, 9, 2, 5, 7, 1, 1, 4, 8, 1, 11, 1, 20, 2, 1, 10, 1, 4, 1, 1, 1, 1, 1, 37, 4, 55, 1, 1, 49, 1, 1, 1, 4, 1, 3, 2, 3, 3, 1, 5, 16, 2, 3, 1, 1, 1, 1, 1, 5, 2, 1, 2, 8, 7, 1, 1, 2, 1, 1, 3, 3, 1, 1, 1, 1, 5, 4, 2, 2, 2, 16, 8, 10, 1, 25, 2, 1, 1, 1, 2, 18, 10, 1, 1, 1, 1, 9, 1, 5, 6, 2, 1, 1, 12, 1, 1, 1, 6, 2, 12, 1, 1, 12, 1, 1, 2, 12, 1, 12, 3, 1, 5, 1, 14, 1, 1, 14, 2, 3, 1, 2, 2, 1, 4, 1, 4, 8, 1, 1, 1, 3, 5, 1, 1, 1, 1, 2, 1, 4, 3, 7, 5, 3, 1, 32, 1, 1, 1, 18, 1, 3, 2, 5, 2, 1, 3, 1, 8, 1, 1, 1, 2, 6, 6, 5, 33, 2, 2, 3, 1, 1, 1, 1, 29, 1, 3, 2, 1, 21];

/** OEIS A076227: surviving residues mod 2ⁿ, n = 0..40 (all below 2⁵³, so exact as Numbers). */
export const SURVIVORS_OEIS: readonly number[] = [1, 1, 1, 2, 3, 4, 8, 13, 19, 38, 64, 128, 226, 367, 734, 1295, 2114, 4228, 7495, 14990, 27328, 46611, 93222, 168807, 286581, 573162, 1037374, 1762293, 3524586, 6385637, 12771274, 23642078, 41347483, 82694966, 151917636, 263841377, 527682754, 967378591, 1934757182, 3611535862, 6402835000];
