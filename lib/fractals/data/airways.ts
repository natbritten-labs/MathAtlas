/*
 * Weibel's model A of the human airways: an average adult lung in which every airway splits in two,
 * twenty-three times over. Generation 0 is the windpipe, 23 the last sacs.
 *
 * Source: E. R. Weibel, Morphometry of the Human Lung (Springer, 1963), as tabulated in
 * J. Phys.: Conf. Ser. 1124, 031002 (2018), an open-access paper. These are measured facts and are
 * credited on the page.
 */

/** Diameter in centimetres, by generation. */
export const AIRWAY_DIAMETERS: readonly number[] = [1.8, 1.22, 0.83, 0.56, 0.45, 0.35, 0.28, 0.23, 0.186, 0.154, 0.13, 0.109, 0.095, 0.082, 0.074, 0.066, 0.06, 0.054, 0.05, 0.047, 0.045, 0.043, 0.041, 0.041];

/** Length in centimetres, by generation. */
export const AIRWAY_LENGTHS: readonly number[] = [12, 4.76, 1.9, 0.76, 1.27, 1.07, 0.9, 0.76, 0.64, 0.54, 0.46, 0.39, 0.33, 0.27, 0.23, 0.2, 0.165, 0.141, 0.117, 0.099, 0.083, 0.07, 0.059, 0.05];

/** Total cross-section, in square centimetres, of all the airways of a generation. */
export const airwaySection = (generation: number) => (2 ** generation * Math.PI * AIRWAY_DIAMETERS[generation] ** 2) / 4;
