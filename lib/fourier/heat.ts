/**
 * The heat equation u_t = α u_xx on a bar 0 ≤ x ≤ L, solved exactly by
 * Fourier's method. Expand the starting profile in the eigenfunctions that
 * fit the boundary, then let each mode decay on its own:
 *
 *   fixed ends (u = 0 at both ends):  u = Σ bₙ sin(nπx/L) e^(−α(nπ/L)² t)
 *   insulated ends (u_x = 0):         u = a₀ + Σ aₙ cos(nπx/L) e^(−α(nπ/L)² t)
 *
 * No time stepping: any t is one sum away, so scrubbing backwards is free.
 */

export type HeatBoundary = 'fixed' | 'insulated';

export interface HeatModes {
  boundary: HeatBoundary;
  length: number;
  /**
   * coefficients[n] multiplies sin(nπx/L) (fixed) or cos(nπx/L) (insulated).
   * For fixed ends coefficients[0] is always 0; for insulated ends it is the mean.
   */
  coefficients: Float64Array;
}

/**
 * Project a profile sampled at the cell midpoints x_j = (j + ½)L/N onto the
 * first `modeCount` eigenfunctions. The midpoint rule is the natural
 * quadrature here: on this grid the sampled sines (and cosines) are exactly
 * orthogonal, so a profile that is a single mode comes back as that mode.
 */
export function heatModes(
  profile: ArrayLike<number>,
  boundary: HeatBoundary,
  modeCount: number,
  length = 1,
): HeatModes {
  const n = profile.length;
  const coefficients = new Float64Array(modeCount + 1);
  for (let k = 0; k <= modeCount; k++) {
    if (boundary === 'fixed' && k === 0) continue;
    let sum = 0;
    for (let j = 0; j < n; j++) {
      const theta = (k * Math.PI * (j + 0.5)) / n;
      sum += profile[j] * (boundary === 'fixed' ? Math.sin(theta) : Math.cos(theta));
    }
    coefficients[k] = (boundary === 'insulated' && k === 0 ? 1 : 2) * (sum / n);
  }
  return { boundary, length, coefficients };
}

/** e^(−α(nπ/L)² t): how much of mode n is left at time t. */
export function modeDecay(n: number, alpha: number, t: number, length = 1): number {
  const k = (n * Math.PI) / length;
  return Math.exp(-alpha * k * k * t);
}

/** The coefficients at time t: each one shrunk by its own decay factor. */
export function decayedCoefficients(modes: HeatModes, alpha: number, t: number): Float64Array {
  return modes.coefficients.map((c, n) => c * modeDecay(n, alpha, t, modes.length));
}

/**
 * Basis table basis[n][j] = φₙ(xⱼ) for evaluating many time slices on the
 * same grid; build it once per grid and boundary.
 */
export function heatBasis(xs: ArrayLike<number>, boundary: HeatBoundary, modeCount: number, length = 1): Float64Array[] {
  const rows: Float64Array[] = [];
  for (let k = 0; k <= modeCount; k++) {
    const row = new Float64Array(xs.length);
    for (let j = 0; j < xs.length; j++) {
      const theta = (k * Math.PI * xs[j]) / length;
      row[j] = boundary === 'fixed' ? Math.sin(theta) : Math.cos(theta);
    }
    rows.push(row);
  }
  return rows;
}

/** u(x, t) at every grid point, from a precomputed basis table. */
export function heatProfile(
  modes: HeatModes,
  basis: Float64Array[],
  alpha: number,
  t: number,
  out = new Float64Array(basis[0].length),
): Float64Array {
  out.fill(0);
  const c = modes.coefficients;
  for (let k = 0; k < c.length && k < basis.length; k++) {
    const a = c[k] * modeDecay(k, alpha, t, modes.length);
    if (a === 0) continue;
    const row = basis[k];
    for (let j = 0; j < out.length; j++) out[j] += a * row[j];
  }
  return out;
}

/** u(x, t) at a single point. */
export function heatAt(modes: HeatModes, alpha: number, x: number, t: number): number {
  let u = 0;
  modes.coefficients.forEach((c, k) => {
    const theta = (k * Math.PI * x) / modes.length;
    u += c * modeDecay(k, alpha, t, modes.length) * (modes.boundary === 'fixed' ? Math.sin(theta) : Math.cos(theta));
  });
  return u;
}

/** Total heat ∫u dx, which insulated ends conserve and fixed ends leak. */
export function totalHeat(modes: HeatModes, alpha: number, t: number): number {
  const L = modes.length;
  if (modes.boundary === 'insulated') return modes.coefficients[0] * L;
  // ∫₀ᴸ sin(nπx/L) dx = L(1 − cos nπ)/(nπ): 2L/(nπ) for odd n, 0 for even n
  let total = 0;
  modes.coefficients.forEach((c, n) => {
    if (n % 2 === 1) total += (c * modeDecay(n, alpha, t, L) * 2 * L) / (n * Math.PI);
  });
  return total;
}
