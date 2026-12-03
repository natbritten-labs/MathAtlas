/**
 * Special functions for the calculus modules: the gamma function (Lanczos
 * approximation) and the volumes of balls in n dimensions that it gives,
 * Vₙ = π^(n/2) / Γ(n/2 + 1).
 */

// Lanczos coefficients for g = 7, n = 9 (accurate to about 15 significant digits)
const LANCZOS_G = 7;
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** Γ(x) for real x, by the Lanczos approximation with the reflection formula for x < ½. */
export function gamma(x: number): number {
  if (Number.isInteger(x) && x <= 0) return NaN;
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  const z = x - 1;
  let a = LANCZOS[0];
  const t = z + LANCZOS_G + 0.5;
  for (let i = 1; i < LANCZOS.length; i++) a += LANCZOS[i] / (z + i);
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * a;
}

/** ln Γ(x) for x > 0, without overflow for large x. */
export function lnGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lnGamma(1 - x);
  const z = x - 1;
  let a = LANCZOS[0];
  const t = z + LANCZOS_G + 0.5;
  for (let i = 1; i < LANCZOS.length; i++) a += LANCZOS[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

/** The volume of the unit ball in n dimensions, π^(n/2) / Γ(n/2 + 1) (radius R scales it by Rⁿ). */
export function ballVolume(n: number, R = 1): number {
  return Math.exp((n / 2) * Math.log(Math.PI) - lnGamma(n / 2 + 1)) * Math.pow(R, n);
}

/**
 * The same volumes from the recursion Vₙ = (2π/n) Vₙ₋₂ with V₀ = 1, V₁ = 2,
 * which comes from integrating in polar coordinates over two of the n
 * variables. Returns [V₀, V₁, …, V_max].
 */
export function ballVolumesByRecursion(max: number): number[] {
  const V = [1, 2];
  for (let n = 2; n <= max; n++) V.push(((2 * Math.PI) / n) * V[n - 2]);
  return V.slice(0, max + 1);
}

/** The dimension in 1..max where the unit ball is largest. */
export function peakDimension(max = 50): number {
  let best = 1;
  for (let n = 2; n <= max; n++) if (ballVolume(n) > ballVolume(best)) best = n;
  return best;
}

/** The fraction of the cube [−1, 1]ⁿ filled by the inscribed unit ball, Vₙ / 2ⁿ. */
export function cubeFraction(n: number): number {
  return ballVolume(n) / Math.pow(2, n);
}

/** The fraction of a ball’s volume within ε (as a fraction of the radius) of its surface: 1 − (1 − ε)ⁿ. */
export function shellFraction(n: number, eps: number): number {
  return 1 - Math.pow(1 - eps, n);
}

/**
 * Throw `darts` uniform darts at the cube [−1, 1]ⁿ and count those inside
 * the unit ball. The estimate of Vₙ is 2ⁿ × hits / darts.
 */
export function monteCarloBall(n: number, darts: number, rand: () => number): number {
  let hits = 0;
  for (let k = 0; k < darts; k++) {
    let r2 = 0;
    for (let i = 0; i < n && r2 <= 1; i++) {
      const x = 2 * rand() - 1;
      r2 += x * x;
    }
    if (r2 <= 1) hits++;
  }
  return hits;
}
