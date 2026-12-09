/**
 * Degeneracy: when a ratio of two distinct characteristic roots is a root of unity.
 *
 * Exact test. Let r(x) be the square-free part of the characteristic polynomial with any factor x
 * removed, so its roots λ₁, …, λ_d are the distinct nonzero roots. With C the companion matrix of
 * r, the polynomial P_m = det(xI − Cᵐ) has roots λ₁ᵐ, …, λ_dᵐ. Two distinct roots have λᵢᵐ = λⱼᵐ,
 * that is λᵢ/λⱼ is an m-th root of unity, exactly when P_m has a repeated root, which is a gcd
 * computation in ℤ[x]. A ratio of two roots has degree at most d(d − 1) over ℚ, so a root-of-unity
 * ratio has order m with φ(m) ≤ d(d − 1), and only those m need testing. Everything is in BigInt.
 *
 * Berstel and Mignotte (1976) showed that this is decidable; the test here is the direct version.
 */
import { ZERO } from './bigint';
import { type Complex, cabs, carg, cdiv } from './complex';
import { type Poly, charPolyOfMatrix, degree, isSquarefree, ordersWithTotientAtMost, squarefreePart, trim } from './poly';
import { type Recurrence, charPoly, companion, matPow, order, terms } from './recurrence';
import { type Root, polyRoots } from './roots';

/** The characteristic polynomial with every factor x removed. */
export function nonzeroPart(p: Poly): Poly {
  const t = trim(p);
  let i = 0;
  while (i < t.length && t[i] === ZERO) i++;
  return t.slice(i);
}

/** Recurrence coefficients a₁, …, a_d of a monic polynomial: the inverse of charPoly. */
export function coeffsOfMonic(p: Poly): bigint[] {
  const d = p.length - 1;
  return Array.from({ length: d }, (_, i) => -p[d - 1 - i]);
}

/** det(xI − Cᵐ) for the companion matrix C of a monic polynomial: the polynomial whose roots are the m-th powers. */
function powerPolynomial(p: Poly, m: number): Poly {
  if (degree(p) < 1) return p;
  return charPolyOfMatrix(matPow(companion(coeffsOfMonic(p)), m));
}

/** The orders m to test for a polynomial with d distinct nonzero roots. */
export function candidateOrders(d: number): number[] {
  if (d < 2) return [];
  return ordersWithTotientAtMost(d * (d - 1)).filter((m) => m >= 2);
}

/** True when two distinct roots of the square-free monic p have λᵢᵐ = λⱼᵐ. */
export function collidesAt(p: Poly, m: number): boolean {
  return !isSquarefree(powerPolynomial(p, m));
}

/**
 * Exact search for a root-of-unity ratio among the distinct nonzero roots of a characteristic
 * polynomial. Returns the smallest m with a collision, or null when the recurrence is non-degenerate.
 */
export function firstCollision(charPolynomial: Poly): number | null {
  const r = squarefreePart(nonzeroPart(charPolynomial));
  const d = degree(r);
  for (const m of candidateOrders(d)) if (collidesAt(r, m)) return m;
  return null;
}

export const isDegenerate = (coeffs: readonly bigint[]): boolean => firstCollision(charPoly(coeffs)) !== null;

interface RatioPair {
  /** Indices into `roots`. */
  i: number;
  j: number;
  /** The order of λᵢ/λⱼ as a root of unity. */
  order: number;
}

export interface DegeneracyReport {
  /** The distinct nonzero roots, with multiplicities. */
  roots: Root[];
  /** Exact: is some ratio of distinct roots a root of unity? */
  degenerate: boolean;
  /** The smallest m with λᵢᵐ = λⱼᵐ for some i ≠ j, found exactly. */
  firstOrder: number | null;
  /** The pairs and orders, identified numerically and confirmed exactly at each order. */
  pairs: RatioPair[];
  /**
   * The least L such that the subsequences u(Ln + r) are all non-degenerate: their roots λᵢᴸ have
   * no root-of-unity ratios. Verified exactly.
   */
  period: number;
  periodVerified: boolean;
}

function rootOfUnityOrder(z: Complex, orders: readonly number[]): number | null {
  if (Math.abs(cabs(z) - 1) > 1e-8) return null;
  const t = carg(z) / (2 * Math.PI);
  for (const m of orders) {
    const x = m * t;
    if (Math.abs(x - Math.round(x)) < 1e-7) return m;
  }
  return null;
}

const gcdNum = (a: number, b: number): number => (b === 0 ? a : gcdNum(b, a % b));
const lcmNum = (a: number, b: number): number => (a / gcdNum(a, b)) * b;

/** Is the polynomial whose roots are λᵢᴸ free of root-of-unity ratios? Exact. */
function nonDegenerateAfter(r: Poly, L: number): boolean {
  return firstCollision(powerPolynomial(r, L)) === null;
}

export function analyseDegeneracy(coeffs: readonly bigint[]): DegeneracyReport {
  const p = nonzeroPart(charPoly(coeffs));
  const r = squarefreePart(p);
  const d = degree(r);
  const roots = polyRoots(p);
  const orders = candidateOrders(d);
  let firstOrder: number | null = null;
  for (const m of orders) {
    if (collidesAt(r, m)) {
      firstOrder = m;
      break;
    }
  }
  if (firstOrder === null) return { roots, degenerate: false, firstOrder: null, pairs: [], period: 1, periodVerified: true };

  const pairs: RatioPair[] = [];
  const confirmed = new Map<number, boolean>();
  for (let i = 0; i < roots.length; i++) {
    for (let j = i + 1; j < roots.length; j++) {
      const m = rootOfUnityOrder(cdiv(roots[i].z, roots[j].z), orders);
      if (m === null) continue;
      if (!confirmed.has(m)) confirmed.set(m, collidesAt(r, m));
      if (confirmed.get(m)) pairs.push({ i, j, order: m });
    }
  }
  let L = pairs.reduce((acc, pr) => lcmNum(acc, pr.order), 1);
  let verified = L > 1 && L <= 5000 && nonDegenerateAfter(r, L);
  if (verified) {
    // Minimality: no proper divisor of L works.
    for (let q = 1; q < L; q++) {
      if (L % q === 0 && nonDegenerateAfter(r, q)) {
        L = q;
        break;
      }
    }
  } else {
    // Numerical identification failed: fall back to the first exact order and its multiples.
    L = firstOrder;
    for (let mult = 1; mult <= 12 && !verified; mult++) {
      if (nonDegenerateAfter(r, firstOrder * mult)) {
        L = firstOrder * mult;
        verified = true;
      }
    }
  }
  return { roots, degenerate: true, firstOrder, pairs, period: L, periodVerified: verified };
}

/**
 * The subsequence v(n) = u(Ln + r) as a recurrence of the same order k: its characteristic
 * polynomial is det(xI − Mᴸ) for the companion matrix M, and its starting values are
 * u(r), u(r + L), …, u(r + (k − 1)L).
 */
export function subsequence(rec: Recurrence, L: number, r: number): Recurrence {
  const k = order(rec);
  const P = charPolyOfMatrix(matPow(companion(rec.coeffs), L));
  const values = terms(rec, r + (k - 1) * L + 1, 1e6).values;
  return { coeffs: coeffsOfMonic(P), init: Array.from({ length: k }, (_, i) => values[r + i * L]) };
}

export interface ZeroStructure {
  period: number;
  /**
   * Residues r mod L on which u vanishes identically from `progressionsFrom` on: every n ≡ r (mod L)
   * with n ≥ progressionsFrom is a zero.
   */
  progressions: number[];
  /**
   * The length of the initial transient: the multiplicity s of the root 0 (the last s coefficients
   * are 0), or 0 when the characteristic polynomial is xᵏ. The root 0 contributes only to u(0), …,
   * u(s − 1); from n = s on, u satisfies the recurrence of order k − s with the root removed.
   */
  progressionsFrom: number;
  /** Zeros found up to the search limit outside the progressions (including any in the transient). */
  isolated: number[];
  searchedTo: number;
  identicallyZero: boolean;
  /**
   * When every coefficient is 0 (characteristic polynomial xᵏ), u(n) = 0 for every n from this index
   * on: a whole tail of zeros, which the degeneracy test (on the nonzero roots) cannot see.
   */
  eventuallyZeroFrom: number | null;
  degeneracy: DegeneracyReport;
}

/**
 * The Skolem–Mahler–Lech decomposition, computed: the period L, the residues where the sequence
 * vanishes identically (each is a whole arithmetic progression, proved by consecutive zeros of the
 * subsequence), and the other zeros up to `limit`. Whether the isolated list is complete is exactly
 * the question nobody can answer in general.
 *
 * A root at 0 of multiplicity s < k only shapes the first s terms, so each residue class is tested
 * from its first index n₀ ≥ s: the subsequence u(n₀ + mL) satisfies a recurrence of order k − s,
 * and k − s consecutive zeros of it force the rest.
 */
export function zeroStructure(rec: Recurrence, limit = 400): ZeroStructure {
  const k = order(rec);
  const degeneracy = analyseDegeneracy(rec.coeffs);
  const L = degeneracy.period;
  let s = 0;
  while (s < k && rec.coeffs[k - 1 - s] === ZERO) s++;
  const from = s < k ? s : 0;
  const tailOrder = k - from;
  const run = terms(rec, Math.max(limit, from + (tailOrder + 1) * L), 4000);
  const values = run.values;
  const identicallyZero = rec.init.every((v) => v === ZERO);
  const progressions: number[] = [];
  for (let r = 0; r < L; r++) {
    const start = r >= from ? r : r + Math.ceil((from - r) / L) * L;
    let allZero = true;
    for (let i = 0; i < tailOrder; i++) {
      const idx = start + i * L;
      if (idx >= values.length || values[idx] !== ZERO) {
        allZero = false;
        break;
      }
    }
    if (allZero) progressions.push(r);
  }
  const inProgression = new Set(progressions);
  const isolated: number[] = [];
  const searchedTo = Math.min(values.length, limit);
  for (let n = 0; n < searchedTo; n++) if (values[n] === ZERO && !(n >= from && inProgression.has(n % L))) isolated.push(n);
  let eventuallyZeroFrom: number | null = null;
  if (!identicallyZero && rec.coeffs.every((c) => c === ZERO)) {
    let last = k - 1;
    while (rec.init[last] === ZERO) last--;
    eventuallyZeroFrom = last + 1;
  }
  return { period: L, progressions, progressionsFrom: from, isolated, searchedTo, identicallyZero, eventuallyZeroFrom, degeneracy };
}
