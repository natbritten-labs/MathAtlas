/**
 * The shape of the dominant roots, and what it means for deciding the Skolem Problem.
 *
 * Every decidability result up to order 4 goes through the roots of largest modulus (and, failing
 * that, of largest p-adic absolute value). Mignotte–Shorey–Tijdeman (1984) and Vereshchagin (1985)
 * showed that zeros can be computed for a non-degenerate sequence when either at most three roots
 * are dominant in modulus, or at some prime p at most two roots are dominant p-adically (the “MSTV
 * class”, in the terminology of the 2026 survey by Bacik, Karimov, Luca, Nieuwveld, Ouaknine,
 * Purser and Worrell). Simple integer sequences of order 5 escape it in exactly one configuration:
 * two complex-conjugate pairs on one circle and a smaller real root, with no prime at which two or
 * fewer roots dominate. This file sorts characteristic polynomials into these shapes.
 *
 * Degeneracy (a ratio of distinct roots that is a root of unity) is found numerically and then
 * confirmed exactly with the gcd test of lib/skolem/degenerate.ts, so a reported degeneracy is
 * always exact. The p-adic dominance count is exact, from the Newton polygon.
 */
import { ZERO, valuation } from './bigint';
import { carg, cabs, cdiv } from './complex';
import { candidateOrders, collidesAt, nonzeroPart } from './degenerate';
import { type Poly, squarefreePart, trim } from './poly';
import { type Root, groupByModulus, polyRoots } from './roots';

export type Shape =
  /** A ratio of two distinct roots is a root of unity: split into subsequences first. */
  | 'degenerate'
  /** One real root (of any multiplicity) is strictly largest: an explicit threshold. */
  | 'single-real'
  /** One conjugate pair is strictly largest: Baker’s theorem. */
  | 'conjugate-pair'
  /** Three roots share the largest modulus (a pair and a real root): still Baker. */
  | 'three-on-circle'
  /** Two conjugate pairs share the largest modulus and nothing else is left: order 4’s hardest case, decidable. */
  | 'two-pairs'
  /** Two conjugate pairs on one circle and smaller roots: the order-5 configuration. */
  | 'two-pairs-and-smaller'
  /** Five or more roots on the largest circle. */
  | 'five-on-circle'
  /** Repeated roots with four dominant roots or more (decidable at order 5: at most four distinct roots). */
  | 'repeated-crowded'
  /** Anything else (orders above 5 with more crowding). */
  | 'other';

export interface ShapeReport {
  shape: Shape;
  roots: Root[];
  /** Number of roots of largest modulus, with multiplicity. */
  dominantCount: number;
  /** True when every root is simple. */
  simple: boolean;
  /** For a degenerate polynomial: the order m of a root-of-unity ratio, confirmed exactly. */
  degenerateOrder: number | null;
  /** The ratio (largest modulus below the dominant one)/(dominant modulus); 0 if none. */
  rho: number;
  /** A prime at which at most two roots are p-adically dominant, or null if none exists. */
  padicPrime: number | null;
}

/**
 * The number of roots of largest p-adic absolute value (smallest valuation) of a monic integer
 * polynomial, read off its Newton polygon: the length of the last segment of the lower convex hull
 * of the points (i, v_p(cᵢ)).
 */
export function padicDominantCount(p: Poly, prime: number): number {
  const t = trim(p);
  const k = t.length - 1;
  const P = BigInt(prime);
  // Slope from (i, vᵢ) to (k, 0) is −vᵢ/(k − i); the last hull edge has the largest slope and reaches
  // the leftmost point attaining it.
  let bestNum = -Infinity; // −vᵢ
  let bestDen = 1; // k − i
  let leftmost = k;
  for (let i = 0; i < k; i++) {
    if (t[i] === ZERO) continue;
    const v = valuation(t[i], P);
    const num = -v;
    const den = k - i;
    // Compare num/den with bestNum/bestDen (dens positive).
    const cmp = bestNum === -Infinity ? 1 : num * bestDen - bestNum * den;
    if (cmp > 0) {
      bestNum = num;
      bestDen = den;
      leftmost = i;
    } else if (cmp === 0 && i < leftmost) leftmost = i;
  }
  return k - leftmost;
}

/** The prime factors of a nonzero integer up to 10⁶ in absolute value (trial division). */
export function primeFactors(n: bigint): number[] {
  let m = Number(n < ZERO ? -n : n);
  const out: number[] = [];
  for (let q = 2; q * q <= m; q++) {
    if (m % q === 0) {
      out.push(q);
      while (m % q === 0) m /= q;
    }
  }
  if (m > 1) out.push(m);
  return out;
}

const ordersCache = new Map<number, number[]>();

/** The orders m a root-of-unity ratio among d distinct nonzero roots could have (cached). */
function ordersFor(d: number): number[] {
  let o = ordersCache.get(d);
  if (!o) {
    o = candidateOrders(d);
    ordersCache.set(d, o);
  }
  return o;
}

/**
 * A root-of-unity ratio among the distinct nonzero roots, found numerically and confirmed by the exact
 * collision test. Returns its order m, or null.
 */
export function quickDegeneracy(p: Poly, roots: readonly Root[]): number | null {
  const nz = roots.filter((r) => r.modulus > 0);
  if (nz.length < 2) return null;
  let r: Poly | null = null;
  const orders = ordersFor(nz.length);
  const tried = new Set<number>();
  for (let i = 0; i < nz.length; i++) {
    for (let j = i + 1; j < nz.length; j++) {
      const ratio = cdiv(nz[i].z, nz[j].z);
      if (Math.abs(cabs(ratio) - 1) > 1e-7) continue;
      const t = carg(ratio) / (2 * Math.PI);
      for (const m of orders) {
        const x = m * t;
        if (Math.abs(x - Math.round(x)) > 1e-6 || tried.has(m)) continue;
        tried.add(m);
        if (!r) r = squarefreePart(nonzeroPart(p));
        if (collidesAt(r, m)) return m;
      }
    }
  }
  return null;
}

/** Sort a monic integer polynomial (constant term first) by the shape of its dominant roots. */
export function dominantShape(p: Poly, relTol = 1e-9): ShapeReport {
  const poly = trim(p);
  const roots = polyRoots(poly);
  const simple = roots.every((r) => r.multiplicity === 1);
  const groups = groupByModulus(roots, relTol);
  const top = groups[0] ?? [];
  const dominantCount = top.reduce((s, r) => s + r.multiplicity, 0);
  const rho = groups.length > 1 && top[0].modulus > 0 ? groups[1][0].modulus / top[0].modulus : 0;
  const base = { roots, dominantCount, simple, rho, degenerateOrder: null as number | null, padicPrime: null as number | null };
  const m = quickDegeneracy(poly, roots);
  if (m !== null) return { ...base, shape: 'degenerate', degenerateOrder: m };
  const k = poly.length - 1;
  const primes = poly[0] === ZERO ? [] : primeFactors(poly[0]);
  const padicPrime = primes.find((q) => padicDominantCount(poly, q) <= 2) ?? null;
  const withPrime = { ...base, padicPrime };
  const distinctTop = top.length;
  const real = top.filter((r) => r.z.im === 0).length;
  if (distinctTop === 1 && real === 1) return { ...withPrime, shape: 'single-real' };
  if (distinctTop === 2 && real === 0) return { ...withPrime, shape: 'conjugate-pair' };
  if (!simple && dominantCount >= 4) return { ...withPrime, shape: 'repeated-crowded' };
  if (distinctTop === 3) return { ...withPrime, shape: 'three-on-circle' };
  if (distinctTop === 4 && real === 0) return { ...withPrime, shape: dominantCount === k ? 'two-pairs' : 'two-pairs-and-smaller' };
  if (distinctTop >= 5) return { ...withPrime, shape: 'five-on-circle' };
  return { ...withPrime, shape: 'other' };
}

/** Is the configuration inside the MSTV class, where zeros are known to be computable? */
export function decidedByKnownMethods(r: ShapeReport): boolean {
  switch (r.shape) {
    case 'degenerate':
      // Up to order 5 every non-degenerate piece has fewer distinct roots and falls in the cases below.
      return r.roots.reduce((s, x) => s + x.multiplicity, 0) <= 5;
    case 'single-real':
    case 'conjugate-pair':
    case 'three-on-circle':
    case 'two-pairs':
      return true;
    case 'repeated-crowded':
      // At most four distinct roots at order 5 (Lemma 24 of the 2026 survey, after Bacik 2025).
      return r.roots.length <= 4 || r.padicPrime !== null;
    case 'two-pairs-and-smaller':
      return r.padicPrime !== null;
    case 'five-on-circle':
      // Order 5 with all roots on one circle: settled by Lipton, Luca, Nieuwveld, Ouaknine, Purser and Worrell (LICS 2022).
      return r.roots.length === 5 || r.padicPrime !== null;
    default:
      return r.padicPrime !== null;
  }
}

/* ------------------------------------------------------------------ */
/* A census of characteristic polynomials                              */
/* ------------------------------------------------------------------ */

export type CensusCategory = 'degenerate' | 'repeated' | 'single-real' | 'conjugate-pair' | 'three-on-circle' | 'five-on-circle' | 'wall-padic' | 'wall';

export const CENSUS_CATEGORIES: readonly CensusCategory[] = [
  'single-real',
  'conjugate-pair',
  'three-on-circle',
  'degenerate',
  'repeated',
  'five-on-circle',
  'wall-padic',
  'wall',
];

/** The census bucket of an order-5 polynomial. */
export function censusCategory(r: ShapeReport): CensusCategory {
  if (r.shape === 'degenerate') return 'degenerate';
  if (!r.simple) return 'repeated';
  if (r.shape === 'single-real' || r.shape === 'conjugate-pair' || r.shape === 'three-on-circle' || r.shape === 'five-on-circle') return r.shape;
  if (r.shape === 'two-pairs-and-smaller') return r.padicPrime !== null ? 'wall-padic' : 'wall';
  // 'two-pairs' cannot occur at odd order; anything else is unexpected at order 5.
  return 'repeated';
}

/**
 * Every recurrence x⁵ − a₁x⁴ − … − a₅ with integer coefficients in [−box, box] and a₅ ≠ 0, walked
 * in a fixed order so the census can run in slices. `advance(count)` classifies the next `count`.
 */
export class Order5Census {
  readonly box: number;
  readonly total: number;
  done = 0;
  readonly counts: Record<CensusCategory, number>;
  readonly examples: Record<CensusCategory, number[][]>;
  private readonly maxExamples: number;

  constructor(box: number, maxExamples = 4) {
    this.box = box;
    const w = 2 * box + 1;
    this.total = w ** 4 * (w - 1);
    this.maxExamples = maxExamples;
    this.counts = Object.fromEntries(CENSUS_CATEGORIES.map((c) => [c, 0])) as Record<CensusCategory, number>;
    this.examples = Object.fromEntries(CENSUS_CATEGORIES.map((c) => [c, []])) as unknown as Record<CensusCategory, number[][]>;
  }

  /** The coefficients a₁ … a₅ of the i-th polynomial. */
  coeffsAt(i: number): number[] {
    const w = 2 * this.box + 1;
    let x = i;
    const out: number[] = [];
    for (let j = 0; j < 4; j++) {
      out.push((x % w) - this.box);
      x = Math.floor(x / w);
    }
    // a₅ skips 0.
    const v = (x % (w - 1)) - this.box;
    out.push(v >= 0 ? v + 1 : v);
    return out;
  }

  advance(count: number): void {
    const end = Math.min(this.total, this.done + count);
    for (let i = this.done; i < end; i++) {
      const a = this.coeffsAt(i);
      const p: Poly = [BigInt(-a[4]), BigInt(-a[3]), BigInt(-a[2]), BigInt(-a[1]), BigInt(-a[0]), BigInt(1)];
      const cat = censusCategory(dominantShape(p));
      this.counts[cat]++;
      if (this.examples[cat].length < this.maxExamples) this.examples[cat].push(a);
    }
    this.done = end;
  }

  get finished(): boolean {
    return this.done >= this.total;
  }
}
