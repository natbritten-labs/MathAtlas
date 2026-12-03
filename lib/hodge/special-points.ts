/**
 * Where the curve classes on E₁ × E₂ jump, and which degrees the Lefschetz theorems reach.
 *
 * Isogenies. E_τ₂ is isogenous to E_τ₁ by an isogeny of degree m exactly when τ₂ = M·τ₁ for an integer
 * matrix M of determinant m, up to the moves of SL₂(ℤ) that do not change the curve. Every such M is
 * γ·H for γ in SL₂(ℤ) and a unique Hermite normal form H = [[a, b], [0, d]] with ad = m and 0 ≤ b < d,
 * so the matrices of determinant m up to SL₂(ℤ) on the left number σ₁(m), the sum of the divisors of m.
 * A non-primitive H = k·H′ moves τ exactly as H′ does, so the points isogenous to τ₁ by degree ≤ N are
 * the images of τ₁ under the primitive forms, reduced to the fundamental domain and de-duplicated; each
 * point keeps the smallest degree that reaches it. (For a τ₁ without complex multiplication different
 * primitive forms give different points; for a CM point like i several forms can land on the same one.)
 *
 * For a CM point τ₁ = (a + b√−D)/c the images are computed exactly as `Quadratic` numbers too, so the
 * claim "every point isogenous to i lies in ℚ(i), and there the curve-class count is 4" is checked
 * with exact arithmetic, not read off floating-point numbers.
 *
 * Coverage. On a smooth projective variety of dimension n, Hodge classes live in the even degrees 2k.
 * Degrees 0 and 2n are trivial (the whole variety, a point); degree 2 is the Lefschetz (1,1) theorem;
 * degree 2n − 2 follows by hard Lefschetz (L^{n−2}: H² → H^{2n−2} is an isomorphism that preserves
 * Hodge classes, and L is intersection with a hyperplane). Everything else, 4 ≤ 2k ≤ 2n − 4, is open
 * in general.
 */
import {
  cabs, cx, exactHomRank, gcd, mobius, neronSeveriRank, normaliseQuadratic, reduceTau,
  type Complex, type IntMatrix, type Quadratic,
} from './lattice';
import { abelianDiamond, hypersurfaceDiamond, projectiveSpaceDiamond, type Diamond } from './hodge-numbers';

// ---------------------------------------------------------------- matrices

export function determinant(m: IntMatrix): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

function times(a: IntMatrix, b: IntMatrix): IntMatrix {
  return [
    [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
    [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
  ];
}

/** The Hermite normal forms [[a, b], [0, d]] with ad = m and 0 ≤ b < d: one per class of determinant-m matrices. */
export function hermiteForms(m: number): IntMatrix[] {
  if (!Number.isInteger(m) || m < 1) return [];
  const forms: IntMatrix[] = [];
  for (let a = 1; a <= m; a++) {
    if (m % a !== 0) continue;
    const d = m / a;
    for (let b = 0; b < d; b++)
      forms.push([
        [a, b],
        [0, d],
      ]);
  }
  return forms;
}

/** Whether the entries of a Hermite form have no common factor (so it is not k times a smaller one). */
export function isPrimitive(m: IntMatrix): boolean {
  return gcd(gcd(m[0][0], m[0][1]), gcd(m[1][0], m[1][1])) === 1;
}

/**
 * τ reduced to the fundamental domain, with the boundary identified once: Re τ in [−½, ½), and on the
 * unit circle Re τ ≤ 0 (τ and −τ̄ = −1/τ are the same curve there). The matrix is in SL₂(ℤ).
 */
export function canonicalTau(tau: Complex): { tau: Complex; matrix: IntMatrix } {
  let { tau: t, matrix } = reduceTau(tau);
  if (t.re > 0.5 - 1e-9) {
    t = cx(t.re - 1, t.im);
    matrix = times(
      [
        [1, -1],
        [0, 1],
      ],
      matrix,
    );
  }
  if (t.re * t.re + t.im * t.im < 1 + 1e-9 && t.re > 1e-9) {
    t = cx(-t.re, t.im);
    matrix = times(
      [
        [0, -1],
        [1, 0],
      ],
      matrix,
    );
  }
  return { tau: t, matrix };
}

export interface SpecialPoint {
  /** τ₂ in the fundamental domain */
  tau: Complex;
  /** an integer matrix with τ₂ = M·τ₁ and det M = degree */
  matrix: IntMatrix;
  /** the smallest isogeny degree found that reaches this point */
  degree: number;
}

/**
 * Every τ₂ in the fundamental domain with E_τ₂ isogenous to E_τ₁ by an isogeny of degree at most N,
 * sorted by degree. Degree 1 gives τ₁ itself (reduced).
 */
export function isogenousPoints(tau1: Complex, N: number): SpecialPoint[] {
  if (!(tau1.im > 0) || !Number.isFinite(tau1.re) || !Number.isFinite(tau1.im)) return [];
  const limit = Math.max(0, Math.floor(N));
  const points: SpecialPoint[] = [];
  for (let m = 1; m <= limit; m++)
    for (const H of hermiteForms(m)) {
      if (!isPrimitive(H)) continue;
      const image = mobius(H, tau1);
      if (!image || !(image.im > 0)) continue;
      const { tau, matrix } = canonicalTau(image);
      if (points.some((p) => cabs(cx(p.tau.re - tau.re, p.tau.im - tau.im)) < 1e-7 * Math.max(1, tau.im))) continue;
      points.push({ tau, matrix: times(matrix, H), degree: m });
    }
  return points;
}

/** The exact image (aτ + b)/(cτ + d) of τ = (x + y√−D)/z, or null if the denominator is zero. */
export function mobiusQuadratic(m: IntMatrix, q: Quadratic): Quadratic | null {
  const [[a, b], [c, d]] = m;
  const { a: x, b: y, c: z, D } = normaliseQuadratic(q);
  // Numerator P + Q√−D and denominator R + S√−D (the common factor 1/z cancels).
  const P = a * x + b * z;
  const Q = a * y;
  const R = c * x + d * z;
  const S = c * y;
  const den = R * R + D * S * S;
  if (den === 0 || ![P, Q, R, S, den, P * R + D * Q * S, Q * R - P * S].every(Number.isSafeInteger)) return null;
  let re = P * R + D * Q * S;
  let im = Q * R - P * S;
  let c2 = den;
  const g = gcd(gcd(re, im), c2) || 1;
  re /= g;
  im /= g;
  c2 /= g;
  if (im === 0) return null;
  return { a: re, b: im, c: c2, D };
}

// ---------------------------------------------------------------- presets for E × E′

type ExactKind =
  /** both τ in imaginary quadratic fields: the rank is computed by `exactHomRank` */
  | { kind: 'quadratic'; tau1: Quadratic; tau2: Quadratic }
  /** τ₂ = M·τ₁ with τ₁ not quadratic: one isogeny and no complex multiplication */
  | { kind: 'isogenous'; matrix: IntMatrix }
  /** τ₁ not algebraic and τ₂ quadratic: a relation would put τ₁ in τ₂'s field, so Hom is zero */
  | { kind: 'unrelated' };

export interface LatticePreset {
  id: string;
  label: string;
  tau1: Complex;
  tau2: Complex;
  exact: ExactKind;
}

const quad = (q: Quadratic) => cx(q.a / q.c, (q.b * Math.sqrt(q.D)) / q.c);
/** 0.3 + (π/3)i: not algebraic, since π is transcendental (the computer holds a 16-digit approximation). */
const GENERIC_TAU1 = cx(0.3, Math.PI / 3);
const I: Quadratic = { a: 0, b: 1, c: 1, D: 1 };
const IN_QI: Quadratic = { a: 1, b: 2, c: 3, D: 1 };
const SQRT2I: Quadratic = { a: 0, b: 1, c: 1, D: 2 };
const GENERIC_TAU2: Quadratic = { a: -2, b: 11, c: 10, D: 1 };

export const LATTICE_PRESETS: LatticePreset[] = [
  { id: 'generic', label: 'Generic', tau1: GENERIC_TAU1, tau2: quad(GENERIC_TAU2), exact: { kind: 'unrelated' } },
  {
    id: 'double',
    label: 'τ₂ = 2τ₁',
    tau1: GENERIC_TAU1,
    tau2: cx(2 * GENERIC_TAU1.re, 2 * GENERIC_TAU1.im),
    exact: {
      kind: 'isogenous',
      matrix: [
        [2, 0],
        [0, 1],
      ],
    },
  },
  { id: 'square', label: 'τ₁ = τ₂ = i', tau1: quad(I), tau2: quad(I), exact: { kind: 'quadratic', tau1: I, tau2: I } },
  { id: 'gaussian', label: 'τ₁ = i, τ₂ = (1 + 2i)/3', tau1: quad(I), tau2: quad(IN_QI), exact: { kind: 'quadratic', tau1: I, tau2: IN_QI } },
  { id: 'fields', label: 'τ₁ = i, τ₂ = √2·i', tau1: quad(I), tau2: quad(SQRT2I), exact: { kind: 'quadratic', tau1: I, tau2: SQRT2I } },
];

/** The Néron–Severi rank 2 + rank Hom(E₁, E₂) of a preset, by exact arithmetic or by the stated argument. */
export function presetRank(p: LatticePreset): number {
  if (p.exact.kind === 'quadratic') return neronSeveriRank(exactHomRank(p.exact.tau1, p.exact.tau2));
  if (p.exact.kind === 'isogenous') return neronSeveriRank(1);
  return neronSeveriRank(0);
}

// ---------------------------------------------------------------- thinness

/**
 * The area of the fundamental domain cut off at Im τ = top (top ≥ 1):
 * ∫ from −½ to ½ of (top − √(1 − x²)) dx = top − √3/4 − π/6.
 */
export function truncatedDomainArea(top: number): number {
  return top - Math.sqrt(3) / 4 - Math.PI / 6;
}

// ---------------------------------------------------------------- the Lefschetz theorems by degree

export type Coverage = 'odd' | 'trivial' | 'lefschetz' | 'hard' | 'open';

export interface DegreeCoverage {
  degree: number;
  status: Coverage;
  /** the degree hard Lefschetz pairs this one with: 2n − degree */
  partner: number;
}

/**
 * For a smooth projective variety of dimension n ≥ 1: which theorem gives the Hodge conjecture in each
 * degree 0 … 2n. Odd degrees have no Hodge classes.
 */
export function lefschetzCoverage(n: number): DegreeCoverage[] {
  if (!Number.isInteger(n) || n < 1) return [];
  const out: DegreeCoverage[] = [];
  for (let k = 0; k <= 2 * n; k++) {
    let status: Coverage;
    if (k % 2 === 1) status = 'odd';
    else if (k === 0 || k === 2 * n) status = 'trivial';
    else if (k === 2) status = 'lefschetz';
    else if (k === 2 * n - 2) status = 'hard';
    else status = 'open';
    out.push({ degree: k, status, partner: 2 * n - k });
  }
  return out;
}

export type VarietyFamily = 'projective' | 'cubic' | 'quartic' | 'abelian';

/** The diamond of a member of each family in dimension n. */
export function familyDiamond(family: VarietyFamily, n: number): Diamond {
  switch (family) {
    case 'projective':
      return projectiveSpaceDiamond(n);
    case 'cubic':
      return hypersurfaceDiamond(n, 3);
    case 'quartic':
      return hypersurfaceDiamond(n, 4);
    case 'abelian':
      return abelianDiamond(n);
  }
}
