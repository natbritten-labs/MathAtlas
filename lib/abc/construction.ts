/**
 * Infinitely many hits: the family 1 + (x^(2^k) − 1) = x^(2^k) for an odd prime x.
 *
 * b = x^(2^k) − 1 factors as (x − 1)(x + 1)(x² + 1)(x⁴ + 1)···(x^(2^(k−1)) + 1). Each factor
 * x^(2^j) + 1 with j ≥ 1 is 2 more than a multiple of 4, so it contributes exactly one factor of 2,
 * and v₂(b) = v₂(x − 1) + v₂(x + 1) + k − 1 (the “lifting the exponent” lemma). For x = 3 that is
 * k + 2. So 2^(k+2) | b, rad(b) ≤ 2·b/2^(k+2), and rad(abc) = 3·rad(b) ≤ 3b/2^(k+1) < c for k ≥ 1:
 * a hit every time. The quality, though, tends to 1, which is why the conjecture needs its ε.
 *
 * Everything that grows (c has 2^k·log₁₀ x digits) is handled through logarithms; BigInt is used
 * only for the factors small enough to factor.
 */
import { ln, ONE, TWO } from './bigint';
import { factor, type PrimePower } from './factor';

export const FAMILY_BASES = [3, 5, 7] as const;
export type FamilyBase = (typeof FAMILY_BASES)[number];
export const MAX_K = 14;
/** Factors x^(2^j) + 1 with j above this are not attempted (they have hundreds of digits). */
export const MAX_FACTOR_J = 8;
/** Rho budget per factor; enough for every factor with j ≤ 5 and several beyond. */
export const FACTOR_BUDGET = 150_000;

function v2Number(n: number): number {
  let v = 0;
  while (n % 2 === 0 && n > 0) {
    n /= 2;
    v++;
  }
  return v;
}

/** v₂(x^(2^k) − 1) for odd x and k ≥ 1. */
export function v2OfFamilyB(x: number, k: number): number {
  if (k < 1) return v2Number(x - 1);
  return v2Number(x - 1) + v2Number(x + 1) + k - 1;
}

/** One link of the factor tree of b: x − 1 (j = −1) or x^(2^j) + 1. */
export interface TreeFactor {
  /** −1 for x − 1, otherwise j in x^(2^j) + 1. */
  j: number;
  digits: number;
  /** ln of the factor. */
  lnValue: number;
  /** Power of 2 dividing it. */
  v2: number;
  /** Exact factorisation when attempted and complete. */
  factors: PrimePower[] | null;
  /** Odd prime factors found (when attempted), and the unsplit cofactor (1 if none). */
  attempted: boolean;
  cofactor: bigint;
}

const treeCache = new Map<string, TreeFactor>();

/** ln(x^(2^j) + 1), accurate also for huge j. */
function lnFermatLike(x: number, j: number): number {
  const big = Math.pow(2, j) * Math.log(x);
  return big + Math.log1p(Math.exp(-big));
}

/**
 * The factor x^(2^j) + 1 (or x − 1 for j = −1), factored when j ≤ MAX_FACTOR_J and `attempt`.
 * Results are cached, so the cost is paid once per page.
 */
export function treeFactor(x: number, j: number, attempt = true): TreeFactor {
  const key = `${x}:${j}:${attempt && j <= MAX_FACTOR_J}`;
  const cached = treeCache.get(key);
  if (cached) return cached;
  let result: TreeFactor;
  if (j < 0) {
    const n = x - 1;
    const f = factor(BigInt(n));
    result = { j, digits: String(n).length, lnValue: Math.log(n), v2: v2Number(n), factors: f.factors, attempted: true, cofactor: ONE };
  } else {
    const lnValue = lnFermatLike(x, j);
    const digits = Math.floor(Math.pow(2, j) * Math.log10(x)) + 1;
    const v2 = j === 0 ? v2Number(x + 1) : 1;
    if (attempt && j <= MAX_FACTOR_J) {
      const value = BigInt(x) ** (TWO ** BigInt(j)) + ONE;
      const f = factor(value, FACTOR_BUDGET);
      // When incomplete, factors holds the primes found so far and cofactor the unsplit rest.
      result = { j, digits, lnValue, v2, factors: f.factors, attempted: true, cofactor: f.cofactor };
    } else {
      result = { j, digits, lnValue, v2, factors: null, attempted: false, cofactor: ONE };
    }
  }
  treeCache.set(key, result);
  return result;
}

export interface FamilyMember {
  x: number;
  k: number;
  /** ln c = 2^k ln x. */
  lnC: number;
  digitsC: number;
  v2: number;
  /** ln of the simple bound rad(abc) ≤ x · 2 · b / 2^v₂(b). */
  lnRadBound: number;
  /** Quality guaranteed by the simple bound: ln c / ln(bound). */
  qualityLowerBound: number;
  /** ln of c / rad(abc) guaranteed by the simple bound: (v₂ − 1) ln 2 − ln x (roughly). */
  lnRatioLowerBound: number;
}

/** The member with exponent 2^k, through logarithms only (k up to about 1000 stays finite). */
export function familyMember(x: number, k: number): FamilyMember {
  const kk = Math.max(0, Math.min(1000, Math.floor(Number.isFinite(k) ? k : 0)));
  const lnC = Math.pow(2, kk) * Math.log(x);
  const v2 = v2OfFamilyB(x, kk);
  // ln(c/rad bound) = (v₂ − 1) ln 2 − ln x − ln(b/c), written so that nothing cancels for large k.
  const lnRatio = (v2 - 1) * Math.LN2 - Math.log(x) - Math.log1p(-Math.exp(-lnC));
  const lnRadBound = lnC - lnRatio;
  return {
    x,
    k: kk,
    lnC,
    digitsC: Math.floor(lnC / Math.LN10) + 1,
    v2,
    lnRadBound,
    qualityLowerBound: lnC / lnRadBound,
    lnRatioLowerBound: lnRatio,
  };
}

export interface FamilyRadical {
  /** ln of the best upper bound on rad(abc) from the factors found. */
  lnRadUpper: number;
  /** Exact when every factor of b was split. */
  exact: boolean;
  /** The exact radical, when exact and small enough to hold. */
  rad: bigint | null;
  quality: number;
  tree: TreeFactor[];
}

/**
 * rad(abc) for the member x^(2^k): a = 1, so rad(abc) = x · rad(b), and rad(b) is 2 times the
 * product of the odd primes of the tree factors (they share no odd prime: x^(2^i) + 1 and
 * x^(2^j) + 1 have gcd 2). An unsplit cofactor or an unattempted factor counts at full size,
 * which still gives an upper bound on the radical, and so a lower bound on the quality.
 */
export function familyRadical(x: number, k: number, attempt = true): FamilyRadical {
  const kk = Math.max(1, Math.min(MAX_K, Math.floor(Number.isFinite(k) ? k : 1)));
  const tree: TreeFactor[] = [treeFactor(x, -1, attempt)];
  for (let j = 0; j < kk; j++) tree.push(treeFactor(x, j, attempt));
  const oddPrimes = new Set<bigint>();
  let lnUnknown = 0;
  let exact = true;
  for (const t of tree) {
    if (!t.attempted || t.factors === null) {
      lnUnknown += t.lnValue - t.v2 * Math.LN2;
      exact = false;
      continue;
    }
    for (const { p } of t.factors) if (p !== TWO) oddPrimes.add(p);
    if (t.cofactor > ONE) {
      exact = false;
      lnUnknown += ln(t.cofactor);
    }
  }
  let known = BigInt(x) * TWO;
  for (const p of oddPrimes) if (p !== BigInt(x)) known *= p;
  const lnRadUpper = ln(known) + lnUnknown;
  const lnC = Math.pow(2, kk) * Math.log(x);
  return { lnRadUpper, exact, rad: exact ? known : null, quality: lnC / lnRadUpper, tree };
}

/** The smallest k for which the simple bound guarantees c > K · rad(abc). */
export function firstKBeating(x: number, K: number): number {
  if (!(K > 0) || !Number.isFinite(K)) return 1;
  for (let k = 1; k <= 1000; k++) if (familyMember(x, k).lnRatioLowerBound > Math.log(K)) return k;
  return 1000;
}
