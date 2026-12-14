/**
 * Milestones in checking the Collatz conjecture by computer: every start below the bound was shown
 * to reach 1. Each bound is stored as log₂ of the bound.
 *
 * Sources, retrieved 2026-12-13:
 *  - D. Barina, "Improved verification limit for the convergence of the Collatz conjecture",
 *    The Journal of Supercomputing 81 (2025), article 810, doi:10.1007/s11227-025-07337-0
 *    (open access, CC BY 4.0). Section 2 gives the history (Dunn 1973, about 2^24.78; Leavens and
 *    Vermeulen 1992, about 2^45.67; Roosendaal; Oliveira e Silva; yoyo@home 2017, 87 × 2^60) and
 *    Table 10 the dates of the project's own milestones, from 2^68 (2020) to 2^71 (2025).
 *  - T. Oliveira e Silva, "Computational verification of the 3x+1 conjecture",
 *    https://sweet.ua.pt/tos/3x+1.html: 100 × 2^50 reached in April 2000; 20 × 2^58 in January 2009;
 *    Eric Roosendaal and collaborators to 2^60 in May 2011.
 *  - J. C. Lagarias, "The 3x+1 problem: an annotated bibliography, II (2000–2009)", arXiv:math/0608208,
 *    entry 81: Oliveira e Silva (1999, Mathematics of Computation 68) verified n < 3 × 2^53.
 */

export interface VerificationMilestone {
  /** Year (with a fraction where the date is known), for plotting. */
  year: number;
  /** log₂ of the bound. */
  log2: number;
  /** The bound as written in the source. */
  bound: string;
  who: string;
  /** Date or year as given in the source. */
  when: string;
}

const L = Math.log2;

export const VERIFICATION_MILESTONES: readonly VerificationMilestone[] = [
  { year: 1973, log2: 24.78, bound: '≈ 2^24.78', who: 'R. Dunn', when: '1973' },
  { year: 1992, log2: 45.67, bound: '≈ 2^45.67', who: 'G. T. Leavens and M. Vermeulen', when: '1992' },
  { year: 1999, log2: L(3) + 53, bound: '3 × 2^53', who: 'T. Oliveira e Silva', when: '1999' },
  { year: 2000.3, log2: L(100) + 50, bound: '100 × 2^50', who: 'T. Oliveira e Silva', when: 'April 2000' },
  { year: 2009.05, log2: L(20) + 58, bound: '20 × 2^58', who: 'T. Oliveira e Silva', when: 'January 2009' },
  { year: 2011.4, log2: 60, bound: '2^60', who: 'E. Roosendaal and collaborators', when: 'May 2011' },
  { year: 2017, log2: L(87) + 60, bound: '87 × 2^60', who: 'yoyo@home', when: '2017' },
  { year: 2020.35, log2: 68, bound: '2^68', who: 'D. Barina', when: '7 May 2020' },
  { year: 2021.94, log2: 69, bound: '2^69', who: 'D. Barina', when: '10 December 2021' },
  { year: 2023.52, log2: 70, bound: '2^70', who: 'D. Barina', when: '9 July 2023' },
  { year: 2023.84, log2: L(1.5) + 70, bound: '1.5 × 2^70', who: 'D. Barina', when: '3 November 2023' },
  { year: 2025.04, log2: 71, bound: '2^71', who: 'D. Barina', when: '15 January 2025' },
];

/**
 * Figures from the two most recent papers, as published.
 * Barina (2025), Section 4: the run to 2^71 used 12,395 CPU-years and 159 GPU-years. Table 9: the best
 * GPU code checks 2^40 numbers in about 4.2 s on an NVIDIA RTX 2080 Ti.
 * V. Angeltveit, "An improved algorithm for checking the Collatz conjecture for all n < 2^N",
 * arXiv:2602.10466 (11 February 2026), Section 1.1: one CPU core checked all n < 2^50 in 176 minutes,
 * and an RTX 3060 checked all n < 2^60 in 24.4 hours; a preprint, not yet refereed.
 */
export const BARINA_GPU_SECONDS_PER_2_40 = 4.2;
export const BARINA_CPU_YEARS = 12_395;
export const BARINA_GPU_YEARS = 159;
export const ANGELTVEIT_CPU_MINUTES_TO_2_50 = 176;
export const ANGELTVEIT_GPU_HOURS_TO_2_60 = 24.4;
