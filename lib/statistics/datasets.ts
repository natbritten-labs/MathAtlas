/**
 * Small classic datasets, reproduced exactly from their published sources.
 * Each is checked in the tests against summary figures quoted in the
 * literature, so a typing slip here would fail the build.
 */

/**
 * Anscombe's quartet (F. J. Anscombe, "Graphs in Statistical Analysis",
 * The American Statistician, 1973): four datasets with the same means,
 * variances, correlation (0.816) and fitted line (y = 3.00 + 0.500x).
 */
export const ANSCOMBE: ReadonlyArray<{ name: string; x: readonly number[]; y: readonly number[] }> = [
  {
    name: 'I',
    x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
    y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68],
  },
  {
    name: 'II',
    x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
    y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.1, 6.13, 3.1, 9.13, 7.26, 4.74],
  },
  {
    name: 'III',
    x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
    y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73],
  },
  {
    name: 'IV',
    x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8],
    y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.5, 5.56, 7.91, 6.89],
  },
];

/**
 * Extra hours of sleep for ten patients on each of two drugs (Cushny and
 * Peebles, 1905), the example in Student's 1908 paper "The Probable Error of
 * a Mean". Paired by patient: t = 4.06 on 9 degrees of freedom.
 */
export const SLEEP = {
  drug1: [0.7, -1.6, -0.2, -1.2, -0.1, 3.4, 3.7, 0.8, 0.0, 2.0],
  drug2: [1.9, 0.8, 1.1, 0.1, -0.1, 4.4, 5.5, 1.6, 4.6, 3.4],
} as const;

/**
 * Graduate admissions at the University of California, Berkeley, autumn
 * 1973, for the six largest departments (Bickel, Hammel and O'Connell,
 * "Sex Bias in Graduate Admissions", Science, 1975; department letters as in
 * Freedman, Pisani and Purves). Overall men are admitted at a higher rate;
 * within most departments women are.
 */
export const BERKELEY: ReadonlyArray<{
  department: string;
  men: { admitted: number; rejected: number };
  women: { admitted: number; rejected: number };
}> = [
  { department: 'A', men: { admitted: 512, rejected: 313 }, women: { admitted: 89, rejected: 19 } },
  { department: 'B', men: { admitted: 353, rejected: 207 }, women: { admitted: 17, rejected: 8 } },
  { department: 'C', men: { admitted: 120, rejected: 205 }, women: { admitted: 202, rejected: 391 } },
  { department: 'D', men: { admitted: 138, rejected: 279 }, women: { admitted: 131, rejected: 244 } },
  { department: 'E', men: { admitted: 53, rejected: 138 }, women: { admitted: 94, rejected: 299 } },
  { department: 'F', men: { admitted: 22, rejected: 351 }, women: { admitted: 24, rejected: 317 } },
];

/**
 * The 23 space shuttle flights before Challenger with recovered boosters:
 * launch temperature (°F) and whether any O-ring showed thermal distress
 * (Dalal, Fowlkes and Hoadley, Journal of the American Statistical
 * Association, 1989). Challenger launched on 28 January 1986 at about 31 °F.
 */
export const CHALLENGER: ReadonlyArray<{ temperature: number; distress: 0 | 1 }> = (
  [
    [66, 0], [70, 1], [69, 0], [68, 0], [67, 0], [72, 0], [73, 0], [70, 0], [57, 1], [63, 1], [70, 1], [78, 0],
    [67, 0], [53, 1], [67, 0], [75, 0], [70, 0], [81, 0], [76, 0], [79, 0], [75, 1], [76, 0], [58, 1],
  ] as const
).map(([temperature, distress]) => ({ temperature, distress }));

/**
 * The 1954 field trial of the Salk polio vaccine, randomised placebo-controlled
 * areas (Francis report, 1955): children in each arm and polio cases among them.
 */
export const SALK = {
  vaccine: { children: 200745, cases: 57 },
  placebo: { children: 201229, cases: 142 },
} as const;

/**
 * Two of Gregor Mendel's pea experiments (1866), second generation counts.
 * Theory predicts a 3 : 1 ratio.
 */
export const MENDEL = {
  seedShape: { dominant: 5474, recessive: 1850, labels: ['round', 'wrinkled'] },
  seedColour: { dominant: 6022, recessive: 2001, labels: ['yellow', 'green'] },
} as const;
