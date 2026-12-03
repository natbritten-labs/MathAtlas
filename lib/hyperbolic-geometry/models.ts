/**
 * Model conversion functions for hyperbolic geometry.
 * Converts between Poincare disk, upper half-plane, Klein disk, and hyperboloid.
 */

import type {
  PoincareDiskPoint,
  UpperHalfPlanePoint,
  KleinPoint,
  HyperboloidPoint,
} from './types';

// ============================================================================
// Poincare disk <-> Upper half-plane (Cayley transform)
// ============================================================================

/**
 * Cayley transform: Poincare disk -> upper half-plane
 * w = i(1 + z) / (1 - z)
 */
export function poincareDiskToUpperHalfPlane(
  p: PoincareDiskPoint
): UpperHalfPlanePoint {
  const denom = (1 - p.x) * (1 - p.x) + p.y * p.y;
  return {
    x: (-2 * p.y) / denom,
    y: (1 - p.x * p.x - p.y * p.y) / denom,
  };
}

/**
 * Inverse Cayley transform: upper half-plane -> Poincare disk
 * z = (w - i) / (w + i)
 */
export function upperHalfPlaneToPoincareDisk(
  p: UpperHalfPlanePoint
): PoincareDiskPoint {
  const denom = p.x * p.x + (p.y + 1) * (p.y + 1);
  return {
    x: (p.x * p.x + p.y * p.y - 1) / denom,
    y: (-2 * p.x) / denom,
  };
}

// ============================================================================
// Poincare disk <-> Klein disk
// ============================================================================

/**
 * Poincare disk -> Klein disk
 * k = 2p / (1 + |p|^2)
 */
export function poincareDiskToKlein(p: PoincareDiskPoint): KleinPoint {
  const r2 = p.x * p.x + p.y * p.y;
  const scale = 2 / (1 + r2);
  return {
    x: p.x * scale,
    y: p.y * scale,
  };
}

/**
 * Klein disk -> Poincare disk
 * p = k / (1 + sqrt(1 - |k|^2))
 */
export function kleinToPoincareDisk(k: KleinPoint): PoincareDiskPoint {
  const r2 = k.x * k.x + k.y * k.y;
  const scale = 1 / (1 + Math.sqrt(Math.max(0, 1 - r2)));
  return {
    x: k.x * scale,
    y: k.y * scale,
  };
}

// ============================================================================
// Poincare disk <-> Hyperboloid
// ============================================================================

/**
 * Poincare disk -> Hyperboloid (stereographic projection)
 * t = (1 + |p|^2) / (1 - |p|^2)
 * x = 2p_x / (1 - |p|^2)
 * y = 2p_y / (1 - |p|^2)
 */
export function poincareDiskToHyperboloid(
  p: PoincareDiskPoint
): HyperboloidPoint {
  const r2 = p.x * p.x + p.y * p.y;
  const denom = 1 - r2;
  if (Math.abs(denom) < 1e-12) {
    return { x: 0, y: 0, t: 1e12 };
  }
  return {
    x: (2 * p.x) / denom,
    y: (2 * p.y) / denom,
    t: (1 + r2) / denom,
  };
}

/**
 * Hyperboloid -> Poincare disk (inverse stereographic)
 * p = (x, y) / (t + 1)
 */
export function hyperboloidToPoincareDisk(
  h: HyperboloidPoint
): PoincareDiskPoint {
  const denom = h.t + 1;
  return {
    x: h.x / denom,
    y: h.y / denom,
  };
}

// ============================================================================
// Upper half-plane <-> Hyperboloid
// ============================================================================

// ============================================================================
// Klein <-> Hyperboloid
// ============================================================================

// ============================================================================
// Validation helpers
// ============================================================================

