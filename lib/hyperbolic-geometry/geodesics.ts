/**
 * Geodesic computation for hyperbolic geometry.
 * Geodesics are computed exactly (not numerically) in each model.
 */

import type { PoincareDiskPoint, UpperHalfPlanePoint, HyperboloidPoint, PoincareDiskGeodesic, UpperHalfPlaneGeodesic } from './types';
import { poincareDiskToHyperboloid, hyperboloidToPoincareDisk } from './models';

// ============================================================================
// Poincare disk geodesics
// ============================================================================

/**
 * Compute the geodesic (circular arc orthogonal to unit circle) through two points.
 * If the geodesic passes through the origin, it's a straight diameter.
 */
export function poincareDiskGeodesic(
  p: PoincareDiskPoint,
  q: PoincareDiskPoint
): PoincareDiskGeodesic {
  // Check if the geodesic is a diameter (p, origin, q are collinear)
  const cross = p.x * q.y - p.y * q.x;

  if (Math.abs(cross) < 1e-10) {
    // Diameter case: geodesic is a straight line through the origin
    return {
      startPoint: p,
      endPoint: q,
      arcCenter: null,
      arcRadius: Infinity,
      arcAngles: [
        Math.atan2(p.y, p.x),
        Math.atan2(q.y, q.x),
      ],
    };
  }

  // General case: find center of the circle orthogonal to the unit circle
  // The circle through p, q orthogonal to |z|=1 has center C satisfying:
  // |C - p| = |C - q| = |C|^2 - 1 (orthogonality to unit circle means |C|^2 = R^2 + 1)
  // Solving: C = intersection of perpendicular bisector of pq and the locus |C-p|^2 = |C|^2 - 1

  const px2py2 = p.x * p.x + p.y * p.y;
  const qx2qy2 = q.x * q.x + q.y * q.y;

  // Using the inversion approach:
  // p* = p / |p|^2 is the inverse of p w.r.t. unit circle
  // The geodesic circle passes through p, q, p*, q* (only need 3 points)
  // Center is equidistant from p and p* = p/|p|^2
  // Center lies on perpendicular bisector of p-q AND perpendicular bisector of p-p*

  const det = 2 * (p.x * q.y - q.x * p.y);

  if (Math.abs(det) < 1e-12) {
    return {
      startPoint: p,
      endPoint: q,
      arcCenter: null,
      arcRadius: Infinity,
      arcAngles: [Math.atan2(p.y, p.x), Math.atan2(q.y, q.x)],
    };
  }

  const cx = (q.y * (px2py2 + 1) - p.y * (qx2qy2 + 1)) / det;
  const cy = (p.x * (qx2qy2 + 1) - q.x * (px2py2 + 1)) / det;

  const radius = Math.sqrt(cx * cx + cy * cy - 1);

  const startAngle = Math.atan2(p.y - cy, p.x - cx);
  const endAngle = Math.atan2(q.y - cy, q.x - cx);

  return {
    startPoint: p,
    endPoint: q,
    arcCenter: { x: cx, y: cy },
    arcRadius: radius,
    arcAngles: [startAngle, endAngle],
  };
}

/**
 * Sample points along a Poincare disk geodesic.
 */
export function samplePoincareDiskGeodesic(
  geodesic: PoincareDiskGeodesic,
  nPoints: number
): PoincareDiskPoint[] {
  const points: PoincareDiskPoint[] = [];

  if (geodesic.arcCenter === null) {
    // Diameter case: linear interpolation
    for (let i = 0; i < nPoints; i++) {
      const t = i / (nPoints - 1);
      points.push({
        x: geodesic.startPoint.x + t * (geodesic.endPoint.x - geodesic.startPoint.x),
        y: geodesic.startPoint.y + t * (geodesic.endPoint.y - geodesic.startPoint.y),
      });
    }
  } else {
    // Arc case: interpolate along the circular arc
    const startAngle = geodesic.arcAngles[0];
    const endAngle = geodesic.arcAngles[1];

    // Choose the shorter arc
    let delta = endAngle - startAngle;
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;

    for (let i = 0; i < nPoints; i++) {
      const t = i / (nPoints - 1);
      const angle = startAngle + t * delta;
      points.push({
        x: geodesic.arcCenter.x + geodesic.arcRadius * Math.cos(angle),
        y: geodesic.arcCenter.y + geodesic.arcRadius * Math.sin(angle),
      });
    }
  }

  return points;
}

// ============================================================================
// Upper half-plane geodesics
// ============================================================================

/**
 * Compute geodesic in the upper half-plane.
 * Geodesics are vertical lines or semicircles centered on the x-axis.
 */
export function upperHalfPlaneGeodesic(
  p: UpperHalfPlanePoint,
  q: UpperHalfPlanePoint
): UpperHalfPlaneGeodesic {
  const dx = Math.abs(p.x - q.x);

  if (dx < 1e-10) {
    // Vertical line case
    return {
      startPoint: p,
      endPoint: q,
      semicircleCenter: null,
      semicircleRadius: Infinity,
      isVertical: true,
    };
  }

  // Semicircle centered on x-axis passing through p and q
  // Center: x_c such that (p.x - x_c)^2 + p.y^2 = (q.x - x_c)^2 + q.y^2
  // => x_c = ((p.x^2 + p.y^2) - (q.x^2 + q.y^2)) / (2*(p.x - q.x))
  const xc =
    (p.x * p.x + p.y * p.y - q.x * q.x - q.y * q.y) / (2 * (p.x - q.x));
  const radius = Math.sqrt((p.x - xc) * (p.x - xc) + p.y * p.y);

  return {
    startPoint: p,
    endPoint: q,
    semicircleCenter: xc,
    semicircleRadius: radius,
    isVertical: false,
  };
}

// ============================================================================
// Klein disk geodesics
// ============================================================================

// ============================================================================
// Hyperboloid geodesics
// ============================================================================

/**
 * Sample points along a geodesic on the hyperboloid.
 * The geodesic is the intersection of the hyperboloid with the plane
 * through the origin, p, and q.
 */
export function hyperboloidGeodesic(
  p: HyperboloidPoint,
  q: HyperboloidPoint,
  nPoints: number
): HyperboloidPoint[] {
  // Parametrize: gamma(t) = cosh(t)*p + sinh(t)*v
  // where v is the unit tangent vector at p toward q
  const mink = p.t * q.t - p.x * q.x - p.y * q.y;
  const dist = Math.acosh(Math.max(1, mink));

  if (dist < 1e-10) {
    return Array(nPoints).fill(p);
  }

  const sinhD = Math.sinh(dist);

  const points: HyperboloidPoint[] = [];
  for (let i = 0; i < nPoints; i++) {
    const t = (i / (nPoints - 1)) * dist;
    const a = Math.sinh(dist - t) / sinhD;
    const b = Math.sinh(t) / sinhD;
    points.push({
      x: a * p.x + b * q.x,
      y: a * p.y + b * q.y,
      t: a * p.t + b * q.t,
    });
  }

  return points;
}

// ============================================================================
// Geodesic utilities
// ============================================================================

/**
 * Geodesic midpoint in the Poincare disk.
 * Uses the hyperboloid model for numerical stability.
 */
export function geodesicMidpoint(
  p: PoincareDiskPoint,
  q: PoincareDiskPoint
): PoincareDiskPoint {
  const hp = poincareDiskToHyperboloid(p);
  const hq = poincareDiskToHyperboloid(q);

  // Midpoint on hyperboloid: normalize (hp + hq) to lie on the hyperboloid
  const mx = hp.x + hq.x;
  const my = hp.y + hq.y;
  const mt = hp.t + hq.t;

  // Normalize: the midpoint M satisfies M.t^2 - M.x^2 - M.y^2 = 1
  const minkNorm2 = mt * mt - mx * mx - my * my;
  if (minkNorm2 <= 0) return { x: 0, y: 0 };

  const scale = 1 / Math.sqrt(minkNorm2);
  const mid: HyperboloidPoint = {
    x: mx * scale,
    y: my * scale,
    t: mt * scale,
  };

  return hyperboloidToPoincareDisk(mid);
}

/**
 * Perpendicular bisector of a geodesic segment in the Poincare disk.
 */
export function perpendicularBisector(
  p: PoincareDiskPoint,
  q: PoincareDiskPoint
): PoincareDiskGeodesic {
  const mid = geodesicMidpoint(p, q);

  // The perpendicular bisector passes through the midpoint and is
  // perpendicular to the geodesic pq.
  // In the disk model, we can use the fact that the perpendicular
  // bisector is the set of points equidistant from p and q.
  // We find a second point on it by reflecting the origin across the geodesic pq.
  const hp = poincareDiskToHyperboloid(p);
  const hq = poincareDiskToHyperboloid(q);

  // Normal to the plane containing the geodesic pq:
  // n = hp x hq (Minkowski cross product in 2+1 dimensions)
  // n is spacelike, and the perpendicular bisector plane contains n and the midpoint
  const nx = hp.y * hq.t - hp.t * hq.y;
  const ny = hp.t * hq.x - hp.x * hq.t;
  const nt = hp.x * hq.y - hp.y * hq.x;

  // Two points on the perpendicular bisector:
  // mid, and mid translated along n
  const hmid = poincareDiskToHyperboloid(mid);
  const eps = 0.5;
  const h2: HyperboloidPoint = {
    x: hmid.x + eps * nx,
    y: hmid.y + eps * ny,
    t: hmid.t - eps * nt, // Note: Minkowski metric sign
  };
  // Normalize to hyperboloid
  const norm2 = h2.t * h2.t - h2.x * h2.x - h2.y * h2.y;
  if (norm2 <= 0) {
    return poincareDiskGeodesic(mid, { x: 0, y: 0 });
  }
  const scale = 1 / Math.sqrt(norm2);
  const p2 = hyperboloidToPoincareDisk({
    x: h2.x * scale,
    y: h2.y * scale,
    t: h2.t * scale,
  });

  return poincareDiskGeodesic(mid, p2);
}

/**
 * Reflect a point across a geodesic in the Poincare disk.
 * Uses circle inversion for arc geodesics, or standard reflection for diameters.
 */
export function reflectAcrossGeodesic(
  point: PoincareDiskPoint,
  geodesic: PoincareDiskGeodesic
): PoincareDiskPoint {
  if (geodesic.arcCenter === null) {
    // Diameter case: reflect across the line through origin
    const angle = geodesic.arcAngles[0];
    const cos2a = Math.cos(2 * angle);
    const sin2a = Math.sin(2 * angle);
    return {
      x: point.x * cos2a + point.y * sin2a,
      y: point.x * sin2a - point.y * cos2a,
    };
  }

  // Circle inversion: reflect across the geodesic circle
  const cx = geodesic.arcCenter.x;
  const cy = geodesic.arcCenter.y;
  const r = geodesic.arcRadius;

  const dx = point.x - cx;
  const dy = point.y - cy;
  const d2 = dx * dx + dy * dy;

  if (d2 < 1e-12) return point;

  const scale = (r * r) / d2;
  return {
    x: cx + dx * scale,
    y: cy + dy * scale,
  };
}

