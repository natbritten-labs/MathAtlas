/**
 * Elliptic curves over the rationals and their reductions modulo primes.
 *
 * A curve is given by a Weierstrass equation
 *   y² + a₁xy + a₃y = x³ + a₂x² + a₄x + a₆
 * with integer coefficients. Counting its points modulo p gives the number
 * a_p = p + 1 − #E(F_p), the trace of Frobenius, which is the arithmetic
 * side of the modularity theorem.
 */

import { invmod, mod, quadraticCharacterTable, smallestPrimeFactors } from './arith';
import { multiplicativeExtension, type EtaFactor } from './qseries';

export interface Curve {
  a1: number;
  a2: number;
  a3: number;
  a4: number;
  a6: number;
}

export function curve(a1: number, a2: number, a3: number, a4: number, a6: number): Curve {
  return { a1, a2, a3, a4, a6 };
}

/** The standard quantities b₂, b₄, b₆, b₈, c₄, c₆ and the discriminant Δ. */
export function invariants(E: Curve) {
  const { a1, a2, a3, a4, a6 } = E;
  const b2 = a1 * a1 + 4 * a2;
  const b4 = 2 * a4 + a1 * a3;
  const b6 = a3 * a3 + 4 * a6;
  const b8 = a1 * a1 * a6 + 4 * a2 * a6 - a1 * a3 * a4 + a2 * a3 * a3 - a4 * a4;
  const c4 = b2 * b2 - 24 * b4;
  const c6 = -b2 * b2 * b2 + 36 * b2 * b4 - 216 * b6;
  const discriminant = -b2 * b2 * b8 - 8 * b4 * b4 * b4 - 27 * b6 * b6 + 9 * b2 * b4 * b6;
  return { b2, b4, b6, b8, c4, c6, discriminant };
}

export function discriminant(E: Curve): number {
  return invariants(E).discriminant;
}

/**
 * Number of points of the reduced equation over F_p, counting the point at
 * infinity (and counting a singular point once, if the reduction has one).
 */
export function countPoints(E: Curve, p: number): number {
  const a1 = mod(E.a1, p);
  const a2 = mod(E.a2, p);
  const a3 = mod(E.a3, p);
  const a4 = mod(E.a4, p);
  const a6 = mod(E.a6, p);
  if (p === 2) {
    let count = 1;
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        const lhs = (y * y + a1 * x * y + a3 * y) % 2;
        const rhs = (x * x * x + a2 * x * x + a4 * x + a6) % 2;
        if (lhs === rhs) count++;
      }
    }
    return count;
  }
  // Complete the square: (2y + a₁x + a₃)² = 4x³ + b₂x² + 2b₄x + b₆.
  const b2 = (a1 * a1 + 4 * a2) % p;
  const b4 = (2 * a4 + a1 * a3) % p;
  const b6 = (a3 * a3 + 4 * a6) % p;
  const chi = quadraticCharacterTable(p);
  let count = 1 + p;
  for (let x = 0; x < p; x++) {
    const rhs = ((((4 * x + b2) % p) * x + 2 * b4) % p * x + b6) % p;
    count += chi[rhs];
  }
  return count;
}

/**
 * The trace of Frobenius a_p = p + 1 − #E(F_p). For a minimal equation this
 * is also right at bad primes: +1 for split multiplicative reduction, −1 for
 * non-split, 0 for additive.
 */
export function traceOfFrobenius(E: Curve, p: number): number {
  return p + 1 - countPoints(E, p);
}

export type ReductionType = 'good' | 'split multiplicative' | 'non-split multiplicative' | 'additive';

/** Reduction type at p, assuming the equation is minimal at p. */
export function reductionType(E: Curve, p: number): ReductionType {
  if (mod(discriminant(E), p) !== 0) return 'good';
  const ap = traceOfFrobenius(E, p);
  if (ap === 1) return 'split multiplicative';
  if (ap === -1) return 'non-split multiplicative';
  return 'additive';
}

/**
 * The Dirichlet coefficients a(1 … maxN) of L(E, s) = Σ a(n) n^(−s), built
 * from the point counts: a is multiplicative, with
 *   a(p^k) = a(p)·a(p^(k−1)) − p·a(p^(k−2))   at good primes,
 *   a(p^k) = a(p)^k                            at bad primes.
 * The equation must be minimal for the bad-prime values to be right.
 */
export function lSeriesCoefficients(E: Curve, maxN: number): Float64Array {
  const disc = discriminant(E);
  const spf = smallestPrimeFactors(maxN);
  const ap = new Float64Array(maxN + 1);
  for (let p = 2; p <= maxN; p++) if (spf[p] === p) ap[p] = traceOfFrobenius(E, p);
  return multiplicativeExtension(maxN, (p, k, prev1, prev2) => {
    if (k === 1) return ap[p];
    return mod(disc, p) === 0 ? ap[p] * prev1 : ap[p] * prev1 - p * prev2;
  });
}

/** #E(F_(p^k)) from a_p alone: p^k + 1 − (α^k + β^k), where αβ = p, α + β = a_p. */
export function pointsOverExtension(p: number, ap: number, k: number): number {
  // s_k = α^k + β^k satisfies s_k = a_p s_(k−1) − p s_(k−2).
  let s0 = 2;
  let s1 = ap;
  for (let i = 2; i <= k; i++) [s0, s1] = [s1, ap * s1 - p * s0];
  const sk = k === 0 ? 2 : s1;
  return p ** k + 1 - sk;
}

// ---------------------------------------------------------------------------
// The group law over F_p
// ---------------------------------------------------------------------------

/** An affine point, or null for the point at infinity. */
export type Point = { x: number; y: number } | null;

/** All points of E over F_p (p prime, good reduction), with the point at infinity first. */
export function listPoints(E: Curve, p: number): Point[] {
  const pts: Point[] = [null];
  for (let x = 0; x < p; x++) {
    for (let y = 0; y < p; y++) {
      if (onCurve(E, { x, y }, p)) pts.push({ x, y });
    }
  }
  return pts;
}

export function onCurve(E: Curve, P: Point, p: number): boolean {
  if (P === null) return true;
  const { x, y } = P;
  const lhs = mod(y * y + mod(E.a1, p) * x * y + mod(E.a3, p) * y, p);
  const rhs = mod(mod(mod(x + mod(E.a2, p), p) * x + mod(E.a4, p), p) * x + mod(E.a6, p), p);
  return lhs === rhs;
}

export function negatePoint(E: Curve, P: Point, p: number): Point {
  if (P === null) return null;
  return { x: P.x, y: mod(-P.y - E.a1 * P.x - E.a3, p) };
}

/** P + Q on E over F_p (good reduction at p), by the chord and tangent rule. */
export function addPoints(E: Curve, P: Point, Q: Point, p: number): Point {
  if (P === null) return Q;
  if (Q === null) return P;
  const a1 = mod(E.a1, p);
  const a2 = mod(E.a2, p);
  const a3 = mod(E.a3, p);
  const a4 = mod(E.a4, p);
  const a6 = mod(E.a6, p);
  let lambda: number;
  let nu: number;
  if (P.x === Q.x) {
    if (mod(P.y + Q.y + a1 * Q.x + a3, p) === 0) return null;
    const den = invmod(mod(2 * P.y + a1 * P.x + a3, p), p);
    if (den === null) return null;
    lambda = mod(mod(3 * P.x * P.x + 2 * a2 * P.x + a4 - a1 * P.y, p) * den, p);
    nu = mod(mod(-P.x * P.x % p * P.x + a4 * P.x + 2 * a6 - a3 * P.y, p) * den, p);
  } else {
    const den = invmod(mod(Q.x - P.x, p), p);
    if (den === null) return null;
    lambda = mod(mod(Q.y - P.y, p) * den, p);
    nu = mod(mod(P.y * Q.x - Q.y * P.x, p) * den, p);
  }
  const x3 = mod(lambda * lambda + a1 * lambda - a2 - P.x - Q.x, p);
  const y3 = mod(-(lambda + a1) * x3 - nu - a3, p);
  return { x: x3, y: y3 };
}

export function multiplyPoint(E: Curve, k: number, P: Point, p: number): Point {
  let result: Point = null;
  let base = k < 0 ? negatePoint(E, P, p) : P;
  let e = Math.abs(k);
  while (e > 0) {
    if (e & 1) result = addPoints(E, result, base, p);
    base = addPoints(E, base, base, p);
    e = Math.floor(e / 2);
  }
  return result;
}

export function pointOrder(E: Curve, P: Point, p: number): number {
  let Q = P;
  let n = 1;
  while (Q !== null) {
    Q = addPoints(E, Q, P, p);
    n++;
  }
  return n;
}

// ---------------------------------------------------------------------------
// A small catalogue
// ---------------------------------------------------------------------------

export interface CatalogueCurve {
  /** Cremona label of the isogeny class or curve. */
  label: string;
  curve: Curve;
  /** Equation as displayed. */
  equation: string;
  conductor: number;
  /** Rank of the group of rational points. */
  rank: number;
  /** Sign in the functional equation Λ(s) = w Λ(2 − s); equals (−1)^rank for these curves. */
  rootNumber: 1 | -1;
  /** Complex multiplication discriminant, when the curve has CM. */
  cm?: number;
  /** The eta quotient equal to the curve's weight 2 newform, when there is one. */
  eta?: readonly EtaFactor[];
  /** The eta quotient as displayed. */
  etaLabel?: string;
  note: string;
}

/**
 * Curves used across the module. All equations are global minimal models.
 * The eight with `eta` are, up to isogeny, the curves whose newform is an
 * eta quotient (Martin and Ono, 1997, list twelve conductors in all); the
 * tests check each one against direct point counts.
 */
export const CURVES: readonly CatalogueCurve[] = [
  {
    label: '11a',
    curve: curve(0, -1, 1, 0, 0),
    equation: 'y² + y = x³ − x²',
    conductor: 11,
    rank: 0,
    rootNumber: 1,
    eta: [[1, 2], [11, 2]],
    etaLabel: 'η(z)² η(11z)²',
    note: 'The elliptic curve of smallest conductor.',
  },
  {
    label: '14a',
    curve: curve(1, 0, 1, 4, -6),
    equation: 'y² + xy + y = x³ + 4x − 6',
    conductor: 14,
    rank: 0,
    rootNumber: 1,
    eta: [[1, 1], [2, 1], [7, 1], [14, 1]],
    etaLabel: 'η(z) η(2z) η(7z) η(14z)',
    note: 'Bad reduction at 2 and 7.',
  },
  {
    label: '15a',
    curve: curve(1, 1, 1, -10, -10),
    equation: 'y² + xy + y = x³ + x² − 10x − 10',
    conductor: 15,
    rank: 0,
    rootNumber: 1,
    eta: [[1, 1], [3, 1], [5, 1], [15, 1]],
    etaLabel: 'η(z) η(3z) η(5z) η(15z)',
    note: 'Bad reduction at 3 and 5.',
  },
  {
    label: '20a',
    curve: curve(0, 1, 0, 4, 4),
    equation: 'y² = x³ + x² + 4x + 4',
    conductor: 20,
    rank: 0,
    rootNumber: 1,
    eta: [[2, 2], [10, 2]],
    etaLabel: 'η(2z)² η(10z)²',
    note: 'Bad reduction at 2 and 5.',
  },
  {
    label: '24a',
    curve: curve(0, -1, 0, -4, 4),
    equation: 'y² = x³ − x² − 4x + 4',
    conductor: 24,
    rank: 0,
    rootNumber: 1,
    eta: [[2, 1], [4, 1], [6, 1], [12, 1]],
    etaLabel: 'η(2z) η(4z) η(6z) η(12z)',
    note: 'Bad reduction at 2 and 3.',
  },
  {
    label: '27a',
    curve: curve(0, 0, 1, 0, -7),
    equation: 'y² + y = x³ − 7',
    conductor: 27,
    rank: 0,
    rootNumber: 1,
    cm: -3,
    eta: [[3, 2], [9, 2]],
    etaLabel: 'η(3z)² η(9z)²',
    note: 'Complex multiplication by the Eisenstein integers: a_p = 0 whenever p ≡ 2 mod 3.',
  },
  {
    label: '32a',
    curve: curve(0, 0, 0, 4, 0),
    equation: 'y² = x³ + 4x',
    conductor: 32,
    rank: 0,
    rootNumber: 1,
    cm: -4,
    eta: [[4, 2], [8, 2]],
    etaLabel: 'η(4z)² η(8z)²',
    note: 'Complex multiplication by the Gaussian integers: a_p = 0 whenever p ≡ 3 mod 4.',
  },
  {
    label: '36a',
    curve: curve(0, 0, 0, 0, 1),
    equation: 'y² = x³ + 1',
    conductor: 36,
    rank: 0,
    rootNumber: 1,
    cm: -3,
    eta: [[6, 4]],
    etaLabel: 'η(6z)⁴',
    note: 'Complex multiplication by the Eisenstein integers.',
  },
  {
    label: '37a',
    curve: curve(0, 0, 1, -1, 0),
    equation: 'y² + y = x³ − x',
    conductor: 37,
    rank: 1,
    rootNumber: -1,
    note: 'The curve of smallest conductor with infinitely many rational points.',
  },
  {
    label: '389a',
    curve: curve(0, 1, 1, -2, 0),
    equation: 'y² + y = x³ + x² − 2x',
    conductor: 389,
    rank: 2,
    rootNumber: 1,
    note: 'The curve of smallest conductor with rank 2.',
  },
  {
    label: '5077a',
    curve: curve(0, 0, 1, -7, 6),
    equation: 'y² + y = x³ − 7x + 6',
    conductor: 5077,
    rank: 3,
    rootNumber: -1,
    note: 'The curve of smallest conductor with rank 3.',
  },
];

export function getCurve(label: string): CatalogueCurve {
  const found = CURVES.find((c) => c.label === label);
  if (!found) throw new Error(`Unknown curve ${label}`);
  return found;
}
