/**
 * Convergence of Fourier series: the Gibbs overshoot, the Dirichlet and Fejér kernels, Cesàro
 * (Fejér) means, the Lebesgue constants, and Parseval's identity with the sums it yields.
 *
 * The square wave here is sign(x) on (−π, π), jumping by 2 at 0, with
 * Sₙ(x) = (4/π) Σ_{odd k ≤ N} sin(kx)/k.
 */

/** The sine integral Si(x) = ∫₀ˣ sin(t)/t dt, by its power series (accurate to ~1e-15 for |x| ≤ 8). */
export function sineIntegral(x: number): number {
  if (Math.abs(x) > 8) {
    // Composite Simpson on [0, x] for larger arguments (not needed by the demos, kept correct).
    const n = 2 * Math.ceil(Math.abs(x) * 50);
    const h = x / n;
    const g = (t: number) => (t === 0 ? 1 : Math.sin(t) / t);
    let s = g(0) + g(x);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * g(i * h);
    return (s * h) / 3;
  }
  // Si(x) = Σ (−1)ᵏ x^(2k+1) / ((2k+1)·(2k+1)!)
  let term = x; // x^(2k+1)/(2k+1)!
  let sum = 0;
  for (let k = 0; k < 60; k++) {
    sum += term / (2 * k + 1);
    term *= (-x * x) / ((2 * k + 2) * (2 * k + 3));
    if (Math.abs(term) < 1e-18) break;
  }
  return sum;
}

/**
 * The limit of the overshoot as a fraction of the jump: Si(π)/π − 1/2 ≈ 0.0894898722.
 * The partial sums of the square wave (jump 2) peak at (2/π)Si(π) ≈ 1.1789797 however many terms
 * are taken.
 */
export const GIBBS_FRACTION = sineIntegral(Math.PI) / Math.PI - 0.5;

/** The square wave's partial sum with every odd harmonic up to N. */
export function squarePartial(x: number, n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k += 2) s += Math.sin(k * x) / k;
  return (4 / Math.PI) * s;
}

/**
 * The square wave's Fejér (Cesàro) mean σ_N = average of S₀ … S_N, which weights harmonic k by
 * 1 − k/(N + 1).
 */
export function squareFejer(x: number, n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k += 2) s += ((1 - k / (n + 1)) * Math.sin(k * x)) / k;
  return (4 / Math.PI) * s;
}

/**
 * The first peak of S_N to the right of the jump, found by scanning (0, π/2] finely and polishing
 * with golden-section search. For odd N = 2m − 1 it lies at x = π/(2m) = π/(N + 1).
 */
export function squarePeak(n: number, fejer = false): { x: number; value: number } {
  const N = Math.max(1, Math.floor(n));
  const f = (x: number) => (fejer ? squareFejer(x, N) : squarePartial(x, N));
  // The first peak is near π/(N + 1); for Fejér means the maximum is approached at π/2 from below.
  const hi = fejer ? Math.PI / 2 : Math.min(Math.PI / 2, (3 * Math.PI) / (N + 1));
  const steps = 400;
  let best = 0;
  let bestX = hi / steps;
  for (let i = 1; i <= steps; i++) {
    const x = (hi * i) / steps;
    const v = f(x);
    if (v > best) {
      best = v;
      bestX = x;
    }
  }
  let a = Math.max(1e-9, bestX - hi / steps);
  let b = Math.min(Math.PI / 2, bestX + hi / steps);
  const g = (Math.sqrt(5) - 1) / 2;
  for (let it = 0; it < 60; it++) {
    const c = b - g * (b - a);
    const d = a + g * (b - a);
    if (f(c) > f(d)) b = d;
    else a = c;
  }
  const x = (a + b) / 2;
  return { x, value: Math.max(best, f(x)) };
}

/** Overshoot above the top of the jump as a fraction of the jump (the square wave's jump is 2). */
export function overshootFraction(n: number, fejer = false): number {
  return (squarePeak(n, fejer).value - 1) / 2;
}

/** Dirichlet kernel D_N(x) = Σ_{|k| ≤ N} e^(ikx) = sin((N + ½)x)/sin(x/2), and 2N + 1 at x = 0. */
export function dirichletKernel(x: number, n: number): number {
  const s = Math.sin(x / 2);
  if (Math.abs(s) < 1e-12) return 2 * n + 1;
  return Math.sin((n + 0.5) * x) / s;
}

/** Fejér kernel F_N(x) = (1/(N + 1)) (sin((N + 1)x/2)/sin(x/2))², and N + 1 at x = 0. Never negative. */
export function fejerKernel(x: number, n: number): number {
  const s = Math.sin(x / 2);
  if (Math.abs(s) < 1e-12) return n + 1;
  const r = Math.sin(((n + 1) * x) / 2) / s;
  return (r * r) / (n + 1);
}

/** (1/2π)∫_{−π}^{π} |K(x)| dx by the midpoint rule with `steps` panels. */
export function kernelL1(kernel: (x: number) => number, steps = 4000): number {
  let s = 0;
  const h = (2 * Math.PI) / steps;
  for (let i = 0; i < steps; i++) s += Math.abs(kernel(-Math.PI + (i + 0.5) * h));
  return (s * h) / (2 * Math.PI);
}

/**
 * The Lebesgue constant L_N = (1/2π)∫|D_N|: the worst factor by which S_N can magnify a bounded
 * function. It grows like (4/π²) ln N, which is why continuous functions can have divergent
 * Fourier series. Computed from the exact finite sum
 *   L_N = 1/(2N + 1) + (2/π) Σ_{k=1}^{N} tan(πk/(2N + 1))/k,
 * which the tests check against numerical integration of |D_N|.
 */
export function lebesgueConstant(n: number): number {
  const N = Math.max(0, Math.floor(n));
  let s = 1 / (2 * N + 1);
  for (let k = 1; k <= N; k++) s += ((2 / Math.PI) * Math.tan((Math.PI * k) / (2 * N + 1))) / k;
  return s;
}

/* Parseval's identity: (1/π)∫ f² = a₀²/2 + Σ (aₙ² + bₙ²). */

export type ParsevalId = 'square' | 'sawtooth' | 'triangle';

interface ParsevalCase {
  id: ParsevalId;
  label: string;
  /** (1/π)∫_{−π}^{π} f² dx, exactly. */
  energy: number;
  /** a₀²/2. */
  constant: number;
  /** aₙ² + bₙ² for n ≥ 1. */
  term: (n: number) => number;
  /** The series the identity evaluates, as text, and its value. */
  identity: string;
  target: number;
  /** Turn a partial Parseval sum a₀²/2 + Σ_{n ≤ N}(aₙ² + bₙ²) into an estimate of the target. */
  estimate: (partial: number) => number;
}

const PI2 = Math.PI * Math.PI;

export const PARSEVAL: Record<ParsevalId, ParsevalCase> = {
  square: {
    id: 'square',
    label: 'Square wave',
    // f = ±1: (1/π)∫ 1 = 2. bₙ = 4/(nπ) for odd n, so 2 = (16/π²) Σ_odd 1/n², and Σ_odd 1/n² = π²/8.
    // Every n² is an odd square times a power of 4, so ζ(2) = (4/3) Σ_odd 1/n² = π²/6.
    energy: 2,
    constant: 0,
    term: (n) => (n % 2 === 1 ? 16 / (PI2 * n * n) : 0),
    identity: 'ζ(2) = 1 + 1/4 + 1/9 + … = π²/6',
    target: PI2 / 6,
    estimate: (p) => (4 / 3) * (PI2 / 16) * p,
  },
  sawtooth: {
    id: 'sawtooth',
    label: 'Sawtooth',
    // f = x: (1/π)∫ x² = 2π²/3. bₙ = 2(−1)^(n+1)/n, so 2π²/3 = 4 Σ 1/n².
    energy: (2 * PI2) / 3,
    constant: 0,
    term: (n) => 4 / (n * n),
    identity: 'ζ(2) = 1 + 1/4 + 1/9 + … = π²/6',
    target: PI2 / 6,
    estimate: (p) => p / 4,
  },
  triangle: {
    id: 'triangle',
    label: 'Triangle',
    // f = |x|: (1/π)∫ x² = 2π²/3, a₀ = π so a₀²/2 = π²/2; aₙ = −4/(πn²) for odd n.
    // π²/6 = (16/π²) Σ_odd 1/n⁴, so Σ_odd 1/n⁴ = π⁴/96, and ζ(4) = (16/15) π⁴/96 = π⁴/90.
    energy: (2 * PI2) / 3,
    constant: PI2 / 2,
    term: (n) => (n % 2 === 1 ? 16 / (PI2 * n ** 4) : 0),
    identity: 'ζ(4) = 1 + 1/16 + 1/81 + … = π⁴/90',
    target: (PI2 * PI2) / 90,
    estimate: (p) => (16 / 15) * (PI2 / 16) * (p - PI2 / 2),
  },
};

/** The running Parseval sums a₀²/2 + Σ_{n ≤ N}(aₙ² + bₙ²) for N = 0 … maxN. */
export function parsevalPartials(c: ParsevalCase, maxN: number): Float64Array {
  const n = Math.max(0, Math.floor(maxN));
  const out = new Float64Array(n + 1);
  let s = c.constant;
  out[0] = s;
  for (let k = 1; k <= n; k++) {
    s += c.term(k);
    out[k] = s;
  }
  return out;
}

/** Σ_{n=1}^{N} 1/nˢ, for checking. */
export function zetaPartial(s: number, n: number): number {
  let total = 0;
  for (let k = Math.max(1, Math.floor(n)); k >= 1; k--) total += 1 / k ** s;
  return total;
}
