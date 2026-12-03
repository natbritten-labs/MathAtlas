/**
 * Local and global: the same rational object seen at every place at once.
 *
 * Three groups of functions, one for each demo of "Every Prime at Once":
 *  1. p-adic valuations and absolute values of rational numbers, the product
 *     formula, and sequences that converge in one completion of Q and not in
 *     another;
 *  2. Hilbert symbols (a, b)_v at every place v, local and global solubility
 *     of the conic ax² + by² = z², its rational points, and Selmer's cubic;
 *  3. Satake parameters: one conjugacy class of matrices per prime for the
 *     zeta function, two Dirichlet characters, elliptic curves, Ramanujan's Δ
 *     and a symmetric square, with the first prime at which two of them differ.
 *
 * Everything is exact integer arithmetic in doubles unless it says otherwise,
 * so numerators, denominators and moduli must stay well below 2⁵³.
 */

import { factorize, gcd, legendre, mod, primesUpTo } from './arith';
import { CURVES, getCurve, lSeriesCoefficients } from './elliptic';
import { tauTable } from './hecke';
import { etaQuotient } from './qseries';

// ---------------------------------------------------------------------------
// 1. Absolute values of rational numbers
// ---------------------------------------------------------------------------

/** A rational number in lowest terms with a positive denominator. */
export interface Rational {
  num: number;
  den: number;
}

/** A place of Q: a prime p, or 'inf' for the ordinary absolute value. */
export type Place = number | 'inf';

export function rational(num: number, den = 1): Rational {
  if (!Number.isInteger(num) || !Number.isInteger(den) || den === 0) {
    throw new Error(`Not a rational number: ${num}/${den}`);
  }
  const g = gcd(num, den) || 1;
  const sign = den < 0 ? -1 : 1;
  // "+ 0" turns −0 into 0.
  return { num: (sign * num) / g + 0, den: (sign * den) / g };
}

export function addRational(x: Rational, y: Rational): Rational {
  return rational(x.num * y.den + y.num * x.den, x.den * y.den);
}

export function subRational(x: Rational, y: Rational): Rational {
  return rational(x.num * y.den - y.num * x.den, x.den * y.den);
}

export function mulRational(x: Rational, y: Rational): Rational {
  return rational(x.num * y.num, x.den * y.den);
}

/** The exponent of the exact power of p dividing the non-zero integer n. */
function integerValuation(n: number, p: number): number {
  if (n === 0) throw new Error('The valuation of 0 is infinite');
  let m = Math.abs(n);
  let v = 0;
  while (m % p === 0) {
    m /= p;
    v++;
  }
  return v;
}

/** v_p(x): the power of p in x, negative when p divides the denominator. */
export function valuation(x: Rational, p: number): number {
  return integerValuation(x.num, p) - integerValuation(x.den, p);
}

/** The primes dividing the numerator or denominator of x ≠ 0, with their exponents v_p(x). */
export function primeExponents(x: Rational): Array<[number, number]> {
  if (x.num === 0) throw new Error('0 has no factorisation');
  const out = new Map<number, number>();
  for (const [p, e] of factorize(Math.abs(x.num))) out.set(p, e);
  for (const [p, e] of factorize(x.den)) out.set(p, -e);
  return [...out.entries()].sort((a, b) => a[0] - b[0]);
}

/** |x|_p as an exact rational: p^(−v_p(x)). */
export function padicAbs(x: Rational, p: number): Rational {
  const v = valuation(x, p);
  return v >= 0 ? rational(1, p ** v) : rational(p ** -v, 1);
}

/** The ordinary absolute value as an exact rational. */
export function realAbs(x: Rational): Rational {
  return rational(Math.abs(x.num), x.den);
}

/** log |x|_v. At a prime this is −v_p(x)·log p; at infinity log |num| − log den. */
export function logAbs(x: Rational, place: Place): number {
  if (place === 'inf') return Math.log(Math.abs(x.num)) - Math.log(x.den);
  return -valuation(x, place) * Math.log(place);
}

/**
 * The product formula, checked exactly: multiplying |x|_∞ by |x|_p for every
 * prime p gives 1. Returns the product as a rational, which is always 1/1.
 */
export function productOfAbsoluteValues(x: Rational): Rational {
  let product = realAbs(x);
  for (const [p] of primeExponents(x)) product = mulRational(product, padicAbs(x, p));
  return product;
}

/** Digits of a non-negative integer in the given base, least significant first. */
export function digitsInBase(n: number, base: number): number[] {
  if (n < 0 || !Number.isInteger(n)) throw new Error('digitsInBase needs a non-negative integer');
  const out: number[] = [];
  let m = n;
  do {
    out.push(m % base);
    m = Math.floor(m / base);
  } while (m > 0);
  return out;
}

/** A sequence of integers that runs away on the number line and converges p-adically. */
export interface PadicSequence {
  id: string;
  /** How the terms are described, in display notation. */
  formula: string;
  p: number;
  /** The p-adic limit. */
  limit: Rational;
  limitLabel: string;
  /** Largest n for which the arithmetic stays exact in doubles. */
  maxN: number;
  term: (n: number) => number;
}

export const PADIC_SEQUENCES: readonly PadicSequence[] = [
  {
    id: 'two',
    formula: '2ⁿ − 1',
    p: 2,
    limit: rational(-1),
    limitLabel: '−1',
    maxN: 40,
    term: (n) => 2 ** n - 1,
  },
  {
    id: 'five',
    formula: '1 + 5 + 5² + … + 5ⁿ⁻¹',
    p: 5,
    limit: rational(-1, 4),
    limitLabel: '−1/4',
    maxN: 20,
    term: (n) => (5 ** n - 1) / 4,
  },
];

export interface SequenceTerm {
  n: number;
  value: number;
  /** log |xₙ|_∞ (−∞ never occurs: the terms are positive). */
  logReal: number;
  /** v_p(xₙ − limit): the p-adic distance to the limit is p^(−this). */
  closeness: number;
  /** log |xₙ − limit|_p = −closeness · log p. */
  logPadic: number;
  /** Digits of xₙ in base p, least significant first. */
  digits: number[];
}

export function sequenceTerm(seq: PadicSequence, n: number): SequenceTerm {
  const value = seq.term(n);
  const closeness = valuation(subRational(rational(value), seq.limit), seq.p);
  return {
    n,
    value,
    logReal: Math.log(Math.abs(value)),
    closeness,
    logPadic: -closeness * Math.log(seq.p),
    digits: digitsInBase(value, seq.p),
  };
}

// ---------------------------------------------------------------------------
// 2. Hilbert symbols and conics
// ---------------------------------------------------------------------------

/** Write the non-zero integer n as p^exponent · unit with the unit prime to p. */
function splitUnit(n: number, p: number): { exponent: number; unit: number } {
  const exponent = integerValuation(n, p);
  return { exponent, unit: n / p ** exponent };
}

/**
 * The Hilbert symbol (a, b)_v for non-zero integers a and b: +1 when
 * ax² + by² = z² has a solution, not all zero, in the completion of Q at v
 * (R for 'inf', the p-adic numbers for a prime), and −1 when it has none.
 */
export function hilbertSymbol(a: number, b: number, place: Place): 1 | -1 {
  if (a === 0 || b === 0) throw new Error('Hilbert symbols need non-zero arguments');
  if (place === 'inf') return a < 0 && b < 0 ? -1 : 1;
  const p = place;
  const { exponent: alpha, unit: u } = splitUnit(a, p);
  const { exponent: beta, unit: v } = splitUnit(b, p);
  let exponent: number;
  if (p === 2) {
    const eps = (w: number) => (mod(w, 4) === 3 ? 1 : 0);
    const omega = (w: number) => (mod(w, 8) === 3 || mod(w, 8) === 5 ? 1 : 0);
    exponent = eps(u) * eps(v) + alpha * omega(v) + beta * omega(u);
  } else {
    exponent = (alpha * beta * (p - 1)) / 2;
    if (beta % 2 === 1 && legendre(u, p) === -1) exponent++;
    if (alpha % 2 === 1 && legendre(v, p) === -1) exponent++;
  }
  return exponent % 2 === 0 ? 1 : -1;
}

/** The places where (a, b)_v can be −1: infinity, 2, and the odd primes dividing ab. */
export function relevantPlaces(a: number, b: number): Place[] {
  const primes = new Set<number>([2]);
  for (const [p] of factorize(Math.abs(a))) primes.add(p);
  for (const [p] of factorize(Math.abs(b))) primes.add(p);
  return ['inf', ...[...primes].sort((x, y) => x - y)];
}

export interface PlaceSymbol {
  place: Place;
  symbol: 1 | -1;
}

/** (a, b)_v at every relevant place; at all other places the symbol is +1. */
export function hilbertSymbols(a: number, b: number): PlaceSymbol[] {
  return relevantPlaces(a, b).map((place) => ({ place, symbol: hilbertSymbol(a, b, place) }));
}

/** The number of places where ax² + by² = z² has no local solution. Always even. */
export function obstructionCount(a: number, b: number): number {
  return hilbertSymbols(a, b).filter((s) => s.symbol === -1).length;
}

/** Hasse–Minkowski for this conic: soluble over Q exactly when soluble at every place. */
export function everywhereLocallySoluble(a: number, b: number): boolean {
  return obstructionCount(a, b) === 0;
}

export type Triple = [x: number, y: number, z: number];

export function onConic(a: number, b: number, [x, y, z]: Triple): boolean {
  return a * x * x + b * y * y === z * z;
}

/**
 * Search for integers (x, y, z), not all zero, with ax² + by² = z², in order
 * of increasing max(|x|, |y|) up to `bound`. A solution with z ≠ 0 is
 * preferred, because it gives a point of the affine curve aX² + bY² = 1.
 * Returns it in lowest terms with x, y, z ≥ 0, or null if the box holds none.
 */
export function findConicSolution(a: number, b: number, bound = 60): Triple | null {
  let atInfinity: Triple | null = null;
  for (let m = 1; m <= bound; m++) {
    for (let k = 0; k <= 2 * m; k++) {
      // The shell max(x, y) = m, walked from (m, 0) round to (0, m).
      const x = k <= m ? m : 2 * m - k;
      const y = k <= m ? k : m;
      const t = a * x * x + b * y * y;
      if (t < 0) continue;
      const z = Math.round(Math.sqrt(t));
      if (z * z !== t) continue;
      const g = gcd(gcd(x, y), z);
      const found: Triple = [x / g, y / g, z / g];
      if (z !== 0) return found;
      if (!atInfinity) atInfinity = found;
    }
  }
  return atInfinity;
}

/**
 * The second point where the line through the solution `base` with slope
 * rise/run meets the conic ax² + by² = z² (in the chart X = x/z, Y = y/z).
 * Every rational point other than `base` arises this way for exactly one
 * slope. Returned in lowest terms with z ≥ 0.
 */
export function secondPoint(a: number, b: number, base: Triple, run: number, rise: number): Triple {
  const [x0, y0, z0] = base;
  const d = a * run * run + b * rise * rise;
  const l = -2 * (a * x0 * run + b * y0 * rise);
  let x = x0 * d + l * run;
  let y = y0 * d + l * rise;
  let z = z0 * d;
  const g = gcd(gcd(x, y), z) || 1;
  const sign = z < 0 ? -1 : 1;
  x = (sign * x) / g + 0;
  y = (sign * y) / g + 0;
  z = (sign * z) / g + 0;
  return [x, y, z];
}

/**
 * Rational points of ax² + by² = z² found by drawing the lines through `base`
 * with slope rise/run for every reduced pair with |run|, |rise| ≤ height.
 * Distinct points with z ≠ 0, the base point excluded.
 */
export function rationalPoints(a: number, b: number, base: Triple, height: number): Triple[] {
  const seen = new Set<string>([base.join(',')]);
  const out: Triple[] = [];
  for (let run = 0; run <= height; run++) {
    for (let rise = -height; rise <= height; rise++) {
      if (run === 0 && rise <= 0) continue;
      if (gcd(run, rise) !== 1) continue;
      // A line along which the form vanishes meets the conic only at infinity.
      if (a * run * run + b * rise * rise === 0) continue;
      const point = secondPoint(a, b, base, run, rise);
      if (point[2] === 0) continue;
      const key = point.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(point);
    }
  }
  return out;
}

/**
 * The number of solutions (x, y, z) modulo m = p^k of ax² + by² ≡ z² that are
 * primitive: not all three divisible by p. A p-adic solution exists exactly
 * when this is positive for every k.
 */
export function countPrimitiveSolutions(a: number, b: number, p: number, modulus: number): number {
  const m = modulus;
  const roots = new Int32Array(m);
  const unitRoots = new Int32Array(m);
  for (let z = 0; z < m; z++) {
    const t = (z * z) % m;
    roots[t]++;
    if (z % p !== 0) unitRoots[t]++;
  }
  const am = mod(a, m);
  const bm = mod(b, m);
  const bySquare = new Int32Array(m);
  for (let y = 0; y < m; y++) bySquare[y] = (bm * ((y * y) % m)) % m;
  let count = 0;
  for (let x = 0; x < m; x++) {
    const ax = (am * ((x * x) % m)) % m;
    const xUnit = x % p !== 0;
    for (let y = 0; y < m; y++) {
      const t = (ax + bySquare[y]) % m;
      count += xUnit || y % p !== 0 ? roots[t] : unitRoots[t];
    }
  }
  return count;
}

export interface LadderRung {
  /** The exponent k. */
  level: number;
  modulus: number;
  /** Primitive solutions modulo p^k. */
  count: number;
}

/**
 * Primitive solutions of ax² + by² ≡ z² modulo p, p², p³, … The ladder stops
 * at the first modulus with none (the obstruction), or after `maxRungs` rungs,
 * or when the next modulus would exceed `maxModulus`.
 */
export function solutionLadder(a: number, b: number, p: number, maxRungs = 12, maxModulus = 1100): LadderRung[] {
  const out: LadderRung[] = [];
  let modulus = p;
  for (let level = 1; level <= maxRungs && modulus <= maxModulus; level++) {
    const count = countPrimitiveSolutions(a, b, p, modulus);
    out.push({ level, modulus, count });
    if (count === 0) break;
    modulus *= p;
  }
  return out;
}

/** The smallest power of p modulo which ax² + by² = z² has no primitive solution, or null. */
export function obstructionModulus(a: number, b: number, p: number): number | null {
  const ladder = solutionLadder(a, b, p);
  const last = ladder[ladder.length - 1];
  return last && last.count === 0 ? last.modulus : null;
}

/**
 * For every (x, y) modulo m = p^k, what ax² + by² ≡ z² allows: 0 when the left
 * side is not a square modulo m; 1 when it is a square, but only in solutions
 * with x, y and z all divisible by p; 2 when (x, y) is part of a primitive
 * solution. Row-major, index x + m·y.
 */
export function residueGrid(a: number, b: number, p: number, modulus: number): Uint8Array {
  const m = modulus;
  // 0 = not a square, 1 = only squares of multiples of p, 2 = the square of a unit.
  const square = new Uint8Array(m);
  for (let z = 0; z < m; z++) {
    const t = (z * z) % m;
    square[t] = Math.max(square[t], z % p === 0 ? 1 : 2);
  }
  const am = mod(a, m);
  const bm = mod(b, m);
  const out = new Uint8Array(m * m);
  for (let y = 0; y < m; y++) {
    const by = (bm * ((y * y) % m)) % m;
    for (let x = 0; x < m; x++) {
      const kind = square[(((am * ((x * x) % m)) % m) + by) % m];
      if (kind === 0) continue;
      out[x + m * y] = kind === 2 || x % p !== 0 || y % p !== 0 ? 2 : 1;
    }
  }
  return out;
}

/**
 * How many pairs (a, b) with 0 < |a|, |b| ≤ bound have 0, 1, 2, … places
 * without a local solution. By Hilbert's reciprocity law the odd entries are 0.
 */
export function obstructionCensus(bound: number): number[] {
  const out: number[] = [];
  for (let a = -bound; a <= bound; a++) {
    for (let b = -bound; b <= bound; b++) {
      if (a === 0 || b === 0) continue;
      const n = obstructionCount(a, b);
      while (out.length <= n) out.push(0);
      out[n]++;
    }
  }
  return out;
}

/** Selmer's cubic 3x³ + 4y³ + 5z³. */
const SELMER: readonly [number, number, number] = [3, 4, 5];

export function selmerForm(x: number, y: number, z: number): number {
  return SELMER[0] * x ** 3 + SELMER[1] * y ** 3 + SELMER[2] * z ** 3;
}

export interface SelmerCount {
  p: number;
  /** Solutions (x, y, z) modulo p other than (0, 0, 0). */
  affine: number;
  /** The same up to scaling: points of the curve over F_p. */
  points: number;
  /** One solution, with entries in 0 … p − 1. */
  witness: Triple;
  /** Whether p divides 2·3·5, where the cubic is singular modulo p. */
  bad: boolean;
}

/** Count the solutions of 3x³ + 4y³ + 5z³ ≡ 0 modulo the prime p, in O(p²) steps. */
export function selmerCount(p: number): SelmerCount {
  const cube = new Int32Array(p);
  for (let t = 0; t < p; t++) cube[t] = (((t * t) % p) * t) % p;
  // zCount[r] = number of z with 5z³ ≡ r; zWitness[r] = one such z.
  const zCount = new Int32Array(p);
  const zWitness = new Int32Array(p).fill(-1);
  for (let z = 0; z < p; z++) {
    const r = (SELMER[2] * cube[z]) % p;
    zCount[r]++;
    if (zWitness[r] < 0) zWitness[r] = z;
  }
  let total = 0;
  let witness: Triple | null = null;
  for (let x = 0; x < p; x++) {
    const tx = (SELMER[0] * cube[x]) % p;
    for (let y = 0; y < p; y++) {
      const need = mod(-(tx + SELMER[1] * cube[y]), p);
      const c = zCount[need];
      if (c === 0) continue;
      total += c;
      if (!witness) {
        if (x !== 0 || y !== 0) witness = [x, y, zWitness[need]];
        else if (c > 1) {
          // (0, 0, z) with z ≠ 0: only possible when p divides 5.
          for (let z = 1; z < p; z++) {
            if ((SELMER[2] * cube[z]) % p === 0) {
              witness = [0, 0, z];
              break;
            }
          }
        }
      }
    }
  }
  const affine = total - 1;
  return { p, affine, points: affine / (p - 1), witness: witness ?? [0, 0, 0], bad: 30 % p === 0 };
}

// ---------------------------------------------------------------------------
// 3. Satake parameters
// ---------------------------------------------------------------------------

export interface Complex {
  re: number;
  im: number;
}

/** Which side of the correspondence an object is defined on. */
export type Side = 'arithmetic' | 'automorphic';

export interface SatakeDatum {
  p: number;
  /** A prime where the object is ramified: fewer eigenvalues than the degree. */
  bad: boolean;
  /**
   * Eigenvalues of the normalised matrix A_p, so that the local factor is
   * det(1 − A_p p^(−s))^(−1). On the unit circle at good primes.
   */
  eigenvalues: Complex[];
  /** The angle θ_p in [0, π] for objects of degree 2 and 3 at good primes. */
  theta: number | null;
  /** The classical coefficient at p (a_p, τ(p), or a² for a symmetric square), as an exact integer; null for characters. */
  coefficient: bigint | null;
  /** An exact label of the conjugacy class: two data are the same class exactly when their keys are equal. */
  key: string;
}

export interface SatakeObject {
  id: string;
  name: string;
  /** The size n of the matrices: the object lives on GL_n. */
  degree: number;
  /** Where the numbers in this table were computed. */
  source: Side;
  /** The weight k of the modular form for degree 2 (coefficients have size p^((k−1)/2)). */
  weight: number;
  primes: number[];
  data: SatakeDatum[];
}

const B0 = BigInt(0);

/**
 * An exact label for the normalised trace a / p^((k−1)/2): the sign of a,
 * the part of a prime to p, and the remaining power of p.
 */
function traceKey(a: bigint, p: number, weight: number): string {
  if (a === B0) return '0';
  const bp = BigInt(p);
  let rest = a < B0 ? -a : a;
  let e = 0;
  while (rest % bp === B0) {
    rest /= bp;
    e++;
  }
  return `${a < B0 ? '−' : '+'}${rest}·p^(${2 * e - (weight - 1)}/2)`;
}

/** The angle θ in [0, π] with a = 2 p^((k−1)/2) cos θ. Requires the Ramanujan bound |a| ≤ 2p^((k−1)/2). */
export function satakeAngle(a: number, p: number, weight = 2): number {
  const x = a / (2 * p ** ((weight - 1) / 2));
  if (Math.abs(x) > 1 + 1e-12) throw new Error(`|a_${p}| = ${Math.abs(a)} exceeds the Ramanujan bound`);
  return Math.acos(Math.max(-1, Math.min(1, x)));
}

/** The coefficient recovered from an angle: 2 p^((k−1)/2) cos θ. */
export function coefficientFromAngle(theta: number, p: number, weight = 2): number {
  return 2 * p ** ((weight - 1) / 2) * Math.cos(theta);
}

function unit(theta: number): Complex {
  // "+ 0" turns −0 into 0.
  return { re: Math.cos(theta), im: Math.sin(theta) + 0 };
}

function goodDatum(p: number, a: bigint, weight: number): SatakeDatum {
  const theta = satakeAngle(Number(a), p, weight);
  return {
    p,
    bad: false,
    eigenvalues: [unit(theta), unit(-theta)],
    theta,
    coefficient: a,
    key: traceKey(a, p, weight),
  };
}

export const CHARACTER_IDS = ['zeta', 'chi4', 'chi5'] as const;

/** χ(n) = i^e for the character modulo 5 of order 4 with χ(2) = i; null when 5 divides n. */
export function chi5Exponent(n: number): number | null {
  return [null, 0, 1, 3, 2][mod(n, 5)];
}

/** The exponent e with χ(p) = i^e, or null where the character vanishes. */
function characterExponent(id: string, p: number): number | null {
  if (id === 'zeta') return 0;
  if (id === 'chi4') return p === 2 ? null : p % 4 === 1 ? 0 : 2;
  return chi5Exponent(p);
}

const QUARTER_TURNS: readonly Complex[] = [
  { re: 1, im: 0 },
  { re: 0, im: 1 },
  { re: -1, im: 0 },
  { re: 0, im: -1 },
];

/** Labels of the catalogue curves, one per isogeny class. */
export const CURVE_IDS: readonly string[] = CURVES.map((c) => c.label);

/** Objects of degree 2: every curve in the catalogue, and Ramanujan's Δ. */
export const DEGREE_TWO_IDS: readonly string[] = [...CURVE_IDS, 'delta'];

/** Curves whose symmetric square is offered (both have only multiplicative bad reduction). */
export const SYMMETRIC_SQUARE_IDS = ['sym2-11a', 'sym2-37a'] as const;

export function objectName(id: string): string {
  if (id === 'zeta') return 'ζ(s)';
  if (id === 'chi4') return 'χ mod 4';
  if (id === 'chi5') return 'χ mod 5';
  if (id === 'delta') return 'Δ';
  if (id.startsWith('sym2-')) return `Sym² ${id.slice(5)}`;
  return id;
}

/** a(p) of a catalogue curve for every p ≤ maxPrime, by counting points ('arithmetic') or from its eta quotient ('automorphic'). */
export function curveCoefficients(label: string, maxPrime: number, source: Side): Float64Array {
  const entry = getCurve(label);
  if (source === 'arithmetic') return lSeriesCoefficients(entry.curve, maxPrime);
  if (!entry.eta) throw new Error(`No eta quotient is recorded for ${label}`);
  return etaQuotient(entry.eta, maxPrime);
}

/** Whether a second, automorphic computation is available for this object. */
export function hasEtaQuotient(id: string): boolean {
  return CURVE_IDS.includes(id) && getCurve(id).eta !== undefined;
}

function curveDatum(p: number, a: number, conductor: number): SatakeDatum {
  if (conductor % p !== 0) return goodDatum(p, BigInt(a), 2);
  // Multiplicative reduction: a = ±1 and one eigenvalue ±1/√p survives. Additive: none.
  return {
    p,
    bad: true,
    eigenvalues: a === 0 ? [] : [{ re: a / Math.sqrt(p), im: 0 }],
    theta: null,
    coefficient: BigInt(a),
    key: `bad:${a}`,
  };
}

function symmetricSquareDatum(base: SatakeDatum): SatakeDatum {
  const a = base.coefficient ?? B0;
  if (base.bad) {
    // Multiplicative reduction: the one surviving eigenvalue is (±1/√p)² = 1/p.
    return {
      p: base.p,
      bad: true,
      eigenvalues: a === B0 ? [] : [{ re: 1 / base.p, im: 0 }],
      theta: null,
      coefficient: a * a,
      key: `bad:${a * a}`,
    };
  }
  const theta = base.theta ?? 0;
  return {
    p: base.p,
    bad: false,
    eigenvalues: [unit(2 * theta), { re: 1, im: 0 }, unit(-2 * theta)],
    theta,
    coefficient: a * a,
    key: `sq:${a * a}`,
  };
}

/**
 * The Satake parameters of an object at every prime up to maxPrime. Curves
 * default to the arithmetic computation (counting points); pass 'automorphic'
 * to read the same numbers off the eta quotient instead.
 */
export function satakeObject(id: string, maxPrime: number, source?: Side): SatakeObject {
  const primes = primesUpTo(maxPrime);
  const name = objectName(id);
  if ((CHARACTER_IDS as readonly string[]).includes(id)) {
    const data = primes.map((p): SatakeDatum => {
      const e = characterExponent(id, p);
      return {
        p,
        bad: e === null,
        eigenvalues: e === null ? [] : [QUARTER_TURNS[e]],
        theta: null,
        coefficient: null,
        key: e === null ? 'bad' : `i^${e}`,
      };
    });
    return { id, name, degree: 1, source: 'automorphic', weight: 1, primes, data };
  }
  if (id === 'delta') {
    const tau = tauTable(maxPrime);
    const data = primes.map((p) => goodDatum(p, tau[p], 12));
    return { id, name, degree: 2, source: 'automorphic', weight: 12, primes, data };
  }
  const symmetric = id.startsWith('sym2-');
  const label = symmetric ? id.slice(5) : id;
  const side = source ?? 'arithmetic';
  const entry = getCurve(label);
  const coefficients = curveCoefficients(label, maxPrime, side);
  const base = primes.map((p) => curveDatum(p, coefficients[p], entry.conductor));
  if (symmetric) {
    return { id, name, degree: 3, source: side, weight: 2, primes, data: base.map(symmetricSquareDatum) };
  }
  return { id, name, degree: 2, source: side, weight: 2, primes, data: base };
}

/**
 * The first prime at which two objects of the same degree have different
 * conjugacy classes, ignoring any primes in `blanked`. Null when the tables
 * agree at every remaining prime (or the degrees differ).
 */
export function firstDifference(
  x: SatakeObject,
  y: SatakeObject,
  blanked?: ReadonlySet<number>,
): number | null {
  if (x.degree !== y.degree) return null;
  const n = Math.min(x.data.length, y.data.length);
  for (let i = 0; i < n; i++) {
    const p = x.primes[i];
    if (blanked && blanked.has(p)) continue;
    if (x.data[i].key !== y.data[i].key) return p;
  }
  return null;
}

/** First-difference primes for every pair; the diagonal is null. */
export function differenceTable(
  objects: readonly SatakeObject[],
  blanked?: ReadonlySet<number>,
): Array<Array<number | null>> {
  return objects.map((x, i) => objects.map((y, j) => (i === j ? null : firstDifference(x, y, blanked))));
}

/** The number of primes in the tables where the two classes agree, among those not blanked. */
export function agreementCount(x: SatakeObject, y: SatakeObject, blanked?: ReadonlySet<number>): number {
  let count = 0;
  const n = Math.min(x.data.length, y.data.length);
  for (let i = 0; i < n; i++) {
    if (blanked && blanked.has(x.primes[i])) continue;
    if (x.data[i].key === y.data[i].key) count++;
  }
  return count;
}

/**
 * The coefficients c₀, c₁, …, of det(1 − A_p T) = ∏ (1 − αT) over the
 * eigenvalues α, constant term first. The local Euler factor is the
 * reciprocal of this polynomial at T = p^(−s).
 */
export function localPolynomial(datum: SatakeDatum): Complex[] {
  let poly: Complex[] = [{ re: 1, im: 0 }];
  for (const alpha of datum.eigenvalues) {
    const next: Complex[] = poly.map((c) => ({ ...c }));
    next.push({ re: 0, im: 0 });
    for (let i = 0; i < poly.length; i++) {
      next[i + 1].re -= poly[i].re * alpha.re - poly[i].im * alpha.im;
      next[i + 1].im -= poly[i].re * alpha.im + poly[i].im * alpha.re;
    }
    poly = next;
  }
  // "+ 0" turns −0 into 0.
  return poly.map((c) => ({ re: c.re + 0, im: c.im + 0 }));
}

/**
 * The factor at the place ∞ that completes the L-function of an object, in
 * the normalisation where the eigenvalues at good primes lie on the unit
 * circle and the functional equation exchanges s and 1 − s. Written with
 * Γ_ℝ(s) = π^(−s/2) Γ(s/2) and Γ_ℂ(s) = 2(2π)^(−s) Γ(s). `shifts` lists the
 * shift μ of each Γ_ℝ(s + μ) and each Γ_ℂ(s + μ).
 */
export interface ArchimedeanFactor {
  real: number[];
  complex: number[];
  label: string;
}

export function archimedeanFactor(object: Pick<SatakeObject, 'id' | 'degree' | 'weight'>): ArchimedeanFactor {
  const shift = (mu: number) => (mu === 0 ? 's' : Number.isInteger(mu) ? `s + ${mu}` : `s + ${2 * mu}/2`);
  let real: number[];
  let complex: number[];
  if (object.degree === 1) {
    // Even characters (here only the trivial one) take Γ_ℝ(s); odd ones Γ_ℝ(s + 1).
    real = [characterParity(object.id) === 1 ? 0 : 1];
    complex = [];
  } else if (object.degree === 2) {
    real = [];
    complex = [(object.weight - 1) / 2];
  } else {
    // The symmetric square of a form of weight k.
    real = [1];
    complex = [object.weight - 1];
  }
  const label = [...real.map((mu) => `Γ_ℝ(${shift(mu)})`), ...complex.map((mu) => `Γ_ℂ(${shift(mu)})`)].join(' · ');
  return { real, complex, label };
}

/** χ(−1) for the three characters of degree 1: +1 for even, −1 for odd. */
export function characterParity(id: string): 1 | -1 {
  if (id === 'zeta') return 1;
  if (id === 'chi4') return -1;
  // χ(−1) = χ(4) = i^(2·1) for the character modulo 5 with χ(2) = i.
  return ((chi5Exponent(4) ?? 0) / 2) % 2 === 0 ? 1 : -1;
}
