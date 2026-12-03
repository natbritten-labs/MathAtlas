/**
 * Tools for testing universality fairly.
 *
 * `unfoldSemicircle` in the statistics library divides each gap by the
 * semicircle density, which is exactly right when the spectrum really is a
 * semicircle — and useless as a test when it is not. Heavy-tailed entries
 * produce a spectral density that is nothing like a semicircle, so unfolding
 * them against one would manufacture a disagreement that says nothing about
 * local statistics.
 *
 * So the demos on this page unfold by the *measured* local density instead:
 * divide each gap by the average gap in a window of neighbours. It assumes
 * nothing about the global shape, which is the point — it isolates the local
 * statistics from the global ones, and that separation is what universality is
 * a statement about.
 *
 * The routine is validated in `__tests__/random-matrix/universality.test.ts`
 * against two spectra whose local statistics are already known: it must return
 * Wigner spacings for a Gaussian orthogonal sample and exponential spacings for
 * independent points.
 */

/**
 * Unfold a sorted spectrum by the locally measured mean spacing.
 *
 * `window` neighbours are used on each side to estimate the local density; the
 * outer `1 - bulkFraction` of the spectrum by rank is discarded, because the
 * edge is a different limit.
 */
export function localUnfold(
  eigenvalues: readonly number[],
  window = 15,
  bulkFraction = 0.6,
): number[] {
  const n = eigenvalues.length;
  if (n < 2 * window + 4) return [];

  const margin = Math.floor((n * (1 - bulkFraction)) / 2);
  const first = Math.max(window, margin);
  const last = Math.min(n - window - 2, n - margin - 2);

  const spacings: number[] = [];
  for (let i = first; i <= last; i++) {
    const localMean = (eigenvalues[i + window] - eigenvalues[i - window]) / (2 * window);
    if (!(localMean > 0) || !Number.isFinite(localMean)) continue;
    const gap = eigenvalues[i + 1] - eigenvalues[i];
    if (!Number.isFinite(gap)) continue;
    spacings.push(gap / localMean);
  }
  return spacings;
}

/**
 * The semicircle cumulative distribution on [-2, 2].
 *
 * F(x) = 1/2 + x*sqrt(4 - x^2) / (4*pi) + arcsin(x/2) / pi, the antiderivative
 * of sqrt(4 - x^2) / (2*pi).
 */
export function semicircleCdf(x: number): number {
  if (x <= -2) return 0;
  if (x >= 2) return 1;
  return 0.5 + (x * Math.sqrt(4 - x * x)) / (4 * Math.PI) + Math.asin(x / 2) / Math.PI;
}

/** The inverse of `semicircleCdf`, by bisection. Monotone, so this is safe. */
export function semicircleQuantile(u: number): number {
  let lo = -2;
  let hi = 2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (semicircleCdf(mid) < u) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * A diagonal matrix whose eigenvalues have *exactly* the semicircle
 * distribution — the same global spectral density as a Wigner matrix, drawn
 * independently.
 *
 * This is the cleanest counterexample available: the histogram of eigenvalues
 * is indistinguishable from a random matrix's, and the spacings are not, because
 * nothing here couples one eigenvalue to another.
 */
export function independentSemicirclePoints(n: number, random: () => number): number[] {
  const values = Array.from({ length: n }, () => semicircleQuantile(random()));
  return values.sort((a, b) => a - b);
}
