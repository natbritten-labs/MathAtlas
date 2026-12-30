/** A soap film between two rings of radius 1, and the colours of a film a given number of nanometres thick */

/**
 * Half the gap between the rings when the film gives way. The catenoid c·cosh(x/c) through both rings
 * exists only while the half gap is at most 1/sinh(u), where u tanh u = 1.
 */
export const BREAKING_HALF_GAP = 0.6627434;

/** The radius of the film's waist when the rings are at ±halfGap: the stable, wider one of the two solutions */
export function waist(halfGap: number): number {
  // u = halfGap / waist solves cosh(u) = u / halfGap, and the stable film has the smaller u
  let [low, high] = [0, 1.1996786];
  for (let i = 0; i < 50; i++) {
    const u = (low + high) / 2;
    if (halfGap * Math.cosh(u) > u) low = u; else high = u;
  }
  return 1 / Math.cosh(low);
}

const bell = (x: number, middle: number, left: number, right: number) => Math.exp(-0.5 * ((x - middle) / (x < middle ? left : right)) ** 2);
/** What the eye makes of one wavelength, as XYZ (Wyman, Sloan and Shirley's fit to the CIE 1931 observer) */
const eye = (w: number) => [
  1.056 * bell(w, 599.8, 37.9, 31.0) + 0.362 * bell(w, 442.0, 16.0, 26.7) - 0.065 * bell(w, 501.1, 20.4, 26.2),
  0.821 * bell(w, 568.8, 46.9, 40.5) + 0.286 * bell(w, 530.9, 16.3, 31.1),
  1.217 * bell(w, 437.0, 11.8, 36.0) + 0.681 * bell(w, 459.0, 26.0, 13.8),
];

/**
 * The colour of white light reflected by a film, as linear RGB with plain white at 1, 1, 1. `path` is how
 * much farther light goes that reflects off the back: 2 × refractive index × thickness × cos(angle inside).
 * The front reflection is turned over and the back one is not, so a very thin film is black.
 */
export function filmColour(path: number): [number, number, number] {
  const seen = [0, 0, 0];
  const white = [0, 0, 0];
  for (let w = 390; w <= 720; w += 5) {
    const share = 2 * Math.sin((Math.PI * path) / w) ** 2;
    eye(w).forEach((v, i) => { seen[i] += v * share; white[i] += v; });
  }
  const [x, y, z] = seen.map((v, i) => (v / white[i]) * [0.9505, 1, 1.089][i]);
  return [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ];
}
