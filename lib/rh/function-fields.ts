/**
 * The Riemann hypothesis where it is a theorem: polynomials over a finite
 * field and curves over a finite field.
 *
 *  - Polynomials over F_p: arithmetic, an irreducibility test, a sieve of
 *    Eratosthenes on monic polynomials, and Gauss's count of irreducibles.
 *  - The fields F_p, F_(p²), F_(p³), built explicitly from a primitive
 *    polynomial with tables of powers and logarithms.
 *  - Hyperelliptic curves y² = f(x): point counts over those fields (with
 *    the points at infinity), the numerator P(u) of the zeta function, its
 *    roots, and the Hasse–Weil bound.
 *  - The eigenangle statistics of the compact symplectic group USp(2g),
 *    which the curves are compared with.
 *
 * Everything is exact integer arithmetic except the roots of P and the
 * statistics, which are double precision.
 */
import type { Complex } from './complex';
import { csqrt } from './complex';
import type { Rng } from './numerics';
import { mobius } from './primes';

// --- Polynomials over F_p --------------------------------------------------------------

/** Coefficients in 0 … p − 1, lowest degree first, with no trailing zeros. The zero polynomial is []. */
export type Poly = number[];

const residue = (a: number, p: number): number => ((a % p) + p) % p;

/** Reduce every coefficient modulo p and drop leading zeros. */
export function polyNormalise(a: readonly number[], p: number): Poly {
  const out = a.map((c) => residue(c, p));
  while (out.length && out[out.length - 1] === 0) out.pop();
  return out;
}

/** The inverse of a modulo the prime p, by Fermat's little theorem. */
function inverseMod(a: number, p: number): number {
  let result = 1;
  let base = residue(a, p);
  for (let e = p - 2; e > 0; e = Math.floor(e / 2)) {
    if (e % 2) result = (result * base) % p;
    base = (base * base) % p;
  }
  return result;
}

export function polyAdd(a: Poly, b: Poly, p: number): Poly {
  const out: number[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) out.push((a[i] ?? 0) + (b[i] ?? 0));
  return polyNormalise(out, p);
}

export function polySub(a: Poly, b: Poly, p: number): Poly {
  const out: number[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) out.push((a[i] ?? 0) - (b[i] ?? 0));
  return polyNormalise(out, p);
}

export function polyMul(a: Poly, b: Poly, p: number): Poly {
  if (!a.length || !b.length) return [];
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) out[i + j] = (out[i + j] + a[i] * b[j]) % p;
  }
  return polyNormalise(out, p);
}

/** Quotient and remainder of a by b ≠ 0. */
export function polyDivMod(a: Poly, b: Poly, p: number): [Poly, Poly] {
  if (!b.length) throw new Error('polyDivMod: division by the zero polynomial');
  const remainder = a.slice();
  const quotient = new Array<number>(Math.max(0, a.length - b.length + 1)).fill(0);
  const lead = inverseMod(b[b.length - 1], p);
  for (let i = remainder.length - b.length; i >= 0; i--) {
    const factor = (remainder[i + b.length - 1] * lead) % p;
    quotient[i] = factor;
    if (factor === 0) continue;
    for (let j = 0; j < b.length; j++) remainder[i + j] = residue(remainder[i + j] - factor * b[j], p);
  }
  return [polyNormalise(quotient, p), polyNormalise(remainder, p)];
}

/** The monic greatest common divisor ([] if both are zero). */
export function polyGcd(a: Poly, b: Poly, p: number): Poly {
  let x = a;
  let y = b;
  while (y.length) [x, y] = [y, polyDivMod(x, y, p)[1]];
  if (!x.length) return x;
  const lead = inverseMod(x[x.length - 1], p);
  return x.map((c) => (c * lead) % p);
}

export function polyDerivative(a: Poly, p: number): Poly {
  return polyNormalise(a.slice(1).map((c, i) => c * (i + 1)), p);
}

/** The value of the polynomial at x in F_p. */
export function polyEval(a: Poly, x: number, p: number): number {
  let value = 0;
  for (let i = a.length - 1; i >= 0; i--) value = (value * x + a[i]) % p;
  return value;
}

/** True when f has no repeated root in any extension of F_p: gcd(f, f′) = 1. */
export function isSquarefree(f: Poly, p: number): boolean {
  if (f.length < 2) return f.length === 1;
  return polyGcd(f, polyDerivative(f, p), p).length === 1;
}

/**
 * The monic polynomial of the given degree whose lower coefficients are the
 * base-p digits of `index` (0 ≤ index < p^degree), lowest degree first. Index
 * 0 is T^degree; counting upwards runs through all of them.
 */
export function monicFromIndex(index: number, degree: number, p: number): Poly {
  const out: number[] = [];
  let rest = index;
  for (let i = 0; i < degree; i++) {
    out.push(rest % p);
    rest = Math.floor(rest / p);
  }
  out.push(1);
  return out;
}

/** The inverse of `monicFromIndex`. */
export function indexOfMonic(f: Poly, p: number): number {
  let index = 0;
  for (let i = f.length - 2; i >= 0; i--) index = index * p + f[i];
  return index;
}

function polyPowMod(base: Poly, exponent: number, modulus: Poly, p: number): Poly {
  let result: Poly = [1];
  let square = polyDivMod(base, modulus, p)[1];
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2) result = polyDivMod(polyMul(result, square, p), modulus, p)[1];
    square = polyDivMod(polyMul(square, square, p), modulus, p)[1];
  }
  return result;
}

function primeDivisors(n: number): number[] {
  const out: number[] = [];
  let rest = n;
  for (let d = 2; d * d <= rest; d++) {
    if (rest % d) continue;
    out.push(d);
    while (rest % d === 0) rest /= d;
  }
  if (rest > 1) out.push(rest);
  return out;
}

/**
 * Rabin's test: f of degree n ≥ 1 is irreducible over F_p exactly when
 * T^(pⁿ) ≡ T modulo f and gcd(T^(p^(n/q)) − T, f) = 1 for every prime q
 * dividing n. Independent of the sieve below.
 */
export function isIrreducible(f: Poly, p: number): boolean {
  const n = f.length - 1;
  if (n < 1) return false;
  if (n === 1) return true;
  const T: Poly = [0, 1];
  const checkpoints = new Set(primeDivisors(n).map((q) => n / q));
  let power = T;
  for (let i = 1; i <= n; i++) {
    power = polyPowMod(power, p, f, p);
    if (checkpoints.has(i) && polyGcd(polySub(power, T, p), f, p).length !== 1) return false;
  }
  return polySub(power, T, p).length === 0;
}

/** Gauss's formula: the number of monic irreducible polynomials of degree n over F_p is (1/n) ∑ μ(d) p^(n/d) over d dividing n. */
export function irreducibleCount(p: number, n: number): number {
  const mu = mobius(n);
  let total = 0;
  for (let d = 1; d <= n; d++) {
    if (n % d === 0) total += mu[d] * p ** (n / d);
  }
  return total / n;
}

/**
 * A sieve of Eratosthenes on the monic polynomials of degree 1 … maxDegree
 * over F_p, run in steps. For each irreducible g of degree d ≤ maxDegree/2,
 * in order, it strikes out g·h for every monic h with d ≤ deg h ≤
 * maxDegree − d (a composite always has an irreducible factor of at most half
 * its degree, as a composite number has a prime factor at most its square
 * root). What is left standing is irreducible.
 */
export interface PolySieve {
  p: number;
  maxDegree: number;
  /** struckBy[d][i]: 0 while the monic polynomial of degree d and index i stands, else the degree of the first irreducible that struck it. */
  struckBy: Uint8Array[];
  /** standing[d]: how many monic polynomials of degree d have not been struck (final once `done`). */
  standing: number[];
  /** The irreducible whose multiples are being struck, or null before the start and after the end. */
  current: Poly | null;
  /** How many irreducibles have been used to sieve. */
  sievingPrimes: number;
  /** Products formed so far. */
  strikes: number;
  /** All the products the sieve will form. */
  totalStrikes: number;
  done: boolean;
  /** Position: degree and index of the sieving polynomial, degree and index of the cofactor. */
  cursor: { d: number; g: number; e: number; h: number };
}

export function makePolySieve(p: number, maxDegree: number): PolySieve {
  const struckBy: Uint8Array[] = [new Uint8Array(0)];
  const standing = [0];
  for (let d = 1; d <= maxDegree; d++) {
    struckBy.push(new Uint8Array(p ** d));
    standing.push(p ** d);
  }
  // Each irreducible of degree d meets every monic cofactor of degree d … maxDegree − d.
  let totalStrikes = 0;
  for (let d = 1; 2 * d <= maxDegree; d++) {
    let cofactors = 0;
    for (let e = d; e <= maxDegree - d; e++) cofactors += p ** e;
    totalStrikes += irreducibleCount(p, d) * cofactors;
  }
  return {
    p,
    maxDegree,
    struckBy,
    standing,
    current: null,
    sievingPrimes: 0,
    strikes: 0,
    totalStrikes,
    done: maxDegree < 2,
    cursor: { d: 1, g: -1, e: 0, h: 0 },
  };
}

/** Form up to `maxStrikes` more products; returns true when the sieve has finished. */
export function stepPolySieve(sieve: PolySieve, maxStrikes: number): boolean {
  const { p, maxDegree, struckBy, standing, cursor } = sieve;
  let budget = maxStrikes;
  const product = new Array<number>(maxDegree).fill(0);
  while (!sieve.done && budget > 0) {
    if (!sieve.current) {
      // Find the next polynomial still standing: it is irreducible.
      cursor.g++;
      while (2 * cursor.d <= maxDegree) {
        const row = struckBy[cursor.d];
        while (cursor.g < row.length && row[cursor.g] !== 0) cursor.g++;
        if (cursor.g < row.length) break;
        cursor.d++;
        cursor.g = 0;
      }
      if (2 * cursor.d > maxDegree) {
        sieve.done = true;
        break;
      }
      sieve.current = monicFromIndex(cursor.g, cursor.d, p);
      sieve.sievingPrimes++;
      cursor.e = cursor.d;
      cursor.h = 0;
    }
    const g = sieve.current;
    const d = cursor.d;
    const e = cursor.e;
    const count = p ** e;
    const target = struckBy[d + e];
    const h = monicFromIndex(cursor.h, e, p);
    while (cursor.h < count && budget > 0) {
      // Coefficients of g·h below its leading term.
      for (let k = 0; k < d + e; k++) product[k] = 0;
      for (let i = 0; i <= d; i++) {
        const gi = g[i];
        if (gi === 0) continue;
        for (let j = 0; j <= e; j++) product[i + j] += gi * h[j];
      }
      let index = 0;
      for (let k = d + e - 1; k >= 0; k--) index = index * p + (product[k] % p);
      if (target[index] === 0) {
        target[index] = d;
        standing[d + e]--;
      }
      sieve.strikes++;
      budget--;
      // The next cofactor: add one to h in base p.
      cursor.h++;
      for (let j = 0; j < e; j++) {
        if (++h[j] < p) break;
        h[j] = 0;
      }
    }
    if (cursor.h >= count) {
      cursor.h = 0;
      cursor.e++;
      if (cursor.e > maxDegree - d) sieve.current = null;
    }
  }
  return sieve.done;
}

/**
 * The monic irreducible factor of least degree of a monic polynomial, by
 * trial division (the first divisor met, in order of degree, is irreducible).
 * Returns f itself when f is irreducible.
 */
export function smallestFactor(f: Poly, p: number): Poly {
  const n = f.length - 1;
  for (let d = 1; 2 * d <= n; d++) {
    for (let i = 0; i < p ** d; i++) {
      const g = monicFromIndex(i, d, p);
      if (polyDivMod(f, g, p)[1].length === 0) return g;
    }
  }
  return f;
}

// --- The zeta function of F_p[T] -------------------------------------------------------

/** ζ(s) = ∑ |f|^(−s) over monic f, summed in closed form: 1/(1 − p^(1 − s)), for Re s > 1. */
export function polynomialZeta(p: number, s: number): number {
  return 1 / (1 - p ** (1 - s));
}

/** The sum over monic polynomials of degree at most `degree`: there are pⁿ of degree n, each contributing p^(−ns). */
export function polynomialZetaPartial(p: number, s: number, degree: number): number {
  let total = 0;
  for (let n = 0; n <= degree; n++) total += p ** (n * (1 - s));
  return total;
}

/** The Euler product over irreducibles of degree at most counts.length − 1: ∏ (1 − p^(−ds))^(−counts[d]). */
export function polynomialEulerProduct(p: number, s: number, counts: ArrayLike<number>): number {
  let logProduct = 0;
  for (let d = 1; d < counts.length; d++) logProduct -= counts[d] * Math.log1p(-(p ** (-d * s)));
  return Math.exp(logProduct);
}

/**
 * The same Euler product as a power series in u = p^(−s): the coefficients of
 * ∏ (1 − u^d)^(−counts[d]) up to u^order. With every irreducible of degree up
 * to `order` included, the coefficient of uⁿ is the number of monic
 * polynomials of degree n, which is pⁿ: unique factorisation, counted.
 */
export function eulerProductSeries(counts: ArrayLike<number>, order: number): number[] {
  const series = new Array<number>(order + 1).fill(0);
  series[0] = 1;
  for (let d = 1; d < counts.length && d <= order; d++) {
    // Multiply by 1/(1 − u^d) once for each irreducible of degree d.
    for (let copy = 0; copy < counts[d]; copy++) {
      for (let n = d; n <= order; n++) series[n] += series[n - d];
    }
  }
  return series;
}

// --- Finite fields F_(p^k) ---------------------------------------------------------------

/**
 * The field with q = p^k elements, as F_p[x] modulo a monic polynomial of
 * degree k for which x generates the multiplicative group. An element is the
 * integer whose base-p digits are its coefficients, so 0 … p − 1 are the
 * copies of F_p. Multiplication goes through tables of powers of x.
 */
export interface FiniteField {
  p: number;
  k: number;
  q: number;
  /** The defining polynomial, lowest degree first. */
  modulus: Poly;
  /** exp[i] = x^i for 0 ≤ i < 2(q − 1). */
  exp: Int32Array;
  /** log[a] = i with x^i = a, for a ≠ 0. */
  log: Int32Array;
}

const fieldCache = new Map<string, FiniteField>();

/** Build (or fetch) F_(p^k). The modulus is the first monic polynomial of degree k, in index order, modulo which x has order q − 1. */
export function finiteField(p: number, k: number): FiniteField {
  const key = `${p}^${k}`;
  const cached = fieldCache.get(key);
  if (cached) return cached;
  const q = p ** k;
  const top = q / p;
  const exp = new Int32Array(Math.max(2, 2 * (q - 1)));
  for (let index = 0; index < q; index++) {
    const modulus = monicFromIndex(index, k, p);
    // x^k = −(the lower part of the modulus), as an element.
    let reduction = 0;
    for (let i = k - 1; i >= 0; i--) reduction = reduction * p + residue(-modulus[i], p);
    const timesX = (a: number): number => {
      const lead = Math.floor(a / top);
      let shifted = (a % top) * p;
      if (lead === 0) return shifted;
      let out = 0;
      let place = 1;
      let r = reduction;
      for (let i = 0; i < k; i++) {
        out += ((shifted % p) + lead * (r % p)) % p * place;
        shifted = Math.floor(shifted / p);
        r = Math.floor(r / p);
        place *= p;
      }
      return out;
    };
    let current = 1;
    let order = 0;
    while (order < q - 1) {
      exp[order] = current;
      current = timesX(current);
      order++;
      if (current === 0 || current === 1) break;
    }
    if (current !== 1 || order !== q - 1) continue;
    const log = new Int32Array(q);
    for (let i = 0; i < q - 1; i++) {
      log[exp[i]] = i;
      exp[i + q - 1] = exp[i];
    }
    const field: FiniteField = { p, k, q, modulus, exp, log };
    fieldCache.set(key, field);
    return field;
  }
  throw new Error(`finiteField: no primitive polynomial of degree ${k} over F_${p}`);
}

export function fieldAdd(F: FiniteField, a: number, b: number): number {
  const { p, k } = F;
  if (k === 1) return (a + b) % p;
  let out = 0;
  let place = 1;
  for (let i = 0; i < k; i++) {
    out += (((a % p) + (b % p)) % p) * place;
    a = Math.floor(a / p);
    b = Math.floor(b / p);
    place *= p;
  }
  return out;
}

export function fieldNeg(F: FiniteField, a: number): number {
  const { p, k } = F;
  let out = 0;
  let place = 1;
  for (let i = 0; i < k; i++) {
    out += ((p - (a % p)) % p) * place;
    a = Math.floor(a / p);
    place *= p;
  }
  return out;
}

export function fieldMul(F: FiniteField, a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : F.exp[F.log[a] + F.log[b]];
}

/** The inverse of a ≠ 0. */
export function fieldInv(F: FiniteField, a: number): number {
  if (a === 0) throw new Error('fieldInv: zero has no inverse');
  return F.exp[(F.q - 1 - F.log[a]) % (F.q - 1)];
}

/** a to a whole-number power. */
export function fieldPow(F: FiniteField, a: number, exponent: number): number {
  if (exponent === 0) return 1;
  if (a === 0) return 0;
  return F.exp[(F.log[a] * exponent) % (F.q - 1)];
}

/** True when a is the square of a non-zero element (q odd). */
export function fieldIsSquare(F: FiniteField, a: number): boolean {
  return a !== 0 && F.log[a] % 2 === 0;
}

/** An element as a polynomial in x over F_p. */
export function fieldElementPoly(F: FiniteField, a: number): Poly {
  const out: number[] = [];
  for (let i = 0; i < F.k; i++) {
    out.push(a % F.p);
    a = Math.floor(a / F.p);
  }
  return polyNormalise(out, F.p);
}

// --- Curves y² = f(x) ------------------------------------------------------------------

/** The genus of y² = f(x) for squarefree f: degree 3 or 4 gives 1, 5 or 6 gives 2, 7 or 8 gives 3. */
export function genusOfDegree(degree: number): number {
  return Math.floor((degree - 1) / 2);
}

/**
 * Points at infinity on the smooth model of y² = f(x) over F: one when the
 * degree is odd; when it is even, two if the leading coefficient is a square
 * in F and none if it is not.
 */
export function pointsAtInfinity(f: Poly, F: FiniteField): number {
  if ((f.length - 1) % 2 === 1) return 1;
  return fieldIsSquare(F, f[f.length - 1]) ? 2 : 0;
}

/**
 * The number of points of the smooth projective curve y² = f(x) over F, for f
 * with coefficients in F_p and p odd: each x contributes 1 + χ(f(x)) with χ
 * the quadratic character of F, plus the points at infinity.
 */
export function countPoints(f: Poly, F: FiniteField): number {
  const { p, q, exp, log } = F;
  const degree = f.length - 1;
  let total = pointsAtInfinity(f, F);
  // x = 0.
  if (f[0] === 0) total += 1;
  else if (log[f[0]] % 2 === 0) total += 2;
  for (let x = 1; x < q; x++) {
    const lx = log[x];
    // Horner's rule; adding a coefficient from F_p changes only the lowest digit.
    let value = f[degree];
    for (let i = degree - 1; i >= 0; i--) {
      if (value !== 0) value = exp[log[value] + lx];
      const c = f[i];
      if (c !== 0) {
        const low = value % p;
        value += ((low + c) % p) - low;
      }
    }
    if (value === 0) total += 1;
    else if (log[value] % 2 === 0) total += 2;
  }
  return total;
}

/** The affine points (x, y) of y² = f(x) with both coordinates in F_p, found by trying every pair. */
export function affinePoints(f: Poly, p: number): [number, number][] {
  const out: [number, number][] = [];
  for (let x = 0; x < p; x++) {
    const value = polyEval(f, x, p);
    for (let y = 0; y < p; y++) {
      if ((y * y) % p === value) out.push([x, y]);
    }
  }
  return out;
}

/**
 * The numerator P(u) of the zeta function Z(u) = P(u)/((1 − u)(1 − pu)) of a
 * curve of genus g over F_p, from its point counts N₁, …, N_g over F_p, …,
 * F_(p^g). With S_k = p^k + 1 − N_k the power sums of the Frobenius
 * eigenvalues, Newton's identities give the first g coefficients and the
 * functional equation c_(2g − j) = p^(g − j) c_j the rest. Returns c₀ … c_2g.
 */
export function zetaNumerator(counts: readonly number[], p: number): number[] {
  const g = counts.length;
  const S = counts.map((N, i) => p ** (i + 1) + 1 - N);
  const c = new Array<number>(2 * g + 1).fill(0);
  c[0] = 1;
  for (let j = 1; j <= g; j++) {
    let sum = 0;
    for (let i = 1; i <= j; i++) sum += S[i - 1] * c[j - i];
    c[j] = -sum / j;
  }
  for (let j = 0; j < g; j++) c[2 * g - j] = p ** (g - j) * c[j];
  return c;
}

/** The number of points over F_(p^k) that P(u) predicts, for any k: p^k + 1 minus the k-th power sum of the eigenvalues. */
export function predictedCount(P: readonly number[], p: number, k: number): number {
  const S: number[] = [0];
  for (let n = 1; n <= k; n++) {
    let value = -n * (P[n] ?? 0);
    for (let i = 1; i < n; i++) value -= (P[n - i] ?? 0) * S[i];
    S.push(value);
  }
  return p ** k + 1 - S[k];
}

/**
 * The g numbers t = α + p/α, one for each pair of Frobenius eigenvalues
 * α, p/α paired by the functional equation: the roots of a polynomial of
 * degree g with integer coefficients. The Riemann hypothesis for the curve
 * says they are all real and lie between −2√p and 2√p.
 */
export function frobeniusPairSums(P: readonly number[], p: number): Complex[] {
  const g = (P.length - 1) / 2;
  if (g === 1) return [{ re: -P[1], im: 0 }];
  if (g === 2) {
    // t² + c₁t + (c₂ − 2p) = 0.
    const D = P[1] * P[1] - 4 * (P[2] - 2 * p);
    if (D >= 0) return [(-P[1] + Math.sqrt(D)) / 2, (-P[1] - Math.sqrt(D)) / 2].map((re) => ({ re, im: 0 }));
    return [1, -1].map((sign) => ({ re: -P[1] / 2, im: (sign * Math.sqrt(-D)) / 2 }));
  }
  if (g === 3) {
    // t³ + at² + bt + c = 0.
    const a = P[1];
    const b = P[2] - 3 * p;
    const c = P[3] - 2 * p * P[1];
    const discriminant = 18 * a * b * c - 4 * a * a * a * c + a * a * b * b - 4 * b * b * b - 27 * c * c;
    const shift = -a / 3;
    const A = b - (a * a) / 3;
    const B = (2 * a * a * a) / 27 - (a * b) / 3 + c;
    if (discriminant >= 0) {
      // Three real roots, by the trigonometric formula.
      if (A >= 0) return [0, 1, 2].map(() => ({ re: shift, im: 0 }));
      const radius = 2 * Math.sqrt(-A / 3);
      const angle = Math.acos(Math.max(-1, Math.min(1, ((3 * B) / (A * radius)))));
      return [0, 1, 2].map((k) => ({ re: shift + radius * Math.cos((angle - 2 * Math.PI * k) / 3), im: 0 }));
    }
    // One real root and a complex pair, by Cardano's formula.
    const root = Math.sqrt((B * B) / 4 + (A * A * A) / 27);
    const y = Math.cbrt(-B / 2 + root) + Math.cbrt(-B / 2 - root);
    const imaginary = Math.sqrt(Math.max(0, A + (3 * y * y) / 4));
    return [
      { re: shift + y, im: 0 },
      { re: shift - y / 2, im: imaginary },
      { re: shift - y / 2, im: -imaginary },
    ];
  }
  throw new Error('frobeniusPairSums: genus 1, 2 and 3 only');
}

/**
 * The 2g Frobenius eigenvalues α (the reciprocals of the roots of P): each
 * pair solves α² − tα + p = 0. A double root is recognised to rounding.
 */
export function frobeniusEigenvalues(P: readonly number[], p: number): Complex[] {
  const out: Complex[] = [];
  for (const t of frobeniusPairSums(P, p)) {
    if (t.im === 0) {
      let d = t.re * t.re - 4 * p;
      if (Math.abs(d) < 4e-11 * p) d = 0;
      if (d <= 0) {
        const im = Math.sqrt(-d) / 2;
        out.push({ re: t.re / 2, im }, { re: t.re / 2, im: -im });
      } else {
        out.push({ re: (t.re + Math.sqrt(d)) / 2, im: 0 }, { re: (t.re - Math.sqrt(d)) / 2, im: 0 });
      }
    } else {
      const root = csqrt({ re: t.re * t.re - t.im * t.im - 4 * p, im: 2 * t.re * t.im });
      out.push({ re: (t.re + root.re) / 2, im: (t.im + root.im) / 2 }, { re: (t.re - root.re) / 2, im: (t.im - root.im) / 2 });
    }
  }
  return out;
}

/** The roots of P(u) in the u-plane: the reciprocals of the eigenvalues. */
export function zetaRoots(P: readonly number[], p: number): Complex[] {
  return frobeniusEigenvalues(P, p).map((alpha) => {
    const size = alpha.re * alpha.re + alpha.im * alpha.im;
    return { re: alpha.re / size, im: -alpha.im / size };
  });
}

/**
 * A root u of P as a zero of the zeta function in the variable s, where
 * u = p^(−s): Re s = −ln|u|/ln p, and the imaginary part is determined only up
 * to whole multiples of `period` = 2π/ln p (the value returned lies in
 * (−period/2, period/2]). On the circle |u| = p^(−½) the real part is ½.
 */
export function zeroInSPlane(root: Complex, p: number): { re: number; im: number; period: number } {
  const lnp = Math.log(p);
  return {
    re: -Math.log(Math.hypot(root.re, root.im)) / lnp,
    im: -Math.atan2(root.im, root.re) / lnp,
    period: (2 * Math.PI) / lnp,
  };
}

/**
 * The g eigenangles θ in [0, π], where the eigenvalues are √p·e^(±iθ), so
 * that 2√p·cos θ = t. An angle is NaN if its pair is not on the circle of
 * radius √p (which Weil's theorem says never happens).
 */
export function frobeniusAngles(P: readonly number[], p: number): number[] {
  const bound = 2 * Math.sqrt(p);
  return frobeniusPairSums(P, p).map((t) => {
    if (t.im !== 0 || Math.abs(t.re) > bound * (1 + 1e-12)) return NaN;
    return Math.acos(Math.max(-1, Math.min(1, t.re / bound)));
  });
}

/** The Hasse–Weil bound on |N − (q + 1)| for a curve of genus g over a field of q elements. */
export function hasseWeilBound(genus: number, q: number): number {
  return 2 * genus * Math.sqrt(q);
}

/**
 * All complex roots of a polynomial with real coefficients (lowest degree
 * first) by the Durand–Kerner iteration: a general-purpose method that
 * assumes nothing about where the roots are. Used to check `zetaRoots`.
 */
export function polynomialRoots(coefficients: readonly number[]): Complex[] {
  const n = coefficients.length - 1;
  const lead = coefficients[n];
  const monic = coefficients.map((c) => c / lead);
  const scale = 1 + Math.max(...monic.slice(0, n).map(Math.abs));
  const roots: Complex[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n + 0.4;
    roots.push({ re: 0.5 * scale * Math.cos(angle), im: 0.5 * scale * Math.sin(angle) });
  }
  for (let iteration = 0; iteration < 500; iteration++) {
    let moved = 0;
    for (let i = 0; i < n; i++) {
      // The polynomial at roots[i], by Horner's rule.
      let re = 1;
      let im = 0;
      for (let k = n - 1; k >= 0; k--) {
        const nextRe = re * roots[i].re - im * roots[i].im + monic[k];
        im = re * roots[i].im + im * roots[i].re;
        re = nextRe;
      }
      let dRe = 1;
      let dIm = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const a = roots[i].re - roots[j].re;
        const b = roots[i].im - roots[j].im;
        const nextRe = dRe * a - dIm * b;
        dIm = dRe * b + dIm * a;
        dRe = nextRe;
      }
      const size = dRe * dRe + dIm * dIm;
      if (size === 0) continue;
      const stepRe = (re * dRe + im * dIm) / size;
      const stepIm = (im * dRe - re * dIm) / size;
      roots[i] = { re: roots[i].re - stepRe, im: roots[i].im - stepIm };
      moved = Math.max(moved, Math.hypot(stepRe, stepIm));
    }
    if (moved < 1e-15 * scale) break;
  }
  return roots;
}

// --- Families of curves ------------------------------------------------------------------

/**
 * Which polynomials f a survey runs through:
 *  - 'general': every f of the degree, any non-zero leading coefficient ((p − 1)·p^degree of them);
 *  - 'monic': leading coefficient 1 (p^degree);
 *  - 'weierstrass': f = x³ + ax + b (p²; degree 3 only).
 */
export type CurveFamily = 'general' | 'monic' | 'weierstrass';

export function familySize(family: CurveFamily, p: number, degree: number): number {
  if (family === 'weierstrass') return p * p;
  return (family === 'general' ? p - 1 : 1) * p ** degree;
}

/** The member of the family with the given index, 0 ≤ index < familySize. */
export function familyMember(family: CurveFamily, index: number, p: number, degree: number): Poly {
  if (family === 'weierstrass') return [index % p, Math.floor(index / p), 0, 1];
  const f = monicFromIndex(index % p ** degree, degree, p);
  if (family === 'general') f[degree] = 1 + Math.floor(index / p ** degree);
  return f;
}

/**
 * A run through a family of curves y² = f(x) over F_p, in steps: every member
 * if there are at most `limit`, otherwise `limit` members drawn at random.
 * Singular f are skipped. For each curve it records the trace
 * a = p + 1 − N₁ and whether it breaks the Hasse–Weil bound; with `angles`
 * it also counts points over F_(p²) and F_(p³) as the genus requires, and
 * records the eigenangles of Frobenius.
 */
export interface CurveSurvey {
  p: number;
  degree: number;
  genus: number;
  family: CurveFamily;
  /** True when every member of the family is visited. */
  exhaustive: boolean;
  /** How many members will be visited. */
  target: number;
  visited: number;
  /** Non-singular curves tested so far. */
  curves: number;
  singular: number;
  /** traceCounts[a + p + 1]: how many curves had p + 1 − N₁ = a. */
  traceCounts: Int32Array;
  /** Curves with |a| > 2g√p, or (with `angles`) an eigenvalue off the circle. */
  violations: number;
  /** The largest |a| seen. */
  maxTrace: number;
  /** Eigenangles collected so far (g for each curve), if asked for. */
  angles: Float64Array | null;
  angleCount: number;
  done: boolean;
  rng: Rng | null;
}

export function makeCurveSurvey(options: {
  p: number;
  degree: number;
  family: CurveFamily;
  limit: number;
  rng: Rng;
  angles?: boolean;
}): CurveSurvey {
  const { p, degree, family, limit } = options;
  const genus = genusOfDegree(degree);
  const size = familySize(family, p, degree);
  const exhaustive = size <= limit;
  const target = exhaustive ? size : limit;
  return {
    p,
    degree,
    genus,
    family,
    exhaustive,
    target,
    visited: 0,
    curves: 0,
    singular: 0,
    traceCounts: new Int32Array(2 * p + 3),
    violations: 0,
    maxTrace: 0,
    angles: options.angles ? new Float64Array(target * genus) : null,
    angleCount: 0,
    done: false,
    rng: exhaustive ? null : options.rng,
  };
}

/** Test more curves for about `budgetMs` milliseconds (Infinity runs to the end); returns true when finished. */
export function stepCurveSurvey(survey: CurveSurvey, budgetMs: number): boolean {
  const { p, degree, genus, family } = survey;
  const base = finiteField(p, 1);
  const size = familySize(family, p, degree);
  const bound = hasseWeilBound(genus, p);
  const start = performance.now();
  // A curve of genus 2 with eigenangles costs a count over F_(p²): look at the clock every time.
  const every = survey.angles && genus > 1 ? 1 : 8;
  while (survey.visited < survey.target) {
    if (survey.visited % every === 0 && performance.now() - start >= budgetMs) return false;
    const index = survey.rng ? survey.rng.int(size) : survey.visited;
    survey.visited++;
    const f = familyMember(family, index, p, degree);
    if (!isSquarefree(f, p)) {
      survey.singular++;
      continue;
    }
    const N1 = countPoints(f, base);
    const trace = p + 1 - N1;
    survey.curves++;
    survey.traceCounts[trace + p + 1]++;
    survey.maxTrace = Math.max(survey.maxTrace, Math.abs(trace));
    let violation = Math.abs(trace) > bound;
    if (survey.angles) {
      const counts = [N1];
      for (let k = 2; k <= genus; k++) counts.push(countPoints(f, finiteField(p, k)));
      for (const theta of frobeniusAngles(zetaNumerator(counts, p), p)) {
        if (Number.isNaN(theta)) violation = true;
        else survey.angles[survey.angleCount++] = theta;
      }
    }
    if (violation) survey.violations++;
  }
  survey.done = true;
  return true;
}

// --- The compact symplectic group USp(2g) ------------------------------------------------

/**
 * The density on [0, π] of an eigenangle of a Haar-random matrix in USp(2g)
 * (its eigenvalues are e^(±iθ₁), …, e^(±iθ_g); this is the density of one of
 * the θ chosen at random): ((2g + 1) − sin((2g + 1)θ)/sin θ)/(2πg). For g = 1
 * it is (2/π) sin²θ, and for g = 2 it is (1/π) sin²θ (1 + 4cos²θ).
 */
export function uspAngleDensity(g: number, theta: number): number {
  const m = 2 * g + 1;
  const s = Math.sin(theta);
  const ratio = Math.abs(s) < 1e-9 ? m : Math.sin(m * theta) / s;
  return (m - ratio) / (2 * Math.PI * g);
}

/** The cumulative distribution of the same eigenangle: (2gθ − ∑ sin(2kθ)/k)/(2πg), summed over k = 1 … g. */
export function uspAngleCdf(g: number, theta: number): number {
  let sum = 0;
  for (let k = 1; k <= g; k++) sum += Math.sin(2 * k * theta) / k;
  return (2 * g * theta - sum) / (2 * Math.PI * g);
}

/**
 * Weyl's integration formula for USp(2g): the joint density of the
 * eigenangles (θ₁, …, θ_g) on [0, π]^g is
 * (1/g!) (2/π)^g ∏ (2cos θ_j − 2cos θ_k)² ∏ sin²θ_j.
 */
export function weylDensity(angles: readonly number[]): number {
  const g = angles.length;
  let density = 1;
  for (let j = 0; j < g; j++) {
    density *= ((2 / Math.PI) * Math.sin(angles[j]) ** 2) / (j + 1);
    for (let k = j + 1; k < g; k++) density *= (2 * Math.cos(angles[j]) - 2 * Math.cos(angles[k])) ** 2;
  }
  return density;
}

/** An upper bound for the USp(4) Weyl density, for rejection sampling (its maximum is 128/(27π²) ≈ 0.4803). */
const USP4_DENSITY_BOUND = 0.49;

/**
 * The eigenangles of a Haar-random matrix in USp(2g), g = 1 or 2. For g = 1
 * the group is SU(2), a 3-sphere: a uniform point on the sphere is drawn and
 * half its trace is cos θ. For g = 2 the pair of angles is drawn from the
 * Weyl density by rejection.
 */
export function sampleUspAngles(g: 1 | 2, rng: Rng): number[] {
  if (g === 1) {
    const w = rng.gaussian();
    const x = rng.gaussian();
    const y = rng.gaussian();
    const z = rng.gaussian();
    return [Math.acos(w / Math.sqrt(w * w + x * x + y * y + z * z))];
  }
  for (;;) {
    const angles = [Math.PI * rng.uniform(), Math.PI * rng.uniform()];
    if (USP4_DENSITY_BOUND * rng.uniform() < weylDensity(angles)) return angles;
  }
}

/**
 * The Kolmogorov–Smirnov distance between a sample and a distribution: the
 * largest gap between the fraction of the sample at or below x and cdf(x).
 * Sorts a copy of the sample.
 */
export function ksDistance(sample: ArrayLike<number>, cdf: (x: number) => number, count = sample.length): number {
  if (count === 0) return NaN;
  const sorted = Float64Array.from({ length: count }, (_, i) => sample[i]).sort();
  let distance = 0;
  for (let i = 0; i < count; i++) {
    // Ties: compare just below the first of a run and at the last of it.
    if (i > 0 && sorted[i] === sorted[i - 1]) continue;
    let last = i;
    while (last + 1 < count && sorted[last + 1] === sorted[i]) last++;
    const expected = cdf(sorted[i]);
    distance = Math.max(distance, Math.abs(expected - i / count), Math.abs((last + 1) / count - expected));
  }
  return distance;
}
