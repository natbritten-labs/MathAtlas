/**
 * The reciprocity law for x³ − x − 1.
 *
 * The cubic has discriminant −23 and Galois group S₃, so no congruence
 * condition on p predicts how many roots it has modulo p. Two other objects
 * do. The first is the modular form
 *
 *   η(z)η(23z) = q ∏ (1 − qⁿ)(1 − q²³ⁿ) = Σ a(n) qⁿ,
 *
 * for which (number of roots mod p) = 1 + a(p) at every prime p ≠ 23. The
 * second is the classical explanation: the three reduced binary quadratic
 * forms of discriminant −23, whose theta series satisfy
 *
 *   η(z)η(23z) = ½ (θ₁ − θ₂).
 *
 * Everything the lesson's demos display is computed here.
 */

import { isPrime, legendre, mod, primesUpTo } from './arith';
import { countRootsMod, rootsMod } from './polymod';
import { etaQuotient, pentagonalTerms, type EtaFactor } from './qseries';

/** x³ − x − 1, constant term first. */
export const CUBIC: readonly number[] = [-1, -1, 0, 1];

/** η(z)η(23z). */
export const ETA_SPEC: readonly EtaFactor[] = [
  [1, 1],
  [23, 1],
];

/** The discriminant of the cubic, and of the quadratic forms. */
const DISCRIMINANT = -23;

/** The one prime dividing the discriminant. */
export const RAMIFIED_PRIME = 23;

// ---------------------------------------------------------------------------
// The automorphic side: coefficients of the product
// ---------------------------------------------------------------------------

/** Coefficients a(0) … a(maxExp) of q ∏ (1 − qⁿ)(1 − q²³ⁿ). */
export function cubicFormSeries(maxExp: number): Float64Array {
  return etaQuotient(ETA_SPEC, maxExp);
}

/**
 * The coefficient of q^m in Euler's product ∏ (1 − qⁿ): by the pentagonal
 * number theorem it is (−1)^k when m = k(3k − 1)/2 for an integer k of either
 * sign, and 0 otherwise. m is of that shape exactly when 24m + 1 is a square.
 */
export function eulerCoefficient(m: number): number {
  if (m < 0 || !Number.isInteger(m)) return 0;
  const s = Math.round(Math.sqrt(24 * m + 1));
  if (s * s !== 24 * m + 1) return 0;
  // s = |6k − 1|: s ≡ 5 (mod 6) for k > 0 and s ≡ 1 (mod 6) for k ≤ 0
  const k = s % 6 === 5 ? (s + 1) / 6 : (s - 1) / 6;
  return k % 2 === 0 ? 1 : -1;
}

/**
 * A single coefficient a(n) of q ∏ (1 − qⁿ)(1 − q²³ⁿ), without expanding the
 * whole series: multiply the two pentagonal series and read off one term.
 * Costs about √n steps, so it is instant even for n in the millions.
 */
export function cubicFormCoefficient(n: number): number {
  if (n < 1 || !Number.isInteger(n)) return 0;
  let acc = 0;
  for (const { exp, sign } of pentagonalTerms(23, n - 1)) {
    acc += sign * eulerCoefficient(n - 1 - exp);
  }
  return acc;
}

/** One term c·q^exp of a series. */
export interface SeriesTerm {
  exp: number;
  coeff: number;
}

/** The non-zero terms of a series, lowest power first. */
export function seriesTerms(series: ArrayLike<number>, maxExp = series.length - 1): SeriesTerm[] {
  const out: SeriesTerm[] = [];
  for (let exp = 0; exp <= maxExp && exp < series.length; exp++) {
    if (series[exp] !== 0) out.push({ exp, coeff: series[exp] });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Binary quadratic forms of discriminant −23
// ---------------------------------------------------------------------------

/** The form a·x² + b·xy + c·y². */
export interface QuadraticForm {
  id: 'Q1' | 'Q2' | 'Q3';
  /** Display name with a Unicode subscript. */
  name: string;
  a: number;
  b: number;
  c: number;
  /** Written out, e.g. "x² + xy + 6y²". */
  formula: string;
}

/** The three reduced forms of discriminant −23. Q₁ is the principal form. */
export const FORMS: readonly QuadraticForm[] = [
  { id: 'Q1', name: 'Q₁', a: 1, b: 1, c: 6, formula: 'x² + xy + 6y²' },
  { id: 'Q2', name: 'Q₂', a: 2, b: 1, c: 3, formula: '2x² + xy + 3y²' },
  { id: 'Q3', name: 'Q₃', a: 2, b: -1, c: 3, formula: '2x² − xy + 3y²' },
];

export const [Q1, Q2, Q3] = FORMS;

export function formDiscriminant(form: QuadraticForm): number {
  return form.b * form.b - 4 * form.a * form.c;
}

export function evalForm(form: QuadraticForm, x: number, y: number): number {
  return form.a * x * x + form.b * x * y + form.c * y * y;
}

/**
 * Is the form reduced (|b| ≤ a ≤ c, and b ≥ 0 when either is an equality)?
 * Each class of positive definite forms holds exactly one reduced form.
 */
export function isReduced(form: QuadraticForm): boolean {
  const { a, b, c } = form;
  if (!(Math.abs(b) <= a && a <= c)) return false;
  if ((Math.abs(b) === a || a === c) && b < 0) return false;
  return true;
}

/** Every reduced positive definite form (a, b, c) of the given negative discriminant. */
export function reducedForms(disc: number): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  if (disc >= 0) return out;
  // a reduced form has 3a² ≤ |D|
  for (let a = 1; 3 * a * a <= -disc; a++) {
    for (let b = -a; b <= a; b++) {
      const num = b * b - disc;
      if (num % (4 * a) !== 0) continue;
      const c = num / (4 * a);
      if (c < a) continue;
      if ((Math.abs(b) === a || a === c) && b < 0) continue;
      out.push([a, b, c]);
    }
  }
  return out;
}

/**
 * The largest |x| and |y| on the ellipse Q(x, y) = n. From
 * 4a·Q = (2ax + by)² − D·y² one gets y² ≤ 4a·n / |D|, and likewise for x.
 */
export function ellipseExtent(form: QuadraticForm, n: number): { x: number; y: number } {
  const d = -formDiscriminant(form);
  return { x: Math.sqrt((4 * form.c * n) / d), y: Math.sqrt((4 * form.a * n) / d) };
}

/** Every integer pair (x, y) with Q(x, y) = n, ordered by y then x. */
export function representations(form: QuadraticForm, n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  if (n < 0) return out;
  const { a, b } = form;
  const d = -formDiscriminant(form);
  const yMax = Math.floor(Math.sqrt((4 * a * n) / d) + 1e-9);
  for (let y = -yMax; y <= yMax; y++) {
    // (2ax + by)² = 4an − |D|y²
    const rhs = 4 * a * n - d * y * y;
    if (rhs < 0) continue;
    const s = Math.round(Math.sqrt(rhs));
    if (s * s !== rhs) continue;
    const found: number[] = [];
    for (const root of s === 0 ? [0] : [-s, s]) {
      const num = root - b * y;
      if (num % (2 * a) === 0) found.push(num / (2 * a));
    }
    found.sort((p, q) => p - q);
    for (const x of found) out.push([x, y]);
  }
  return out;
}

/**
 * The theta series of a form: r[n] = the number of integer pairs (x, y) with
 * Q(x, y) = n, for n = 0 … maxN. Found by visiting every lattice point inside
 * the ellipse Q ≤ maxN.
 */
export function thetaSeries(form: QuadraticForm, maxN: number): Int32Array {
  const r = new Int32Array(maxN + 1);
  const { a, b, c } = form;
  const d = -formDiscriminant(form);
  const yMax = Math.floor(Math.sqrt((4 * a * maxN) / d) + 1e-9);
  for (let y = -yMax; y <= yMax; y++) {
    // real roots of a·x² + (by)·x + (c·y² − maxN) = 0 bracket the allowed x
    const inner = b * b * y * y - 4 * a * (c * y * y - maxN);
    if (inner < 0) continue;
    const half = Math.sqrt(inner);
    const lo = Math.ceil((-b * y - half) / (2 * a) - 1e-9);
    const hi = Math.floor((-b * y + half) / (2 * a) + 1e-9);
    for (let x = lo; x <= hi; x++) {
      const v = a * x * x + b * x * y + c * y * y;
      if (v >= 0 && v <= maxN) r[v]++;
    }
  }
  return r;
}

/** One row of the check η(z)η(23z) = ½(θ₁ − θ₂). */
export interface ThetaRow {
  n: number;
  r1: number;
  r2: number;
  /** (r₁(n) − r₂(n)) / 2 */
  half: number;
  /** a(n), from the product */
  a: number;
  agree: boolean;
}

/** (θ₁ − θ₂)/2 as a series, for n = 0 … maxN. */
export function thetaDifference(maxN: number): Float64Array {
  const t1 = thetaSeries(Q1, maxN);
  const t2 = thetaSeries(Q2, maxN);
  const out = new Float64Array(maxN + 1);
  for (let n = 0; n <= maxN; n++) out[n] = (t1[n] - t2[n]) / 2;
  return out;
}

/** The theta identity, row by row, for n = 1 … maxN. */
export function thetaIdentityRows(maxN: number): ThetaRow[] {
  const t1 = thetaSeries(Q1, maxN);
  const t2 = thetaSeries(Q2, maxN);
  const form = cubicFormSeries(maxN);
  const rows: ThetaRow[] = [];
  for (let n = 1; n <= maxN; n++) {
    const half = (t1[n] - t2[n]) / 2;
    rows.push({ n, r1: t1[n], r2: t2[n], half, a: form[n], agree: half === form[n] });
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Classifying a prime
// ---------------------------------------------------------------------------

/**
 * The Kronecker symbol (−23 / p) for a prime p: 1 when −23 is a non-zero
 * square modulo p, −1 when it is not, 0 at p = 23. At p = 2, where every odd
 * number is a square, the symbol is 1 because −23 ≡ 1 (mod 8).
 */
export function discriminantSymbol(p: number): number {
  if (p === 2) return mod(DISCRIMINANT, 8) === 1 ? 1 : -1;
  return legendre(DISCRIMINANT, p);
}

/** Is p a non-zero square modulo 23? By quadratic reciprocity this equals (−23 / p) = 1. */
export function isSquareMod23(p: number): boolean {
  return legendre(p, RAMIFIED_PRIME) === 1;
}

/**
 * - `inert`: −23 is not a square mod p; no form represents p; one root.
 * - `principal`: Q₁ represents p; three roots.
 * - `nonprincipal`: Q₂ (and Q₃) represent p; no roots.
 * - `ramified`: p = 23.
 */
export type PrimeCase = 'inert' | 'principal' | 'nonprincipal' | 'ramified';

export interface PrimeClassification {
  p: number;
  /** (−23 / p) */
  symbol: number;
  /** p mod 23, and whether that residue is a non-zero square */
  residue: number;
  squareMod23: boolean;
  /** Integer solutions of Q₁(x, y) = p and of Q₂(x, y) = p */
  byQ1: Array<[number, number]>;
  byQ2: Array<[number, number]>;
  kind: PrimeCase;
  /** What the forms predict: the number of roots of the cubic mod p, and a(p). */
  predictedRoots: number;
  predictedA: number;
  /** Degrees of the irreducible factors of the cubic mod p that this predicts. */
  predictedDegrees: number[];
}

/**
 * Classify a prime using only the Legendre symbol and the quadratic forms —
 * no cubic and no modular form. Step 1: is −23 a square mod p? Step 2: if so,
 * which form represents p?
 */
export function classifyPrime(p: number): PrimeClassification {
  const symbol = discriminantSymbol(p);
  const byQ1 = representations(Q1, p);
  const byQ2 = representations(Q2, p);
  let kind: PrimeCase;
  if (p === RAMIFIED_PRIME) kind = 'ramified';
  else if (symbol === -1) kind = 'inert';
  else kind = byQ1.length > 0 ? 'principal' : 'nonprincipal';
  const predictedRoots = kind === 'principal' ? 3 : kind === 'inert' ? 1 : kind === 'ramified' ? 2 : 0;
  const predictedDegrees =
    kind === 'principal' ? [1, 1, 1] : kind === 'inert' ? [2, 1] : kind === 'ramified' ? [1, 1, 1] : [3];
  return {
    p,
    symbol,
    residue: mod(p, RAMIFIED_PRIME),
    squareMod23: isSquareMod23(p),
    byQ1,
    byQ2,
    kind,
    predictedRoots,
    predictedA: predictedRoots - 1,
    predictedDegrees,
  };
}

/** Primes up to `limit` at which the cubic splits completely (three distinct roots). */
export function completelySplitPrimes(limit: number): number[] {
  return primesUpTo(limit).filter((p) => p !== RAMIFIED_PRIME && classifyPrime(p).kind === 'principal');
}

// ---------------------------------------------------------------------------
// The comparison: roots on one side, coefficients on the other
// ---------------------------------------------------------------------------

/** Below this, roots are found by trying every residue; above, only counted. */
const BRUTE_FORCE_LIMIT = 200000;

export interface ComparisonRow {
  p: number;
  /** The distinct roots of x³ − x − 1 mod p (null when p is too large to list). */
  roots: number[] | null;
  /** N(p): the number of distinct roots. */
  rootCount: number;
  /** a(p): the coefficient of q^p in the product. */
  a: number;
  /** N(p) − 1 = a(p)? */
  agree: boolean;
  ramified: boolean;
}

/**
 * Both sides at one prime, computed independently. The arithmetic side tries
 * every residue (or, for very large p, takes the degree of gcd(x^p − x, f));
 * the automorphic side reads a coefficient, from `series` if it reaches q^p
 * and from the two pentagonal series otherwise.
 */
export function comparisonRow(p: number, series?: ArrayLike<number>): ComparisonRow {
  const roots = p <= BRUTE_FORCE_LIMIT ? rootsMod(CUBIC, p) : null;
  const rootCount = roots ? roots.length : countRootsMod(CUBIC, p);
  const a = series && p < series.length ? series[p] : cubicFormCoefficient(p);
  return { p, roots, rootCount, a, agree: rootCount - 1 === a, ramified: p === RAMIFIED_PRIME };
}

/** The comparison for a list of primes. */
export function comparisonTable(primes: readonly number[], series?: ArrayLike<number>): ComparisonRow[] {
  return primes.map((p) => comparisonRow(p, series));
}

export interface ComparisonTally {
  /** Primes compared, not counting 23. */
  checked: number;
  /** How many of those have N(p) − 1 = a(p). */
  agree: number;
  /** How many have three roots, one root, no roots. */
  threeRoots: number;
  oneRoot: number;
  noRoots: number;
}

/** Totals over a set of rows; the ramified prime 23 is left out of the claim. */
export function tallyComparison(rows: Iterable<ComparisonRow>): ComparisonTally {
  const t: ComparisonTally = { checked: 0, agree: 0, threeRoots: 0, oneRoot: 0, noRoots: 0 };
  for (const row of rows) {
    if (row.ramified) continue;
    t.checked++;
    if (row.agree) t.agree++;
    if (row.rootCount === 3) t.threeRoots++;
    else if (row.rootCount === 1) t.oneRoot++;
    else if (row.rootCount === 0) t.noRoots++;
  }
  return t;
}

/** For a root r of the cubic mod p: the integer r³ − r − 1 and its quotient by p. */
export function rootWitness(r: number, p: number): { value: number; multiple: number } {
  const value = r * r * r - r - 1;
  return { value, multiple: value / p };
}

/** The smallest prime ≥ n. */
export function nextPrimeAtLeast(n: number): number {
  let p = Math.max(2, Math.ceil(n));
  while (!isPrime(p)) p++;
  return p;
}

/** The largest prime ≤ n (2 if there is none). */
export function previousPrimeAtMost(n: number): number {
  let p = Math.floor(n);
  while (p > 2 && !isPrime(p)) p--;
  return Math.max(2, p);
}
