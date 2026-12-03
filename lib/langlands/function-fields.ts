/**
 * The middle column of Weil's Rosetta stone: arithmetic over F_q[t] and on
 * curves over finite fields, where the analogues of the hard theorems and
 * conjectures about whole numbers can be computed and checked.
 *
 *  - Polynomials over F_p as "numbers": trial-division factorisation, a sieve
 *    of Eratosthenes for irreducibles, Gauss's exact count, and the zeta
 *    function of F_q[t] next to Riemann's.
 *  - The zeta function of a curve y² = f(x) of genus 1 or 2 over F_p, built
 *    from brute-force point counts over F_p and F_(p²), with its zeros.
 *  - Local expansions (p-adic digits, power series over F_p).
 *  - Integer monodromy matrices for loops on a sphere with three punctures.
 *
 * Polynomials are coefficient arrays, constant term first, as in polymod.ts.
 */

import { factorize, invmod, mod, quadraticCharacterTable } from './arith';
import type { Curve } from './elliptic';
import { extensionField, type ExtensionField } from './finite-fields';
import { degree, factorPattern, monic, polyDivMod, reducePoly, type Poly } from './polymod';

// ---------------------------------------------------------------------------
// Counting irreducible polynomials
// ---------------------------------------------------------------------------

/** The Möbius function: 0 if n has a square factor, else (−1)^(number of primes). */
export function mobius(n: number): number {
  let result = 1;
  for (const [, e] of factorize(n)) {
    if (e > 1) return 0;
    result = -result;
  }
  return result;
}

export function divisors(n: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
  return out;
}

/**
 * Gauss's formula: the number of monic irreducible polynomials of degree n
 * over the field with q elements is (1/n) Σ_{d | n} μ(d) q^(n/d). Exact in
 * doubles while qⁿ < 2⁵³.
 */
export function countIrreducibles(q: number, n: number): number {
  let total = 0;
  for (const d of divisors(n)) total += mobius(d) * q ** (n / d);
  return total / n;
}

/** The main term qⁿ/n: with x = qⁿ this is x / log_q x. */
export function irreducibleMainTerm(q: number, n: number): number {
  return q ** n / n;
}

/**
 * A bound for |count − qⁿ/n|. The error is (1/n)|Σ_{d | n, d > 1} μ(d) q^(n/d)|,
 * at most (1/n)(q^(n/2) + q^(n/2 − 1) + … + q) < (q/(q − 1)) q^(n/2)/n ≤ 2q^(n/2)/n.
 */
export function irreducibleErrorBound(q: number, n: number): number {
  return (2 * q ** (n / 2)) / n;
}

/** The monic polynomial of degree d whose lower coefficients are the base-p digits of `code`. */
export function polyFromCode(p: number, d: number, code: number): Poly {
  const f: number[] = [];
  let c = code;
  for (let i = 0; i < d; i++) {
    f.push(c % p);
    c = Math.floor(c / p);
  }
  f.push(1);
  return f;
}

/** Inverse of polyFromCode: the lower coefficients of a monic polynomial read as a number in base p. */
export function codeOfPoly(f: readonly number[], p: number): number {
  let code = 0;
  for (let i = f.length - 2; i >= 0; i--) code = code * p + mod(f[i], p);
  return code;
}

export interface IrreducibleSieve {
  p: number;
  maxDegree: number;
  /** flags[d][code] is 1 when polyFromCode(p, d, code) is irreducible (d ≥ 1). */
  flags: Uint8Array[];
}

/**
 * The sieve of Eratosthenes for F_p[t]: every monic polynomial of degree d
 * starts as a candidate, and every product g·h of an irreducible g of degree
 * at most d/2 with a monic h is crossed out. No formula is used.
 */
export function sieveIrreducibles(p: number, maxDegree: number): IrreducibleSieve {
  const flags: Uint8Array[] = [new Uint8Array(0)];
  for (let d = 1; d <= maxDegree; d++) {
    const flag = new Uint8Array(p ** d).fill(1);
    const prod = new Int32Array(d + 1);
    for (let a = 1; 2 * a <= d; a++) {
      const b = d - a;
      const sizeA = p ** a;
      const sizeB = p ** b;
      const g = new Int32Array(a + 1);
      const h = new Int32Array(b + 1);
      g[a] = 1;
      h[b] = 1;
      for (let ca = 0; ca < sizeA; ca++) {
        if (!flags[a][ca]) continue;
        for (let i = 0, c = ca; i < a; i++, c = Math.floor(c / p)) g[i] = c % p;
        for (let cb = 0; cb < sizeB; cb++) {
          for (let i = 0, c = cb; i < b; i++, c = Math.floor(c / p)) h[i] = c % p;
          prod.fill(0);
          for (let i = 0; i <= a; i++) {
            if (g[i] === 0) continue;
            for (let j = 0; j <= b; j++) prod[i + j] += g[i] * h[j];
          }
          let code = 0;
          for (let i = d - 1; i >= 0; i--) code = code * p + (prod[i] % p);
          flag[code] = 0;
        }
      }
    }
    flags.push(flag);
  }
  return { p, maxDegree, flags };
}

/** How many irreducibles of degree d the sieve found. */
export function sieveCount(sieve: IrreducibleSieve, d: number): number {
  let n = 0;
  const flag = sieve.flags[d];
  for (let i = 0; i < flag.length; i++) n += flag[i];
  return n;
}

/** The irreducibles of degree d found by the sieve, in order of their codes. */
export function sieveList(sieve: IrreducibleSieve, d: number): Poly[] {
  const out: Poly[] = [];
  const flag = sieve.flags[d];
  for (let code = 0; code < flag.length; code++) if (flag[code]) out.push(polyFromCode(sieve.p, d, code));
  return out;
}

export interface PolyFactor {
  factor: Poly;
  exponent: number;
}

/**
 * Full factorisation of f over F_p by trial division, the way one factors a
 * whole number: try every monic polynomial in order of degree, and divide it
 * out as often as it goes. Whatever divides at that stage is irreducible,
 * because its own factors would have been removed already. `unit` is the
 * leading coefficient; the factors are monic. Meant for small p and degree.
 */
export function factorPolynomial(f: readonly number[], p: number): { unit: number; factors: PolyFactor[] } {
  const g = reducePoly(f, p);
  if (g.length === 0) return { unit: 0, factors: [] };
  const unit = g[g.length - 1];
  let rest = monic(g, p);
  const factors: PolyFactor[] = [];
  for (let d = 1; 2 * d <= degree(rest); d++) {
    const size = p ** d;
    for (let code = 0; code < size && 2 * d <= degree(rest); code++) {
      const candidate = polyFromCode(p, d, code);
      let exponent = 0;
      while (degree(rest) >= d) {
        const { quotient, remainder } = polyDivMod(rest, candidate, p);
        if (remainder.length > 0) break;
        rest = quotient;
        exponent++;
      }
      if (exponent > 0) factors.push({ factor: candidate, exponent });
    }
  }
  if (degree(rest) >= 1) {
    const last = factors[factors.length - 1];
    if (last && last.factor.length === rest.length && last.factor.every((c, i) => c === rest[i])) last.exponent++;
    else factors.push({ factor: rest, exponent: 1 });
  }
  return { unit, factors };
}

// ---------------------------------------------------------------------------
// The integers, for comparison
// ---------------------------------------------------------------------------

const EULER_GAMMA = 0.5772156649015329;

/** The logarithmic integral li(x) for x > 1, by Ramanujan's rapidly convergent series. */
export function logIntegral(x: number): number {
  if (x <= 1) return NaN;
  const u = Math.log(x);
  let sum = 0;
  let term = 1;
  for (let k = 1; k < 400; k++) {
    term *= u / k;
    sum += term / k;
    if (term / k < 1e-17 * Math.abs(sum)) break;
  }
  return EULER_GAMMA + Math.log(u) + sum;
}

/** π(x): how many entries of the sorted list `primes` are at most x. */
export function primePi(primes: readonly number[], x: number): number {
  let lo = 0;
  let hi = primes.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (primes[mid] <= x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Riemann's ζ(s) for real s > 1, by Euler–Maclaurin summation. */
export function riemannZeta(s: number): number {
  const N = 20;
  let sum = 0;
  for (let n = 1; n < N; n++) sum += n ** -s;
  return (
    sum +
    N ** (1 - s) / (s - 1) +
    N ** -s / 2 +
    (s * N ** (-s - 1)) / 12 -
    (s * (s + 1) * (s + 2) * N ** (-s - 3)) / 720 +
    (s * (s + 1) * (s + 2) * (s + 3) * (s + 4) * N ** (-s - 5)) / 30240
  );
}

/** 1 + 2^(−s) + … + N^(−s). */
export function riemannPartialSum(s: number, N: number): number {
  let sum = 0;
  for (let n = 1; n <= N; n++) sum += n ** -s;
  return sum;
}

/** The Euler product ∏ (1 − p^(−s))^(−1) over the given primes that are at most N. */
export function riemannEulerProduct(s: number, primes: readonly number[], N: number): number {
  let product = 1;
  for (const p of primes) {
    if (p > N) break;
    product /= 1 - p ** -s;
  }
  return product;
}

// ---------------------------------------------------------------------------
// The zeta function of F_q[t]
// ---------------------------------------------------------------------------

/**
 * Σ |f|^(−s) over monic f of degree at most D. There are qⁿ monic polynomials
 * of degree n, each of size qⁿ, so the sum is 1 + u + … + u^D with u = q^(1−s).
 */
export function polynomialZetaPartialSum(q: number, s: number, maxDegree: number): number {
  const u = q ** (1 - s);
  let sum = 0;
  let term = 1;
  for (let n = 0; n <= maxDegree; n++) {
    sum += term;
    term *= u;
  }
  return sum;
}

/**
 * The Euler product over the irreducibles of degree at most D:
 * ∏_{d ≤ D} (1 − q^(−ds))^(−N_d), with N_d from Gauss's formula.
 */
export function polynomialZetaEulerProduct(q: number, s: number, maxDegree: number): number {
  let logProduct = 0;
  for (let d = 1; d <= maxDegree; d++) logProduct -= countIrreducibles(q, d) * Math.log1p(-(q ** (-d * s)));
  return Math.exp(logProduct);
}

/** The closed form 1/(1 − q^(1−s)), valid for s > 1: it is never zero. */
export function polynomialZeta(q: number, s: number): number {
  return 1 / (1 - q ** (1 - s));
}

// ---------------------------------------------------------------------------
// Counting points on y² = f(x)
// ---------------------------------------------------------------------------

/**
 * For an odd prime p: does y² = f(x) stay a smooth curve of the same genus
 * modulo p? It does when the degree of f does not drop and f has no repeated
 * root modulo p.
 */
export function isGoodPrime(f: readonly number[], p: number): boolean {
  if (p < 3) return false;
  const pattern = factorPattern(f, p);
  return !pattern.degreeDrops && pattern.squarefree;
}

/**
 * The points of y² = f(x) over F_p for f of odd degree, including the single
 * point at infinity: 1 + Σ_x (1 + χ(f(x))), with χ the quadratic character.
 */
export function countPointsBase(f: readonly number[], p: number): number {
  const g = f.map((c) => mod(c, p));
  const chi = quadraticCharacterTable(p);
  let count = 1;
  for (let x = 0; x < p; x++) {
    let v = 0;
    for (let i = g.length - 1; i >= 0; i--) v = (v * x + g[i]) % p;
    count += 1 + chi[v];
  }
  return count;
}

/**
 * The norm a^(p+1) of an element a = c₀ + c₁t of F_(p²), computed directly:
 * with t² + m₁t + m₀ = 0 it is c₀² − m₁c₀c₁ + m₀c₁², an element of F_p.
 */
export function normToBase(field: ExtensionField, a: number): number {
  const { p, modulus } = field;
  const c0 = a % p;
  const c1 = Math.floor(a / p);
  return mod(c0 * c0 - modulus[1] * c0 * c1 + modulus[0] * c1 * c1, p);
}

/** A resumable count of the points of y² = f(x) over F_(p²). */
export interface QuadraticCounter {
  field: ExtensionField;
  /** How many x have been dealt with, out of field.q. */
  xDone: number;
  /** Points so far, including the point at infinity. */
  count: number;
  /** Work until done or until `budgetMs` has passed; returns true while x remain. */
  step(budgetMs: number): boolean;
}

/**
 * Count over F_(p²) by trying every x: a non-zero value f(x) is a square in
 * F_(p²) exactly when its norm is a square in F_p.
 */
export function createQuadraticCounter(f: readonly number[], p: number): QuadraticCounter {
  const field = extensionField(p, 2);
  const g = f.map((c) => mod(c, p));
  const chi = quadraticCharacterTable(p);
  const counter: QuadraticCounter = {
    field,
    xDone: 0,
    count: 1,
    step(budgetMs: number) {
      const start = typeof performance !== 'undefined' ? performance.now() : 0;
      while (counter.xDone < field.q) {
        const end = Math.min(field.q, counter.xDone + 256);
        for (let x = counter.xDone; x < end; x++) {
          let v = 0;
          for (let i = g.length - 1; i >= 0; i--) v = field.add(field.mul(v, x), g[i]);
          counter.count += v === 0 ? 1 : 1 + chi[normToBase(field, v)];
        }
        counter.xDone = end;
        if (typeof performance !== 'undefined' && performance.now() - start >= budgetMs) break;
      }
      return counter.xDone < field.q;
    },
  };
  return counter;
}

/** The whole count over F_(p²) in one go (for tests and small p). */
export function countPointsQuadratic(f: readonly number[], p: number): number {
  const counter = createQuadraticCounter(f, p);
  while (counter.step(Infinity));
  return counter.count;
}

/**
 * The count over F_(p³), by Euler's criterion in the field itself: a non-zero
 * a is a square exactly when a^((q−1)/2) = 1. Slow; used to check predictions
 * for small p.
 */
export function countPointsCubic(f: readonly number[], p: number): number {
  const field = extensionField(p, 3);
  const g = f.map((c) => mod(c, p));
  const half = (field.q - 1) / 2;
  let count = 1;
  for (let x = 0; x < field.q; x++) {
    let v = 0;
    for (let i = g.length - 1; i >= 0; i--) v = field.add(field.mul(v, x), g[i]);
    count += v === 0 ? 1 : field.pow(v, half) === 1 ? 2 : 0;
  }
  return count;
}

/**
 * For odd p, completing the square turns y² + a₁xy + a₃y = x³ + a₂x² + a₄x + a₆
 * into y² = 4x³ + b₂x² + 2b₄x + b₆ with the same number of points.
 */
export function completedSquareCubic(E: Curve): number[] {
  const b2 = E.a1 * E.a1 + 4 * E.a2;
  const b4 = 2 * E.a4 + E.a1 * E.a3;
  const b6 = E.a3 * E.a3 + 4 * E.a6;
  return [b6, 2 * b4, b2, 4];
}

/**
 * A polynomial f with y² = f(x) having the same point counts as E modulo
 * every odd prime: the right-hand side itself when a₁ = a₃ = 0, and the
 * completed square otherwise.
 */
export function rightHandSide(E: Curve): number[] {
  return E.a1 === 0 && E.a3 === 0 ? [E.a6, E.a4, E.a2, 1] : completedSquareCubic(E);
}

// ---------------------------------------------------------------------------
// The zeta function of a curve
// ---------------------------------------------------------------------------

/**
 * The numerator P(T) of Z(T) = P(T)/((1 − T)(1 − pT)), constant term first.
 * Genus 1 needs only N₁: P = 1 − a_pT + pT² with a_p = p + 1 − N₁. Genus 2
 * needs N₁ and N₂: P = 1 + c₁T + c₂T² + pc₁T³ + p²T⁴ with c₁ = N₁ − p − 1 and
 * c₂ = (N₂ − p² − 1 + c₁²)/2.
 */
export function zetaPolynomial(p: number, n1: number, n2?: number): number[] {
  const c1 = n1 - p - 1;
  if (n2 === undefined) return [1, c1, p];
  const c2 = (n2 - p * p - 1 + c1 * c1) / 2;
  return [1, c1, c2, p * c1, p * p];
}

/** P(T) = p^g T^(2g) P(1/(pT)), i.e. coefficient 2g − i is p^(g−i) times coefficient i. */
export function satisfiesFunctionalEquation(P: readonly number[], p: number): boolean {
  const g = (P.length - 1) / 2;
  if (!Number.isInteger(g)) return false;
  for (let i = 0; i <= g; i++) if (P[2 * g - i] !== p ** (g - i) * P[i]) return false;
  return true;
}

/** P(1): for the zeta polynomial of a curve, the number of points of its Jacobian over F_p. */
export function jacobianOrder(P: readonly number[]): number {
  return P.reduce((sum, c) => sum + c, 0);
}

export interface Complex {
  re: number;
  im: number;
}

function complexSqrt(z: Complex): Complex {
  const r = Math.hypot(z.re, z.im);
  const re = Math.sqrt(Math.max(0, (r + z.re) / 2));
  const im = Math.sqrt(Math.max(0, (r - z.re) / 2));
  return { re, im: z.im < 0 ? -im : im };
}

/** The two roots of z² + bz + c with complex b, c. */
function quadraticRoots(b: Complex, c: Complex): [Complex, Complex] {
  const disc = { re: b.re * b.re - b.im * b.im - 4 * c.re, im: 2 * b.re * b.im - 4 * c.im };
  const s = complexSqrt(disc);
  return [
    { re: (-b.re + s.re) / 2, im: (-b.im + s.im) / 2 },
    { re: (-b.re - s.re) / 2, im: (-b.im - s.im) / 2 },
  ];
}

function complexInverse(z: Complex): Complex {
  const n = z.re * z.re + z.im * z.im;
  return { re: z.re / n, im: -z.im / n };
}

/**
 * The roots of P(T) for a polynomial of degree 2 or 4 that satisfies the
 * functional equation. Nothing about their size is assumed. In degree 4,
 * dividing by T² and putting u = pT + 1/T gives u² + c₁u + (c₂ − 2p) = 0;
 * each u then gives two roots, the reciprocals of the roots of
 * α² − uα + p = 0.
 */
export function zetaRoots(P: readonly number[], p: number): Complex[] {
  if (!satisfiesFunctionalEquation(P, p)) throw new Error('Not the shape of a zeta polynomial');
  const us: Complex[] =
    P.length === 3 ? [{ re: -P[1], im: 0 }] : quadraticRoots({ re: P[1], im: 0 }, { re: P[2] - 2 * p, im: 0 });
  const roots: Complex[] = [];
  for (const u of us) {
    for (const alpha of quadraticRoots({ re: -u.re, im: -u.im }, { re: p, im: 0 })) roots.push(complexInverse(alpha));
  }
  return roots;
}

/** The largest value of | |T|·√p − 1 | over the roots: zero when all lie on the circle. */
export function circleDeviation(roots: readonly Complex[], p: number): number {
  return roots.reduce((worst, z) => Math.max(worst, Math.abs(Math.hypot(z.re, z.im) * Math.sqrt(p) - 1)), 0);
}

/**
 * The zeros of the zeta function in the s-plane, where T = p^(−s): each root
 * T gives s = −(ln|T| + i(arg T + 2πk))/ln p for every whole number k. Returns
 * those with imaginary part in [imMin, imMax].
 */
export function zerosInSPlane(roots: readonly Complex[], p: number, imMin: number, imMax: number): Complex[] {
  const lnp = Math.log(p);
  const period = (2 * Math.PI) / lnp;
  const out: Complex[] = [];
  for (const z of roots) {
    const re = -Math.log(Math.hypot(z.re, z.im)) / lnp;
    const base = -Math.atan2(z.im, z.re) / lnp;
    const first = Math.ceil((imMin - base) / period);
    for (let k = first; base + k * period <= imMax; k++) out.push({ re, im: base + k * period });
  }
  return out;
}

/**
 * α₁^k + … + α_(2g)^k for k = 0 … maxK, where P(T) = ∏(1 − α_iT), from the
 * whole-number coefficients of P by Newton's identities.
 */
export function frobeniusPowerSums(P: readonly number[], maxK: number): bigint[] {
  const n = P.length - 1;
  // Elementary symmetric functions: P(T) = Σ (−1)^i e_i T^i.
  const e = P.map((c, i) => BigInt(i % 2 === 0 ? c : -c));
  const sums: bigint[] = [BigInt(n)];
  for (let k = 1; k <= maxK; k++) {
    let s = BigInt(0);
    for (let i = 1; i < k && i <= n; i++) s += (i % 2 === 1 ? e[i] : -e[i]) * sums[k - i];
    if (k <= n) s += BigInt(k) * (k % 2 === 1 ? e[k] : -e[k]);
    sums.push(s);
  }
  return sums;
}

/** N_k = p^k + 1 − (α₁^k + … + α_(2g)^k) for k = 1 … maxK (index 0 is unused and set to 0). */
export function predictedCounts(P: readonly number[], p: number, maxK: number): bigint[] {
  const sums = frobeniusPowerSums(P, maxK);
  const out: bigint[] = [BigInt(0)];
  let power = BigInt(1);
  for (let k = 1; k <= maxK; k++) {
    power *= BigInt(p);
    out.push(power + BigInt(1) - sums[k]);
  }
  return out;
}

/**
 * Imaginary parts of the first ten zeros of the Riemann zeta function on the
 * line Re s = ½ (standard tabulated values; the tests check that ζ really is
 * tiny at each one).
 */
export const RIEMANN_ZEROS: readonly number[] = [
  14.134725, 21.02204, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832,
];

// ---------------------------------------------------------------------------
// Local expansions
// ---------------------------------------------------------------------------

/**
 * The first `count` digits of the fraction num/den in the p-adic numbers
 * (p must not divide den): num/den = d₀ + d₁p + d₂p² + … with 0 ≤ d_i < p.
 */
export function padicDigits(num: number, den: number, p: number, count: number): number[] {
  const inverse = invmod(mod(den, p), p);
  if (inverse === null) throw new Error('The denominator is divisible by p');
  const digits: number[] = [];
  let x = num;
  for (let i = 0; i < count; i++) {
    const d = mod(x * inverse, p);
    digits.push(d);
    x = (x - d * den) / p;
  }
  return digits;
}

/**
 * The first `count` coefficients of the power series of num/den over F_p in
 * powers of t (den must have a non-zero constant term).
 */
export function powerSeriesMod(num: readonly number[], den: readonly number[], p: number, count: number): number[] {
  const inverse = invmod(mod(den[0] ?? 0, p), p);
  if (inverse === null) throw new Error('The denominator vanishes at t = 0');
  const out: number[] = [];
  for (let n = 0; n < count; n++) {
    let v = num[n] ?? 0;
    for (let i = 1; i <= n && i < den.length; i++) v -= den[i] * out[n - i];
    out.push(mod(mod(v, p) * inverse, p));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Monodromy on the sphere with three punctures
// ---------------------------------------------------------------------------

/** A 2 × 2 matrix [a, b, c, d] = (a b; c d). */
export type Matrix2 = readonly [number, number, number, number];

export const IDENTITY2: Matrix2 = [1, 0, 0, 1];

export function matMul(m: Matrix2, n: Matrix2): Matrix2 {
  return [
    m[0] * n[0] + m[1] * n[2],
    m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2],
    m[2] * n[1] + m[3] * n[3],
  ];
}

export function matDet(m: Matrix2): number {
  return m[0] * m[3] - m[1] * m[2];
}

/** The inverse of a matrix of determinant 1. */
export function matInverse(m: Matrix2): Matrix2 {
  if (matDet(m) !== 1) throw new Error('Determinant is not 1');
  // The || 0 turns −0 into 0.
  return [m[3], -m[1] || 0, -m[2] || 0, m[0]];
}

export function matApply(m: Matrix2, v: readonly [number, number]): [number, number] {
  return [m[0] * v[0] + m[1] * v[1], m[2] * v[0] + m[3] * v[1]];
}

export function matEquals(m: Matrix2, n: Matrix2): boolean {
  return m.every((x, i) => x === n[i]);
}

export type Puncture = 'A' | 'B' | 'C';
export const PUNCTURES: readonly Puncture[] = ['A', 'B', 'C'];

const M_A: Matrix2 = [1, 2, 0, 1];
const M_B: Matrix2 = [1, 0, -2, 1];

/**
 * One matrix for the loop around each puncture, with M_A M_B M_C = 1 (a loop
 * around all three punctures can be slipped off the back of the sphere).
 * M_A and M_B generate the level 2 congruence subgroup up to sign.
 */
export const MONODROMY: Record<Puncture, Matrix2> = {
  A: M_A,
  B: M_B,
  C: matInverse(matMul(M_A, M_B)),
};

/**
 * Cancel adjacent inverse pairs in a word of loops. Capital letters are
 * anticlockwise loops around A, B, C; lower-case letters are their inverses.
 */
export function reduceWord(word: string): string {
  const out: string[] = [];
  for (const ch of word) {
    const top = out[out.length - 1];
    if (top !== undefined && top !== ch && top.toUpperCase() === ch.toUpperCase()) out.pop();
    else out.push(ch);
  }
  return out.join('');
}

/** The matrix of a word of loops: the product of the letters' matrices, in the order written. */
export function monodromyOf(word: string): Matrix2 {
  let m: Matrix2 = IDENTITY2;
  for (const ch of word) {
    const upper = ch.toUpperCase();
    if (upper !== 'A' && upper !== 'B' && upper !== 'C') throw new Error(`Unknown loop ${ch}`);
    const base = MONODROMY[upper];
    m = matMul(m, ch === upper ? base : matInverse(base));
  }
  return m;
}

export interface PuncturePosition {
  id: Puncture;
  x: number;
  y: number;
}

/**
 * Which loops a straight move from `from` to `to` completes, in screen
 * coordinates (y downwards). A cut hangs straight down from each puncture;
 * crossing a cut from left to right is one anticlockwise turn around that
 * puncture as seen from a base point above them all, and right to left is
 * its inverse.
 */
export function crossingLetters(
  from: readonly [number, number],
  to: readonly [number, number],
  punctures: readonly PuncturePosition[],
): string {
  const hits: Array<{ t: number; letter: string }> = [];
  for (const q of punctures) {
    const a = from[0] - q.x;
    const b = to[0] - q.x;
    if (a < 0 === b < 0) continue;
    const t = a / (a - b);
    const y = from[1] + t * (to[1] - from[1]);
    if (y > q.y) hits.push({ t, letter: b > a ? q.id : q.id.toLowerCase() });
  }
  return hits
    .sort((u, v) => u.t - v.t)
    .map((h) => h.letter)
    .join('');
}
