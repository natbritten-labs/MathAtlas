/**
 * The heat equation u_t = α u_xx, Fourier's own problem, solved two ways.
 *
 * 1. Fourier's method. Expand the starting temperature in the modes that fit the boundary and
 *    let each decay on its own, mode n by e^(−α k_n² t):
 *
 *      rod, ends held at 0:     u = Σ bₙ sin(nπx/L) e^(−α(nπ/L)² t)
 *      rod, insulated ends:     u = a₀ + Σ aₙ cos(nπx/L) e^(−α(nπ/L)² t)
 *      ring of circumference L: u = a₀ + Σ (aₙ cos + bₙ sin)(2πnx/L) e^(−α(2πn/L)² t)
 *
 *    With L = π (rod) or L = 2π (ring) and α = 1, mode n decays exactly as e^(−n²t). No time
 *    stepping: any t is one sum away.
 *
 * 2. A finite-difference grid (the explicit FTCS scheme): replace u_xx by a second difference and
 *    step forward in time. It agrees with Fourier's answer as the grid is refined, but only while
 *    r = αΔt/Δx² ≤ ½; above that the shortest wave on the grid is amplified each step and the
 *    solution explodes.
 */

export type HeatBoundary = 'fixed' | 'insulated' | 'ring';

export interface HeatModes {
  boundary: HeatBoundary;
  /** Rod length, or ring circumference. */
  length: number;
  /**
   * Rod: coefficients[n] multiplies sin(nπx/L) (fixed; [0] is 0) or cos(nπx/L) (insulated; [0]
   * is the mean). Ring: coefficients[n] multiplies cos(2πnx/L), with [0] the mean.
   */
  coefficients: Float64Array;
  /** Ring only: sines[n] multiplies sin(2πnx/L) ([0] is 0). Empty for rods. */
  sines: Float64Array;
}

const finite = (v: number) => (Number.isFinite(v) ? v : 0);

/**
 * Project a profile onto the first `modeCount` modes. Rod profiles are sampled at cell midpoints
 * x_j = (j + ½)L/N; ring profiles at x_j = jL/N. On these grids the sampled modes are exactly
 * orthogonal, so a profile that is one mode comes back as that mode.
 */
export function heatModes(profile: ArrayLike<number>, boundary: HeatBoundary, modeCount: number, length = Math.PI): HeatModes {
  const n = profile.length;
  const count = Math.max(0, Math.floor(modeCount));
  const coefficients = new Float64Array(count + 1);
  const sines = new Float64Array(boundary === 'ring' ? count + 1 : 0);
  if (n === 0) return { boundary, length, coefficients, sines };
  for (let k = 0; k <= count; k++) {
    let c = 0;
    let s = 0;
    for (let j = 0; j < n; j++) {
      const v = finite(profile[j]);
      if (boundary === 'ring') {
        const theta = (2 * Math.PI * k * j) / n;
        c += v * Math.cos(theta);
        s += v * Math.sin(theta);
      } else {
        const theta = (k * Math.PI * (j + 0.5)) / n;
        c += v * (boundary === 'fixed' ? Math.sin(theta) : Math.cos(theta));
      }
    }
    // The ring's Nyquist mode k = n/2 is its own mirror, so it takes weight 1 like the mean.
    const selfMirror = boundary === 'ring' && 2 * k === n;
    const weight = k === 0 || selfMirror ? 1 : 2;
    if (boundary === 'fixed' && k === 0) continue;
    coefficients[k] = (weight * c) / n;
    if (boundary === 'ring' && k > 0) sines[k] = selfMirror ? 0 : (2 * s) / n;
  }
  return { boundary, length, coefficients, sines };
}

/** The wavenumber of mode n: nπ/L on a rod, 2πn/L on a ring. */
export function wavenumber(n: number, boundary: HeatBoundary, length = Math.PI): number {
  return boundary === 'ring' ? (2 * Math.PI * n) / length : (n * Math.PI) / length;
}

/** e^(−α k_n² t): how much of mode n is left at time t. */
export function modeDecay(n: number, alpha: number, t: number, length = Math.PI, boundary: HeatBoundary = 'fixed'): number {
  const k = wavenumber(n, boundary, length);
  return Math.exp(-alpha * k * k * Math.max(0, t));
}

/** Amplitude of mode n at time t (for the ring, the size of its cosine and sine together). */
export function modeAmplitudes(modes: HeatModes, alpha: number, t: number): Float64Array {
  return modes.coefficients.map((c, n) => {
    const s = modes.boundary === 'ring' ? modes.sines[n] : 0;
    return Math.hypot(c, s) * modeDecay(n, alpha, t, modes.length, modes.boundary);
  });
}

function basisValue(boundary: HeatBoundary, k: number, x: number, length: number): [number, number] {
  if (boundary === 'ring') {
    const theta = (2 * Math.PI * k * x) / length;
    return [Math.cos(theta), Math.sin(theta)];
  }
  const theta = (k * Math.PI * x) / length;
  return [boundary === 'fixed' ? Math.sin(theta) : Math.cos(theta), 0];
}

/** u(x, t) at a single point, using the first `upTo` modes (all by default). */
export function heatAt(modes: HeatModes, alpha: number, x: number, t: number, upTo = Infinity): number {
  let u = 0;
  const { coefficients: c, sines: s, boundary, length } = modes;
  for (let k = 0; k < c.length && k <= upTo; k++) {
    const d = modeDecay(k, alpha, t, length, boundary);
    if (d === 0) break;
    const [cb, sb] = basisValue(boundary, k, x, length);
    u += d * (c[k] * cb + (boundary === 'ring' ? s[k] * sb : 0));
  }
  return u;
}

/** u(x, t) at every point of xs, using the first `upTo` modes. */
export function heatProfile(modes: HeatModes, xs: ArrayLike<number>, alpha: number, t: number, upTo = Infinity): Float64Array {
  const out = new Float64Array(xs.length);
  for (let j = 0; j < xs.length; j++) out[j] = heatAt(modes, alpha, xs[j], t, upTo);
  return out;
}

/** Total heat ∫u dx at time t: conserved on a ring and an insulated rod, leaking through fixed ends. */
export function totalHeat(modes: HeatModes, alpha: number, t: number): number {
  const L = modes.length;
  if (modes.boundary !== 'fixed') return modes.coefficients[0] * L;
  // ∫₀ᴸ sin(nπx/L) dx = 2L/(nπ) for odd n and 0 for even n
  let total = 0;
  modes.coefficients.forEach((c, n) => {
    if (n % 2 === 1) total += (c * modeDecay(n, alpha, t, L, 'fixed') * 2 * L) / (n * Math.PI);
  });
  return total;
}

/** The first time at which every mode from n = 1 up has fallen below `fraction` of its start. */
export function timeToFade(fraction: number, alpha = 1, length = Math.PI, boundary: HeatBoundary = 'fixed'): number {
  const k = wavenumber(1, boundary, length);
  return -Math.log(Math.min(1, Math.max(1e-300, fraction))) / (alpha * k * k);
}

/* ------------------------------------------------------------------------------------------ */
/* The finite-difference grid                                                                   */
/* ------------------------------------------------------------------------------------------ */

export interface Grid {
  boundary: HeatBoundary;
  length: number;
  /** Node positions. Rods: x_j = jΔx for j = 0…M. Ring: x_j = jΔx for j = 0…M−1. */
  xs: Float64Array;
  dx: number;
}

/** A grid of M intervals on a rod (M + 1 nodes, ends included) or M nodes round a ring. */
export function makeGrid(intervals: number, boundary: HeatBoundary, length = Math.PI): Grid {
  const m = Math.max(2, Math.floor(intervals));
  const dx = length / m;
  const count = boundary === 'ring' ? m : m + 1;
  return { boundary, length, dx, xs: Float64Array.from({ length: count }, (_, j) => j * dx) };
}

/**
 * One explicit step u ← u + r(u_{j+1} − 2u_j + u_{j−1}) with r = αΔt/Δx². Fixed ends are held at
 * 0; insulated ends use a mirrored ghost node (u_{−1} = u_1), so no heat crosses them; the ring
 * wraps round. Writes into `out` and returns it.
 */
export function ftcsStep(u: Float64Array, r: number, boundary: HeatBoundary, out = new Float64Array(u.length)): Float64Array {
  const n = u.length;
  if (boundary === 'ring') {
    for (let j = 0; j < n; j++) out[j] = u[j] + r * (u[(j + 1) % n] - 2 * u[j] + u[(j - 1 + n) % n]);
    return out;
  }
  for (let j = 1; j < n - 1; j++) out[j] = u[j] + r * (u[j + 1] - 2 * u[j] + u[j - 1]);
  if (boundary === 'fixed') {
    out[0] = 0;
    out[n - 1] = 0;
  } else {
    out[0] = u[0] + 2 * r * (u[1] - u[0]);
    out[n - 1] = u[n - 1] + 2 * r * (u[n - 2] - u[n - 1]);
  }
  return out;
}

/**
 * How much one FTCS step multiplies the grid's mode with wavenumber k:
 * G = 1 − 4r sin²(kΔx/2). The scheme is stable when |G| ≤ 1 for every mode on the grid, which
 * is r ≤ ½. The exact factor over the same Δt is e^(−r(kΔx)²).
 */
export function ftcsAmplification(r: number, k: number, dx: number): number {
  const s = Math.sin((k * dx) / 2);
  return 1 - 4 * r * s * s;
}

/** The largest |G| over the modes the grid can carry: above 1 means the scheme blows up. */
export function worstAmplification(r: number, grid: Grid): number {
  const m = grid.boundary === 'ring' ? grid.xs.length : grid.xs.length - 1;
  let worst = 0;
  const top = grid.boundary === 'ring' ? Math.floor(m / 2) : m;
  for (let n = 1; n <= top; n++) worst = Math.max(worst, Math.abs(ftcsAmplification(r, wavenumber(n, grid.boundary, grid.length), grid.dx)));
  return worst;
}

/** The time step αΔt/Δx² = ½ allows: the explicit scheme's stability limit. */
export function stableTimeStep(dx: number, alpha = 1): number {
  return (0.5 * dx * dx) / alpha;
}

/** Sample a function given on [0, 1] (as an array of values) at a fraction s by linear interpolation. */
export function sampleProfile(values: ArrayLike<number>, s: number): number {
  const n = values.length;
  if (n === 0) return 0;
  if (n === 1) return finite(values[0]);
  const p = Math.min(n - 1, Math.max(0, s * (n - 1)));
  const j = Math.min(n - 2, Math.floor(p));
  const f = p - j;
  return finite(values[j]) * (1 - f) + finite(values[j + 1]) * f;
}

/** Midpoint (rod) or node (ring) samples of a profile drawn on [0, 1], ready for heatModes. */
export function modeSamples(drawn: ArrayLike<number>, boundary: HeatBoundary, count = 256): Float64Array {
  return Float64Array.from({ length: count }, (_, j) => sampleProfile(drawn, boundary === 'ring' ? j / count : (j + 0.5) / count));
}

/** Largest |a − b| over two arrays. */
export function maxDifference(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let m = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) m = Math.max(m, Math.abs(a[i] - b[i]));
  return m;
}
