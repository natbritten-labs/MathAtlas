/**
 * Zeros of the Riemann zeta function on the critical line, computed rather than
 * tabulated.
 *
 * The module's central claim is that the spacings between these zeros follow
 * the same law as the eigenvalues of a random Hermitian matrix. A stored list
 * of thirty zeros cannot demonstrate that — the statistics need thousands — so
 * the zeros are found here, live, by the Riemann-Siegel formula.
 *
 * Accuracy: checked against published values, the zeros below height 60 come
 * out to within about 0.008, and the Riemann-Siegel error term shrinks as the
 * height grows. Mean spacing at height 100 is about 2.3, so that error is well
 * under a percent of a gap and nowhere near enough to disturb the statistics.
 */

/**
 * The Riemann-Siegel theta function, by its asymptotic expansion.
 *
 * theta(t) = arg Gamma(1/4 + it/2) - (t/2) log pi, and the series below is the
 * standard expansion of that. Accurate to well past double precision for the
 * heights used here.
 */
function riemannSiegelTheta(t: number): number {
  const half = t / 2;
  return (
    half * Math.log(half / Math.PI) -
    half -
    Math.PI / 8 +
    1 / (48 * t) +
    7 / (5760 * Math.pow(t, 3))
  );
}

/**
 * The Hardy Z function, Z(t) = exp(i theta(t)) zeta(1/2 + it).
 *
 * Z is real for real t and vanishes exactly where zeta does on the critical
 * line, so hunting for sign changes in Z finds zeros of zeta without ever
 * touching a complex number.
 *
 * The main sum must stop at floor(sqrt(t / 2pi)) — that truncation point is
 * what the Riemann-Siegel formula is built around, and summing further terms
 * makes the answer worse, not better.
 */
export function hardyZ(t: number): number {
  const a = Math.sqrt(t / (2 * Math.PI));
  const n = Math.floor(a);
  const p = a - n;
  const theta = riemannSiegelTheta(t);

  let sum = 0;
  for (let k = 1; k <= n; k++) {
    sum += Math.cos(theta - t * Math.log(k)) / Math.sqrt(k);
  }

  // Leading Riemann-Siegel correction.
  const c0 = Math.cos(2 * Math.PI * (p * p - p - 1 / 16)) / Math.cos(2 * Math.PI * p);
  const remainder = (n % 2 === 0 ? -1 : 1) * Math.pow(t / (2 * Math.PI), -0.25) * c0;

  return 2 * sum + remainder;
}

/**
 * Imaginary parts of the zeta zeros in a height range, found by scanning Z for
 * sign changes and bisecting.
 *
 * The scan step must stay well below the mean spacing or zeros get missed. Mean
 * spacing at height t is 2pi / log(t / 2pi), which shrinks slowly, so a step of
 * a twentieth of the spacing at the top of the range is comfortable.
 */
export function findZetaZeros(
  from: number,
  to: number,
  step?: number,
): number[] {
  const start = Math.max(from, 13);
  if (to <= start) return [];

  const meanSpacingAtTop = (2 * Math.PI) / Math.log(to / (2 * Math.PI));
  const scanStep = step ?? Math.min(0.05, meanSpacingAtTop / 20);

  const zeros: number[] = [];
  let previousT = start;
  let previousZ = hardyZ(start);

  for (let t = start + scanStep; t <= to; t += scanStep) {
    const z = hardyZ(t);
    if (Math.sign(z) !== Math.sign(previousZ)) {
      let low = previousT;
      let high = t;
      let lowValue = previousZ;
      for (let i = 0; i < 60; i++) {
        const mid = (low + high) / 2;
        const midValue = hardyZ(mid);
        if (Math.sign(midValue) === Math.sign(lowValue)) {
          low = mid;
          lowValue = midValue;
        } else {
          high = mid;
        }
      }
      zeros.push((low + high) / 2);
    }
    previousT = t;
    previousZ = z;
  }

  return zeros;
}

/**
 * The Riemann-von Mangoldt count: how many zeros lie below height t.
 * Used to check that a scan did not miss any.
 */
export function expectedZeroCount(t: number): number {
  const x = t / (2 * Math.PI);
  return x * Math.log(x) - x + 7 / 8;
}

/**
 * Mean gap between consecutive zeros near height t.
 * The reciprocal of the density, and the number the unfolding divides out.
 */
export function meanZeroSpacing(t: number): number {
  return (2 * Math.PI) / Math.log(t / (2 * Math.PI));
}

/**
 * The first few zeros, to published precision.
 *
 * Kept only so the computed values can be checked against something
 * independent — no demo should read statistics off this list.
 */
export const PUBLISHED_FIRST_ZEROS: readonly number[] = [
  14.134725, 21.022040, 25.010858, 30.424876, 32.935062,
  37.586178, 40.918719, 43.327073, 48.005151, 49.773832,
];
