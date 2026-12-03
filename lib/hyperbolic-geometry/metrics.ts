/**
 * Hyperbolic distance and metric tensor computations.
 * All distances are in the hyperbolic metric (curvature K = -1).
 */

import type { PoincareDiskPoint } from './types';

// ============================================================================
// Distance functions
// ============================================================================

/**
 * Hyperbolic distance in the Poincare disk model.
 * d(p,q) = arccosh(1 + 2|p-q|^2 / ((1-|p|^2)(1-|q|^2)))
 */
export function poincareDiskDistance(
  p: PoincareDiskPoint,
  q: PoincareDiskPoint
): number {
  const dx = p.x - q.x;
  const dy = p.y - q.y;
  const dist2 = dx * dx + dy * dy;
  const rp2 = p.x * p.x + p.y * p.y;
  const rq2 = q.x * q.x + q.y * q.y;
  const denom = (1 - rp2) * (1 - rq2);

  if (denom <= 0) return Infinity;

  const arg = 1 + (2 * dist2) / denom;
  return Math.acosh(Math.max(1, arg));
}

// ============================================================================
// Metric tensor components
// ============================================================================

/**
 * Conformal factor for the Poincare disk metric.
 * lambda = 2 / (1 - |p|^2), so ds^2 = lambda^2 (dx^2 + dy^2)
 */
export function poincareDiskMetricFactor(p: PoincareDiskPoint): number {
  const r2 = p.x * p.x + p.y * p.y;
  if (r2 >= 1) return Infinity;
  return 2 / (1 - r2);
}

// ============================================================================
// Geometric quantities
// ============================================================================

/**
 * Circumference of a hyperbolic circle: C = 2*pi*sinh(r)
 */
export function hyperbolicCircleCircumference(radius: number): number {
  return 2 * Math.PI * Math.sinh(radius);
}

/**
 * Area of a hyperbolic circle: A = 2*pi*(cosh(r) - 1)
 */
export function hyperbolicCircleArea(radius: number): number {
  return 2 * Math.PI * (Math.cosh(radius) - 1);
}

/**
 * Angle of parallelism: Pi(d) = 2 * arctan(exp(-d))
 */
export function angleOfParallelism(distance: number): number {
  return 2 * Math.atan(Math.exp(-distance));
}

// ============================================================================
// Hyperbolic trigonometry
// ============================================================================

// ============================================================================
// Minkowski inner product
// ============================================================================

/**
 * Compute the angle at vertex B of a hyperbolic triangle with vertices A, B, C
 * in the Poincare disk model.
 */
export function hyperbolicAngleAtVertex(
  A: PoincareDiskPoint,
  B: PoincareDiskPoint,
  C: PoincareDiskPoint
): number {
  // In the conformal Poincare disk model, angles are preserved
  // so we can compute Euclidean angles of the tangent vectors at B

  // For the Poincare disk, we need the tangent vectors of the geodesics at B.
  // The tangent direction at B to the geodesic B->P is obtained by
  // transforming to the origin (where geodesics are straight lines)
  // and then looking at the direction.

  // Mobius transform sending B to origin: T(z) = (z - B) / (1 - conj(B)*z)
  // The derivative at B is: T'(B) = 1 / (1 - |B|^2)
  // Tangent vector to geodesic B->A at B in the mapped space:
  // direction proportional to T(A) = (A - B) / (1 - conj(B)*A)
  const tA = mobiusSubtract(A, B);
  const tC = mobiusSubtract(C, B);

  const angleA = Math.atan2(tA.y, tA.x);
  const angleC = Math.atan2(tC.y, tC.x);

  let angle = Math.abs(angleA - angleC);
  if (angle > Math.PI) angle = 2 * Math.PI - angle;
  return angle;
}

/**
 * Mobius subtraction: the image of A under the Mobius transform sending B to origin.
 * T(z) = (z - B) / (1 - conj(B)*z)
 */
function mobiusSubtract(
  A: PoincareDiskPoint,
  B: PoincareDiskPoint
): PoincareDiskPoint {
  // z - B
  const numRe = A.x - B.x;
  const numIm = A.y - B.y;
  // 1 - conj(B)*z = 1 - (B.x - i*B.y)*(A.x + i*A.y)
  //               = 1 - B.x*A.x - B.y*A.y - i*(B.x*A.y - B.y*A.x)
  const denomRe = 1 - B.x * A.x - B.y * A.y;
  const denomIm = -(B.x * A.y - B.y * A.x);
  const denomAbs2 = denomRe * denomRe + denomIm * denomIm;

  if (denomAbs2 < 1e-12) return { x: 0, y: 0 };

  return {
    x: (numRe * denomRe + numIm * denomIm) / denomAbs2,
    y: (numIm * denomRe - numRe * denomIm) / denomAbs2,
  };
}
