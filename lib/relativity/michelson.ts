/**
 * The Michelson–Morley interferometer, and the readings of 1887.
 *
 * Data: A. A. Michelson and E. W. Morley, "On the Relative Motion of the Earth and the Luminiferous
 * Ether", Philosophical Magazine 24, 449 (1887), and American Journal of Science 34, 333; public
 * domain; text from Project Gutenberg ebook 70888, retrieved 2026-12-25. Micrometer readings in
 * divisions at sixteen headings (the first repeated at the end); one division is 0.02 of a fringe.
 */
export const DIVISION = 0.02;
export const NOON: readonly (readonly number[])[] = [
  [44.7, 44.0, 43.5, 39.7, 35.2, 34.7, 34.3, 32.5, 28.2, 26.2, 23.8, 23.2, 20.3, 18.7, 17.5, 16.8, 13.7],
  [57.4, 57.3, 58.2, 59.2, 58.7, 60.2, 60.8, 62.0, 61.5, 63.3, 65.8, 67.3, 69.7, 70.7, 73.0, 70.2, 72.2],
  [27.3, 23.5, 22.0, 19.3, 19.2, 19.3, 18.7, 18.8, 16.2, 14.3, 13.3, 12.8, 13.3, 12.3, 10.2, 7.3, 6.5],
];
export const EVENING: readonly (readonly number[])[] = [
  [61.2, 63.3, 63.3, 68.2, 67.7, 69.3, 70.3, 69.8, 69.0, 71.3, 71.3, 70.5, 71.2, 71.2, 70.5, 72.5, 75.7],
  [26.0, 26.0, 28.2, 29.2, 31.5, 32.0, 31.3, 31.7, 33.0, 35.8, 36.5, 37.3, 38.8, 41.0, 42.7, 43.7, 44.0],
  [66.8, 66.5, 66.0, 64.3, 62.2, 61.0, 61.3, 59.7, 58.2, 55.7, 53.7, 54.7, 55.0, 58.2, 58.5, 57.0, 56.0],
];

/** Arm length after the many reflections, metres, and the light's wavelength (sodium). */
export const ARM = 11;
export const WAVELENGTH = 5.893e-7;
/** Earth's speed round the Sun over the speed of light. */
export const ORBITAL_BETA = 29_780 / 299_792_458;

/** Round-trip time along an arm of length L at angle θ to an ether wind β (c = 1). */
export function etherRoundTrip(L: number, beta: number, theta: number): number {
  const s = beta * Math.sin(theta);
  return (2 * L * Math.sqrt(1 - s * s)) / (1 - beta * beta);
}
/** Fringes by which the pattern has moved at heading θ, compared with the average over a turn. */
export function etherShift(beta: number, theta: number, arm = ARM, wavelength = WAVELENGTH): number {
  const d = (a: number) => etherRoundTrip(arm, beta, a) - etherRoundTrip(arm, beta, a + Math.PI / 2);
  return d(theta) / wavelength;
}

/** The mean of three runs, in fringes, with the steady drift over the turn removed, the two half-turns averaged. */
export function foldedMean(runs: readonly (readonly number[])[]): number[] {
  const mean = runs[0].map((_, i) => (runs.reduce((s, r) => s + r[i], 0) / runs.length) * DIVISION);
  const drift = (mean[16] - mean[0]) / 16;
  const flat = mean.map((v, i) => v - drift * i);
  const half = Array.from({ length: 9 }, (_, i) => (flat[i] + flat[(i + 8) % 16]) / 2);
  const m = half.slice(0, 8).reduce((s, v) => s + v, 0) / 8;
  return half.map((v) => v - m);
}
/** Size of the part of the pattern that repeats every half turn, the part an ether wind would make. */
export function halfTurnAmplitude(folded: readonly number[]): number {
  let c = 0;
  let s = 0;
  for (let i = 0; i < 8; i++) {
    const a = (2 * Math.PI * i) / 8;
    c += (folded[i] * Math.cos(a)) / 4;
    s += (folded[i] * Math.sin(a)) / 4;
  }
  return Math.hypot(c, s);
}
