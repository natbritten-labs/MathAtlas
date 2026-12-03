/**
 * Fisher’s iris data: 150 flowers, 50 from each of three species (Iris setosa, I. versicolor and
 * I. virginica), each with four measurements in centimetres. The measurements were made by Edgar
 * Anderson and published by R. A. Fisher in 1936 (“The use of multiple measurements in taxonomic
 * problems”, Annals of Eugenics 7, 179–188).
 *
 * Reproduced exactly from R’s datasets::iris (src/library/datasets/data/iris.R in the R sources,
 * https://raw.githubusercontent.com/wch/r-source/trunk/src/library/datasets/data/iris.R), which
 * matches Fisher’s paper. The copy in the UCI Machine Learning Repository differs in two flowers:
 * rows 35 and 38 there read 4.9, 3.1, 1.5, 0.1, while Fisher (and R) have 4.9, 3.1, 1.5, 0.2 and
 * 4.9, 3.6, 1.4, 0.1. Column means (R’s colMeans): 5.843333, 3.057333, 3.758000, 1.199333.
 *
 * Stored in tenths of a centimetre, one row per flower in R’s order: sepal length, sepal width,
 * petal length, petal width. Rows 1–50 are setosa, 51–100 versicolor, 101–150 virginica.
 */

const TENTHS: readonly (readonly [number, number, number, number])[] = [
  [51, 35, 14, 2], [49, 30, 14, 2], [47, 32, 13, 2], [46, 31, 15, 2], [50, 36, 14, 2], [54, 39, 17, 4], [46, 34, 14, 3], [50, 34, 15, 2], [44, 29, 14, 2], [49, 31, 15, 1],
  [54, 37, 15, 2], [48, 34, 16, 2], [48, 30, 14, 1], [43, 30, 11, 1], [58, 40, 12, 2], [57, 44, 15, 4], [54, 39, 13, 4], [51, 35, 14, 3], [57, 38, 17, 3], [51, 38, 15, 3],
  [54, 34, 17, 2], [51, 37, 15, 4], [46, 36, 10, 2], [51, 33, 17, 5], [48, 34, 19, 2], [50, 30, 16, 2], [50, 34, 16, 4], [52, 35, 15, 2], [52, 34, 14, 2], [47, 32, 16, 2],
  [48, 31, 16, 2], [54, 34, 15, 4], [52, 41, 15, 1], [55, 42, 14, 2], [49, 31, 15, 2], [50, 32, 12, 2], [55, 35, 13, 2], [49, 36, 14, 1], [44, 30, 13, 2], [51, 34, 15, 2],
  [50, 35, 13, 3], [45, 23, 13, 3], [44, 32, 13, 2], [50, 35, 16, 6], [51, 38, 19, 4], [48, 30, 14, 3], [51, 38, 16, 2], [46, 32, 14, 2], [53, 37, 15, 2], [50, 33, 14, 2],
  [70, 32, 47, 14], [64, 32, 45, 15], [69, 31, 49, 15], [55, 23, 40, 13], [65, 28, 46, 15], [57, 28, 45, 13], [63, 33, 47, 16], [49, 24, 33, 10], [66, 29, 46, 13], [52, 27, 39, 14],
  [50, 20, 35, 10], [59, 30, 42, 15], [60, 22, 40, 10], [61, 29, 47, 14], [56, 29, 36, 13], [67, 31, 44, 14], [56, 30, 45, 15], [58, 27, 41, 10], [62, 22, 45, 15], [56, 25, 39, 11],
  [59, 32, 48, 18], [61, 28, 40, 13], [63, 25, 49, 15], [61, 28, 47, 12], [64, 29, 43, 13], [66, 30, 44, 14], [68, 28, 48, 14], [67, 30, 50, 17], [60, 29, 45, 15], [57, 26, 35, 10],
  [55, 24, 38, 11], [55, 24, 37, 10], [58, 27, 39, 12], [60, 27, 51, 16], [54, 30, 45, 15], [60, 34, 45, 16], [67, 31, 47, 15], [63, 23, 44, 13], [56, 30, 41, 13], [55, 25, 40, 13],
  [55, 26, 44, 12], [61, 30, 46, 14], [58, 26, 40, 12], [50, 23, 33, 10], [56, 27, 42, 13], [57, 30, 42, 12], [57, 29, 42, 13], [62, 29, 43, 13], [51, 25, 30, 11], [57, 28, 41, 13],
  [63, 33, 60, 25], [58, 27, 51, 19], [71, 30, 59, 21], [63, 29, 56, 18], [65, 30, 58, 22], [76, 30, 66, 21], [49, 25, 45, 17], [73, 29, 63, 18], [67, 25, 58, 18], [72, 36, 61, 25],
  [65, 32, 51, 20], [64, 27, 53, 19], [68, 30, 55, 21], [57, 25, 50, 20], [58, 28, 51, 24], [64, 32, 53, 23], [65, 30, 55, 18], [77, 38, 67, 22], [77, 26, 69, 23], [60, 22, 50, 15],
  [69, 32, 57, 23], [56, 28, 49, 20], [77, 28, 67, 20], [63, 27, 49, 18], [67, 33, 57, 21], [72, 32, 60, 18], [62, 28, 48, 18], [61, 30, 49, 18], [64, 28, 56, 21], [72, 30, 58, 16],
  [74, 28, 61, 19], [79, 38, 64, 20], [64, 28, 56, 22], [63, 28, 51, 15], [61, 26, 56, 14], [77, 30, 61, 23], [63, 34, 56, 24], [64, 31, 55, 18], [60, 30, 48, 18], [69, 31, 54, 21],
  [67, 31, 56, 24], [69, 31, 51, 23], [58, 27, 51, 19], [68, 32, 59, 23], [67, 33, 57, 25], [67, 30, 52, 23], [63, 25, 50, 19], [65, 30, 52, 20], [62, 34, 54, 23], [59, 30, 51, 18],
];

export const IRIS_MEASUREMENTS = ['Sepal length', 'Sepal width', 'Petal length', 'Petal width'] as const;

export const IRIS_SPECIES = ['setosa', 'versicolor', 'virginica'] as const;

/** The 150 × 4 data matrix in centimetres. */
export const IRIS_DATA: readonly (readonly number[])[] = TENTHS.map((row) => row.map((t) => t / 10));

/** Species index (0 setosa, 1 versicolor, 2 virginica) for each row of IRIS_DATA. */
export const IRIS_SPECIES_INDEX: readonly number[] = TENTHS.map((_, i) => Math.floor(i / 50));
