/**
 * Schanuel's Conjecture module configuration.
 *
 * How free are the numbers made with the exponential function? The library in lib/schanuel/ keeps numbers in
 * exact form (algebraic coefficients on products of exponentials, logarithms and π), encloses them in intervals
 * of whole numbers, and finds relations by lattice reduction. Facts that will date are in lib/schanuel/status.ts.
 */
import type { LessonInfo } from './lesson-navigation';

export const SCHANUEL_PAGES: LessonInfo[] = [
  {
    slug: 'one-perfect-coincidence',
    title: 'One Perfect Coincidence',
    shortTitle: 'Coincidence',
    description: 'Steer an exponent until e to the power πi lands exactly on −1, fly among the algebraic numbers, and rank the near misses made from e and π',
    demoCount: 3,
  },
];
