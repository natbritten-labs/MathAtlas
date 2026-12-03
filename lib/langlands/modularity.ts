/**
 * The modularity theorem, computed three ways.
 *
 *  1. The genus of the modular curve X₀(N), which is also the dimension of
 *     the space S₂(Γ₀(N)) of weight 2 cusp forms of level N.
 *  2. The Frey curve y² = x(x − A)(x + B) attached to A + B = C: its
 *     discriminant, its reduction at odd primes, and the odd part of its
 *     conductor.
 *  3. The Eichler–Shimura construction: the periods of a weight 2 newform
 *     with integer coefficients form a lattice Λ, and C/Λ is an elliptic
 *     curve whose invariants c₄ and c₆ are whole numbers.
 */

import { factorize, gcd, invmod, mod, primesUpTo, smallestPrimeFactors } from './arith';
import { type Curve, curve, traceOfFrobenius } from './elliptic';
import { type Complex, type Matrix, evaluateForm } from './modular';
import { type EtaFactor, etaQuotient } from './qseries';

// ---------------------------------------------------------------------------
// 1. The genus of X₀(N)
// ---------------------------------------------------------------------------

export interface GenusTerms {
  level: number;
  /** The index of Γ₀(N) in SL₂(Z): N ∏ (1 + 1/p). */
  mu: number;
  /** Number of elliptic points of order 2. */
  nu2: number;
  /** Number of elliptic points of order 3. */
  nu3: number;
  /** Number of cusps. */
  nuInf: number;
  /** g = 1 + μ/12 − ν₂/4 − ν₃/3 − ν∞/2. */
  genus: number;
}

function eulerPhi(n: number): number {
  let phi = n;
  for (const [p] of factorize(n)) phi = (phi / p) * (p - 1);
  return phi;
}

/** The terms of the genus formula for X₀(N). */
export function genusTerms(level: number): GenusTerms {
  if (!Number.isInteger(level) || level < 1) throw new Error('The level must be a positive whole number');
  const primes = level === 1 ? [] : factorize(level).map(([p]) => p);
  let mu = level;
  for (const p of primes) mu = (mu / p) * (p + 1);
  let nu2 = level % 4 === 0 ? 0 : 1;
  let nu3 = level % 9 === 0 ? 0 : 1;
  for (const p of primes) {
    // 1 + (−1/p) and 1 + (−3/p)
    nu2 *= p === 2 ? 1 : p % 4 === 1 ? 2 : 0;
    nu3 *= p === 3 ? 1 : p % 3 === 1 ? 2 : 0;
  }
  let nuInf = 0;
  for (let d = 1; d <= level; d++) {
    if (level % d === 0) nuInf += eulerPhi(gcd(d, level / d));
  }
  const genus = Math.round(1 + mu / 12 - nu2 / 4 - nu3 / 3 - nuInf / 2) || 0;
  return { level, mu, nu2, nu3, nuInf, genus };
}

/** The genus of X₀(N), equal to the dimension of S₂(Γ₀(N)). */
export function genusX0(level: number): number {
  return genusTerms(level).genus;
}

// ---------------------------------------------------------------------------
// 2. The Frey curve
// ---------------------------------------------------------------------------

type Factorisation = Array<[number, number]>;

interface FreyPrime {
  p: number;
  /** Exponent of p in the discriminant 16(ABC)². */
  exponent: number;
  /** a_p of the reduced curve: +1 or −1 at a node. */
  ap: number;
  /** True when the reduction is a node (multiplicative reduction). */
  multiplicative: boolean;
}

export interface FreyData {
  A: number;
  B: number;
  C: number;
  /** y² = x(x − A)(x + B) = x³ + (B − A)x² − ABx. */
  curve: Curve;
  factorsA: Factorisation;
  factorsB: Factorisation;
  factorsC: Factorisation;
  /** The discriminant 16(ABC)², exactly. */
  discriminant: bigint;
  /** Its factorisation, primes in increasing order. */
  discriminantFactors: Factorisation;
  /** One entry for each odd prime dividing ABC. */
  oddPrimes: FreyPrime[];
  /** The product of the distinct odd primes dividing ABC. */
  oddConductor: number;
  /** log of the odd part of the discriminant. */
  logOddDiscriminant: number;
  /** log |Δ| for the full discriminant 16(ABC)². */
  logDiscriminant: number;
  /**
   * log(odd part of Δ) / log(odd conductor): Szpiro's ratio with the prime 2
   * left out of both. Null when no odd prime divides ABC.
   */
  oddSzpiroRatio: number | null;
}

/** Whether (A, B) is an admissible pair: positive, coprime whole numbers. */
export function isFreyPair(A: number, B: number): boolean {
  return Number.isInteger(A) && Number.isInteger(B) && A >= 1 && B >= 1 && gcd(A, B) === 1;
}

function safeFactorize(n: number): Factorisation {
  return n === 1 ? [] : factorize(n);
}

/** Everything the demo shows about the Frey curve of A + B = C. */
export function freyData(A: number, B: number): FreyData {
  if (!isFreyPair(A, B)) throw new Error('A and B must be coprime positive whole numbers');
  const C = A + B;
  const E = curve(0, B - A, 0, -A * B, 0);
  const factorsA = safeFactorize(A);
  const factorsB = safeFactorize(B);
  const factorsC = safeFactorize(C);
  const exponents = new Map<number, number>([[2, 4]]);
  for (const [p, e] of [...factorsA, ...factorsB, ...factorsC]) {
    exponents.set(p, (exponents.get(p) ?? 0) + 2 * e);
  }
  const discriminantFactors = [...exponents.entries()].sort((x, y) => x[0] - y[0]);
  const abc = BigInt(A) * BigInt(B) * BigInt(C);
  const discriminant = BigInt(16) * abc * abc;
  const oddPrimes: FreyPrime[] = [];
  let oddConductor = 1;
  let logOdd = 0;
  for (const [p, exponent] of discriminantFactors) {
    if (p === 2) continue;
    const ap = traceOfFrobenius(E, p);
    oddPrimes.push({ p, exponent, ap, multiplicative: ap === 1 || ap === -1 });
    oddConductor *= p;
    logOdd += exponent * Math.log(p);
  }
  const logDiscriminant = Math.log(16) + 2 * (Math.log(A) + Math.log(B) + Math.log(C));
  return {
    A,
    B,
    C,
    curve: E,
    factorsA,
    factorsB,
    factorsC,
    discriminant,
    discriminantFactors,
    oddPrimes,
    oddConductor,
    logOddDiscriminant: logOdd,
    logDiscriminant,
    oddSzpiroRatio: oddConductor > 1 ? logOdd / Math.log(oddConductor) : null,
  };
}

/** The cubic x(x − A)(x + B) on the right of the Frey equation. */
export function freyCubic(A: number, B: number, x: number): number {
  return x * (x - A) * (x + B);
}

/**
 * For a hypothetical solution aⁿ + bⁿ = cⁿ the odd part of the discriminant
 * of the Frey curve is a perfect 2n-th power, so the ratio above is at least
 * 2n whatever a, b and c are.
 */
export function fermatRatioLowerBound(n: number): number {
  return 2 * n;
}

// ---------------------------------------------------------------------------
// 3. Periods of a weight 2 form, and the curve they define
// ---------------------------------------------------------------------------

/** The matrices of Γ₀(N) with lower-left entry c = k·N, one for each unit d modulo c. */
export function gamma0Sample(level: number, multiples: readonly number[] = [1, 2, 3]): Matrix[] {
  const out: Matrix[] = [];
  for (const k of multiples) {
    const c = k * level;
    for (let d = 1; d < c; d++) {
      if (gcd(d, c) !== 1) continue;
      const a = invmod(d, c);
      if (a === null) continue;
      out.push({ a, b: (a * d - 1) / c, c, d });
    }
  }
  return out;
}

/**
 * The Eichler integral F(z) = Σ a(n)/n · e^(2πinz), an antiderivative of
 * 2πi f(z), summed to `terms` terms. `coefficients[n]` is a(n).
 */
export function eichlerIntegral(coefficients: ArrayLike<number>, z: Complex, terms: number): Complex {
  const last = Math.min(terms, coefficients.length - 1);
  const decay = Math.exp(-2 * Math.PI * z.im);
  const angle = 2 * Math.PI * z.re;
  // e^(2πinz) by repeated multiplication, re-synchronised with cos/sin to stay exact.
  let re = 0;
  let im = 0;
  let amp = 1;
  for (let n = 1; n <= last; n++) {
    amp *= decay;
    const a = coefficients[n];
    if (a === 0) continue;
    if (amp < 1e-300) break;
    const w = (a / n) * amp;
    re += w * Math.cos(n * angle);
    im += w * Math.sin(n * angle);
  }
  return { re, im };
}

/** γτ for γ in SL₂(Z). */
export function act(m: Matrix, z: Complex): Complex {
  const ur = m.c * z.re + m.d;
  const ui = m.c * z.im;
  const nr = m.a * z.re + m.b;
  const ni = m.a * z.im;
  const den = ur * ur + ui * ui;
  return { re: (nr * ur + ni * ui) / den, im: (ni * ur - nr * ui) / den };
}

/** The base point τ = (−d + i)/c for which τ and γτ have the same height 1/c. */
export function balancedBasePoint(m: Matrix): Complex {
  return { re: -m.d / m.c, im: 1 / Math.abs(m.c) };
}

/** 2πi ∫ f(z) dz from τ to γτ, for any base point τ. */
export function periodFrom(coefficients: ArrayLike<number>, m: Matrix, tau: Complex, terms: number): Complex {
  const end = eichlerIntegral(coefficients, act(m, tau), terms);
  const start = eichlerIntegral(coefficients, tau, terms);
  return { re: end.re - start.re, im: end.im - start.im };
}

/** The period P(γ), computed from the balanced base point. Needs c ≠ 0. */
export function period(coefficients: ArrayLike<number>, m: Matrix, terms: number): Complex {
  return periodFrom(coefficients, m, balancedBasePoint(m), terms);
}

/**
 * Points along the hyperbolic geodesic from τ to γτ (a semicircle centred on
 * the real axis, or a vertical line), with the running integral F(z) − F(τ)
 * at each one.
 */
export function periodPath(
  coefficients: ArrayLike<number>,
  m: Matrix,
  terms: number,
  samples = 48,
): Array<{ z: Complex; integral: Complex }> {
  const tau = balancedBasePoint(m);
  const end = act(m, tau);
  const start = eichlerIntegral(coefficients, tau, terms);
  const out: Array<{ z: Complex; integral: Complex }> = [];
  const dx = end.re - tau.re;
  // centre of the circle through both points with centre on the real axis
  const centre = Math.abs(dx) < 1e-12 ? null : (end.re * end.re + end.im * end.im - tau.re * tau.re - tau.im * tau.im) / (2 * dx);
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    let z: Complex;
    if (centre === null) {
      z = { re: tau.re, im: tau.im + t * (end.im - tau.im) };
    } else {
      const r = Math.hypot(tau.re - centre, tau.im);
      const a0 = Math.atan2(tau.im, tau.re - centre);
      const a1 = Math.atan2(end.im, end.re - centre);
      const a = a0 + t * (a1 - a0);
      z = { re: centre + r * Math.cos(a), im: r * Math.sin(a) };
    }
    const F = eichlerIntegral(coefficients, z, terms);
    out.push({ z, integral: { re: F.re - start.re, im: F.im - start.im } });
  }
  return out;
}

interface Tracked {
  re: number;
  im: number;
  /** The vector as a whole-number combination of the input vectors. */
  combo: number[];
}

function subtractMultiple(w: Tracked, u: Tracked, k: number): Tracked {
  if (k === 0) return w;
  return { re: w.re - k * u.re, im: w.im - k * u.im, combo: w.combo.map((c, i) => c - k * u.combo[i]) };
}

function negate(w: Tracked): Tracked {
  return { re: -w.re, im: -w.im, combo: w.combo.map((c) => -c || 0) };
}

/** Coordinates (x, y) with w = x·u + y·v, for R-independent u and v. */
function coordinates(w: Complex, u: Complex, v: Complex): [number, number] {
  const det = u.re * v.im - u.im * v.re;
  return [(w.re * v.im - w.im * v.re) / det, (u.re * w.im - u.im * w.re) / det];
}

/** Lagrange–Gauss reduction of a basis of a plane lattice: shortest vector first. */
function gaussReduce(u: Tracked, v: Tracked): [Tracked, Tracked] {
  for (let i = 0; i < 200; i++) {
    if (u.re * u.re + u.im * u.im > v.re * v.re + v.im * v.im) [u, v] = [v, u];
    const k = Math.round((u.re * v.re + u.im * v.im) / (u.re * u.re + u.im * u.im));
    if (k === 0) break;
    v = subtractMultiple(v, u, k);
  }
  return [u, v];
}

export interface PeriodLattice {
  /** False when the vectors were not commensurable to the tolerance. */
  ok: boolean;
  /** A reduced basis with Im(ω₂/ω₁) > 0. */
  omega1: Complex;
  omega2: Complex;
  /** ω₁ and ω₂ as whole-number combinations of the input periods. */
  combo1: number[];
  combo2: number[];
  /** Whole-number coordinates (m, n) of each input: period = m·ω₁ + n·ω₂. */
  coordinates: Array<[number, number]>;
  /** The largest distance from an input period to m·ω₁ + n·ω₂. */
  maxResidual: number;
}

/**
 * Find a basis of the lattice generated by nearly commensurable complex
 * numbers. Vectors are fed in one at a time; each is reduced against the
 * basis so far, and if something is left over the basis is refined, which at
 * least halves the area of its parallelogram, so the process stops.
 */
export function reduceLattice(periods: readonly Complex[], tolerance = 1e-8): PeriodLattice {
  const count = periods.length;
  const scale = periods.reduce((m, w) => Math.max(m, Math.hypot(w.re, w.im)), 0);
  const tol = tolerance * Math.max(scale, 1e-300);
  const basis: Tracked[] = [];
  let ok = scale > 0;
  let budget = 40 * (count + 4);
  for (let index = 0; index < count && ok; index++) {
    const combo = new Array<number>(count).fill(0);
    combo[index] = 1;
    let w: Tracked = { re: periods[index].re, im: periods[index].im, combo };
    for (;;) {
      if (budget-- <= 0) {
        ok = false;
        break;
      }
      if (basis.length === 0) {
        if (Math.hypot(w.re, w.im) > tol) basis.push(w);
        break;
      }
      if (basis.length === 1) {
        const u = basis[0];
        const norm = Math.hypot(u.re, u.im);
        const cross = (u.re * w.im - u.im * w.re) / norm;
        if (Math.abs(cross) > tol) {
          basis.push(w);
          [basis[0], basis[1]] = gaussReduce(basis[0], basis[1]);
          break;
        }
        const ratio = (u.re * w.re + u.im * w.im) / (norm * norm);
        w = subtractMultiple(w, u, Math.round(ratio));
        if (Math.hypot(w.re, w.im) <= tol) break;
        basis[0] = w;
        w = u;
        continue;
      }
      const [u, v] = basis;
      const [x, y] = coordinates(w, u, v);
      w = subtractMultiple(subtractMultiple(w, u, Math.round(x)), v, Math.round(y));
      if (Math.hypot(w.re, w.im) <= tol) break;
      const fx = x - Math.round(x);
      const fy = y - Math.round(y);
      let leftover: Tracked;
      if (Math.abs(fy) >= Math.abs(fx)) {
        leftover = v;
        [basis[0], basis[1]] = gaussReduce(u, w);
      } else {
        leftover = u;
        [basis[0], basis[1]] = gaussReduce(w, v);
      }
      w = leftover;
    }
  }
  if (!ok || basis.length < 2) {
    return {
      ok: false,
      omega1: { re: 0, im: 0 },
      omega2: { re: 0, im: 0 },
      combo1: [],
      combo2: [],
      coordinates: [],
      maxResidual: Infinity,
    };
  }
  let [u, v] = gaussReduce(basis[0], basis[1]);
  if (u.re < -tol || (Math.abs(u.re) <= tol && u.im < 0)) u = negate(u);
  if (u.re * v.im - u.im * v.re < 0) v = negate(v);
  const coords: Array<[number, number]> = [];
  let maxResidual = 0;
  for (const w of periods) {
    const [x, y] = coordinates(w, u, v);
    const m = Math.round(x);
    const n = Math.round(y);
    coords.push([m || 0, n || 0]);
    maxResidual = Math.max(maxResidual, Math.hypot(w.re - m * u.re - n * v.re, w.im - m * u.im - n * v.im));
  }
  return {
    // A genuine lattice has a shortest vector comparable to the periods themselves.
    ok: maxResidual <= 10 * tol && Math.hypot(u.re, u.im) > 1e-4 * scale,
    omega1: { re: u.re, im: u.im },
    omega2: { re: v.re, im: v.im },
    combo1: u.combo,
    combo2: v.combo,
    coordinates: coords,
    maxResidual,
  };
}

function cmul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function cdiv(a: Complex, b: Complex): Complex {
  const den = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den };
}

function cpow(a: Complex, k: number): Complex {
  let out: Complex = { re: 1, im: 0 };
  for (let i = 0; i < k; i++) out = cmul(out, a);
  return out;
}

export interface LatticeInvariants {
  /** ω₂/ω₁, in the upper half-plane. */
  tau: Complex;
  /** c₄ = (2π/ω₁)⁴ E₄(τ); real for the lattices here, so `im` measures the error. */
  c4: Complex;
  /** c₆ = (2π/ω₁)⁶ E₆(τ). */
  c6: Complex;
}

/** The invariants c₄ and c₆ of the elliptic curve C/(Zω₁ + Zω₂). */
export function latticeInvariants(omega1: Complex, omega2: Complex): LatticeInvariants {
  let tau = cdiv(omega2, omega1);
  if (tau.im < 0) tau = { re: -tau.re, im: -tau.im };
  const s = cdiv({ re: 2 * Math.PI, im: 0 }, omega1);
  // evaluateForm moves τ into the fundamental domain before summing the series.
  const c4 = cmul(cpow(s, 4), evaluateForm('E4', tau));
  const c6 = cmul(cpow(s, 6), evaluateForm('E6', tau));
  return { tau, c4, c6 };
}

/** Σ combo[j] · periods[j]. */
export function combine(combo: readonly number[], periods: readonly Complex[]): Complex {
  let re = 0;
  let im = 0;
  for (let j = 0; j < combo.length; j++) {
    if (combo[j] === 0) continue;
    re += combo[j] * periods[j].re;
    im += combo[j] * periods[j].im;
  }
  return { re, im };
}

/** How many terms of the series the lattice is found with. */
export const FULL_TERMS = 900;

export interface PeriodData {
  level: number;
  /** a(0 … FULL_TERMS) of the form. */
  coefficients: Float64Array;
  matrices: Matrix[];
  /** P(γ) for each matrix, at full precision. */
  periods: Complex[];
  lattice: PeriodLattice;
}

/** Periods of the eta quotient of the given level over a sample of Γ₀(N), and their lattice. */
export function periodData(
  eta: readonly EtaFactor[],
  level: number,
  multiples: readonly number[] = [1, 2, 3],
  terms = FULL_TERMS,
): PeriodData {
  const coefficients = etaQuotient(eta, terms);
  const matrices = gamma0Sample(level, multiples);
  const periods = matrices.map((m) => period(coefficients, m, terms));
  return { level, coefficients, matrices, periods, lattice: reduceLattice(periods) };
}

export interface RecoveredInvariants {
  terms: number;
  omega1: Complex;
  omega2: Complex;
  tau: Complex;
  c4: Complex;
  c6: Complex;
}

/**
 * The basis and the invariants recomputed with the series cut off after
 * `terms` terms. The whole-number recipe for the basis (which periods to add
 * and subtract) is kept; only the periods themselves are recomputed.
 */
export function invariantsAtTerms(data: PeriodData, terms: number): RecoveredInvariants {
  const { combo1, combo2 } = data.lattice;
  const truncated = data.matrices.map((m, j) =>
    combo1[j] !== 0 || combo2[j] !== 0 ? period(data.coefficients, m, terms) : { re: 0, im: 0 },
  );
  const omega1 = combine(combo1, truncated);
  const omega2 = combine(combo2, truncated);
  return { terms, omega1, omega2, ...latticeInvariants(omega1, omega2) };
}

/** The curve y² = x³ − 27c₄x − 54c₆, which has invariants (6⁴c₄, 6⁶c₆) and so is the same curve away from 2 and 3. */
export function shortModel(c4: number, c6: number): Curve {
  return curve(0, 0, 0, -27 * c4, -54 * c6);
}

/** Whether p is a prime of good reduction for y² = x³ − 27c₄x − 54c₆. */
export function isGoodPrimeFor(c4: number, c6: number, p: number): boolean {
  if (p === 2 || p === 3) return false;
  const c4m = mod(c4, p);
  const c6m = mod(c6, p);
  return mod(((c4m * c4m) % p) * c4m - c6m * c6m, p) !== 0;
}

export interface TraceRow {
  p: number;
  /** p + 1 − (number of points of the recovered curve modulo p). */
  curve: number;
  /** The coefficient of q^p in the form. */
  form: number;
  agree: boolean;
}

/** a_p of the recovered curve against the form's coefficients at the first `count` good primes. */
export function compareTraces(c4: number, c6: number, coefficients: ArrayLike<number>, count: number): TraceRow[] {
  const E = shortModel(c4, c6);
  const rows: TraceRow[] = [];
  for (const p of primesUpTo(coefficients.length - 1)) {
    if (rows.length >= count) break;
    if (!isGoodPrimeFor(c4, c6, p)) continue;
    const ap = traceOfFrobenius(E, p);
    rows.push({ p, curve: ap, form: coefficients[p], agree: ap === coefficients[p] });
  }
  return rows;
}

// ---------------------------------------------------------------------------
// The two machines of the first demo
// ---------------------------------------------------------------------------

export interface ArithmeticSide {
  /** a(n) for n ≤ `done`; later entries are not yet computed. */
  values: Float64Array;
  /** Everything up to and including this n has been computed. */
  done: number;
  /** Compute a(n) for every n up to `limit` (at most maxN). */
  advanceTo(limit: number): void;
}

/**
 * The arithmetic side, filled in on demand: a(p) = p + 1 − #E(F_p) by
 * counting points, and a(n) for composite n from the a(p) by the rule of the
 * Euler product (as in lSeriesCoefficients, which this reproduces). Built to
 * be advanced a few numbers per animation frame.
 */
export function arithmeticSide(E: Curve, discriminant: number, maxN: number): ArithmeticSide {
  const spf = smallestPrimeFactors(maxN);
  const values = new Float64Array(maxN + 1);
  if (maxN >= 1) values[1] = 1;
  const side: ArithmeticSide = {
    values,
    done: Math.min(1, maxN),
    advanceTo(limit: number) {
      const stop = Math.min(maxN, Math.floor(limit));
      for (let n = side.done + 1; n <= stop; n++) {
        const p = spf[n];
        if (p === n) {
          values[n] = traceOfFrobenius(E, p);
        } else {
          let m = n;
          let k = 0;
          while (m % p === 0) {
            m /= p;
            k++;
          }
          if (m > 1) values[n] = values[m] * values[n / m] + 0;
          else if (mod(discriminant, p) === 0) values[n] = values[p] * values[n / p] + 0;
          else values[n] = values[p] * values[n / p] - p * (k >= 2 ? values[n / p / p] : 0) + 0;
        }
        side.done = n;
      }
    },
  };
  return side;
}

/**
 * The number of factors (1 − qⁿ) … of an eta quotient that must be multiplied
 * out before the coefficient of q^target can no longer change: once
 * n·(smallest d) + shift ≥ target.
 */
export function factorsUntilSettled(eta: readonly EtaFactor[], target: number): number {
  const smallest = Math.min(...eta.map(([d]) => d));
  const shift = eta.reduce((acc, [d, r]) => acc + d * r, 0) / 24;
  return Math.max(0, Math.ceil((target - shift) / smallest));
}

export interface RecoveredCurve {
  data: PeriodData;
  /** The invariants with the full series. */
  full: RecoveredInvariants;
  /** The nearest whole numbers to c₄ and c₆. */
  c4: number;
  c6: number;
  /** How far the computed c₄ and c₆ are from those whole numbers (the larger of the two). */
  integralityError: number;
}

/** The whole Eichler–Shimura computation for one eta quotient of the given level. */
export function recoverCurve(eta: readonly EtaFactor[], level: number): RecoveredCurve {
  const data = periodData(eta, level);
  const full = invariantsAtTerms(data, FULL_TERMS);
  const c4 = Math.round(full.c4.re) || 0;
  const c6 = Math.round(full.c6.re) || 0;
  const integralityError = Math.max(
    Math.hypot(full.c4.re - c4, full.c4.im),
    Math.hypot(full.c6.re - c6, full.c6.im),
  );
  return { data, full, c4, c6, integralityError };
}
