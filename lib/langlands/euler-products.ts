/**
 * Dirichlet series, Euler products and the experiments built on them.
 *
 * Three L-functions are treated side by side:
 *   ζ(s)     = Σ n^(−s)          = ∏ (1 − p^(−s))^(−1)
 *   L(s, χ)  = Σ χ(n) n^(−s)     = ∏ (1 − χ(p) p^(−s))^(−1),   χ the character mod 4
 *   L(E, s)  = Σ a(n) n^(−s)     = ∏ (1 − a_p p^(−s) + p^(1−2s))^(−1)   (good p)
 * together with exact targets for the sums and products to converge on, the
 * formal expansion of a finite Euler product, the Birch and Swinnerton-Dyer
 * product ∏ N_p / p, and rational points in exact arithmetic.
 *
 * Elliptic curve L-functions are normalised classically, as in lfunction.ts:
 * centre s = 1, critical line Re s = 1, absolute convergence for Re s > 3/2.
 */

import { invmod, mod, primesUpTo, quadraticCharacterTable } from './arith';
import { countPoints, discriminant, getCurve, lSeriesCoefficients, type Curve, type Point } from './elliptic';
import { lDataFor, lValue, logGamma, type LData } from './lfunction';

// ---------------------------------------------------------------------------
// Exact targets: ζ(s) and L(s, χ₄) by Euler–Maclaurin summation
// ---------------------------------------------------------------------------

/** B_2j / (2j)! for j = 1 … 5. */
const BERNOULLI_TERMS = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160];

/**
 * Σ_{k ≥ 0} (x + k)^(−s) minus its integral x^(1−s)/(s − 1): the half term
 * and the Bernoulli corrections of the Euler–Maclaurin formula.
 */
function tailCorrection(s: number, x: number): number {
  let sum = 0.5 * x ** -s;
  let rising = s; // s(s+1)…(s+2j−2)
  for (let j = 1; j <= BERNOULLI_TERMS.length; j++) {
    sum += BERNOULLI_TERMS[j - 1] * rising * x ** (-s - 2 * j + 1);
    rising *= (s + 2 * j - 1) * (s + 2 * j);
  }
  return sum;
}

const HEAD = 16;

/** The Riemann zeta function for real s > 1 (about 14 digits). */
export function zeta(s: number): number {
  let sum = 0;
  for (let n = 1; n < HEAD; n++) sum += n ** -s;
  return sum + HEAD ** (1 - s) / (s - 1) + tailCorrection(s, HEAD);
}

/** The character modulo 4: χ(n) = 0, 1, 0, −1 for n ≡ 0, 1, 2, 3. */
export function chi4(n: number): number {
  const r = mod(n, 4);
  return r === 1 ? 1 : r === 3 ? -1 : 0;
}

/**
 * L(s, χ₄) = 1 − 3^(−s) + 5^(−s) − … for real s > 0, as a difference of two
 * Hurwitz zeta functions. L(1, χ₄) = π/4 and L(2, χ₄) is Catalan's constant.
 */
export function dirichletBeta(s: number): number {
  let sum = 0;
  for (let k = 0; k < HEAD; k++) sum += (k + 0.25) ** -s - (k + 0.75) ** -s;
  const la = Math.log(HEAD + 0.25);
  const lb = Math.log(HEAD + 0.75);
  const e = 1 - s;
  // (x_a^(1−s) − x_b^(1−s)) / (s − 1), which tends to ln(x_b / x_a) as s → 1.
  const integral = Math.abs(e) < 1e-12 ? lb - la : (Math.expm1(e * la) - Math.expm1(e * lb)) / -e;
  sum += integral + tailCorrection(s, HEAD + 0.25) - tailCorrection(s, HEAD + 0.75);
  return sum * 4 ** -s;
}

/** Catalan's constant, L(2, χ₄). */
export const CATALAN = 0.915965594177219;

// ---------------------------------------------------------------------------
// A Dirichlet series with an Euler product
// ---------------------------------------------------------------------------

export type SeriesKind = 'zeta' | 'chi4' | 'curve';

export interface EulerSeries {
  kind: SeriesKind;
  /** Cremona label when kind is 'curve'. */
  curveLabel?: string;
  /** The series converges absolutely for s greater than this. */
  edge: number;
  /** Degree of the local factor as a polynomial in p^(−s). */
  degree: 1 | 2;
  /** Dirichlet coefficients a(0 … maxN); a(0) is unused. */
  coefficients: Float64Array;
  /** Primes of bad reduction (empty for ζ; the modulus 2 for χ). */
  badPrimes: number[];
}

/** The series for ζ, for χ₄, or for a catalogue curve, with coefficients up to maxN. */
export function eulerSeries(kind: SeriesKind, maxN: number, curveLabel = '11a'): EulerSeries {
  if (kind === 'curve') {
    const entry = getCurve(curveLabel);
    const disc = discriminant(entry.curve);
    const bad: number[] = [];
    for (const p of primesUpTo(Math.min(maxN, Math.abs(disc)))) if (mod(disc, p) === 0) bad.push(p);
    return {
      kind,
      curveLabel,
      edge: 1.5,
      degree: 2,
      coefficients: lSeriesCoefficients(entry.curve, maxN),
      badPrimes: bad,
    };
  }
  const coefficients = new Float64Array(maxN + 1);
  for (let n = 1; n <= maxN; n++) coefficients[n] = kind === 'zeta' ? 1 : chi4(n);
  return { kind, edge: 1, degree: 1, coefficients, badPrimes: kind === 'chi4' ? [2] : [] };
}

/** The value both the sum and the product converge to, computed independently of either. */
export function seriesTarget(series: EulerSeries, s: number): number {
  if (series.kind === 'zeta') return zeta(s);
  if (series.kind === 'chi4') return dirichletBeta(s);
  return lValue(lDataFor(series.curveLabel ?? '11a'), s);
}

export interface LocalFactor {
  p: number;
  /** 1 for ζ, χ(p) for the character, a_p for the curve. */
  coefficient: number;
  bad: boolean;
  /** The polynomial in p^(−s) evaluated: 1 − c·p^(−s) (+ p^(1−2s) at a good prime of a curve). */
  denominator: number;
  /** 1 / denominator: what the product is multiplied by. */
  value: number;
}

/** The Euler factor at the prime p, evaluated at real s. */
export function localFactor(series: EulerSeries, p: number, s: number): LocalFactor {
  const coefficient = series.coefficients[p];
  const bad = series.badPrimes.includes(p);
  let denominator = 1 - coefficient * p ** -s;
  if (series.degree === 2 && !bad) denominator += p ** (1 - 2 * s);
  return { p, coefficient, bad, denominator, value: 1 / denominator };
}

/**
 * The coefficient of p^(−ks) when the Euler factor at p is expanded as a
 * geometric series: c(p^k) = a_p·c(p^(k−1)) − ε·p·c(p^(k−2)), with ε = 1 only
 * at a good prime of a degree 2 series.
 */
export function primePowerCoefficient(series: EulerSeries, p: number, k: number): number {
  const c = series.coefficients[p];
  const eps = series.degree === 2 && !series.badPrimes.includes(p) ? 1 : 0;
  let prev = 0;
  let cur = 1;
  for (let i = 1; i <= k; i++) [prev, cur] = [cur, c * cur - eps * p * prev];
  return cur;
}

/** Running sums: entry X is Σ_{n ≤ X} a(n) n^(−s). */
export function partialSums(series: EulerSeries, s: number, upTo: number): Float64Array {
  const limit = Math.min(upTo, series.coefficients.length - 1);
  const out = new Float64Array(limit + 1);
  let sum = 0;
  for (let n = 1; n <= limit; n++) {
    const a = series.coefficients[n];
    if (a !== 0) sum += a * n ** -s;
    out[n] = sum;
  }
  return out;
}

/** Running products: entry X is the product of the Euler factors at the primes p ≤ X. */
export function partialProducts(series: EulerSeries, s: number, upTo: number): Float64Array {
  const limit = Math.min(upTo, series.coefficients.length - 1);
  const out = new Float64Array(limit + 1);
  const isPrime = new Uint8Array(limit + 1);
  for (const p of primesUpTo(limit)) isPrime[p] = 1;
  let product = 1;
  out[0] = 1;
  for (let n = 1; n <= limit; n++) {
    if (isPrime[n]) product *= localFactor(series, n, s).value;
    out[n] = product;
  }
  return out;
}

export interface ExpandedProduct {
  /** Coefficient of n^(−s) after multiplying out, for n = 0 … bound. */
  coefficient: Float64Array;
  /** How many times n was produced as a product of prime powers (0 or 1 by unique factorisation). */
  ways: Int32Array;
}

/**
 * Multiply out the Euler factors at the given primes as formal geometric
 * series, keeping the terms n^(−s) with n ≤ bound.
 */
export function expandEulerProduct(series: EulerSeries, primes: readonly number[], bound: number): ExpandedProduct {
  let coefficient = new Float64Array(bound + 1);
  let ways = new Int32Array(bound + 1);
  coefficient[1] = 1;
  ways[1] = 1;
  for (const p of primes) {
    const nextCoefficient = new Float64Array(bound + 1);
    const nextWays = new Int32Array(bound + 1);
    for (let n = 1; n <= bound; n++) {
      if (ways[n] === 0) continue;
      let power = 1;
      for (let k = 0; n * power <= bound; k++) {
        nextCoefficient[n * power] += coefficient[n] * primePowerCoefficient(series, p, k);
        nextWays[n * power] += ways[n];
        power *= p;
      }
    }
    coefficient = nextCoefficient;
    ways = nextWays;
  }
  return { coefficient, ways };
}

/**
 * The partial Dirichlet sum of a curve dressed with the gamma factor of the
 * completed L-function: N^(s/2) (2π)^(−s) Γ(s) Σ_{n ≤ M} a(n) n^(−s), for
 * real s > 0. It approaches Λ(s) as M grows only when s > 3/2.
 */
export function completedPartialSum(
  conductor: number,
  coefficients: ArrayLike<number>,
  s: number,
  terms: number,
): number {
  const limit = Math.min(terms, coefficients.length - 1);
  let sum = 0;
  for (let n = 1; n <= limit; n++) {
    const a = coefficients[n];
    if (a !== 0) sum += a * n ** -s;
  }
  return sum * Math.exp(s * Math.log(Math.sqrt(conductor) / (2 * Math.PI)) + logGamma(s));
}

/** Indices i where values[i] and values[i + 1] have opposite signs (or values[i] is zero). */
export function signChanges(values: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < values.length; i++) {
    if (values[i] === 0 || values[i] * values[i + 1] < 0) out.push(i);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Order of vanishing, measured
// ---------------------------------------------------------------------------

/** Least-squares line y = slope·x + intercept. */
export function fitLine(xs: ArrayLike<number>, ys: ArrayLike<number>): { slope: number; intercept: number } {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return { slope: NaN, intercept: NaN };
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
    sxx += xs[i] * xs[i];
    sxy += xs[i] * ys[i];
  }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { slope, intercept: (sy - slope * sx) / n };
}

/** Points (log₁₀ h, log₁₀ |L(E, 1 + h)|) for h spaced geometrically in [hMin, hMax]. */
export function vanishingProfile(data: LData, hMin: number, hMax: number, count: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const h = hMin * (hMax / hMin) ** (i / (count - 1));
    pts.push([Math.log10(h), Math.log10(Math.abs(lValue(data, 1 + h)))]);
  }
  return pts;
}

/** Slope of log |L(E, 1 + h)| against log h: a numerical order of vanishing at s = 1. */
export function vanishingSlope(data: LData, hMin = 0.004, hMax = 0.04, count = 8): number {
  const pts = vanishingProfile(data, hMin, hMax, count);
  return fitLine(pts.map((p) => p[0]), pts.map((p) => p[1])).slope;
}

// ---------------------------------------------------------------------------
// The Birch and Swinnerton-Dyer product ∏ N_p / p
// ---------------------------------------------------------------------------

/**
 * Point counts N_p of several curves modulo one prime, sharing the table of
 * squares. Counts the point at infinity, like countPoints.
 */
export function pointCountsAtPrime(curves: readonly Curve[], p: number): number[] {
  if (p === 2) return curves.map((E) => countPoints(E, 2));
  const chi = quadraticCharacterTable(p);
  return curves.map((E) => {
    const a1 = mod(E.a1, p);
    const a3 = mod(E.a3, p);
    const b2 = mod(a1 * a1 + 4 * E.a2, p);
    const b4 = mod(2 * E.a4 + a1 * a3, p);
    const b6 = mod(a3 * a3 + 4 * E.a6, p);
    let count = 1 + p;
    for (let x = 0; x < p; x++) {
      const rhs = ((((4 * x + b2) % p) * x + 2 * b4) % p * x + b6) % p;
      count += chi[rhs];
    }
    return count;
  });
}

export interface BsdRun {
  labels: string[];
  curves: Curve[];
  discriminants: number[];
  /** Every prime up to the limit. */
  primes: number[];
  /** Number of primes processed so far. */
  done: number;
  /** logProducts[c][i] = ln ∏ N_p / p over the good primes p ≤ primes[i], for curve c. */
  logProducts: Float64Array[];
}

/** Set up the product ∏_{p ≤ X} N_p / p for several catalogue curves at once. */
export function createBsdRun(labels: readonly string[], maxX: number): BsdRun {
  const curves = labels.map((l) => getCurve(l).curve);
  const primes = primesUpTo(maxX);
  return {
    labels: [...labels],
    curves,
    discriminants: curves.map(discriminant),
    primes,
    done: 0,
    logProducts: labels.map(() => new Float64Array(primes.length)),
  };
}

/**
 * Process primes until the time budget runs out, or until the primes up to
 * `upTo` are done. Returns false once every prime of the run is done.
 */
export function advanceBsdRun(run: BsdRun, budgetMs = Infinity, upTo = Infinity): boolean {
  const start = Date.now();
  while (run.done < run.primes.length && run.primes[run.done] <= upTo) {
    const i = run.done;
    const p = run.primes[i];
    const counts = pointCountsAtPrime(run.curves, p);
    for (let c = 0; c < run.curves.length; c++) {
      const prev = i > 0 ? run.logProducts[c][i - 1] : 0;
      const good = mod(run.discriminants[c], p) !== 0;
      run.logProducts[c][i] = good ? prev + Math.log(counts[c] / p) : prev;
    }
    run.done++;
    if ((i & 7) === 7 && Date.now() - start >= budgetMs) break;
  }
  return run.done < run.primes.length;
}

/**
 * Fit ln ∏ N_p/p ≈ r·ln ln X + c over the processed primes with xMin < X ≤ xMax.
 * Birch and Swinnerton-Dyer's observation is that r is the rank.
 */
export function bsdGrowthExponent(
  run: BsdRun,
  curveIndex: number,
  xMin: number,
  xMax: number,
): { slope: number; intercept: number; count: number } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < run.done; i++) {
    const p = run.primes[i];
    if (p <= xMin) continue;
    if (p > xMax) break;
    xs.push(Math.log(Math.log(p)));
    ys.push(run.logProducts[curveIndex][i]);
  }
  return { ...fitLine(xs, ys), count: xs.length };
}

// ---------------------------------------------------------------------------
// Rational points, exactly
// ---------------------------------------------------------------------------

const ZERO = BigInt(0);
const ONE = BigInt(1);

/** A fraction in lowest terms with a positive denominator. */
export interface Fraction {
  num: bigint;
  den: bigint;
}

function bigGcd(a: bigint, b: bigint): bigint {
  if (a < ZERO) a = -a;
  if (b < ZERO) b = -b;
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}

export function fraction(num: bigint | number, den: bigint | number = 1): Fraction {
  let n = BigInt(num);
  let d = BigInt(den);
  if (d === ZERO) throw new Error('Zero denominator');
  if (d < ZERO) {
    n = -n;
    d = -d;
  }
  const g = bigGcd(n, d);
  return g > ONE ? { num: n / g, den: d / g } : { num: n, den: d };
}

const fAdd = (a: Fraction, b: Fraction) => fraction(a.num * b.den + b.num * a.den, a.den * b.den);
const fSub = (a: Fraction, b: Fraction) => fraction(a.num * b.den - b.num * a.den, a.den * b.den);
const fMul = (a: Fraction, b: Fraction) => fraction(a.num * b.num, a.den * b.den);
const fDiv = (a: Fraction, b: Fraction) => fraction(a.num * b.den, a.den * b.num);
const fInt = (n: number) => fraction(n);
const fIsZero = (a: Fraction) => a.num === ZERO;
const fEq = (a: Fraction, b: Fraction) => a.num === b.num && a.den === b.den;

/** A point with rational coordinates, or null for the point at infinity. */
export type RationalPoint = { x: Fraction; y: Fraction } | null;

export function rationalPoint(x: number, y: number): RationalPoint {
  return { x: fInt(x), y: fInt(y) };
}

/** Does P satisfy y² + a₁xy + a₃y = x³ + a₂x² + a₄x + a₆ exactly? */
export function onCurveRational(E: Curve, P: RationalPoint): boolean {
  if (P === null) return true;
  const { x, y } = P;
  const lhs = fAdd(fMul(y, y), fAdd(fMul(fInt(E.a1), fMul(x, y)), fMul(fInt(E.a3), y)));
  const rhs = fAdd(fMul(fAdd(fMul(fAdd(x, fInt(E.a2)), x), fInt(E.a4)), x), fInt(E.a6));
  return fEq(lhs, rhs);
}

/** P + Q by the chord and tangent rule, in exact rational arithmetic. */
export function addRational(E: Curve, P: RationalPoint, Q: RationalPoint): RationalPoint {
  if (P === null) return Q;
  if (Q === null) return P;
  const a1 = fInt(E.a1);
  const a2 = fInt(E.a2);
  const a3 = fInt(E.a3);
  const a4 = fInt(E.a4);
  const a6 = fInt(E.a6);
  let lambda: Fraction;
  let nu: Fraction;
  if (fEq(P.x, Q.x)) {
    // Q = −P when y_P + y_Q + a₁x + a₃ = 0.
    if (fIsZero(fAdd(fAdd(P.y, Q.y), fAdd(fMul(a1, Q.x), a3)))) return null;
    const den = fAdd(fAdd(fMul(fInt(2), P.y), fMul(a1, P.x)), a3);
    const x2 = fMul(P.x, P.x);
    lambda = fDiv(fSub(fAdd(fAdd(fMul(fInt(3), x2), fMul(fMul(fInt(2), a2), P.x)), a4), fMul(a1, P.y)), den);
    nu = fDiv(fSub(fAdd(fAdd(fMul(fInt(-1), fMul(x2, P.x)), fMul(a4, P.x)), fMul(fInt(2), a6)), fMul(a3, P.y)), den);
  } else {
    const den = fSub(Q.x, P.x);
    lambda = fDiv(fSub(Q.y, P.y), den);
    nu = fDiv(fSub(fMul(P.y, Q.x), fMul(Q.y, P.x)), den);
  }
  const x3 = fSub(fSub(fSub(fAdd(fMul(lambda, lambda), fMul(a1, lambda)), a2), P.x), Q.x);
  const y3 = fSub(fSub(fMul(fInt(-1), fMul(fAdd(lambda, a1), x3)), nu), a3);
  return { x: x3, y: y3 };
}

/** P, 2P, 3P, …, count·P (entry k − 1 is kP). */
export function rationalMultiples(E: Curve, P: RationalPoint, count: number): RationalPoint[] {
  const out: RationalPoint[] = [];
  let Q: RationalPoint = P;
  for (let k = 1; k <= count; k++) {
    out.push(Q);
    Q = addRational(E, Q, P);
  }
  return out;
}

/**
 * Reduce a rational point modulo a prime of good reduction. A point whose
 * denominators are divisible by p reduces to the point at infinity.
 */
export function reduceRationalPoint(P: RationalPoint, p: number): Point {
  if (P === null) return null;
  const big = BigInt(p);
  const residue = (n: bigint) => Number(((n % big) + big) % big);
  const dx = invmod(residue(P.x.den), p);
  const dy = invmod(residue(P.y.den), p);
  if (dx === null || dy === null) return null;
  // Products of two residues stay below 2⁵³ for p < 2²⁶.
  return { x: mod(residue(P.x.num) * dx, p), y: mod(residue(P.y.num) * dy, p) };
}

/** Number of decimal digits of |n| (1 for zero). */
export function digitCount(n: bigint): number {
  return (n < ZERO ? -n : n).toString().length;
}

/** A fraction as text with a true minus sign; long numbers are shortened in the middle. */
export function formatFraction(f: Fraction, maxDigits = 18): string {
  const shorten = (n: bigint) => {
    const text = (n < ZERO ? -n : n).toString();
    if (text.length <= maxDigits) return text;
    const keep = Math.max(3, Math.floor((maxDigits - 1) / 2));
    return `${text.slice(0, keep)}…${text.slice(-keep)}`;
  };
  const sign = f.num < ZERO ? '−' : '';
  return f.den === ONE ? `${sign}${shorten(f.num)}` : `${sign}${shorten(f.num)}/${shorten(f.den)}`;
}

/** A fraction as a floating-point number, safe for numerators beyond 2⁵³. */
export function fractionToNumber(f: Fraction): number {
  const scale = BigInt(10) ** BigInt(15);
  const whole = (f.num * scale) / f.den;
  return Number(whole) / 1e15;
}
