/**
 * Reciprocity laws, computed: how a fixed integer polynomial factors modulo
 * each prime, how often each factorisation pattern occurs, and whether the
 * pattern at p can be read off from the remainder of p modulo some m.
 *
 * Three ideas live here.
 *
 *  1. The catalogue: a handful of polynomials with their Galois groups and,
 *     for each group, how many of its elements have each cycle type when the
 *     group permutes the roots. By the Frobenius density theorem those counts,
 *     divided by the order of the group, are the proportions of primes with
 *     each factorisation pattern.
 *  2. Tallies: factor f modulo every prime up to a limit and count patterns.
 *  3. Purity: sort the primes into residue classes modulo m and ask whether
 *     every class holds a single pattern. If so, m is a modulus for a
 *     classical reciprocity law. That happens exactly when the Galois group is
 *     abelian (Kronecker–Weber and class field theory).
 *
 * Polynomials are coefficient arrays, constant term first, as in polymod.ts.
 */

import { gcd, primesUpTo } from './arith';
import {
  type Poly,
  countRootsMod,
  degree,
  factorPattern,
  monic,
  patternLabel,
  polyAdd,
  polyDivMod,
  polyGcd,
  polyMod,
  polyMul,
  polyPowMod,
  polySub,
  polyToString,
  reducePoly,
} from './polymod';

/** A cycle type and the number of group elements that have it. */
interface CycleTypeCount {
  /** Cycle lengths, largest first: [2, 1] is a transposition in S₃. */
  degrees: number[];
  /** How many elements of the Galois group have this cycle type on the roots. */
  count: number;
}

export interface ReciprocityPolynomial {
  id: string;
  /** Coefficients, constant term first. */
  coeffs: number[];
  /** Display form, e.g. "x³ − x − 1". */
  label: string;
  /** The Galois group of the splitting field, e.g. "S₃". */
  group: string;
  groupOrder: number;
  abelian: boolean;
  /** The discriminant of the polynomial (checked against an exact computation in the tests). */
  discriminant: number;
  /**
   * For abelian groups, the smallest modulus m such that the factorisation
   * pattern at p depends only on p mod m. Null when the group is not abelian,
   * in which case no modulus exists.
   */
  modulus: number | null;
  /** The cycle types that occur, with the number of group elements of each. */
  cycleTypes: CycleTypeCount[];
}

function entry(
  id: string,
  coeffs: number[],
  group: string,
  groupOrder: number,
  abelian: boolean,
  disc: number,
  modulus: number | null,
  cycleTypes: Array<[number[], number]>
): ReciprocityPolynomial {
  return {
    id,
    coeffs,
    label: polyToString(coeffs),
    group,
    groupOrder,
    abelian,
    discriminant: disc,
    modulus,
    cycleTypes: cycleTypes.map(([degrees, count]) => ({ degrees, count })),
  };
}

/**
 * The polynomials used in the Reciprocity lesson. Cycle-type counts are for
 * the Galois group acting on the roots of this polynomial.
 */
export const POLYNOMIALS: ReciprocityPolynomial[] = [
  entry('x2+1', [1, 0, 1], 'C₂', 2, true, -4, 4, [[[1, 1], 1], [[2], 1]]),
  entry('x2-2', [-2, 0, 1], 'C₂', 2, true, 8, 8, [[[1, 1], 1], [[2], 1]]),
  entry('x2-5', [-5, 0, 1], 'C₂', 2, true, 20, 5, [[[1, 1], 1], [[2], 1]]),
  entry('x2+x+1', [1, 1, 1], 'C₂', 2, true, -3, 3, [[[1, 1], 1], [[2], 1]]),
  entry('x3-2', [-2, 0, 0, 1], 'S₃', 6, false, -108, null, [[[1, 1, 1], 1], [[2, 1], 3], [[3], 2]]),
  entry('x3-x-1', [-1, -1, 0, 1], 'S₃', 6, false, -23, null, [[[1, 1, 1], 1], [[2, 1], 3], [[3], 2]]),
  entry('x3-3x+1', [1, -3, 0, 1], 'C₃', 3, true, 81, 9, [[[1, 1, 1], 1], [[3], 2]]),
  entry('x4+x+1', [1, 1, 0, 0, 1], 'S₄', 24, false, 229, null, [
    [[1, 1, 1, 1], 1],
    [[2, 1, 1], 6],
    [[2, 2], 3],
    [[3, 1], 8],
    [[4], 6],
  ]),
  entry('x4-2', [-2, 0, 0, 0, 1], 'D₄', 8, false, -2048, null, [
    [[1, 1, 1, 1], 1],
    [[2, 1, 1], 2],
    [[2, 2], 3],
    [[4], 2],
  ]),
  entry('x4+1', [1, 0, 0, 0, 1], 'V₄', 4, true, 256, 8, [[[1, 1, 1, 1], 1], [[2, 2], 3]]),
  entry('phi5', [1, 1, 1, 1, 1], 'C₄', 4, true, 125, 5, [[[1, 1, 1, 1], 1], [[2, 2], 1], [[4], 2]]),
  entry('x5-x-1', [-1, -1, 0, 0, 0, 1], 'S₅', 120, false, 2869, null, [
    [[1, 1, 1, 1, 1], 1],
    [[2, 1, 1, 1], 10],
    [[2, 2, 1], 15],
    [[3, 1, 1], 20],
    [[3, 2], 20],
    [[4, 1], 30],
    [[5], 24],
  ]),
  entry('phi7', [1, 1, 1, 1, 1, 1, 1], 'C₆', 6, true, -16807, 7, [
    [[1, 1, 1, 1, 1, 1], 1],
    [[2, 2, 2], 1],
    [[3, 3], 2],
    [[6], 2],
  ]),
];

export function getPolynomial(id: string): ReciprocityPolynomial {
  const found = POLYNOMIALS.find((poly) => poly.id === id);
  if (!found) throw new Error(`Unknown polynomial ${id}`);
  return found;
}

/** The exact proportion of group elements with the cycle type `key` (such as "2+1"); 0 if none. */
export function expectedProportion(poly: ReciprocityPolynomial, key: string): number {
  const found = poly.cycleTypes.find((c) => patternLabel(c.degrees) === key);
  return found ? found.count / poly.groupOrder : 0;
}

/** How one prime behaves for one polynomial. */
export interface PrimeSplit {
  p: number;
  /** Degrees of the irreducible factors modulo p, largest first. */
  degrees: number[];
  /** The pattern as a label, e.g. "2+1". */
  key: string;
  /** Number of distinct roots modulo p. */
  roots: number;
  /** True when f has a repeated factor modulo p (p divides the discriminant) or its degree drops. */
  ramified: boolean;
}

export function splitAt(coeffs: readonly number[], p: number): PrimeSplit {
  const pattern = factorPattern(coeffs, p);
  const ramified = !pattern.squarefree || pattern.degreeDrops;
  const roots = ramified ? countRootsMod(coeffs, p) : pattern.degrees.filter((d) => d === 1).length;
  return { p, degrees: pattern.degrees, key: patternLabel(pattern.degrees), roots, ramified };
}

/** `splitAt` for every prime up to and including `limit`. */
export function splitTable(coeffs: readonly number[], limit: number): PrimeSplit[] {
  return primesUpTo(limit).map((p) => splitAt(coeffs, p));
}

/**
 * `splitTable`, resumable: factor f modulo the primes up to `limit` a slice at
 * a time, so a page can stay responsive while thousands of primes are done.
 */
export class SplitScanner {
  readonly primes: number[];
  readonly splits: PrimeSplit[] = [];

  constructor(
    readonly coeffs: readonly number[],
    limit: number
  ) {
    this.primes = primesUpTo(limit);
  }

  get done(): number {
    return this.splits.length;
  }

  get total(): number {
    return this.primes.length;
  }

  get finished(): boolean {
    return this.splits.length >= this.primes.length;
  }

  /** Handle up to `count` more primes; returns the splits just added. */
  advance(count: number): PrimeSplit[] {
    const start = this.splits.length;
    const end = Math.min(this.primes.length, start + Math.max(0, Math.floor(count)));
    for (let i = start; i < end; i++) this.splits.push(splitAt(this.coeffs, this.primes[i]));
    return this.splits.slice(start, end);
  }

  /** Work for about `budgetMs` milliseconds; returns true once every prime is done. */
  step(budgetMs: number): boolean {
    const deadline = Date.now() + budgetMs;
    while (!this.finished) {
      this.advance(8);
      if (Date.now() >= deadline) break;
    }
    return this.finished;
  }
}

/** Counts of factorisation patterns over a set of primes; ramified primes are set aside. */
export class PatternTally {
  readonly counts = new Map<string, number>();
  unramified = 0;
  ramified = 0;

  add(split: PrimeSplit): void {
    if (split.ramified) {
      this.ramified++;
      return;
    }
    this.unramified++;
    this.counts.set(split.key, (this.counts.get(split.key) ?? 0) + 1);
  }

  count(key: string): number {
    return this.counts.get(key) ?? 0;
  }

  /** Share of the unramified primes seen so far with this pattern. */
  proportion(key: string): number {
    return this.unramified === 0 ? 0 : this.count(key) / this.unramified;
  }
}

export function tallyPatterns(splits: Iterable<PrimeSplit>): PatternTally {
  const tally = new PatternTally();
  for (const split of splits) tally.add(split);
  return tally;
}

/**
 * The largest difference between an observed proportion and the proportion of
 * group elements with that cycle type. A pattern the group does not contain
 * counts in full.
 */
export function largestGap(poly: ReciprocityPolynomial, tally: PatternTally): number {
  let gap = 0;
  const keys = new Set<string>([...poly.cycleTypes.map((c) => patternLabel(c.degrees)), ...tally.counts.keys()]);
  for (const key of keys) gap = Math.max(gap, Math.abs(tally.proportion(key) - expectedProportion(poly, key)));
  return gap;
}

/** The residues 1 ≤ r < m coprime to m (for m = 1, just [0]). */
export function unitsMod(m: number): number[] {
  if (m === 1) return [0];
  const out: number[] = [];
  for (let r = 1; r < m; r++) if (gcd(r, m) === 1) out.push(r);
  return out;
}

/** The mix of factorisation patterns among the primes in one residue class. */
export interface ClassMix {
  residue: number;
  /** Number of primes counted in this class. */
  total: number;
  /** Pattern label → number of primes, most common first. */
  counts: Array<[string, number]>;
  /** True when the class holds at least one prime and they all share one pattern. */
  pure: boolean;
}

export interface PurityReport {
  modulus: number;
  /** One entry per unit residue class modulo m, in increasing order of residue. */
  classes: ClassMix[];
  /** Primes counted: unramified and not dividing m. */
  counted: number;
  /** Primes lying in a pure class. */
  inPure: number;
  /** inPure / counted: 1 exactly when p mod m determines the pattern for every prime counted. */
  purity: number;
  pureClasses: number;
  /** Classes with at least one prime. */
  occupiedClasses: number;
}

/**
 * Does the residue of p modulo m determine how f factors modulo p? Sort the
 * primes into the unit classes modulo m and measure the share of primes whose
 * class holds a single pattern. Ramified primes and primes dividing m are left
 * out (there are finitely many of them, and no congruence law speaks of them).
 */
export function purityAnalysis(splits: readonly PrimeSplit[], m: number): PurityReport {
  const tallies = new Map<number, Map<string, number>>();
  for (const r of unitsMod(m)) tallies.set(r, new Map());
  let counted = 0;
  for (const split of splits) {
    if (split.ramified || m % split.p === 0) continue;
    const bucket = tallies.get(split.p % m);
    if (!bucket) continue;
    bucket.set(split.key, (bucket.get(split.key) ?? 0) + 1);
    counted++;
  }
  const classes: ClassMix[] = [];
  let inPure = 0;
  let pureClasses = 0;
  let occupiedClasses = 0;
  for (const [residue, bucket] of tallies) {
    const counts = [...bucket.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const total = counts.reduce((sum, [, c]) => sum + c, 0);
    const pure = counts.length === 1;
    if (total > 0) occupiedClasses++;
    if (pure) {
      pureClasses++;
      inPure += total;
    }
    classes.push({ residue, total, counts, pure });
  }
  return {
    modulus: m,
    classes,
    counted,
    inPure,
    purity: counted === 0 ? 0 : inPure / counted,
    pureClasses,
    occupiedClasses,
  };
}

/** Purity for every modulus from `from` to `to` inclusive. */
export function purityScan(splits: readonly PrimeSplit[], from: number, to: number): Array<{ m: number; purity: number }> {
  const out: Array<{ m: number; purity: number }> = [];
  for (let m = from; m <= to; m++) out.push({ m, purity: purityAnalysis(splits, m).purity });
  return out;
}

/** The smallest modulus in 2 … maxModulus whose classes are all pure, or null if there is none. */
export function smallestPureModulus(splits: readonly PrimeSplit[], maxModulus: number): number | null {
  for (let m = 2; m <= maxModulus; m++) if (purityAnalysis(splits, m).purity === 1) return m;
  return null;
}

/** The polynomial whose coefficients are the base-p digits of t, lowest first. */
function digitsPoly(t: number, p: number): Poly {
  const out: number[] = [];
  let rest = t;
  while (rest > 0) {
    out.push(rest % p);
    rest = Math.floor(rest / p);
  }
  return out;
}

/**
 * Split g, a product of distinct monic irreducibles all of degree d, into
 * those irreducibles (Cantor–Zassenhaus, with the trial elements taken in a
 * fixed order so the answer is deterministic).
 */
function equalDegreeSplit(g: Poly, d: number, p: number): Poly[] {
  if (degree(g) === d) return [g];
  const limit = p ** degree(g);
  for (let t = 1; t < limit; t++) {
    const a = polyMod(digitsPoly(t, p), g, p);
    let b: Poly;
    if (p === 2) {
      // The trace a + a² + a⁴ + … + a^(2^(d−1)) lands in F₂ in each factor.
      let term = a;
      b = a;
      for (let i = 1; i < d; i++) {
        term = polyMod(polyMul(term, term, 2), g, 2);
        b = polyAdd(b, term, 2);
      }
    } else {
      // a^((p^d − 1)/2) = (a · a^p · … · a^(p^(d−1)))^((p − 1)/2) is ±1 or 0 in each factor.
      let frobenius = a;
      let norm = a;
      for (let i = 1; i < d; i++) {
        frobenius = polyPowMod(frobenius, p, g, p);
        norm = polyMod(polyMul(norm, frobenius, p), g, p);
      }
      b = polySub(polyPowMod(norm, (p - 1) / 2, g, p), [1], p);
    }
    const w = polyGcd(b, g, p);
    if (degree(w) > 0 && degree(w) < degree(g)) {
      const other = polyDivMod(g, w, p).quotient;
      return [...equalDegreeSplit(w, d, p), ...equalDegreeSplit(other, d, p)];
    }
  }
  throw new Error('Equal-degree factorisation failed');
}

/**
 * The monic irreducible factors of f modulo p, lowest degree first (ties by
 * coefficients from the constant term up). Returns null when f has a repeated
 * factor modulo p. Meant for the small primes a reader steps through.
 */
export function factorMod(f: readonly number[], p: number): Poly[] | null {
  const g = reducePoly(f, p);
  if (degree(g) < 1) return [];
  if (!factorPattern(f, p).squarefree) return null;
  const factors: Poly[] = [];
  let rest = monic(g, p);
  let h: Poly = [0, 1];
  let d = 0;
  while (degree(rest) >= 2 * (d + 1)) {
    d++;
    h = polyPowMod(h, p, rest, p);
    const block = polyGcd(polySub(h, [0, 1], p), rest, p);
    if (degree(block) > 0) {
      factors.push(...equalDegreeSplit(block, d, p));
      rest = polyDivMod(rest, block, p).quotient;
      h = polyMod(h, rest, p);
    }
  }
  if (degree(rest) > 0) factors.push(rest);
  return factors.sort((a, b) => {
    if (a.length !== b.length) return a.length - b.length;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  });
}

/**
 * A factor modulo p written with small signed coefficients, e.g. x − 5 rather
 * than x + 8 modulo 13: each coefficient is moved into −p/2 … p/2.
 */
export function centredCoefficients(f: readonly number[], p: number): number[] {
  return f.map((c) => (c > p / 2 ? c - p : c));
}
