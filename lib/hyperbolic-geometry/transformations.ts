/**
 * Mobius transformations and isometries of hyperbolic space.
 * Isometries of the Poincare disk are elements of SU(1,1):
 *   z -> (a*z + b) / (conj(b)*z + conj(a))  where |a|^2 - |b|^2 = 1
 */

import type {
  Complex,
  Matrix2x2,
  PoincareDiskPoint,
  IsometryClassification,
} from './types';
import { complex } from './types';

// ============================================================================
// Core Mobius operations
// ============================================================================

/**
 * Apply a Mobius transformation z -> (a*z + b) / (c*z + d)
 */
function applyMobius(matrix: Matrix2x2, z: Complex): Complex {
  const num = complex.add(complex.mul(matrix.a, z), matrix.b);
  const den = complex.add(complex.mul(matrix.c, z), matrix.d);
  return complex.div(num, den);
}

/**
 * Apply a Mobius transformation to a Poincare disk point.
 */
export function applyMobiusToPoint(
  matrix: Matrix2x2,
  p: PoincareDiskPoint
): PoincareDiskPoint {
  const z = complex.fromPoint(p);
  const result = applyMobius(matrix, z);
  return complex.toPoint(result);
}

/**
 * Compose two Mobius transformations: A * B (apply B first, then A)
 */
function composeMobius(A: Matrix2x2, B: Matrix2x2): Matrix2x2 {
  return {
    a: complex.add(complex.mul(A.a, B.a), complex.mul(A.b, B.c)),
    b: complex.add(complex.mul(A.a, B.b), complex.mul(A.b, B.d)),
    c: complex.add(complex.mul(A.c, B.a), complex.mul(A.d, B.c)),
    d: complex.add(complex.mul(A.c, B.b), complex.mul(A.d, B.d)),
  };
}

/**
 * Inverse of a Mobius transformation.
 * For [a,b;c,d], inverse is [d,-b;-c,a] / (ad-bc)
 */
function inverseMobius(matrix: Matrix2x2): Matrix2x2 {
  const det = complex.sub(
    complex.mul(matrix.a, matrix.d),
    complex.mul(matrix.b, matrix.c)
  );
  const invDet = complex.div(complex.one(), det);

  return {
    a: complex.mul(matrix.d, invDet),
    b: complex.mul(complex.neg(matrix.b), invDet),
    c: complex.mul(complex.neg(matrix.c), invDet),
    d: complex.mul(matrix.a, invDet),
  };
}

// ============================================================================
// Specific isometries of the Poincare disk
// ============================================================================

/**
 * Hyperbolic translation: moves the origin to point p.
 * T(z) = (z + p) / (1 + conj(p)*z)
 * As SU(1,1): a = 1/sqrt(1-|p|^2), b = p/sqrt(1-|p|^2)
 */
export function translationToPoint(p: PoincareDiskPoint): Matrix2x2 {
  const pz = complex.fromPoint(p);
  const r2 = complex.abs2(pz);
  const scale = 1 / Math.sqrt(Math.max(1e-12, 1 - r2));

  return {
    a: complex.create(scale, 0),
    b: complex.scale(pz, scale),
    c: complex.scale(complex.conj(pz), scale),
    d: complex.create(scale, 0),
  };
}

/**
 * Rotation about the origin by angle theta.
 * T(z) = e^{i*theta} * z
 */
export function rotationAboutOrigin(theta: number): Matrix2x2 {
  const halfTheta = theta / 2;
  return {
    a: complex.fromPolar(1, halfTheta),
    b: complex.zero(),
    c: complex.zero(),
    d: complex.fromPolar(1, -halfTheta),
  };
}

// ============================================================================
// Classification
// ============================================================================

/**
 * Classify a Mobius transformation as elliptic, parabolic, or hyperbolic.
 * Based on the trace of the det-1 normalization: |tr| < 2 elliptic,
 * |tr| = 2 parabolic, |tr| > 2 hyperbolic. The input matrix need not have
 * det = 1 (e.g. mobiusFromThreePoints returns unnormalized matrices), so
 * the trace is divided by sqrt(det) before the test.
 */
export function classifyIsometry(matrix: Matrix2x2): IsometryClassification {
  const det = complex.sub(
    complex.mul(matrix.a, matrix.d),
    complex.mul(matrix.b, matrix.c)
  );
  const sqrtDet = complex.sqrt(det);
  const trace = complex.div(complex.add(matrix.a, matrix.d), sqrtDet);
  const traceAbs = complex.abs(trace);
  const traceReal = trace.re;

  const fixedPts = findFixedPoints(matrix);

  if (Math.abs(traceAbs - 2) < 1e-6) {
    return {
      type: 'parabolic',
      fixedPoints: fixedPts.map(complex.toPoint),
      trace,
      parameter: 0,
    };
  } else if (traceAbs < 2) {
    // Elliptic: rotation angle (use |Re tr| — the matrix is only defined up
    // to sign, so tr and -tr describe the same Mobius map)
    const angle = 2 * Math.acos(Math.min(1, Math.max(-1, Math.abs(traceReal) / 2)));
    return {
      type: 'elliptic',
      fixedPoints: fixedPts.map(complex.toPoint),
      trace,
      parameter: angle,
    };
  } else {
    // Hyperbolic: translation distance
    const dist = 2 * Math.acosh(traceAbs / 2);
    return {
      type: 'hyperbolic',
      fixedPoints: fixedPts.map(complex.toPoint),
      trace,
      parameter: dist,
    };
  }
}

/**
 * Find fixed points of a Mobius transformation.
 * Solves (a*z + b) / (c*z + d) = z  =>  c*z^2 + (d-a)*z - b = 0
 */
export function findFixedPoints(matrix: Matrix2x2): Complex[] {
  const { a, b, c, d } = matrix;

  // If c ≈ 0, the fixed point equation is (a-d)*z + b = 0
  if (complex.abs(c) < 1e-10) {
    const diff = complex.sub(a, d);
    if (complex.abs(diff) < 1e-10) {
      return []; // Identity or nearly so
    }
    return [complex.div(complex.neg(b), diff)];
  }

  // Quadratic: c*z^2 + (d-a)*z - b = 0
  const dMinusA = complex.sub(d, a);
  const disc = complex.sub(
    complex.mul(dMinusA, dMinusA),
    complex.scale(complex.mul(c, b), -4)
  );
  const sqrtDisc = complex.sqrt(disc);

  const z1 = complex.div(
    complex.sub(complex.neg(dMinusA), sqrtDisc),
    complex.scale(c, 2)
  );
  const z2 = complex.div(
    complex.add(complex.neg(dMinusA), sqrtDisc),
    complex.scale(c, 2)
  );

  return [z1, z2];
}

/**
 * Determine the Mobius transformation sending three points to three targets.
 * Uses the cross-ratio method.
 */
export function mobiusFromThreePoints(
  z1: Complex, z2: Complex, z3: Complex,
  w1: Complex, w2: Complex, w3: Complex
): Matrix2x2 {
  // T1: sends z1->0, z2->1, z3->inf
  // T2: sends w1->0, w2->1, w3->inf
  // Result: T2^{-1} * T1

  const T1 = crossRatioMatrix(z1, z2, z3);
  const T2 = crossRatioMatrix(w1, w2, w3);
  const T2inv = inverseMobius(T2);

  return composeMobius(T2inv, T1);
}

/**
 * Build the Mobius transformation sending z1->0, z2->1, z3->inf
 */
function crossRatioMatrix(z1: Complex, z2: Complex, z3: Complex): Matrix2x2 {
  // (z - z1)(z2 - z3) / ((z - z3)(z2 - z1))
  const z2z3 = complex.sub(z2, z3);
  const z2z1 = complex.sub(z2, z1);

  return {
    a: z2z3,
    b: complex.mul(complex.neg(z1), z2z3),
    c: z2z1,
    d: complex.mul(complex.neg(z3), z2z1),
  };
}

/**
 * Cross-ratio of four complex numbers: (z1,z2;z3,z4)
 * = ((z1-z3)(z2-z4)) / ((z1-z4)(z2-z3))
 */
export function crossRatio(
  z1: Complex, z2: Complex, z3: Complex, z4: Complex
): Complex {
  const num = complex.mul(complex.sub(z1, z3), complex.sub(z2, z4));
  const den = complex.mul(complex.sub(z1, z4), complex.sub(z2, z3));
  return complex.div(num, den);
}

