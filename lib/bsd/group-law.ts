/**
 * The chord-and-tangent construction over the rationals, step by step.
 *
 * `addPoints` in curve.ts gives the answer P + Q. This file opens the box: the
 * line through P and Q (or the tangent at P when P = Q) with its exact slope λ
 * and intercept ν, the cubic in x whose three roots are where that line meets
 * the curve, and the third point R* before it is reflected. The cubic is
 *
 *   x³ − (λ² + a₁λ − a₂)x² − (2λν + a₁ν + a₃λ − a₄)x − (ν² + a₃ν − a₆) = 0,
 *
 * found by putting y = λx + ν into y² + a₁xy + a₃y = x³ + a₂x² + a₄x + a₆. Its
 * coefficients are rational and two of its roots (x of P and of Q) are rational,
 * so the third root is too: it is the sum of the roots, λ² + a₁λ − a₂, minus the
 * other two. That is the whole reason the rational points are closed under the
 * construction.
 *
 * Also here: the multiples P, 2P, …, nP with the sizes of their fractions (the
 * digits grow like n², because the canonical height is a quadratic form), the
 * associativity check (P + Q) + R = P + (Q + R) in exact arithmetic, a small
 * search for rational points to choose from, and a seeded random choice of
 * small combinations of generators.
 */

import {
  addPoints,
  combination,
  negate,
  onCurve,
  samePoint,
  type Curve,
  type FPoint,
  type RPoint,
} from './curve';
import { add, digitCount, div, eq, isZero, mul, neg, q, sqrtExact, sub, type Q } from './rational';

/** What kind of line the construction used. */
type LineKind =
  /** Through two different points. */
  | 'chord'
  /** The tangent at P (P = Q), not vertical. */
  | 'tangent'
  /** A vertical line through P and Q = −P (P ≠ Q): the third point is O. */
  | 'vertical'
  /** The vertical tangent at a point of order 2 (P = Q = −P): the third point is O. */
  | 'vertical-tangent'
  /** One of the points is O: the line is the vertical line through the other. */
  | 'through-infinity';

export interface ChordStep {
  kind: LineKind;
  /** The slope λ of the line y = λx + ν; null for a vertical line. */
  slope: Q | null;
  /** The intercept ν; null for a vertical line. */
  intercept: Q | null;
  /** For a vertical line, the x where it stands (null when both points are O). */
  verticalX: Q | null;
  /** The third point where the line meets the curve, before reflection (null for O). */
  third: RPoint;
  /** P + Q, the reflection of the third point. */
  sum: RPoint;
}

const qa = (E: Curve) => ({ a1: q(E.a1), a2: q(E.a2), a3: q(E.a3), a4: q(E.a4), a6: q(E.a6) });

/**
 * The line through P and Q (the tangent if P = Q) and the third point where it
 * meets the curve, exactly. Agrees with `addPoints`: `sum` is P + Q.
 */
export function chordThird(E: Curve, P: RPoint, Q2: RPoint): ChordStep {
  if (P === null || Q2 === null) {
    const other = P === null ? Q2 : P;
    // The vertical line through the other point meets the curve at it, at its negative, and at O.
    return {
      kind: 'through-infinity',
      slope: null,
      intercept: null,
      verticalX: other === null ? null : other.x,
      third: negate(E, other),
      sum: other,
    };
  }
  const { a1, a2, a3, a4 } = qa(E);
  let lambda: Q;
  let kind: LineKind;
  if (eq(P.x, Q2.x)) {
    const same = samePoint(P, Q2);
    // 2y + a₁x + a₃ = 0 is where the tangent is vertical (the point is its own negative).
    const fy = add(add(mul(q(2), P.y), mul(a1, P.x)), a3);
    if (!same || isZero(fy)) {
      return {
        kind: same ? 'vertical-tangent' : 'vertical',
        slope: null,
        intercept: null,
        verticalX: P.x,
        third: null,
        sum: null,
      };
    }
    const fx = sub(add(add(mul(q(3), mul(P.x, P.x)), mul(mul(q(2), a2), P.x)), a4), mul(a1, P.y));
    lambda = div(fx, fy);
    kind = 'tangent';
  } else {
    lambda = div(sub(Q2.y, P.y), sub(Q2.x, P.x));
    kind = 'chord';
  }
  const nu = sub(P.y, mul(lambda, P.x));
  const x3 = sub(sub(sub(add(mul(lambda, lambda), mul(a1, lambda)), a2), P.x), Q2.x);
  const third = { x: x3, y: add(mul(lambda, x3), nu) };
  return { kind, slope: lambda, intercept: nu, verticalX: null, third, sum: negate(E, third) };
}

/**
 * The monic cubic x³ + c₂x² + c₁x + c₀ whose roots are the x-coordinates where
 * the line y = λx + ν meets the curve. Returned as [c₂, c₁, c₀].
 */
export function cubicThroughLine(E: Curve, lambda: Q, nu: Q): [Q, Q, Q] {
  const { a1, a2, a3, a4, a6 } = qa(E);
  const s2 = sub(add(mul(lambda, lambda), mul(a1, lambda)), a2);
  const s1 = sub(add(add(mul(mul(q(2), lambda), nu), mul(a1, nu)), mul(a3, lambda)), a4);
  const s0 = sub(add(mul(nu, nu), mul(a3, nu)), a6);
  return [neg(s2), neg(s1), neg(s0)];
}

/** The value of the monic cubic x³ + c₂x² + c₁x + c₀ at x, exactly. */
export function evaluateCubic(c: readonly [Q, Q, Q], x: Q): Q {
  return add(mul(add(mul(add(x, c[0]), x), c[1]), x), c[2]);
}

// ---------------------------------------------------------------------------
// The same step in floating point, for points dragged along the real curve
// ---------------------------------------------------------------------------

export interface ChordStepFloat {
  kind: LineKind;
  slope: number | null;
  intercept: number | null;
  verticalX: number | null;
  third: FPoint;
  sum: FPoint;
}

/**
 * The float version of `chordThird`. Two x-coordinates closer than `tolerance`
 * (relative) count as equal, so a dragged point that lands on Q or on −Q gets
 * the tangent or the vertical line rather than a line of enormous slope.
 */
export function chordThirdFloat(E: Curve, P: FPoint, Q2: FPoint, tolerance = 1e-9): ChordStepFloat {
  const neg2 = (R: FPoint): FPoint => (R === null ? null : { x: R.x, y: -R.y - E.a1 * R.x - E.a3 });
  if (P === null || Q2 === null) {
    const other = P === null ? Q2 : P;
    return { kind: 'through-infinity', slope: null, intercept: null, verticalX: other === null ? null : other.x, third: neg2(other), sum: other };
  }
  const { a1, a2, a3, a4 } = E;
  const scale = Math.max(1, Math.abs(P.x), Math.abs(Q2.x));
  let lambda: number;
  let kind: LineKind;
  if (Math.abs(P.x - Q2.x) < tolerance * scale) {
    const same = Math.abs(P.y - Q2.y) < tolerance * Math.max(1, Math.abs(P.y));
    const fy = 2 * P.y + a1 * P.x + a3;
    if (!same || Math.abs(fy) < tolerance * Math.max(1, Math.abs(P.y))) {
      return { kind: same ? 'vertical-tangent' : 'vertical', slope: null, intercept: null, verticalX: P.x, third: null, sum: null };
    }
    lambda = (3 * P.x * P.x + 2 * a2 * P.x + a4 - a1 * P.y) / fy;
    kind = 'tangent';
  } else {
    lambda = (Q2.y - P.y) / (Q2.x - P.x);
    kind = 'chord';
  }
  const nu = P.y - lambda * P.x;
  const x3 = lambda * lambda + a1 * lambda - a2 - P.x - Q2.x;
  const y3 = lambda * x3 + nu;
  if (!Number.isFinite(lambda) || !Number.isFinite(x3) || !Number.isFinite(y3)) {
    return { kind: 'vertical', slope: null, intercept: null, verticalX: P.x, third: null, sum: null };
  }
  const third = { x: x3, y: y3 };
  return { kind, slope: lambda, intercept: nu, verticalX: null, third, sum: neg2(third) };
}

// ---------------------------------------------------------------------------
// Multiples of a point, and how fast their fractions grow
// ---------------------------------------------------------------------------

export interface OrbitStep {
  n: number;
  /** nP (null if it is O, which happens only for a point of finite order). */
  point: RPoint;
  /** Digits of the numerator and denominator of x(nP) (0 for O). */
  numDigits: number;
  denDigits: number;
  /** Digits of max(|numerator|, denominator): the naive height in base 10, rounded up. */
  digits: number;
  /** log(digits)/log n, which tends to 2 (null for n = 1 or O). */
  growthExponent: number | null;
}

function stepOf(n: number, point: RPoint): OrbitStep {
  if (point === null) return { n, point, numDigits: 0, denDigits: 0, digits: 0, growthExponent: null };
  const numDigits = digitCount(point.x.num);
  const denDigits = digitCount(point.x.den);
  const digits = Math.max(numDigits, denDigits);
  const growthExponent = n > 1 ? Math.log(digits) / Math.log(n) : null;
  return { n, point, numDigits, denDigits, digits, growthExponent };
}

/** P, 2P, …, nP, each made from the last by one more chord through P. */
export function orbit(E: Curve, P: RPoint, n: number): OrbitStep[] {
  const out: OrbitStep[] = [];
  let R: RPoint = null;
  for (let k = 1; k <= n; k++) {
    R = addPoints(E, R, P);
    out.push(stepOf(k, R));
  }
  return out;
}

/** The sizes of the fraction x(R) for a point already computed (as in `orbit`). */
export function sizeOf(R: RPoint): Pick<OrbitStep, 'numDigits' | 'denDigits' | 'digits'> {
  const { numDigits, denDigits, digits } = stepOf(1, R);
  return { numDigits, denDigits, digits };
}

// ---------------------------------------------------------------------------
// The group axioms, exactly
// ---------------------------------------------------------------------------

export interface AssociativityCheck {
  PQ: RPoint;
  QR: RPoint;
  /** (P + Q) + R. */
  left: RPoint;
  /** P + (Q + R). */
  right: RPoint;
  equal: boolean;
}

export function associativityCheck(E: Curve, P: RPoint, Q2: RPoint, R: RPoint): AssociativityCheck {
  const PQ = addPoints(E, P, Q2);
  const QR = addPoints(E, Q2, R);
  const left = addPoints(E, PQ, R);
  const right = addPoints(E, P, QR);
  return { PQ, QR, left, right, equal: samePoint(left, right) };
}

// ---------------------------------------------------------------------------
// Small rational points to choose from
// ---------------------------------------------------------------------------

function gcdNum(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/**
 * Rational points with x = u/v², |u| ≤ uMax and 1 ≤ v ≤ vMax (on an integral
 * equation every rational point has x of this shape), found by solving the
 * quadratic in y exactly. Sorted by the size of x (its naive height), O not included. A search
 * like this finds the points of small height only; it cannot show there are
 * no others.
 */
export function smallPoints(E: Curve, uMax = 30, vMax = 4): Exclude<RPoint, null>[] {
  const { a1, a2, a3, a4, a6 } = qa(E);
  const found: Exclude<RPoint, null>[] = [];
  for (let v = 1; v <= vMax; v++) {
    for (let u = -uMax; u <= uMax; u++) {
      if (gcdNum(u, v) !== 1) continue;
      const x = q(u, v * v);
      // y² + (a₁x + a₃)y − f(x) = 0 has discriminant D = (a₁x + a₃)² + 4f(x).
      const b = add(mul(a1, x), a3);
      const x2 = mul(x, x);
      const f = add(add(add(mul(x2, x), mul(a2, x2)), mul(a4, x)), a6);
      const D = add(mul(b, b), mul(q(4), f));
      if (D.num < BigInt(0)) continue;
      const rn = sqrtExact(D.num);
      const rd = sqrtExact(D.den);
      if (rn === null || rd === null) continue;
      const root = q(rn, rd);
      const ys = isZero(root) ? [div(neg(b), q(2))] : [div(sub(neg(b), root), q(2)), div(add(neg(b), root), q(2))];
      for (const y of ys) {
        const P = { x, y };
        if (onCurve(E, P)) found.push(P);
      }
    }
  }
  // By the naive height max(|u|, v²) of x, then by x, then by y.
  const size = (P: Exclude<RPoint, null>) => Math.max(Math.abs(Number(P.x.num)), Number(P.x.den));
  const cmp = (a: Q, b: Q) => Math.sign(Number(a.num * b.den - b.num * a.den));
  return found.sort((A, B) => size(A) - size(B) || cmp(A.x, B.x) || cmp(A.y, B.y));
}

// ---------------------------------------------------------------------------
// Seeded random combinations of generators
// ---------------------------------------------------------------------------

/** A small deterministic generator (mulberry32): the same seed gives the same numbers on server and client. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Three points, each a combination Σ nᵢ Gᵢ of the generators with every
 * |nᵢ| ≤ maxCoefficient, drawn from `random`. Returns the coefficients too.
 */
export function randomTriple(
  E: Curve,
  generators: readonly RPoint[],
  random: () => number,
  maxCoefficient = 3,
): { points: [RPoint, RPoint, RPoint]; coefficients: number[][] } {
  const coefficients: number[][] = [];
  const points: RPoint[] = [];
  for (let k = 0; k < 3; k++) {
    let c: number[];
    do {
      c = generators.map(() => Math.floor(random() * (2 * maxCoefficient + 1)) - maxCoefficient);
    } while (c.every((v) => v === 0) && generators.length > 0);
    coefficients.push(c);
    points.push(combination(E, c, generators));
  }
  return { points: points as [RPoint, RPoint, RPoint], coefficients };
}
