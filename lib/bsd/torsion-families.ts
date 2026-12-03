/**
 * Points of finite order: Mazur's fifteen groups, Kubert's families that
 * realise each of them, the Nagell–Lutz search laid out step by step, and the
 * bound from counting points modulo primes.
 *
 * Kubert's families (Kubert 1976) use the Tate normal form
 *   E(b, c):  y² + (1 − c)xy − by = x³ − bx²,
 * on which P = (0, 0) is a point whose multiples are easy to write down:
 * P, 2P = (b, bc), 3P = (c, b − c), … Requiring nP = O gives a curve in (b, c);
 * for the fifteen groups that curve has genus 0 and is parametrised by a
 * rational t, which gives the formulas below. Orders 2 and 3, and the group
 * ℤ/2 × ℤ/2, have simpler models. Every family is checked in the tests by
 * computing the torsion of several members with `torsionPoints`.
 *
 * Coefficients are rational, so `integralModel` clears denominators by the
 * substitution (x, y) ↦ (x/u², y/u³), which multiplies aᵢ by uⁱ.
 */

import { addPoints, badPrimes, cubicRealRoots, curve, invariants, orderOf, type Curve, type RPoint } from './curve';
import { add, div, isInteger, mul, neg, q, sub, valuationQ, type Q } from './rational';
import { torsionStructure, type TorsionPoint } from './torsion';
import { countPoints } from '@/lib/langlands/elliptic';

const ZERO = BigInt(0);
const ONE = BigInt(1);

// ---------------------------------------------------------------------------
// Mazur's list
// ---------------------------------------------------------------------------

export interface MazurGroup {
  /** Invariant factors: [] for the trivial group, [n] for ℤ/n, [2, 2m] for ℤ/2 × ℤ/2m. */
  factors: number[];
  /** Number of points, O included. */
  order: number;
  /** A key such as '7' or '2x4'. */
  id: string;
}

/** The fifteen torsion groups Mazur proved can occur over ℚ: ℤ/n (n = 1…10, 12) and ℤ/2 × ℤ/2m (m = 1…4). */
export function mazurGroups(): MazurGroup[] {
  const cyclic = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((n) => ({
    factors: n === 1 ? [] : [n],
    order: n,
    id: String(n),
  }));
  const split = [1, 2, 3, 4].map((m) => ({ factors: [2, 2 * m], order: 4 * m, id: `2x${2 * m}` }));
  return [...cyclic, ...split];
}

/** “trivial”, “ℤ/7” or “ℤ/2 × ℤ/4”. */
export function groupName(factors: readonly number[]): string {
  if (factors.length === 0) return 'trivial';
  return factors.map((n) => `ℤ/${n}`).join(' × ');
}

function sameGroup(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((n, i) => n === b[i]);
}

// ---------------------------------------------------------------------------
// Integral models
// ---------------------------------------------------------------------------

/** Rational Weierstrass coefficients [a₁, a₂, a₃, a₄, a₆]. */
export type RationalCoefficients = [Q, Q, Q, Q, Q];

const WEIGHTS = [1, 2, 3, 4, 6];

function primeFactors(n: bigint): number[] {
  let m = n < ZERO ? -n : n;
  const out: number[] = [];
  let p = 2;
  while (BigInt(p) * BigInt(p) <= m) {
    const P = BigInt(p);
    if (m % P === ZERO) {
      out.push(p);
      while (m % P === ZERO) m /= P;
    }
    p += p === 2 ? 1 : 2;
  }
  if (m > ONE) out.push(Number(m));
  return out;
}

/**
 * The smallest u = ∏ p^k making every uⁱaᵢ a whole number, and the curve with
 * those coefficients. Returns null if a coefficient is too large for a
 * JavaScript number (the curves here keep them below 2⁵³).
 */
export function integralModel(a: RationalCoefficients): { curve: Curve; u: bigint } | null {
  const primes = new Set<number>();
  for (const c of a) if (c.den !== ONE) for (const p of primeFactors(c.den)) primes.add(p);
  let u = ONE;
  for (const p of primes) {
    let k = 0;
    a.forEach((c, i) => {
      if (c.num === ZERO) return;
      const v = valuationQ(c, p);
      if (v < 0) k = Math.max(k, Math.ceil(-v / WEIGHTS[i]));
    });
    u *= BigInt(p) ** BigInt(k);
  }
  const scaled = a.map((c, i) => mul(c, q(u ** BigInt(WEIGHTS[i]))));
  if (!scaled.every(isInteger)) return null;
  const limit = BigInt(Number.MAX_SAFE_INTEGER);
  if (scaled.some((c) => c.num > limit || -c.num > limit)) return null;
  const [a1, a2, a3, a4, a6] = scaled.map((c) => Number(c.num));
  return { curve: curve(a1, a2, a3, a4, a6), u };
}

/** The Tate normal form y² + (1 − c)xy − by = x³ − bx². */
export function tateNormalForm(b: Q, c: Q): RationalCoefficients {
  return [sub(q(1), c), neg(b), neg(b), q(0), q(0)];
}

// ---------------------------------------------------------------------------
// Kubert's families
// ---------------------------------------------------------------------------

export interface TorsionFamily {
  /** The MazurGroup id this family realises. */
  id: string;
  factors: number[];
  /** How the family is written, for display. */
  formula: string;
  /**
   * Parameter values offered: small fractions, in increasing order, at which the curve is nonsingular
   * and its torsion is exactly the family's group (checked in the tests). At other values the torsion
   * can be larger: y² = x³ + x² − x, the ℤ/2 family at t = −1, has six torsion points.
   */
  parameters: Q[];
  /** The rational model for parameter t, or null where the formula divides by zero. */
  coefficients(t: Q): RationalCoefficients | null;
}

const safe = (f: () => RationalCoefficients): RationalCoefficients | null => {
  try {
    return f();
  } catch {
    return null; // a zero denominator in the formula
  }
};

const ints = (...ns: number[]) => ns.map((n) => q(n));
const fracs = (...pairs: [number, number][]) => pairs.map(([n, d]) => q(n, d));
const sq = (x: Q) => mul(x, x);

const tate = (bc: (t: Q) => [Q, Q]) => (t: Q) =>
  safe(() => {
    const [b, c] = bc(t);
    return tateNormalForm(b, c);
  });

export const FAMILIES: readonly TorsionFamily[] = [
  {
    id: '1',
    factors: [],
    formula: 'y² + y = x³ − tx',
    parameters: ints(-3, -2, -1, 1, 2, 3, 4, 5, 6, 7),
    coefficients: (t) => [q(0), q(0), q(1), neg(t), q(0)],
  },
  {
    id: '2',
    factors: [2],
    formula: 'y² = x³ + x² + tx',
    parameters: [...ints(-5, -4, -3), ...fracs([-1, 4], [1, 8]), ...ints(1, 2, 3, 4, 5)],
    coefficients: (t) => [q(0), q(1), q(0), t, q(0)],
  },
  {
    id: '3',
    factors: [3],
    formula: 'y² + txy + y = x³',
    parameters: ints(-5, -4, -3, -2, 0, 1, 2, 4, 6, 7),
    coefficients: (t) => [t, q(0), q(1), q(0), q(0)],
  },
  {
    id: '4',
    factors: [4],
    formula: 'b = t, c = 0',
    parameters: [...ints(-3, -2, -1), ...fracs([-1, 2], [-1, 4], [1, 4], [3, 4]), ...ints(1, 2, 4)],
    coefficients: tate((t) => [t, q(0)]),
  },
  {
    id: '5',
    factors: [5],
    formula: 'b = c = t',
    parameters: [...ints(-3, -2, -1), ...fracs([-1, 2], [1, 2]), ...ints(1, 2, 3, 4)],
    coefficients: tate((t) => [t, t]),
  },
  {
    id: '6',
    factors: [6],
    formula: 'b = t + t², c = t',
    parameters: [...ints(-4, -3, -2), ...fracs([-2, 3], [-1, 2], [-1, 3], [1, 3], [1, 2]), ...ints(1, 2, 3)],
    coefficients: tate((t) => [add(t, sq(t)), t]),
  },
  {
    id: '7',
    factors: [7],
    formula: 'b = t³ − t², c = t² − t',
    parameters: [...ints(-3, -2, -1), ...fracs([-1, 2], [1, 3], [1, 2], [3, 2]), ...ints(2, 3, 4)],
    coefficients: tate((t) => [sub(mul(sq(t), t), sq(t)), sub(sq(t), t)]),
  },
  {
    id: '8',
    factors: [8],
    formula: 'b = (2t − 1)(t − 1), c = b/t',
    parameters: [...ints(-1), ...fracs([-1, 2], [-1, 3], [1, 6], [1, 4], [1, 3], [2, 3], [3, 2]), ...ints(2)],
    coefficients: tate((t) => {
      const b = mul(sub(mul(q(2), t), q(1)), sub(t, q(1)));
      return [b, div(b, t)];
    }),
  },
  {
    id: '9',
    factors: [9],
    formula: 'c = t²(t − 1), b = c(t² − t + 1)',
    parameters: [...ints(-2, -1), ...fracs([-1, 2], [1, 3], [1, 2], [3, 2]), ...ints(2, 3)],
    coefficients: tate((t) => {
      const c = mul(sq(t), sub(t, q(1)));
      return [mul(c, add(sub(sq(t), t), q(1))), c];
    }),
  },
  {
    id: '10',
    factors: [10],
    formula: 'd = t²/(t − (t − 1)²), c = td − t, b = cd',
    parameters: [...ints(-1), ...fracs([-1, 2], [1, 4], [1, 3], [2, 3], [3, 2]), ...ints(2, 3)],
    coefficients: tate((t) => {
      const d = div(sq(t), sub(t, sq(sub(t, q(1)))));
      const c = sub(mul(t, d), t);
      return [mul(c, d), c];
    }),
  },
  {
    id: '12',
    factors: [12],
    formula: 'm = (3t − 3t² − 1)/(t − 1), f = m/(1 − t), d = m + t, c = f(d − 1), b = cd',
    parameters: [...ints(-1), ...fracs([1, 3], [2, 3], [3, 4], [3, 2]), ...ints(2)],
    coefficients: tate((t) => {
      const m = div(sub(sub(mul(q(3), t), mul(q(3), sq(t))), q(1)), sub(t, q(1)));
      const f = div(m, sub(q(1), t));
      const d = add(m, t);
      const c = mul(f, sub(d, q(1)));
      return [mul(c, d), c];
    }),
  },
  {
    id: '2x2',
    factors: [2, 2],
    formula: 'y² = x(x − 1)(x − t)',
    parameters: [...ints(-5, -4, -2, -1), ...fracs([-1, 2], [1, 2]), ...ints(2, 3, 4, 5)],
    // x(x − 1)(x − t) = x³ − (1 + t)x² + tx.
    coefficients: (t) => [q(0), neg(add(q(1), t)), q(0), t, q(0)],
  },
  {
    id: '2x4',
    factors: [2, 4],
    formula: 'b = t² − 1/16, c = 0',
    parameters: fracs([1, 8], [1, 3], [1, 2], [3, 4], [1, 1], [5, 4], [3, 2], [7, 4], [9, 4]),
    coefficients: tate((t) => [sub(sq(t), q(1, 16)), q(0)]),
  },
  {
    id: '2x6',
    factors: [2, 6],
    formula: 'c = (10 − 2t)/(t² − 9), b = c + c²',
    parameters: [...ints(-7, -5, -1, 0), ...fracs([1, 3], [5, 3]), ...ints(2, 7)],
    coefficients: tate((t) => {
      const c = div(sub(q(10), mul(q(2), t)), sub(sq(t), q(9)));
      return [add(c, sq(c)), c];
    }),
  },
  {
    id: '2x8',
    factors: [2, 8],
    formula: 'd = t(8t + 2)/(8t² − 1), b = (2d − 1)(d − 1), c = b/d',
    parameters: [...ints(-1), ...fracs([-1, 3], [-1, 6], [1, 2])],
    coefficients: tate((t) => {
      const d = div(mul(t, add(mul(q(8), t), q(2))), sub(mul(q(8), sq(t)), q(1)));
      const b = mul(sub(mul(q(2), d), q(1)), sub(d, q(1)));
      return [b, div(b, d)];
    }),
  },
];

export interface FamilyMember {
  t: Q;
  curve: Curve;
  /** The scaling u that cleared denominators. */
  u: bigint;
  torsion: TorsionPoint[];
  structure: number[];
  /** Whether the computed structure is the family's group (false at the special t where it grows). */
  matches: boolean;
}

/**
 * The member of a family at parameter t: its integral model and its torsion,
 * computed. Null where the formula breaks down, the curve is singular (Δ = 0),
 * or the numbers are too large to handle here.
 */
export function familyMember(family: TorsionFamily, t: Q): FamilyMember | null {
  const a = family.coefficients(t);
  if (!a) return null;
  const model = integralModel(a);
  if (!model) return null;
  const E = model.curve;
  if (invariants(E).discriminant === ZERO) return null;
  let torsion: TorsionPoint[];
  try {
    torsion = nagellLutzRun(E).torsion;
  } catch {
    return null; // a discriminant with a prime factor too large to factor here
  }
  const structure = torsionStructure(torsion);
  return { t, curve: E, u: model.u, torsion, structure, matches: sameGroup(structure, family.factors) };
}

/** The family's offered parameters that give a nonsingular curve, with their members. */
export function familyMembers(family: TorsionFamily): FamilyMember[] {
  const out: FamilyMember[] = [];
  for (const t of family.parameters) {
    const m = familyMember(family, t);
    if (m) out.push(m);
  }
  return out;
}

/**
 * Generators of the torsion group: one point of the largest order, and for
 * ℤ/2 × ℤ/2m a point of order 2 that is not a multiple of it. Empty for the
 * trivial group.
 */
export function torsionGenerators(E: Curve, torsion: readonly TorsionPoint[]): RPoint[] {
  const finite = torsion.filter((t) => t.point !== null);
  if (finite.length === 0) return [];
  const top = finite.reduce((best, t) => (t.order > best.order ? t : best));
  const structure = torsionStructure(torsion);
  if (structure.length < 2) return [top.point];
  // m·P is the one point of order 2 in the span of P; take another.
  let R: RPoint = top.point;
  for (let k = 1; k < top.order / 2; k++) R = addPoints(E, R, top.point);
  const key = (P: RPoint) => (P === null ? 'O' : `${P.x.num}/${P.x.den},${P.y.num}/${P.y.den}`);
  const other = finite.find((t) => t.order === 2 && key(t.point) !== key(R));
  return other ? [top.point, other.point] : [top.point];
}

// ---------------------------------------------------------------------------
// Nagell–Lutz, step by step
// ---------------------------------------------------------------------------

type CandidateOutcome =
  /** No whole-number X makes X³ + AX + B equal Y². */
  | { kind: 'none' }
  /** X found, and the point has this finite order. */
  | { kind: 'torsion'; X: bigint; order: number; point: RPoint }
  /** X found, but the point has infinite order (its multiples do not return to O within 12 steps). */
  | { kind: 'infinite'; X: bigint; point: RPoint };

export interface Candidate {
  /** Y ≥ 0 with Y = 0 or Y² dividing D. */
  Y: bigint;
  /** One outcome per whole-number root X (with +Y; −Y gives the negatives), or a single 'none'. */
  outcomes: CandidateOutcome[];
}

export interface NagellLutzRun {
  A: bigint;
  B: bigint;
  /** D = 4A³ + 27B², which is −2⁸·3¹²·Δ. */
  D: bigint;
  /** |D| as prime powers. */
  factorisation: { p: number; k: number }[];
  candidates: Candidate[];
  /** The torsion points found, O first, on the original equation. */
  torsion: TorsionPoint[];
}

/** Whole-number roots X of X³ + AX + C, exactly: real roots in floating point, then nearby integers checked. */
function integerRoots(A: bigint, C: bigint): bigint[] {
  const out: bigint[] = [];
  for (const r of cubicRealRoots(1, 0, Number(A), Number(C))) {
    if (!Number.isFinite(r)) continue;
    const base = Math.round(r);
    for (let d = -2; d <= 2; d++) {
      const X = BigInt(base + d);
      if (X * X * X + A * X + C === ZERO && !out.includes(X)) out.push(X);
    }
  }
  return out.sort((u, v) => (u < v ? -1 : u > v ? 1 : 0));
}

/** c₄ and c₆ exactly (the float versions in `invariants` lose digits past 2⁵³). */
function exactC4C6(E: Curve): { c4: bigint; c6: bigint } {
  const [a1, a2, a3, a4, a6] = [E.a1, E.a2, E.a3, E.a4, E.a6].map((n) => BigInt(n));
  const b2 = a1 * a1 + BigInt(4) * a2;
  const b4 = BigInt(2) * a4 + a1 * a3;
  const b6 = a3 * a3 + BigInt(4) * a6;
  return { c4: b2 * b2 - BigInt(24) * b4, c6: -b2 * b2 * b2 + BigInt(36) * b2 * b4 - BigInt(216) * b6 };
}

/** The point (x, y) on E corresponding to (X, Y) on Y² = X³ − 27c₄X − 54c₆. */
export function fromShortModel(E: Curve, X: bigint, Y: bigint): RPoint {
  const b2 = BigInt(E.a1) * BigInt(E.a1) + BigInt(4) * BigInt(E.a2);
  // X = 36x + 3b₂, Y = 108(2y + a₁x + a₃).
  const x = q(X - BigInt(3) * b2, 36);
  const s = q(Y, 108);
  const y = div(sub(sub(s, mul(q(E.a1), x)), q(E.a3)), q(2));
  return { x, y };
}

/**
 * Nagell–Lutz on the short model Y² = X³ + AX + B with A = −27c₄, B = −54c₆:
 * every torsion point has whole-number X and Y, and Y = 0 or Y² divides D.
 * Each candidate Y is tested for whole-number roots X, and each point found is
 * added to itself up to twelve times (Mazur's bound) to decide its order.
 * Throws if the discriminant cannot be factored here.
 */
export function nagellLutzRun(E: Curve): NagellLutzRun {
  const { c4, c6 } = exactC4C6(E);
  const A = BigInt(-27) * c4;
  const B = BigInt(-54) * c6;
  const D = BigInt(4) * A * A * A + BigInt(27) * B * B;
  if (D === ZERO) throw new Error('Singular curve');
  const absD = D < ZERO ? -D : D;
  const primes = Array.from(new Set([2, 3, ...badPrimes(E)])).sort((u, v) => u - v);
  const factorisation: { p: number; k: number }[] = [];
  let rest = absD;
  for (const p of primes) {
    let k = 0;
    const P = BigInt(p);
    while (rest % P === ZERO) {
      rest /= P;
      k++;
    }
    if (k > 0) factorisation.push({ p, k });
  }
  let ys: bigint[] = [ONE];
  for (const { p, k } of factorisation) {
    const next: bigint[] = [];
    for (const y of ys) {
      let f = ONE;
      for (let j = 0; 2 * j <= k; j++) {
        next.push(y * f);
        f *= BigInt(p);
      }
    }
    ys = next;
  }
  ys.sort((u, v) => (u < v ? -1 : u > v ? 1 : 0));
  const torsion: TorsionPoint[] = [{ point: null, order: 1 }];
  const candidates: Candidate[] = [];
  for (const Y of [ZERO, ...ys]) {
    const roots = integerRoots(A, B - Y * Y);
    const outcomes: CandidateOutcome[] = [];
    for (const X of roots) {
      const signs = Y === ZERO ? [Y] : [Y, -Y];
      let first: CandidateOutcome | null = null;
      for (const s of signs) {
        const P = fromShortModel(E, X, s);
        const order = orderOf(E, P, 12);
        const outcome: CandidateOutcome = order > 0 ? { kind: 'torsion', X, order, point: P } : { kind: 'infinite', X, point: P };
        if (order > 0) torsion.push({ point: P, order });
        if (!first) first = outcome;
      }
      if (first) outcomes.push(first);
    }
    candidates.push({ Y, outcomes: outcomes.length ? outcomes : [{ kind: 'none' }] });
  }
  torsion.sort((u, v) => u.order - v.order);
  return { A, B, D, factorisation, candidates, torsion };
}

// ---------------------------------------------------------------------------
// The bound from reduction
// ---------------------------------------------------------------------------

export interface ReductionRow {
  p: number;
  /** #E(𝔽_p), the point at infinity included. */
  count: number;
  /** Whether the torsion order divides #E(𝔽_p). */
  divides: boolean;
  /** gcd of the counts so far. */
  gcd: number;
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/**
 * For each odd prime p of good reduction in `primes` (others are skipped):
 * #E(𝔽_p), whether the torsion order divides it, and the running gcd. For odd
 * good p the torsion maps one-to-one into E(𝔽_p), so it always divides.
 */
export function reductionTable(E: Curve, primes: readonly number[], torsionOrder?: number): ReductionRow[] {
  const bad = new Set(badPrimes(E));
  const order = torsionOrder ?? nagellLutzRun(E).torsion.length;
  const rows: ReductionRow[] = [];
  let g = 0;
  for (const p of primes) {
    if (p === 2 || bad.has(p)) continue;
    const count = countPoints(E, p);
    g = gcd(g, count);
    rows.push({ p, count, divides: count % order === 0, gcd: g });
  }
  return rows;
}
