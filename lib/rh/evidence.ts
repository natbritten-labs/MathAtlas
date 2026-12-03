/**
 * Evidence and its limits: three patterns that held for every case anyone
 * could compute, and what the zeros of zeta say about each.
 *
 *  - The race between π(x) and li(x). The explicit formula turns the
 *    normalised difference (π(x) − li(x))·ln x/√x into −1 plus one wave in
 *    u = ln x for each zero, so it can be followed out to x = e¹⁰⁰⁰, where no
 *    sieve will ever reach. Under the linear independence of the zeros'
 *    heights (a conjecture; the hypothesis itself was proved in 2026), the same waves give the proportion of the time
 *    π(x) is ahead (Rubinstein and Sarnak, 1994), computed here from the
 *    characteristic function.
 *  - Mertens's conjecture |M(x)| < √x. The waves now have amplitudes
 *    2/|ρ ζ′(ρ)|, which need the derivative of zeta at each zero.
 *  - Lehmer's phenomenon: pairs of zeros so close that Z barely crosses the
 *    axis between them. A scan with the Riemann–Siegel formula that looks for
 *    dips as well as sign changes, so that no close pair is stepped over.
 *
 * Everything is double-precision arithmetic: an illustration of what the
 * published, rigorous computations do with interval arithmetic and proved
 * error bounds, not a substitute for them.
 */
import { cmul, type Complex } from './complex';
import { zetaWithDerivative } from './dirichlet';
import { findRoot } from './numerics';
import { EULER_GAMMA, expIntegral, primesUpTo } from './primes';
import { fastZ, gramRecord } from './riemann-siegel';
import { meanZeroSpacing, theta, zeroCountSmooth, zetaReal } from './zeta';

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// ---------------------------------------------------------------------------
// A fast search for zeros that cannot step over a close pair
// ---------------------------------------------------------------------------

/** Grid points per mean spacing of zeros in the scan. */
const SCAN_GRID = 12;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** The lowest point of f on [a, b] by golden-section search (f has one dip there). */
export function minimise(f: (t: number) => number, a: number, b: number, tolerance = 1e-10): { at: number; value: number } {
  let x1 = b - GOLDEN * (b - a);
  let x2 = a + GOLDEN * (b - a);
  let f1 = f(x1);
  let f2 = f(x2);
  for (let i = 0; i < 200 && b - a > tolerance; i++) {
    if (f1 < f2) {
      b = x2;
      x2 = x1;
      f2 = f1;
      x1 = b - GOLDEN * (b - a);
      f1 = f(x1);
    } else {
      a = x1;
      x1 = x2;
      f1 = f2;
      x2 = a + GOLDEN * (b - a);
      f2 = f(x2);
    }
  }
  return f1 < f2 ? { at: x1, value: f1 } : { at: x2, value: f2 };
}

/**
 * A scan up the critical line with the Riemann–Siegel formula (`fastZ`).
 * A zero is recorded at every sign change of Z between grid points, and at
 * every dip of |Z| that turns out, when followed to its bottom, to reach
 * across the axis: that second test is what finds a pair of zeros closer
 * together than the grid.
 */
export interface ZeroScan {
  /** Heights of the zeros found, in increasing order. */
  zeros: number[];
  /** The height the scan has reached. */
  reached: number;
  /** The largest |Z(t)| met so far, and where. */
  largest: { value: number; at: number };
  /** Values of Z computed so far. */
  evaluations: number;
  /** The last two grid samples. */
  t0: number;
  z0: number;
  t1: number;
  z1: number;
}

export function makeZeroScan(): ZeroScan {
  const start = 10;
  return {
    zeros: [],
    reached: start,
    largest: { value: 0, at: start },
    evaluations: 1,
    t0: NaN,
    z0: NaN,
    t1: start,
    z1: fastZ(start),
  };
}

/** Scan on, up to height `upTo`, for about `budgetMs`. Returns true while there is more to do. */
export function advanceZeroScan(scan: ZeroScan, upTo: number, budgetMs = Infinity): boolean {
  const start = now();
  let steps = 0;
  const z = (t: number) => {
    scan.evaluations++;
    return fastZ(t);
  };
  while (scan.t1 < upTo) {
    const { t0, z0, t1, z1 } = scan;
    const t2 = t1 + meanZeroSpacing(t1) / SCAN_GRID;
    const z2 = z(t2);
    if (z1 === 0) scan.zeros.push(t1);
    else if (z1 * z2 < 0) scan.zeros.push(findRoot(z, t1, t2, 1e-11));
    else if (z0 * z1 > 0 && Math.abs(z1) <= Math.abs(z0) && Math.abs(z1) < Math.abs(z2)) {
      // A dip without a sign change on the grid: follow it down and see whether it crosses.
      const sign = z1 > 0 ? 1 : -1;
      const bottom = minimise((t) => sign * z(t), t0, t2);
      if (bottom.value < 0) {
        scan.zeros.push(findRoot(z, t0, bottom.at, 1e-11));
        scan.zeros.push(findRoot(z, bottom.at, t2, 1e-11));
      }
    } else if (Math.abs(z1) > Math.abs(z0) && Math.abs(z1) >= Math.abs(z2) && Math.abs(z1) > 0.8 * scan.largest.value) {
      const top = minimise((t) => -Math.abs(z(t)), t0, t2, 1e-7);
      if (-top.value > scan.largest.value) scan.largest = { value: -top.value, at: top.at };
    }
    scan.t0 = t1;
    scan.z0 = z1;
    scan.t1 = t2;
    scan.z1 = z2;
    scan.reached = t1;
    if ((++steps & 31) === 0 && now() - start >= budgetMs) return true;
  }
  return false;
}

/** The zeros found so far that lie at or below height T (the scan runs a little ahead of `reached`). */
export function zerosBelow(scan: ZeroScan, T: number): number {
  let lo = 0;
  let hi = scan.zeros.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (scan.zeros[mid] <= T) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The first `count` zeros by the fast scan, in one go (tests; the demos run the scan in slices). */
export function fastZeros(count: number): number[] {
  const scan = makeZeroScan();
  while (scan.zeros.length < count) advanceZeroScan(scan, scan.reached + 50);
  return scan.zeros.slice(0, count);
}

/** The extreme value of Z between two neighbouring zeros a < b: the top (or bottom) of the arch. */
export function archBetween(a: number, b: number): { at: number; height: number } {
  const sign = fastZ((a + b) / 2) > 0 ? 1 : -1;
  const top = minimise((t) => -sign * fastZ(t), a, b, 1e-9);
  return { at: top.at, height: -sign * top.value };
}

export interface ClosePair {
  /** The number of the lower zero, counting from 1. */
  index: number;
  lower: number;
  upper: number;
  gap: number;
  /** The gap divided by the mean spacing of zeros at that height. */
  normalisedGap: number;
  /** Where Z is furthest from the axis between the two, and its value there. */
  archAt: number;
  archHeight: number;
}

/**
 * Neighbouring zeros closer than `threshold` mean spacings, from a complete
 * list starting at the first zero.
 */
export function closePairs(zeros: ArrayLike<number>, threshold: number, count = zeros.length): ClosePair[] {
  const pairs: ClosePair[] = [];
  for (let i = 0; i + 1 < count; i++) {
    const gap = zeros[i + 1] - zeros[i];
    const normalisedGap = gap / meanZeroSpacing((zeros[i] + zeros[i + 1]) / 2);
    if (normalisedGap < threshold) {
      const arch = archBetween(zeros[i], zeros[i + 1]);
      pairs.push({ index: i + 1, lower: zeros[i], upper: zeros[i + 1], gap, normalisedGap, archAt: arch.at, archHeight: arch.height });
    }
  }
  return pairs;
}

/**
 * The height at which the smooth zero count θ(T)/π + 1 equals n: about where
 * the n-th zero is. Used to turn "the first n zeros were checked" into a height.
 */
export function heightOfZeroNumber(n: number): number {
  if (n < 1) return 14;
  let lo = 10;
  let hi = 20;
  while (zeroCountSmooth(hi) < n) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-9 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (zeroCountSmooth(mid) < n) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// ---------------------------------------------------------------------------
// Waves in u = ln x
// ---------------------------------------------------------------------------

/** One term amplitude·cos(γu + phase) of a sum over zeros. */
export interface Wave {
  amplitude: number;
  phase: number;
}

/** A sum of waves Σ amplitude_k cos(γ_k u + phase_k), one for each pair of zeros. */
export interface WaveSet {
  gammas: Float64Array;
  amplitudes: Float64Array;
  phases: Float64Array;
}

export function makeWaveSet(zeros: ArrayLike<number>, count: number, wave: (gamma: number, k: number) => Wave): WaveSet {
  const set: WaveSet = {
    gammas: new Float64Array(count),
    amplitudes: new Float64Array(count),
    phases: new Float64Array(count),
  };
  for (let k = 0; k < count; k++) {
    const w = wave(zeros[k], k);
    set.gammas[k] = zeros[k];
    set.amplitudes[k] = w.amplitude;
    set.phases[k] = w.phase;
  }
  return set;
}

/** The sum of the first `count` waves at one value of u. */
export function waveSum(set: WaveSet, u: number, count = set.gammas.length): number {
  const { gammas, amplitudes, phases } = set;
  let sum = 0;
  for (let k = 0; k < count; k++) sum += amplitudes[k] * Math.cos(gammas[k] * u + phases[k]);
  return sum;
}

/** A wave sum on an evenly spaced grid of u, built up one wave at a time. */
export interface PhaseGrid {
  from: number;
  step: number;
  sum: Float64Array;
  /** Waves included so far. */
  count: number;
}

export function makePhaseGrid(from: number, to: number, points: number): PhaseGrid {
  return { from, step: (to - from) / (points - 1), sum: new Float64Array(points), count: 0 };
}

/**
 * Bring a grid to the first `target` waves of a set, adding or removing at
 * most `maxWaves` of them. On an even grid each wave is a rotation by a fixed
 * angle from one point to the next, so no cosine is needed after the first.
 */
export function stepPhaseGrid(grid: PhaseGrid, set: WaveSet, target: number, maxWaves = Infinity): number {
  const goal = Math.max(0, Math.min(target, set.gammas.length));
  const { sum, from, step } = grid;
  let done = 0;
  while (grid.count !== goal && done < maxWaves) {
    const adding = grid.count < goal;
    const k = adding ? grid.count : grid.count - 1;
    const a = adding ? set.amplitudes[k] : -set.amplitudes[k];
    const angle = set.gammas[k] * from + set.phases[k];
    let c = a * Math.cos(angle);
    let s = a * Math.sin(angle);
    const dc = Math.cos(set.gammas[k] * step);
    const ds = Math.sin(set.gammas[k] * step);
    for (let j = 0; j < sum.length; j++) {
      sum[j] += c;
      const next = c * dc - s * ds;
      s = s * dc + c * ds;
      c = next;
    }
    grid.count += adding ? 1 : -1;
    done++;
  }
  return grid.count;
}

/**
 * The factor by which a Gaussian average of standard deviation `sigma` in u
 * shrinks a wave of frequency γ: exp(−γ²σ²/2). This is the kernel of Lehman
 * (1966), with his α = 1/σ², used in every published search for a crossing:
 * it makes the sum over zeros converge fast enough to bound the part left out.
 */
export function gaussianDamping(gamma: number, sigma: number): number {
  return Math.exp(-0.5 * gamma * gamma * sigma * sigma);
}

// ---------------------------------------------------------------------------
// The race between π(x) and li(x)
// ---------------------------------------------------------------------------

/** v·e^(−v)·Ei(v): the logarithmic integral li(eᵛ) measured against eᵛ/v. Tends to 1 like 1 + 1/v + 2/v² + …. */
export function scaledEi(v: number): number {
  if (v < 40) return v * Math.exp(-v) * expIntegral(v);
  let sum = 1;
  let term = 1;
  for (let k = 1; k < 40; k++) {
    const next = (term * k) / v;
    if (next >= term) break;
    term = next;
    sum += term;
  }
  return sum;
}

const MOBIUS_SMALL = [0, 1, -1, -1, 0, -1, 1, -1, 0, 0, 1, -1, 0, -1, 1, 1, 0, -1, 0, -1, 0];

/**
 * The part of (π(x) − li(x))·ln x/√x that does not oscillate, as a function
 * of u = ln x. Riemann's formula π(x) = Σ μ(n)/n · J(x^(1/n)), with
 * J(y) = li(y) − Σ_ρ li(y^ρ) − ln 2 + …, leaves after li(x) is subtracted
 *   −½ li(x^½) − ⅓ li(x^⅓) − … − ln 2,
 * which, multiplied by ln x/√x, is −1 − 2/u − … from the first term (the
 * squares of primes, each counted by J with weight ½) and exponentially small
 * from the rest. It tends to −1: this is why li(x) is ahead.
 */
export function piLiBias(u: number): number {
  const scale = u * Math.exp(-u / 2);
  let sum = -Math.LN2 * scale;
  for (let n = 2; n < MOBIUS_SMALL.length && u / n >= Math.LN2; n++) {
    if (MOBIUS_SMALL[n] === 0) continue;
    sum += MOBIUS_SMALL[n] * (scaledEi(u / n) * Math.exp(-u * (0.5 - 1 / n)) - (Math.LN2 / n) * scale);
  }
  return sum;
}

/**
 * The wave a pair of zeros ½ ± iγ contributes to (π(x) − li(x))·ln x/√x, to
 * leading order: −2 Re(e^(iγu)/ρ) = (2/|ρ|) cos(γu − arg ρ + π), from
 * li(x^ρ) = Ei(ρu) = e^(ρu)/(ρu) · (1 + 1/(ρu) + …). Optionally averaged over
 * a Gaussian window of width `sigma` in u.
 */
function piLiWave(gamma: number, sigma = 0): Wave {
  return {
    amplitude: (2 * gaussianDamping(gamma, sigma)) / Math.hypot(0.5, gamma),
    phase: Math.PI - Math.atan2(gamma, 0.5),
  };
}

/** The next term of the same expansion, −2 Re(e^(iγu)/ρ²), which enters divided by u. */
function piLiSecondWave(gamma: number, sigma = 0): Wave {
  return {
    amplitude: (2 * gaussianDamping(gamma, sigma)) / (0.25 + gamma * gamma),
    phase: Math.PI - 2 * Math.atan2(gamma, 0.5),
  };
}

/** The two wave sets of the formula for the race, from the first `count` zeros. */
export function piLiWaves(zeros: ArrayLike<number>, count: number, sigma = 0): { first: WaveSet; second: WaveSet } {
  return {
    first: makeWaveSet(zeros, count, (g) => piLiWave(g, sigma)),
    second: makeWaveSet(zeros, count, (g) => piLiSecondWave(g, sigma)),
  };
}

/**
 * The explicit-formula approximation to (π(x) − li(x))·ln x/√x at u = ln x,
 * using the fact that every zero is on the critical line:
 *   piLiBias(u) − 2 Σ_γ Re[e^(iγu)/ρ · (1 + 1/(ρu))].
 * Left out: the zeros beyond the ones given, terms of relative size 2/(ρu)²,
 * and the sums over zeros belonging to x^½, x^⅓, …, of size x^(−¼).
 */
export function piLiFormula(u: number, waves: { first: WaveSet; second: WaveSet }, count = waves.first.gammas.length): number {
  return piLiBias(u) + waveSum(waves.first, u, count) + waveSum(waves.second, u, count) / u;
}

/** Σ over zeros with γ > 0 of 1/(¼ + γ²) = 1 + γ_E/2 − ½ ln 4π, a classical closed form. */
export const SUM_INVERSE_SQUARES = 1 + EULER_GAMMA / 2 - 0.5 * Math.log(4 * Math.PI);

/** The Bessel function J₀(x), by its power series below 12 and Hankel's expansion above. */
export function besselJ0(x: number): number {
  const a = Math.abs(x);
  if (a < 12) {
    const q = -(a * a) / 4;
    let term = 1;
    let sum = 1;
    for (let k = 1; k < 80; k++) {
      term *= q / (k * k);
      sum += term;
      if (Math.abs(term) < 1e-17) break;
    }
    return sum;
  }
  const y = 1 / (8 * a);
  const y2 = y * y;
  const p = 1 - y2 * (4.5 - y2 * (459.375 - y2 * 150077.8125));
  const q = -y * (1 - y2 * (37.5 - y2 * 7441.875));
  const chi = a - Math.PI / 4;
  return Math.sqrt(2 / (Math.PI * a)) * (p * Math.cos(chi) - q * Math.sin(chi));
}

/**
 * The limiting distribution of (π(x) − li(x))·ln x/√x in u = ln x, following
 * Rubinstein and Sarnak (1994). Given the hypothesis (a theorem since 2026), if the heights γ are
 * linearly independent over the rationals (still a conjecture), the phases γu behave like
 * independent uniform angles, so the quantity is distributed like
 *   X = −1 + Σ_γ (2/|ρ|) cos(angle_γ),
 * whose characteristic function is e^(−it) Π_γ J₀(2t/|ρ|). The product is
 * built up one zero at a time on a grid of t; the zeros beyond those used are
 * replaced by a Gaussian with the variance they would have contributed.
 */
export interface BiasLaw {
  ts: Float64Array;
  product: Float64Array;
  /** Zeros included in the product. */
  count: number;
  /** The variance those zeros account for: Σ 2/|ρ|². */
  variance: number;
}

/** The variance of the whole sum over zeros: 2 Σ 1/(¼ + γ²). */
export const BIAS_VARIANCE = 2 * SUM_INVERSE_SQUARES;

export function makeBiasLaw(tMax = 60, points = 1201): BiasLaw {
  const ts = new Float64Array(points);
  for (let j = 0; j < points; j++) ts[j] = (tMax * j) / (points - 1);
  return { ts, product: new Float64Array(points).fill(1), count: 0, variance: 0 };
}

/** Multiply in zeros up to the first `target`, at most `maxZeros` of them. Returns the count reached. */
export function stepBiasLaw(law: BiasLaw, zeros: ArrayLike<number>, target: number, maxZeros = Infinity): number {
  const goal = Math.min(target, zeros.length);
  let done = 0;
  while (law.count < goal && done < maxZeros) {
    const a = 2 / Math.hypot(0.5, zeros[law.count]);
    for (let j = 0; j < law.ts.length; j++) law.product[j] *= besselJ0(a * law.ts[j]);
    law.variance += (a * a) / 2;
    law.count++;
    done++;
  }
  return law.count;
}

/** The characteristic function of the oscillating part at grid point j, with the Gaussian stand-in for the missing zeros. */
function biasCharacteristic(law: BiasLaw, j: number, completeTail: boolean): number {
  const t = law.ts[j];
  const missing = completeTail ? Math.max(0, BIAS_VARIANCE - law.variance) : 0;
  return law.product[j] * Math.exp(-0.5 * missing * t * t);
}

/**
 * The probability that X exceeds `threshold`: with threshold 0, the
 * logarithmic density of the x where π(x) is ahead of li(x). By Fourier
 * inversion, P(X > c) = ½ − (1/π) ∫₀^∞ sin((c + 1)t)/t · Φ(t) dt, where Φ is
 * the characteristic function of the symmetric part.
 */
export function biasTail(law: BiasLaw, threshold = 0, completeTail = true): number {
  const shift = threshold + 1;
  const h = law.ts[1] - law.ts[0];
  let integral = 0;
  for (let j = 0; j < law.ts.length; j++) {
    const t = law.ts[j];
    const f = (t === 0 ? shift : Math.sin(shift * t) / t) * biasCharacteristic(law, j, completeTail);
    integral += j === 0 || j === law.ts.length - 1 ? f / 2 : f;
  }
  return 0.5 - (integral * h) / Math.PI;
}

/** The probability density of X at x, by the same inversion. */
export function biasDensity(law: BiasLaw, x: number, completeTail = true): number {
  const h = law.ts[1] - law.ts[0];
  let integral = 0;
  for (let j = 0; j < law.ts.length; j++) {
    const f = Math.cos((x + 1) * law.ts[j]) * biasCharacteristic(law, j, completeTail);
    integral += j === 0 || j === law.ts.length - 1 ? f / 2 : f;
  }
  return Math.max(0, (integral * h) / Math.PI);
}

// ---------------------------------------------------------------------------
// The Mertens function
// ---------------------------------------------------------------------------

/** ζ′(½ + iγ), by differentiating the Euler–Maclaurin formula term by term. */
export function zetaPrimeAtZero(gamma: number): Complex {
  return zetaWithDerivative({ re: 0.5, im: gamma }).derivative;
}

/**
 * The same derivative by a second route. On the line ζ(½ + it) = Z(t) e^(−iθ(t)),
 * so at a zero ζ′(ρ) = −i Z′(γ) e^(−iθ(γ)); Z′ is taken by a five-point
 * difference of the Riemann–Siegel formula.
 */
export function zetaPrimeFromZ(gamma: number, h = 1e-3): Complex {
  const slope = (-fastZ(gamma + 2 * h) + 8 * fastZ(gamma + h) - 8 * fastZ(gamma - h) + fastZ(gamma - 2 * h)) / (12 * h);
  const th = theta(gamma);
  // −i·slope·(cos θ − i sin θ)
  return { re: -slope * Math.sin(th), im: -slope * Math.cos(th) };
}

/**
 * The wave a pair of simple zeros ½ ± iγ contributes to M(x)/√x:
 * 2 Re[e^(iγu)/(ρ ζ′(ρ))] = (2/|ρ ζ′(ρ)|) cos(γu − arg(ρ ζ′(ρ))).
 */
export function mertensWave(gamma: number, derivative: Complex = zetaPrimeAtZero(gamma), sigma = 0): Wave {
  const product = cmul({ re: 0.5, im: gamma }, derivative);
  return {
    amplitude: (2 * gaussianDamping(gamma, sigma)) / Math.hypot(product.re, product.im),
    phase: -Math.atan2(product.im, product.re),
  };
}

/**
 * The terms of the formula for M(x)/√x that do not come from zeros on the
 * line, at u = ln x: the residue −2 at s = 0 and the trivial zeros,
 *   (−2 + Σ_{n≥1} (−1)^(n−1) (2π/x)^(2n) / ((2n)! · n · ζ(2n + 1))) / √x.
 */
export function mertensSmallTerms(u: number): number {
  const x = Math.exp(u);
  const q = ((2 * Math.PI) / x) ** 2;
  let power = 1;
  let factorial = 1;
  let sum = -2;
  for (let n = 1; n <= 12; n++) {
    power *= q;
    factorial *= (2 * n - 1) * (2 * n);
    const term = power / (factorial * n * zetaReal(2 * n + 1));
    sum += n % 2 === 1 ? term : -term;
    if (term < 1e-17) break;
  }
  return sum / Math.sqrt(x);
}

/**
 * The explicit-formula approximation to M(x)/√x at u = ln x, valid if the
 * zeros are simple (not proved; the hypothesis itself is a theorem since 2026):
 *   2 Σ_γ Re[e^(iγu)/(ρ ζ′(ρ))] + mertensSmallTerms(u).
 */
export function mertensFormula(u: number, waves: WaveSet, count = waves.gammas.length): number {
  return waveSum(waves, u, count) + mertensSmallTerms(u);
}

/** The largest and smallest values of a wave sum met in a search, and where. */
export interface WaveSearch {
  samples: number;
  max: { value: number; at: number };
  min: { value: number; at: number };
}

export function makeWaveSearch(): WaveSearch {
  return { samples: 0, max: { value: -Infinity, at: 0 }, min: { value: Infinity, at: 0 } };
}

/**
 * Look for large values of a wave sum: try `samples` values of u drawn
 * uniformly from [from, to], and climb from any that comes close to the
 * record to the top of its local hill (the sum is smooth, so a golden-section
 * search over one period of the fastest wave finds it).
 */
export function searchWaveSum(
  search: WaveSearch,
  set: WaveSet,
  count: number,
  from: number,
  to: number,
  samples: number,
  uniform: () => number,
): void {
  const reach = Math.PI / Math.max(1, set.gammas[Math.max(0, count - 1)]);
  for (let i = 0; i < samples; i++) {
    const u = from + (to - from) * uniform();
    const value = waveSum(set, u, count);
    search.samples++;
    if (value > 0.9 * search.max.value || search.max.value === -Infinity) {
      const top = minimise((v) => -waveSum(set, v, count), u - reach, u + reach, 1e-9 * Math.max(1, u));
      if (-top.value > search.max.value) search.max = { value: -top.value, at: top.at };
    }
    if (value < 0.9 * search.min.value || search.min.value === Infinity) {
      const bottom = minimise((v) => waveSum(set, v, count), u - reach, u + reach, 1e-9 * Math.max(1, u));
      if (bottom.value < search.min.value) search.min = { value: bottom.value, at: bottom.at };
    }
  }
}

/** The lowest and highest value of a quantity within each column of a logarithmic axis. */
interface Columns {
  from: number;
  to: number;
  min: Float64Array;
  max: Float64Array;
}

/**
 * M(x)/√x for every x up to a limit, by a segmented sieve for the Möbius
 * function, run in slices. Keeps the extremes in each column of a logarithmic
 * axis, the records, and M at chosen checkpoints.
 */
export interface MertensScan {
  limit: number;
  /** The last integer accounted for. */
  n: number;
  /** M(n). */
  value: number;
  done: boolean;
  columns: Columns;
  /** The largest and smallest M(x)/√x for x ≥ MERTENS_RECORD_FROM, and where. */
  highest: { value: number; at: number };
  lowest: { value: number; at: number };
  basePrimes: number[];
}

/** Records are kept from here on: below it single terms dominate (M(1)/√1 = 1, M(5)/√5 = −0.89). */
export const MERTENS_RECORD_FROM = 1000;
const MERTENS_SEGMENT = 1 << 15;

export function makeMertensScan(limit: number, columnCount = 400, columnsFrom = 10): MertensScan {
  return {
    limit,
    n: 0,
    value: 0,
    done: false,
    columns: {
      from: columnsFrom,
      to: limit,
      min: new Float64Array(columnCount).fill(Infinity),
      max: new Float64Array(columnCount).fill(-Infinity),
    },
    highest: { value: -Infinity, at: 0 },
    lowest: { value: Infinity, at: 0 },
    basePrimes: primesUpTo(Math.floor(Math.sqrt(limit))),
  };
}

const segmentMu = new Int8Array(MERTENS_SEGMENT);
const segmentRest = new Float64Array(MERTENS_SEGMENT);

/** Sieve and sum further for about `budgetMs`. Returns true while there is more to do. */
export function advanceMertensScan(scan: MertensScan, budgetMs = Infinity): boolean {
  if (scan.done) return false;
  const start = now();
  const { columns, basePrimes, limit } = scan;
  const columnCount = columns.min.length;
  const scale = columnCount / Math.log(columns.to / columns.from);
  const logFrom = Math.log(columns.from);
  do {
    const lo = scan.n + 1;
    const hi = Math.min(limit, lo + MERTENS_SEGMENT - 1);
    const size = hi - lo + 1;
    for (let i = 0; i < size; i++) {
      segmentMu[i] = 1;
      segmentRest[i] = lo + i;
    }
    for (const p of basePrimes) {
      if (p * p > hi) break;
      for (let m = Math.ceil(lo / p) * p; m <= hi; m += p) {
        segmentMu[m - lo] = -segmentMu[m - lo];
        segmentRest[m - lo] /= p;
      }
      const square = p * p;
      for (let m = Math.ceil(lo / square) * square; m <= hi; m += square) segmentMu[m - lo] = 0;
    }
    let value = scan.value;
    for (let i = 0; i < size; i++) {
      const n = lo + i;
      // What is left after dividing out the small primes is 1 or one large prime.
      value += segmentRest[i] > 1.5 ? -segmentMu[i] : segmentMu[i];
      if (n >= columns.from) {
        const ratio = value / Math.sqrt(n);
        const c = Math.min(columnCount - 1, Math.floor((Math.log(n) - logFrom) * scale));
        if (ratio < columns.min[c]) columns.min[c] = ratio;
        if (ratio > columns.max[c]) columns.max[c] = ratio;
        if (n >= MERTENS_RECORD_FROM) {
          if (ratio > scan.highest.value) scan.highest = { value: ratio, at: n };
          if (ratio < scan.lowest.value) scan.lowest = { value: ratio, at: n };
        }
      }
    }
    scan.value = value;
    scan.n = hi;
    if (hi === limit) {
      scan.done = true;
      return false;
    }
  } while (now() - start < budgetMs);
  return true;
}

// ---------------------------------------------------------------------------
// Three patterns checked here, as far as a browser can
// ---------------------------------------------------------------------------

/** The first n ≥ 0 at which Gram's law fails: ζ(½ + i gₙ) is not positive. */
export function firstGramFailure(limit = 400): number {
  for (let n = 0; n <= limit; n++) if (!gramRecord(n).good) return n;
  return -1;
}

/**
 * The prime race modulo 4: the first x at which the primes of the form
 * 4k + 1 outnumber those of the form 4k + 3, or −1 if none up to the limit.
 */
export function firstRaceLeadChange(limit: number): number {
  let lead = 0;
  for (const p of primesUpTo(limit)) {
    if (p % 4 === 1) lead++;
    else if (p % 4 === 3) lead--;
    if (lead > 0) return p;
  }
  return -1;
}

/**
 * Liouville's sum L(x) = Σ_{n ≤ x} (−1)^Ω(n), where Ω counts prime factors
 * with multiplicity, for x up to the limit. Pólya's conjecture was L(x) ≤ 0
 * for x ≥ 2. Returns the largest value for 2 ≤ x ≤ limit and where.
 */
export function liouvilleMaximum(limit: number): { value: number; at: number; final: number } {
  const lambda = new Int8Array(limit + 1).fill(1);
  const least = new Int32Array(limit + 1);
  const primes: number[] = [];
  for (let n = 2; n <= limit; n++) {
    if (least[n] === 0) {
      least[n] = n;
      primes.push(n);
    }
    lambda[n] = -lambda[n / least[n]];
    for (const p of primes) {
      if (p > least[n] || p * n > limit) break;
      least[p * n] = p;
    }
  }
  let sum = 1;
  let best = { value: -Infinity, at: 2 };
  for (let n = 2; n <= limit; n++) {
    sum += lambda[n];
    if (sum > best.value) best = { value: sum, at: n };
  }
  return { ...best, final: sum };
}

// ---------------------------------------------------------------------------
// The record: what is proved, what is computed, and where it comes from
// ---------------------------------------------------------------------------

/** How a statement is known. */
export type Standing = 'theorem' | 'conditional' | 'numerical' | 'conjecture' | 'heuristic';

export interface Milestone {
  year: number;
  who: string;
  what: string;
  standing: Standing;
  source: string;
}

/** u = ln x of the region where the first crossing of π(x) and li(x) is believed to be (x ≈ 1.397 × 10³¹⁶). */
export const FIRST_CROSSING_U = 727.951336;
/** The neighbourhood Bays and Hudson reported in 2000: x ≈ 1.39822 × 10³¹⁶. */
export const BAYS_HUDSON_U = Math.log(1.39822) + 316 * Math.LN10;
/** No crossing below this (Büthe): x = 10¹⁹. */
export const NO_CROSSING_BELOW_U = 19 * Math.LN10;
/** The logarithmic density of π(x) > li(x) computed by Rubinstein and Sarnak. */
export const RUBINSTEIN_SARNAK_DENSITY = 2.6e-7;

const SKEWES_POINTER = 'https://en.wikipedia.org/wiki/Skewes%27s_number';

export const RACE_MILESTONES: Milestone[] = [
  {
    year: 1914,
    who: 'J. E. Littlewood',
    what: 'π(x) − li(x) changes sign infinitely often. The proof gives no value of x.',
    standing: 'theorem',
    source: SKEWES_POINTER,
  },
  {
    year: 1933,
    who: 'Stanley Skewes',
    what: 'From the Riemann hypothesis, an assumption then and a theorem since November 2026: a crossing below e^(e^(e^79)), which is less than 10^(10^(10^34)).',
    standing: 'theorem',
    source: SKEWES_POINTER,
  },
  {
    year: 1955,
    who: 'Stanley Skewes',
    what: 'Without the hypothesis, a crossing below e^(e^(e^(e^7.705))), which is less than 10^(10^(10^964)).',
    standing: 'theorem',
    source: SKEWES_POINTER,
  },
  {
    year: 1966,
    who: 'R. Sherman Lehman',
    what: 'A crossing between 1.53 × 10^1165 and 1.65 × 10^1165, by a new method: average the explicit formula against a Gaussian and bound what is left out.',
    standing: 'theorem',
    source: SKEWES_POINTER,
  },
  {
    year: 1987,
    who: 'Herman te Riele',
    what: 'A crossing below 7 × 10^370.',
    standing: 'theorem',
    source: SKEWES_POINTER,
  },
  {
    year: 2000,
    who: 'Carter Bays and Richard Hudson',
    what: 'A crossing near 1.39822 × 10^316, using the first million zeros.',
    standing: 'theorem',
    source: 'https://www.ams.org/mcom/2000-69-231/S0025-5718-99-01104-7/',
  },
  {
    year: 2010,
    who: 'Kuok Fai Chao and Roger Plymen',
    what: 'A sharper interval, between e^727.951858 and e^727.952178, using ten million zeros.',
    standing: 'theorem',
    source: 'https://arxiv.org/abs/math/0509312',
  },
  {
    year: 2010,
    who: 'Yannick Saouter and Patrick Demichel',
    what: 'A crossing between e^727.95132478 and e^727.95134682, about 1.397 × 10^316, using 22 million zeros.',
    standing: 'theorem',
    source: 'https://www.ams.org/journals/mcom/2010-79-272/S0025-5718-10-02351-3',
  },
  {
    year: 2011,
    who: 'Douglas Stoll and Patrick Demichel',
    what: 'Evidence from up to 2 × 10^11 zeros that the first crossing is near 1.397162914 × 10^316. Evidence, not a proof that there is none earlier.',
    standing: 'numerical',
    source: 'https://www.ams.org/journals/mcom/2011-80-276/S0025-5718-2011-02477-4',
  },
  {
    year: 2015,
    who: 'Yannick Saouter, Timothy Trudgian and Patrick Demichel',
    what: 'A slightly smaller upper bound in the same region, still close to e^727.9513.',
    standing: 'theorem',
    source: 'https://www.ams.org/journals/mcom/2015-84-295/S0025-5718-2015-02930-5',
  },
  {
    year: 2018,
    who: 'Jan Büthe',
    what: 'li(x) − π(x) is positive for every x from 2 to 10^19 (preprint 2015, printed 2018).',
    standing: 'theorem',
    source: 'https://www.ams.org/journals/mcom/2018-87-312/S0025-5718-2017-03264-6',
  },
];

/** Bounds on the first counterexample to Mertens's conjecture, as ln x. */
export const MERTENS_COUNTEREXAMPLE_BELOW_U = 1.96e19;
export const MERTENS_HOLDS_BELOW = 1e16;
/** What Odlyzko and te Riele proved in 1985 about limsup and liminf of M(x)/√x. */
export const ODLYZKO_TE_RIELE = { limsup: 1.06, liminf: -1.009 };
/** The best published values (Hurst, 2018). */
export const HURST = { limsup: 1.826054, liminf: -1.837625 };

const MERTENS_POINTER = 'https://en.wikipedia.org/wiki/Mertens_conjecture';
const TE_RIELE_SURVEY = 'https://ir.cwi.nl/pub/24400';

export const MERTENS_MILESTONES: Milestone[] = [
  {
    year: 1885,
    who: 'Thomas Stieltjes',
    what: 'Announced a proof that M(x)/√x stays bounded, which would have given the Riemann hypothesis. No proof was ever published.',
    standing: 'conjecture',
    source: TE_RIELE_SURVEY,
  },
  {
    year: 1897,
    who: 'Franz Mertens',
    what: 'Tabulated M(x) up to 10,000 and concluded that |M(x)| < √x is very probable.',
    standing: 'conjecture',
    source: TE_RIELE_SURVEY,
  },
  {
    year: 1942,
    who: 'Albert Ingham',
    what: 'If the heights of the zeros are linearly independent over the rationals, M(x)/√x is unbounded: the first serious doubt.',
    standing: 'conditional',
    source: TE_RIELE_SURVEY,
  },
  {
    year: 1985,
    who: 'Andrew Odlyzko and Herman te Riele',
    what: 'Disproof: limsup M(x)/√x > 1.06 and liminf < −1.009, from 2,000 zeros computed to 100 decimals and lattice basis reduction. No x is exhibited.',
    standing: 'theorem',
    source: 'https://doi.org/10.1515/crll.1985.357.138',
  },
  {
    year: 1987,
    who: 'János Pintz',
    what: 'A counterexample exists below exp(3.21 × 10^64).',
    standing: 'theorem',
    source: MERTENS_POINTER,
  },
  {
    year: 2006,
    who: 'Tadej Kotnik and Herman te Riele',
    what: 'A counterexample exists below exp(1.59 × 10^40).',
    standing: 'theorem',
    source: MERTENS_POINTER,
  },
  {
    year: 2015,
    who: 'Darcy Best and Timothy Trudgian',
    what: 'limsup M(x)/√x > 1.6383 and liminf < −1.6383.',
    standing: 'theorem',
    source: 'https://arxiv.org/abs/1610.08551',
  },
  {
    year: 2018,
    who: 'Greg Hurst',
    what: 'M(x) computed for every x up to 10^16 with no counterexample; limsup > 1.826054 and liminf < −1.837625.',
    standing: 'theorem',
    source: 'https://arxiv.org/abs/1610.08551',
  },
  {
    year: 2023,
    who: 'John Rozmarynowycz and Seungki Kim',
    what: 'A counterexample exists below exp(1.017 × 10^29).',
    standing: 'theorem',
    source: 'https://arxiv.org/abs/2305.00345',
  },
  {
    year: 2024,
    who: 'Seungki Kim and Phong Nguyen',
    what: 'A counterexample exists below about exp(1.96 × 10^19): the smallest bound published as this page was written.',
    standing: 'theorem',
    source: 'https://arxiv.org/abs/2502.21021',
  },
];

/** A pattern that held for every case computed and then failed. */
export interface FailedPattern {
  id: 'gram' | 'rosser' | 'race-li' | 'mertens' | 'polya' | 'race-mod-4';
  name: string;
  /** What was observed or conjectured, by whom and when. */
  claim: string;
  proposed: string;
  /** The year the failure was found or proved. */
  year: number;
  /** Who found or proved it. */
  failedBy: string;
  /** The first failure, as it should be printed. */
  firstFailure: string;
  /** The first failure, or the best bound on it, as log₁₀ of the number concerned. */
  log10Failure: number;
  /** Whether the first failure is known exactly or only bounded. */
  exact: boolean;
  note: string;
  source: string;
}

export const FAILED_PATTERNS: FailedPattern[] = [
  {
    id: 'race-mod-4',
    name: 'Primes 4k + 3 stay ahead of primes 4k + 1',
    claim: 'Counting primes up to x, those leaving remainder 3 on division by 4 are at least as many as those leaving remainder 1.',
    proposed: 'Observed by Chebyshev, 1853',
    year: 1957,
    failedBy: 'John Leech',
    firstFailure: 'x = 26,861',
    log10Failure: Math.log10(26861),
    exact: true,
    note: 'The lead changes hands infinitely often, but 4k + 3 is ahead most of the time.',
    source: 'https://projecteuclid.org/euclid.em/1048515870',
  },
  {
    id: 'gram',
    name: 'Gram’s law',
    claim: 'Exactly one zero of Z lies between each Gram point and the next, so ζ is positive at every Gram point.',
    proposed: 'Observed by Gram for the first fifteen zeros, 1903',
    year: 1925,
    failedBy: 'John Hutchinson',
    firstFailure: 'Gram point n = 126',
    log10Failure: Math.log10(126),
    exact: true,
    note: 'The 127th zero and the Gram point before it are in the wrong order. The law is known to fail infinitely often.',
    source: 'https://en.wikipedia.org/wiki/Riemann_hypothesis#Gram_points',
  },
  {
    id: 'polya',
    name: 'Pólya’s conjecture',
    claim: 'Up to any x ≥ 2, the numbers with an odd number of prime factors are at least as many as those with an even number.',
    proposed: 'George Pólya, 1919',
    year: 1958,
    failedBy: 'Brian Haselgrove',
    firstFailure: 'x = 906,150,257',
    log10Failure: Math.log10(906150257),
    exact: true,
    note: 'Haselgrove’s disproof used zeros of zeta and exhibited no example. Sherman Lehman found one in 1960 and Minoru Tanaka the first, in 1980.',
    source: 'https://en.wikipedia.org/wiki/P%C3%B3lya_conjecture',
  },
  {
    id: 'rosser',
    name: 'Rosser’s rule',
    claim: 'Every block of Gram intervals between two good Gram points holds as many zeros as it has intervals.',
    proposed: 'Rosser, Yohe and Schoenfeld, 1968: no exception among the first 3.5 million zeros',
    year: 1979,
    failedBy: 'Richard Brent',
    firstFailure: 'Gram point n = 13,999,525',
    log10Failure: Math.log10(13999525),
    exact: true,
    note: 'Like Gram’s law it has infinitely many exceptions. It is still used, with a check, to organise computations.',
    source: 'https://arxiv.org/abs/math/0309433',
  },
  {
    id: 'mertens',
    name: 'Mertens’s conjecture',
    claim: '|M(x)| < √x for every x > 1, where M(x) adds up the Möbius function.',
    proposed: 'Franz Mertens, 1897, from a table up to 10,000',
    year: 1985,
    failedBy: 'Andrew Odlyzko and Herman te Riele',
    firstFailure: 'unknown: above 10^16, below exp(1.96 × 10^19)',
    log10Failure: MERTENS_COUNTEREXAMPLE_BELOW_U / Math.LN10,
    exact: false,
    note: 'No counterexample has ever been exhibited. The upper bound is a number with about 8.5 × 10^18 digits.',
    source: 'https://arxiv.org/abs/2502.21021',
  },
  {
    id: 'race-li',
    name: 'li(x) stays ahead of π(x)',
    claim: 'li(x) > π(x) for every x ≥ 2.',
    proposed: 'True in every table; believed by Gauss and by Riemann',
    year: 1914,
    failedBy: 'J. E. Littlewood',
    firstFailure: 'believed near 1.397 × 10^316; proved to lie above 10^19',
    log10Failure: FIRST_CROSSING_U / Math.LN10,
    exact: false,
    note: 'A crossing in that region is proved; that it is the first is supported by computation only.',
    source: 'https://www.ams.org/journals/mcom/2010-79-272/S0025-5718-10-02351-3',
  },
];
