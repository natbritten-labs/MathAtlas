/**
 * The hills behind the coast: the product of Birch and Swinnerton-Dyer, drawn as a skyline.
 *
 * Over each prime p that does not divide the discriminant, N_p counts the solutions of the equation modulo p and the
 * point at infinity. The height of a hill at X is ln ∏ N_p/p over those primes up to X, and its place along the range
 * is ln ln X: on these axes the product grows along a line whose steepness is conjectured to be the rank. The numbers
 * below are `surveyHills` for each curve, kept because counting up to 100,000 takes a quarter of a second a curve.
 */

import { getEntry } from './catalogue';
import { logProductAt, runningProduct } from './experiment';

/** The range runs from X = 10 to X = 100,000, in equal steps of ln ln X */
export const HILL_RANGE = [10, 100_000] as const;
export const HILL_STEPS = 80;
/** Where the lesson begins to fit a line. Before this, single primes toss the product about. */
const FIT_FROM = 50;

const place = (X: number) => Math.log(Math.log(X));
const [LOW, HIGH] = [place(HILL_RANGE[0]), place(HILL_RANGE[1])];
/** How far the primes have been counted at a place along the range, 0 to 1 */
export const countedTo = (t: number) => Math.round(Math.exp(Math.exp(LOW + (HIGH - LOW) * t)) + 1e-6);

/** Count the primes again and make the numbers below */
export function surveyHills(label: string): number[] {
  const run = runningProduct(getEntry(label).curve, HILL_RANGE[1]);
  return Array.from({ length: HILL_STEPS + 1 }, (_, i) => +logProductAt(run, countedTo(i / HILL_STEPS)).toFixed(3));
}

/** The slope of the line that fits the skyline best, from X = 50 as far as `t`, or null while that is too short to fit */
export function steepness(heights: readonly number[], t = 1): number | null {
  const start = Math.ceil(((place(FIT_FROM) - LOW) / (HIGH - LOW)) * HILL_STEPS);
  const end = Math.floor(t * HILL_STEPS + 1e-9);
  const n = end - start + 1;
  if (n < 12) return null;
  const middle = (start + end) / 2;
  let [across, both] = [0, 0];
  for (let i = start; i <= end; i++) {
    across += (i - middle) ** 2;
    both += (i - middle) * heights[i];
  }
  return ((both / across) * HILL_STEPS) / (HIGH - LOW);
}

export const HILLS: Record<string, readonly number[]> = {
  '11a1': [1.784, 1.784, 1.784, 1.784, 1.784, 1.521, 1.521, 1.521, 1.521, 1.521, 1.684, 1.684, 1.735, 1.735, 1.735, 1.819, 1.819, 1.819, 1.819,
    1.853, 1.637, 1.637, 1.637, 1.582, 1.78, 1.931, 1.77, 1.894, 1.894, 1.625, 1.738, 1.75, 1.881, 1.962, 1.791, 2.013, 1.68, 1.623, 1.749, 1.813, 1.919,
    1.923, 1.874, 1.545, 1.756, 1.808, 1.698, 1.831, 1.873, 1.846, 1.859, 1.714, 1.771, 1.766, 1.827, 1.742, 1.944, 1.81, 1.824, 1.808, 1.799, 1.782,
    1.839, 1.862, 1.851, 1.775, 1.723, 1.871, 1.878, 1.793, 1.783, 1.826, 1.776, 1.871, 1.859, 1.791, 1.775, 1.818, 1.806, 1.871, 1.812],
  '37a1': [2.485, 2.485, 2.92, 2.92, 2.92, 3.128, 3.128, 3.128, 3.128, 3.128, 3.185, 3.185, 3.236, 3.236, 3.236, 3.192, 3.192, 3.192, 3.192, 3.003,
    3.152, 3.152, 3.152, 3.152, 3.37, 3.347, 3.54, 3.54, 3.54, 3.551, 3.441, 3.348, 3.31, 3.486, 3.452, 3.22, 3.635, 3.635, 3.757, 3.692, 3.726, 3.583,
    3.763, 3.864, 3.783, 3.839, 3.77, 3.918, 3.789, 3.62, 3.806, 4.047, 4.171, 4.017, 3.895, 3.928, 4.015, 3.816, 4.134, 3.992, 4.176, 4.21, 4.102,
    4.258, 4.216, 4.198, 4.187, 4.314, 4.297, 4.345, 4.385, 4.323, 4.355, 4.264, 4.492, 4.449, 4.415, 4.517, 4.446, 4.531, 4.525],
  '389a1': [2.816, 2.816, 3.191, 3.191, 3.191, 3.459, 3.459, 3.459, 3.459, 3.459, 3.804, 3.804, 3.568, 3.568, 3.568, 3.764, 3.764, 3.764, 3.764,
    3.981, 3.879, 3.879, 3.879, 4.097, 4.19, 3.894, 3.956, 4.08, 4.08, 4.183, 4.269, 4.517, 4.68, 4.826, 4.922, 5.134, 5.061, 4.979, 4.879, 4.887, 5.009,
    4.976, 5.019, 5.064, 5.144, 5.227, 5.169, 5.308, 5.444, 5.27, 5.269, 5.339, 5.41, 5.637, 5.666, 5.582, 5.705, 5.7, 6.078, 5.968, 5.742, 5.827, 6.005,
    5.872, 5.757, 6.149, 6.125, 6.252, 6.314, 6.39, 6.193, 6.225, 6.316, 6.355, 6.522, 6.464, 6.415, 6.451, 6.733, 6.673, 6.719],
  '5077a1': [2.996, 2.996, 3.488, 3.488, 3.488, 3.814, 3.814, 3.814, 3.814, 3.814, 4.071, 4.071, 4.423, 4.423, 4.423, 4.689, 4.689, 4.689, 4.689,
    4.905, 4.997, 4.997, 4.997, 5.024, 5.048, 5.238, 5.431, 5.604, 5.604, 5.837, 6.014, 6.32, 6.214, 6.249, 6.13, 6.057, 5.943, 5.895, 5.961, 5.872,
    5.936, 5.927, 6.226, 6.229, 6.451, 6.435, 6.724, 6.822, 6.991, 7.166, 7.056, 7.123, 7.125, 7.26, 7.599, 7.585, 7.363, 7.374, 7.591, 7.536, 7.755,
    7.553, 7.665, 7.82, 7.837, 7.84, 8.015, 8.026, 7.87, 8.063, 8.167, 8.413, 8.729, 8.519, 8.617, 8.639, 8.623, 8.652, 8.555, 8.615, 8.825],
};
