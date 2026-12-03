/**
 * The explicit formulas, in both directions.
 *
 *  - Zeros → primes: von Mangoldt's formula for Chebyshev's ψ(x) and Riemann's
 *    formula for π(x), as running sums over a grid of x that are updated one
 *    pair of zeros at a time.
 *  - Primes → zeros: the "spectrum of the primes", a cosine sum over prime
 *    powers whose peaks stand at the heights of the zeros.
 *  - The exponential integral Ei(z) of a complex number, which Riemann's
 *    formula needs for its terms li(x^ρ) = Ei(ρ ln x).
 */
import type { Complex } from './complex';
import { EULER_GAMMA, li, mobius, riemannR, vonMangoldt } from './primes';

// --- The exponential integral of a complex number ---------------------------------

// Results of `ei`, kept in module variables so the inner loops allocate nothing.
let eiRe = 0;
let eiIm = 0;

/**
 * Ei(z) into (eiRe, eiIm). The branch is the one that is real on the positive
 * real axis and analytic off the negative real axis:
 *   Ei(z) = γ + ln z + Σ_{k ≥ 1} zᵏ/(k·k!)   with the principal logarithm.
 * On the real axis itself (either side of 0) the real, principal-value Ei is
 * returned. Three methods, by region:
 *   the power series near 0 and near the positive real axis;
 *   the asymptotic series e^z/z · Σ k!/zᵏ (± iπ) for |z| ≥ 40;
 *   a continued fraction for E₁(−z) everywhere else.
 */
function ei(x: number, y: number): void {
  const r = Math.hypot(x, y);
  if (r === 0) {
    eiRe = -Infinity;
    eiIm = 0;
    return;
  }
  // Ei(z) = −E₁(−z) ± iπ above and below the real axis.
  const halfTurn = y > 0 ? Math.PI : y < 0 ? -Math.PI : 0;
  if (r >= 40) {
    // e^z/z · (1 + 1!/z + 2!/z² + …), summed to its smallest term (below 10⁻¹⁶).
    const d = x * x + y * y;
    const ix = x / d;
    const iy = -y / d; // 1/z
    let tr = 1;
    let ti = 0;
    let sr = 1;
    let si = 0;
    let last = 1;
    for (let k = 1; k < 200; k++) {
      const nr = (tr * ix - ti * iy) * k;
      const ni = (tr * iy + ti * ix) * k;
      const size = Math.abs(nr) + Math.abs(ni);
      if (size > last) break;
      tr = nr;
      ti = ni;
      sr += tr;
      si += ti;
      last = size;
      if (size < 1e-17) break;
    }
    const e = Math.exp(x);
    const er = e * Math.cos(y);
    const ei_ = e * Math.sin(y);
    // (e^z)(1/z)(sum)
    const pr = er * ix - ei_ * iy;
    const pi = er * iy + ei_ * ix;
    eiRe = pr * sr - pi * si;
    eiIm = pr * si + pi * sr + halfTurn;
    return;
  }
  if (r <= 4 || (x > 0 && r - x <= 4)) {
    // Power series. Its terms reach e^|z| while the answer is about e^(Re z),
    // so it is used only where those are within a factor e⁴ of each other.
    let tr = 1;
    let ti = 0;
    let sr = 0;
    let si = 0;
    for (let k = 1; k < 400; k++) {
      const nr = (tr * x - ti * y) / k;
      const ni = (tr * y + ti * x) / k;
      tr = nr;
      ti = ni;
      const ar = tr / k;
      const ai = ti / k;
      sr += ar;
      si += ai;
      if (Math.abs(ar) + Math.abs(ai) < 1e-17 * (Math.abs(sr) + Math.abs(si))) break;
    }
    eiRe = EULER_GAMMA + Math.log(r) + sr;
    eiIm = (y === 0 ? 0 : Math.atan2(y, x)) + si;
    return;
  }
  // Continued fraction for E₁(w), w = −z (modified Lentz):
  //   E₁(w) = e^(−w) / (w + 1 − 1²/(w + 3 − 2²/(w + 5 − …))).
  const wr = -x;
  const wi = -y;
  let br = wr + 1;
  const bi = wi;
  let cr = 1e150;
  let ci = 0;
  let den = br * br + bi * bi;
  let dr = br / den;
  let di = -bi / den;
  let hr = dr;
  let hi = di;
  for (let i = 1; i < 2000; i++) {
    const a = -i * i;
    br += 2;
    // d = 1/(a·d + b)
    const qr = a * dr + br;
    const qi = a * di + bi;
    den = qr * qr + qi * qi;
    dr = qr / den;
    di = -qi / den;
    // c = b + a/c
    den = cr * cr + ci * ci;
    const nr = br + (a * cr) / den;
    const ni = bi - (a * ci) / den;
    cr = nr;
    ci = ni;
    // h *= c·d
    const er = cr * dr - ci * di;
    const ei_ = cr * di + ci * dr;
    const tr = hr * er - hi * ei_;
    hi = hr * ei_ + hi * er;
    hr = tr;
    if (Math.abs(er - 1) + Math.abs(ei_) < 1e-16) break;
  }
  // E₁(w) = h·e^(−w) = h·e^z, and Ei(z) = −E₁(−z) ± iπ.
  const e = Math.exp(x);
  const er = e * Math.cos(y);
  const ei_ = e * Math.sin(y);
  eiRe = -(hr * er - hi * ei_);
  eiIm = -(hr * ei_ + hi * er) + halfTurn;
}

/**
 * The exponential integral Ei(z) for complex z: real (the principal value) on
 * the positive real axis, analytic in the plane cut along the negative real
 * axis, and tending to ±iπ as z → ±i∞. With this branch, the term Riemann
 * wrote as li(x^ρ) is Ei(ρ ln x).
 */
export function expIntegralComplex(z: Complex): Complex {
  ei(z.re, z.im);
  return { re: eiRe, im: eiIm };
}

// --- Zeros → primes: von Mangoldt's formula for ψ ------------------------------------

/**
 * A running sum of zero waves over a grid of x: after `count` zeros,
 * sum[i] = −Σ_{k < count} (x^ρ/ρ + conjugate) at x = xs[i].
 */
export interface WaveGrid {
  xs: Float64Array;
  /** ln x at each grid point. */
  logs: Float64Array;
  /** x^(1/2) at each grid point. */
  roots: Float64Array;
  sum: Float64Array;
  count: number;
}

export function makeWaveGrid(xs: ArrayLike<number>): WaveGrid {
  const n = xs.length;
  const grid: WaveGrid = {
    xs: Float64Array.from(xs),
    logs: new Float64Array(n),
    roots: new Float64Array(n),
    sum: new Float64Array(n),
    count: 0,
  };
  for (let i = 0; i < n; i++) {
    grid.logs[i] = Math.log(grid.xs[i]);
    // The same amplitude, to the last bit, as `zeroWave` in primes.ts.
    grid.roots[i] = Math.exp(0.5 * grid.logs[i]);
  }
  return grid;
}

/** A grid from `from` to `to` (whole numbers) with `perUnit` points to each unit of x. */
export function uniformGrid(from: number, to: number, perUnit: number): Float64Array {
  const n = Math.round((to - from) * perUnit) + 1;
  const xs = new Float64Array(n);
  for (let i = 0; i < n; i++) xs[i] = from + i / perUnit;
  return xs;
}

/**
 * Move a wave grid towards using the first `target` zeros, adding or removing
 * at most `maxZeros` of them, and return the number now in use. Adding one
 * zero costs two trigonometric evaluations per grid point.
 */
export function stepWaveGrid(grid: WaveGrid, zeros: ArrayLike<number>, target: number, maxZeros = Infinity): number {
  const goal = Math.max(0, Math.min(target, zeros.length));
  const { logs, roots, sum } = grid;
  const n = sum.length;
  let steps = 0;
  while (grid.count !== goal && steps < maxZeros) {
    const adding = grid.count < goal;
    const g = zeros[adding ? grid.count : grid.count - 1];
    const norm = 0.25 + g * g;
    const sign = adding ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const phase = g * logs[i];
      sum[i] += (sign * (-2 * roots[i] * (0.5 * Math.cos(phase) + g * Math.sin(phase)))) / norm;
    }
    grid.count += sign;
    steps++;
    // Back at no zeros the sum is exactly zero again, whatever rounding the trip left behind.
    if (grid.count === 0) sum.fill(0);
  }
  return grid.count;
}

/** The terms of the explicit formula for ψ that do not come from the non-trivial zeros. */
export function psiSmoothTerms(x: number): { main: number; constant: number; trivial: number } {
  return { main: x, constant: -Math.log(2 * Math.PI), trivial: -0.5 * Math.log(1 - 1 / (x * x)) };
}

/**
 * The value of a step function at x from a table of its values at whole
 * numbers, taking the midpoint of the jump when x is itself a whole number.
 */
export function midpointValue(table: ArrayLike<number>, x: number): number {
  const n = Math.floor(x);
  if (n < 1) return 0;
  if (x === n) return (table[n] + table[n - 1]) / 2;
  return table[n];
}

/**
 * The largest distance between two curves at the grid points that lie exactly
 * half-way between whole numbers, where no staircase of primes has a jump.
 */
export function errorAwayFromJumps(
  xs: ArrayLike<number>,
  formula: (i: number) => number,
  exact: (x: number) => number,
): { max: number; at: number } {
  let max = 0;
  let at = NaN;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (x - Math.floor(x) !== 0.5) continue;
    const e = Math.abs(formula(i) - exact(x));
    if (e > max) {
      max = e;
      at = x;
    }
  }
  return { max, at };
}

// --- Primes → zeros: the spectrum of the primes ---------------------------------------

/** The prime powers n = pᵏ up to a limit, in increasing order, with ln n and Λ(n)/√n. */
export interface PrimePowerTerms {
  n: Float64Array;
  logs: Float64Array;
  amplitudes: Float64Array;
}

export function primePowerTerms(limit: number): PrimePowerTerms {
  const lambda = vonMangoldt(limit);
  let count = 0;
  for (let n = 2; n <= limit; n++) if (lambda[n] > 0) count++;
  const terms: PrimePowerTerms = {
    n: new Float64Array(count),
    logs: new Float64Array(count),
    amplitudes: new Float64Array(count),
  };
  let j = 0;
  for (let n = 2; n <= limit; n++) {
    if (lambda[n] === 0) continue;
    terms.n[j] = n;
    terms.logs[j] = Math.log(n);
    terms.amplitudes[j] = lambda[n] / Math.sqrt(n);
    j++;
  }
  return terms;
}

/** How many of the terms have n ≤ X. */
export function termsUpTo(terms: PrimePowerTerms, X: number): number {
  let lo = 0;
  let hi = terms.n.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (terms.n[mid] <= X) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Running cosine sums over prime powers on the grid t = 0, dt, 2dt, …:
 *   cosSum[j]    = Σ Λ(n) n^(−½) cos(t_j ln n)
 *   logCosSum[j] = Σ Λ(n) n^(−½) ln n · cos(t_j ln n)
 * over the first `used` prime powers. The second sum is what the tapered
 * weight 1 − ln n/ln X needs, so both weightings are available at any cutoff.
 */
export interface PrimeSpectrum {
  dt: number;
  cosSum: Float64Array;
  logCosSum: Float64Array;
  used: number;
}

export function makePrimeSpectrum(tMax: number, dt: number): PrimeSpectrum {
  const size = Math.round(tMax / dt) + 1;
  return { dt, cosSum: new Float64Array(size), logCosSum: new Float64Array(size), used: 0 };
}

/**
 * Move a spectrum towards using the first `target` prime powers, adding or
 * removing at most `maxTerms`, and return the number now in use. Each term
 * walks along the t grid by repeated rotation through the angle dt·ln n, so
 * it costs four multiplications a point and no cosine.
 */
export function stepPrimeSpectrum(
  spectrum: PrimeSpectrum,
  terms: PrimePowerTerms,
  target: number,
  maxTerms = Infinity,
): number {
  const goal = Math.max(0, Math.min(target, terms.n.length));
  const { cosSum, logCosSum, dt } = spectrum;
  const size = cosSum.length;
  let steps = 0;
  while (spectrum.used !== goal && steps < maxTerms) {
    const adding = spectrum.used < goal;
    const k = adding ? spectrum.used : spectrum.used - 1;
    const l = terms.logs[k];
    const a = adding ? terms.amplitudes[k] : -terms.amplitudes[k];
    const al = a * l;
    const C = Math.cos(dt * l);
    const S = Math.sin(dt * l);
    let c = 1;
    let s = 0;
    for (let j = 0; j < size; j++) {
      cosSum[j] += a * c;
      logCosSum[j] += al * c;
      const next = c * C - s * S;
      s = s * C + c * S;
      c = next;
    }
    spectrum.used += adding ? 1 : -1;
    steps++;
    if (spectrum.used === 0) {
      cosSum.fill(0);
      logCosSum.fill(0);
    }
  }
  return spectrum.used;
}

/**
 * What the pole of ζ at s = 1 contributes to the cosine sum over n ≤ X at
 * height t: the real part of ∫₁^X w(y) y^(−½ + it) dy, for the sharp cutoff
 * w = 1 or the taper w = 1 − ln y/ln X. It is the image, in the spectrum, of
 * the main term x of ψ(x), and it is a ripple of period 2π/ln X in t.
 */
export function poleRipple(t: number, X: number, taper: boolean): number {
  const L = Math.log(X);
  // X^s − 1 with s = ½ + it
  const root = Math.sqrt(X);
  const pr = root * Math.cos(t * L) - 1;
  const pi = root * Math.sin(t * L);
  const d = 0.25 + t * t;
  if (!taper) return (pr * 0.5 + pi * t) / d; // Re((X^s − 1)/s)
  // Re((X^s − 1 − s ln X)/(s² ln X))
  const nr = pr - 0.5 * L;
  const ni = pi - t * L;
  const s2r = 0.25 - t * t;
  const s2i = t;
  return (nr * s2r + ni * s2i) / ((s2r * s2r + s2i * s2i) * L);
}

export interface SpectrumOptions {
  /** Weight each term by 1 − ln n/ln X instead of cutting the sum off sharply at X. */
  taper: boolean;
  /** Add back the ripple that comes from the pole of ζ, leaving the zeros alone. */
  removePole: boolean;
}

/**
 * The spectrum F(t) = −Σ_{n ≤ X} w(n) Λ(n) n^(−½) cos(t ln n) on the grid of a
 * running sum, for the cutoff X (which should be at least the largest prime
 * power in use). Near a zero ½ + iγ it rises to a peak of height about ln X
 * (sharp cutoff) or ½ ln X (tapered).
 */
export function spectrumValues(spectrum: PrimeSpectrum, X: number, options: SpectrumOptions): Float64Array {
  const { cosSum, logCosSum, dt } = spectrum;
  const out = new Float64Array(cosSum.length);
  const L = Math.log(X);
  for (let j = 0; j < out.length; j++) {
    let v = options.taper ? -(cosSum[j] - logCosSum[j] / L) : -cosSum[j];
    if (options.removePole) v += poleRipple(j * dt, X, options.taper);
    out[j] = v;
  }
  return out;
}

/** The same spectrum at one height t, summed term by term with a cosine each: the slow, direct way. */
export function spectrumDirect(
  t: number,
  terms: PrimePowerTerms,
  X: number,
  options: SpectrumOptions,
): number {
  const count = termsUpTo(terms, X);
  const L = Math.log(X);
  let sum = 0;
  for (let k = 0; k < count; k++) {
    const w = options.taper ? 1 - terms.logs[k] / L : 1;
    sum -= w * terms.amplitudes[k] * Math.cos(t * terms.logs[k]);
  }
  return options.removePole ? sum + poleRipple(t, X, options.taper) : sum;
}

/**
 * The highest local maximum of sampled values for t in [from, to], with its
 * position refined by fitting a parabola through the three samples around it.
 * Returns null when the values have no interior maximum there.
 */
export function highestPeak(
  values: ArrayLike<number>,
  dt: number,
  from: number,
  to: number,
): { t: number; height: number } | null {
  const lo = Math.max(1, Math.ceil(from / dt));
  const hi = Math.min(values.length - 2, Math.floor(to / dt));
  let best = -1;
  for (let j = lo; j <= hi; j++) {
    if (values[j] >= values[j - 1] && values[j] > values[j + 1] && (best < 0 || values[j] > values[best])) best = j;
  }
  if (best < 0) return null;
  const a = values[best - 1];
  const b = values[best];
  const c = values[best + 1];
  const curve = a - 2 * b + c;
  const shift = curve === 0 ? 0 : (0.5 * (a - c)) / curve;
  return { t: (best + shift) * dt, height: b - 0.25 * (a - c) * shift };
}

// --- Zeros → primes: Riemann's formula for π(x) -------------------------------------

/**
 * Riemann's J(n) for every whole number n up to `limit`: the number of prime
 * powers pᵏ ≤ n, each counted with weight 1/k.
 */
export function riemannJTable(limit: number): Float64Array {
  const lambda = vonMangoldt(limit);
  const out = new Float64Array(limit + 1);
  for (let n = 2; n <= limit; n++) {
    // Λ(n)/ln n is 1/k when n = pᵏ and 0 otherwise.
    out[n] = out[n - 1] + (lambda[n] > 0 ? 1 / Math.round(Math.log(n) / lambda[n]) : 0);
  }
  return out;
}

/**
 * The term of Riemann's formula that comes from the trivial zeros,
 *   ∫_y^∞ dt / (t (t² − 1) ln t) = Σ_{m ≥ 1} E₁(2m ln y) = −Σ_m li(y^(−2m)),
 * for y > 1. It is 0.14 at y = 2 and falls away like 1/(2y² ln y).
 */
export function trivialZeroIntegral(y: number): number {
  const u = Math.log(y);
  let sum = 0;
  for (let m = 1; m < 400; m++) {
    ei(-2 * m * u, 0);
    sum -= eiRe;
    if (-eiRe < 1e-17 * sum) break;
  }
  return sum;
}

/** The part of Riemann's formula for J(y) that does not involve the non-trivial zeros. */
export function riemannJSmooth(y: number): number {
  return li(y) - Math.LN2 + trivialZeroIntegral(y);
}

/** −(li(y^ρ) + li(y^ρ̄)) = −2 Re Ei((½ + iγ) ln y): what one pair of zeros adds to J(y). */
export function zeroTermOfJ(y: number, height: number): number {
  const u = Math.log(y);
  ei(0.5 * u, height * u);
  return -2 * eiRe;
}

/** The size of that term: it swings between ± 2√y / (|ρ| ln y), to leading order. */
export function zeroTermAmplitude(y: number, height: number): number {
  return (2 * Math.sqrt(y)) / (Math.hypot(0.5, height) * Math.log(y));
}

/**
 * Riemann's formula for J, truncated to the first `count` pairs of zeros:
 *   J₀(y) = li(y) − Σ_ρ li(y^ρ) − ln 2 + ∫_y^∞ dt/(t(t² − 1) ln t).
 */
export function riemannJ(y: number, zeros: ArrayLike<number>, count = zeros.length): number {
  let sum = riemannJSmooth(y);
  for (let k = 0; k < count; k++) sum += zeroTermOfJ(y, zeros[k]);
  return sum;
}

let mobiusSmall: Int8Array | null = null;

/**
 * The terms of π(x) = Σ_n μ(n)/n · J(x^(1/n)): the squarefree n with
 * x^(1/n) ≥ 2 (J vanishes below 2, so the sum is finite) and their
 * coefficients μ(n)/n.
 */
export function mobiusTerms(x: number): { n: number; coefficient: number }[] {
  if (!mobiusSmall) mobiusSmall = mobius(64);
  const out: { n: number; coefficient: number }[] = [];
  const l = Math.log(x);
  for (let n = 1; n <= 64 && n * Math.LN2 <= l * (1 + 1e-14); n++) {
    if (mobiusSmall[n] !== 0) out.push({ n, coefficient: mobiusSmall[n] / n });
  }
  return out;
}

/**
 * The part of Riemann's formula for π(x) that involves no non-trivial zero,
 * Σ_n μ(n)/n · (li(x^(1/n)) − ln 2 + ∫…), split the way the lesson stacks it:
 * li(x); the correction R(x) − li(x) that turns it into Riemann's R; and what
 * is left over, which is small.
 */
export function riemannPiSmooth(x: number): { li: number; correction: number; small: number; total: number } {
  let total = 0;
  for (const { n, coefficient } of mobiusTerms(x)) total += coefficient * riemannJSmooth(Math.pow(x, 1 / n));
  const l = li(x);
  const r = riemannR(x);
  return { li: l, correction: r - l, small: total - r, total };
}

/**
 * Riemann's formula for π(x) with the first `count` pairs of zeros:
 * π₀(x) = Σ_n μ(n)/n · J₀(x^(1/n)), a finite sum over n ≤ log₂ x.
 */
export function riemannPi(x: number, zeros: ArrayLike<number>, count = zeros.length): number {
  let sum = 0;
  for (const { n, coefficient } of mobiusTerms(x)) sum += coefficient * riemannJ(Math.pow(x, 1 / n), zeros, count);
  return sum;
}

/**
 * A running sum, over a grid of x, of what the first `count` pairs of zeros
 * contribute to Riemann's formula for π(x):
 *   sum[i] = −Σ_n μ(n)/n Σ_{k < count} 2 Re Ei(ρ_k ln x / n).
 */
export interface PiGrid {
  xs: Float64Array;
  /** Entries start[i] … start[i + 1] − 1 of `coefficients` and `logs` belong to xs[i]. */
  start: Uint32Array;
  coefficients: Float64Array;
  /** ln x / n for each term. */
  logs: Float64Array;
  sum: Float64Array;
  count: number;
}

export function makePiGrid(xs: ArrayLike<number>): PiGrid {
  const start = new Uint32Array(xs.length + 1);
  const coefficients: number[] = [];
  const logs: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    start[i] = coefficients.length;
    if (xs[i] >= 2) {
      for (const { n, coefficient } of mobiusTerms(xs[i])) {
        coefficients.push(coefficient);
        logs.push(Math.log(xs[i]) / n);
      }
    }
  }
  start[xs.length] = coefficients.length;
  return {
    xs: Float64Array.from(xs),
    start,
    coefficients: Float64Array.from(coefficients),
    logs: Float64Array.from(logs),
    sum: new Float64Array(xs.length),
    count: 0,
  };
}

/**
 * Move a π grid towards using the first `target` zeros, adding or removing at
 * most `maxZeros`, and return the number now in use. Adding one zero costs one
 * complex exponential integral for each term of each grid point.
 */
export function stepPiGrid(grid: PiGrid, zeros: ArrayLike<number>, target: number, maxZeros = Infinity): number {
  const goal = Math.max(0, Math.min(target, zeros.length));
  const { start, coefficients, logs, sum } = grid;
  let steps = 0;
  while (grid.count !== goal && steps < maxZeros) {
    const adding = grid.count < goal;
    const g = zeros[adding ? grid.count : grid.count - 1];
    const sign = adding ? -2 : 2;
    for (let i = 0; i < sum.length; i++) {
      let add = 0;
      for (let j = start[i]; j < start[i + 1]; j++) {
        ei(0.5 * logs[j], g * logs[j]);
        add += coefficients[j] * eiRe;
      }
      sum[i] += sign * add;
    }
    grid.count += adding ? 1 : -1;
    steps++;
    if (grid.count === 0) sum.fill(0);
  }
  return grid.count;
}
