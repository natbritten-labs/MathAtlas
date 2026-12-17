/**
 * Fourier series of 2π-periodic functions on [−π, π):
 *   f(x) ~ a₀/2 + Σ_{n ≥ 1} (aₙ cos nx + bₙ sin nx),
 *   aₙ = (1/π)∫ f(x) cos nx dx,  bₙ = (1/π)∫ f(x) sin nx dx.
 *
 * A function is held as M equally spaced samples x_j = −π + 2πj/M (a drawing, or a formula
 * sampled). For periodic samples the rectangle rule is the trapezoid rule, and it gives the
 * coefficients exactly for n < M/2 when f is a trigonometric polynomial of lower degree; for
 * other functions its error comes from aliasing, which tests below measure.
 */

export interface Coefficients {
  /** a[0] is a₀ (so the constant term is a[0]/2); a[n], b[n] for n ≥ 1. b[0] is 0. */
  a: Float64Array;
  b: Float64Array;
}

/** The sample points x_j = −π + 2πj/M. */
export function samplePoints(m: number): Float64Array {
  const xs = new Float64Array(m);
  for (let j = 0; j < m; j++) xs[j] = -Math.PI + (2 * Math.PI * j) / m;
  return xs;
}

/** Sample f at the M points. */
export function sampleFunction(f: (x: number) => number, m: number): Float64Array {
  const xs = samplePoints(m);
  const out = new Float64Array(m);
  for (let j = 0; j < m; j++) out[j] = f(xs[j]);
  return out;
}

/** aₙ or bₙ alone, by the rectangle rule: (2/M) Σ f(x_j) cos(n x_j) or sin(n x_j). */
export function coefficient(samples: ArrayLike<number>, n: number, kind: 'cos' | 'sin'): number {
  const m = samples.length;
  if (m === 0) return 0;
  let s = 0;
  for (let j = 0; j < m; j++) {
    const x = -Math.PI + (2 * Math.PI * j) / m;
    const v = Number.isFinite(samples[j]) ? samples[j] : 0;
    s += v * (kind === 'cos' ? Math.cos(n * x) : Math.sin(n * x));
  }
  return (2 * s) / m;
}

/** Coefficients a₀ … a_N and b₁ … b_N, N capped below M/2. */
export function coefficients(samples: ArrayLike<number>, maxN: number): Coefficients {
  const m = samples.length;
  const n = Math.max(0, Math.min(Math.floor(maxN), Math.max(0, Math.ceil(m / 2) - 1)));
  const a = new Float64Array(n + 1);
  const b = new Float64Array(n + 1);
  for (let k = 0; k <= n; k++) {
    a[k] = coefficient(samples, k, 'cos');
    b[k] = k === 0 ? 0 : coefficient(samples, k, 'sin');
  }
  return { a, b };
}

/** The partial sum S_N(x) = a₀/2 + Σ_{n=1}^{N} (aₙ cos nx + bₙ sin nx). */
export function partialSum(c: Coefficients, x: number, terms: number): number {
  const n = Math.min(Math.floor(terms), c.a.length - 1);
  let s = c.a.length ? c.a[0] / 2 : 0;
  for (let k = 1; k <= n; k++) s += c.a[k] * Math.cos(k * x) + c.b[k] * Math.sin(k * x);
  return s;
}

/** Partial sum evaluated at each of the given points. */
export function partialSumAt(c: Coefficients, xs: ArrayLike<number>, terms: number): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = partialSum(c, xs[i], terms);
  return out;
}

/** √(aₙ² + bₙ²): the size of the n-th harmonic. For n = 0 it is |a₀|/2, the mean. */
export function harmonicSize(c: Coefficients, n: number): number {
  if (n === 0) return Math.abs(c.a[0] ?? 0) / 2;
  return Math.hypot(c.a[n] ?? 0, c.b[n] ?? 0);
}

/** Root-mean-square difference between samples and the N-term partial sum at the sample points. */
export function rmsError(samples: ArrayLike<number>, c: Coefficients, terms: number): number {
  const m = samples.length;
  if (!m) return 0;
  const xs = samplePoints(m);
  let s = 0;
  for (let j = 0; j < m; j++) {
    const d = samples[j] - partialSum(c, xs[j], terms);
    s += d * d;
  }
  return Math.sqrt(s / m);
}

/**
 * The running integral ∫_{−π}^{x} f(t)·basis(nt) dt / π at every sample point, so a demo can
 * sweep across the interval and show the coefficient building up. The last value is the
 * coefficient.
 */
export function runningCoefficient(samples: ArrayLike<number>, n: number, kind: 'cos' | 'sin'): Float64Array {
  const m = samples.length;
  const out = new Float64Array(m);
  let s = 0;
  for (let j = 0; j < m; j++) {
    const x = -Math.PI + (2 * Math.PI * j) / m;
    const v = Number.isFinite(samples[j]) ? samples[j] : 0;
    s += v * (kind === 'cos' ? Math.cos(n * x) : Math.sin(n * x));
    out[j] = (2 * s) / m;
  }
  return out;
}

/* Waves with known coefficients. */

export type WaveId = 'square' | 'sawtooth' | 'triangle' | 'cubic' | 'poisson' | 'pulse';

export interface Wave {
  id: WaveId;
  label: string;
  f: (x: number) => number;
  /** Closed-form aₙ (n ≥ 0) and bₙ. */
  a: (n: number) => number;
  b: (n: number) => number;
  /** What the function looks like at its worst point, which sets the decay rate. */
  smoothness: string;
  /** Exponent p with |coefficient| ~ C/nᵖ, or Infinity for faster than any power. */
  decay: number;
}

const odd = (n: number) => n % 2 === 1;
const POISSON_R = 0.6;

/** Reduce x to [−π, π). */
export function wrap(x: number): number {
  const t = 2 * Math.PI;
  return ((((x + Math.PI) % t) + t) % t) - Math.PI;
}

export const WAVES: Record<WaveId, Wave> = {
  square: {
    id: 'square',
    label: 'Square',
    // The value at a jump is the midpoint, which is what every partial sum converges to there.
    f: (x) => {
      const y = wrap(x);
      return y === 0 || y === -Math.PI ? 0 : Math.sign(y);
    },
    a: () => 0,
    b: (n) => (n >= 1 && odd(n) ? 4 / (n * Math.PI) : 0),
    smoothness: 'jumps',
    decay: 1,
  },
  sawtooth: {
    id: 'sawtooth',
    label: 'Sawtooth',
    f: (x) => {
      const y = wrap(x);
      return y === -Math.PI ? 0 : y;
    },
    a: () => 0,
    b: (n) => (n >= 1 ? (2 * (n % 2 === 1 ? 1 : -1)) / n : 0),
    smoothness: 'jumps',
    decay: 1,
  },
  pulse: {
    id: 'pulse',
    label: 'Pulse',
    // 1 on |x| < π/4, 0 elsewhere, ½ at the edges.
    f: (x) => {
      const y = Math.abs(wrap(x));
      return y < Math.PI / 4 ? 1 : y === Math.PI / 4 ? 0.5 : 0;
    },
    a: (n) => (n === 0 ? 0.5 : (2 * Math.sin((n * Math.PI) / 4)) / (n * Math.PI)),
    b: () => 0,
    smoothness: 'jumps',
    decay: 1,
  },
  triangle: {
    id: 'triangle',
    label: 'Triangle',
    f: (x) => Math.abs(wrap(x)),
    a: (n) => (n === 0 ? Math.PI : odd(n) ? -4 / (Math.PI * n * n) : 0),
    b: () => 0,
    smoothness: 'has corners',
    decay: 2,
  },
  cubic: {
    id: 'cubic',
    label: 'Smooth arches',
    // x(π − |x|): continuous with a continuous slope, its curvature jumps at 0 and ±π.
    f: (x) => {
      const y = wrap(x);
      return y * (Math.PI - Math.abs(y));
    },
    a: () => 0,
    b: (n) => (n >= 1 && odd(n) ? 8 / (Math.PI * n * n * n) : 0),
    smoothness: 'has jumps in curvature',
    decay: 3,
  },
  poisson: {
    id: 'poisson',
    label: 'Smooth bump',
    // The Poisson kernel (1 − r²)/(1 − 2r cos x + r²) = 1 + 2Σ rⁿ cos nx: smooth everywhere.
    f: (x) => (1 - POISSON_R * POISSON_R) / (1 - 2 * POISSON_R * Math.cos(x) + POISSON_R * POISSON_R) / 2,
    a: (n) => (n === 0 ? 1 : POISSON_R ** n),
    b: () => 0,
    smoothness: 'is smooth',
    decay: Infinity,
  },
};

export const POISSON_RATIO = POISSON_R;

/** Closed-form coefficients of a known wave up to N. */
export function exactCoefficients(w: Wave, maxN: number): Coefficients {
  const n = Math.max(0, Math.floor(maxN));
  const a = new Float64Array(n + 1);
  const b = new Float64Array(n + 1);
  for (let k = 0; k <= n; k++) {
    a[k] = w.a(k);
    b[k] = k === 0 ? 0 : w.b(k);
  }
  return { a, b };
}

/**
 * Fit log|c| = log C − p log n by least squares over the nonzero harmonics in [nMin, nMax],
 * returning p, the decay exponent. Harmonics below `floor` are skipped (they are zero by symmetry,
 * or rounding). Returns NaN if fewer than two harmonics qualify.
 */
export function decayExponent(sizes: ArrayLike<number>, nMin: number, nMax: number, floor = 1e-10): number {
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  let count = 0;
  for (let n = Math.max(1, nMin); n <= Math.min(nMax, sizes.length - 1); n++) {
    const v = sizes[n];
    if (!(v > floor)) continue;
    const x = Math.log(n);
    const y = Math.log(v);
    sx += x;
    sy += y;
    sxx += x * x;
    sxy += x * y;
    count++;
  }
  if (count < 2) return NaN;
  const den = count * sxx - sx * sx;
  if (den === 0) return NaN;
  return -(count * sxy - sx * sy) / den;
}

/**
 * Fit log|c| = log C − n·log(1/ρ) over [nMin, nMax]: geometric decay at ratio ρ per harmonic.
 * Returns ρ, or NaN with too few points.
 */
export function geometricRatio(sizes: ArrayLike<number>, nMin: number, nMax: number, floor = 1e-12): number {
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  let count = 0;
  for (let n = Math.max(1, nMin); n <= Math.min(nMax, sizes.length - 1); n++) {
    const v = sizes[n];
    if (!(v > floor)) continue;
    sx += n;
    sy += Math.log(v);
    sxx += n * n;
    sxy += n * Math.log(v);
    count++;
  }
  if (count < 2) return NaN;
  const den = count * sxx - sx * sx;
  return den === 0 ? NaN : Math.exp((count * sxy - sx * sy) / den);
}

/**
 * Turn a drawing into samples: `heights` are values on an even grid across [−π, π) (the last one
 * joins back to the first), linearly interpolated onto M sample points.
 */
export function drawingToSamples(heights: ArrayLike<number>, m: number): Float64Array {
  const k = heights.length;
  const out = new Float64Array(m);
  if (k === 0) return out;
  for (let j = 0; j < m; j++) {
    const u = (j / m) * k;
    const i0 = Math.floor(u) % k;
    const i1 = (i0 + 1) % k;
    const t = u - Math.floor(u);
    const v = heights[i0] * (1 - t) + heights[i1] * t;
    out[j] = Number.isFinite(v) ? v : 0;
  }
  return out;
}

/**
 * Paint a stroke into a height grid: every cell between the previous pointer position and this
 * one gets the interpolated height, so a fast stroke leaves no gaps. Cells are indexed 0 … k − 1
 * across [−π, π). Returns a new array.
 */
export function paintHeights(heights: ArrayLike<number>, from: [number, number] | null, to: [number, number], lo: number, hi: number): Float64Array {
  const k = heights.length;
  const out = Float64Array.from(heights);
  if (!k) return out;
  const clampY = (y: number) => Math.min(hi, Math.max(lo, y));
  const cell = (x: number) => Math.min(k - 1, Math.max(0, Math.floor(((x + Math.PI) / (2 * Math.PI)) * k)));
  const [x1, y1] = to;
  if (!Number.isFinite(x1) || !Number.isFinite(y1)) return out;
  const [x0, y0] = from && Number.isFinite(from[0]) && Number.isFinite(from[1]) ? from : to;
  const c0 = cell(x0);
  const c1 = cell(x1);
  const step = c1 >= c0 ? 1 : -1;
  for (let c = c0; ; c += step) {
    const t = c1 === c0 ? 1 : (c - c0) / (c1 - c0);
    out[c] = clampY(y0 + (y1 - y0) * t);
    if (c === c1) break;
  }
  return out;
}
