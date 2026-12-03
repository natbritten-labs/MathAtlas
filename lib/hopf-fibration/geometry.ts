/**
 * Hopf Fibration mathematical utilities
 *
 * The Hopf fibration is a map π: S³ → S² where every point on S²
 * corresponds to a great circle (fiber) on S³. After stereographic
 * projection from S³ → R³, these fibers become circles (or lines)
 * in 3-space that are always linked with linking number 1.
 *
 * We parameterize points on S² using spherical coordinates (θ, φ),
 * compute the corresponding fiber on S³, then stereographically
 * project to R³ for visualization.
 */

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

/**
 * Given a point (θ, φ) on S², return a function that traces the
 * corresponding Hopf fiber on S³ as parameter t goes from 0 to 2π.
 *
 * The fiber for base point (θ, φ) is:
 *   (cos(θ/2) e^{it}, sin(θ/2) e^{i(t+φ)})
 * written as (x₁ + iy₁, x₂ + iy₂) ∈ C² ≅ R⁴.
 */
export function hopfFiber(theta: number, phi: number, t: number): Vec4 {
  const cosHalf = Math.cos(theta / 2);
  const sinHalf = Math.sin(theta / 2);
  return {
    x: cosHalf * Math.cos(t),
    y: cosHalf * Math.sin(t),
    z: sinHalf * Math.cos(t + phi),
    w: sinHalf * Math.sin(t + phi),
  };
}

/**
 * Stereographic projection from S³ ⊂ R⁴ to R³.
 * Projects from the "north pole" (0, 0, 0, 1).
 *
 * (x, y, z, w) ↦ (x, y, z) / (1 - w)
 *
 * When w ≈ 1, the point maps to near-infinity; we clamp for stability.
 */
export function stereographicProject(p: Vec4): Vec3 {
  const denom = 1 - p.w;
  const scale = Math.abs(denom) < 0.001 ? 1000 * Math.sign(denom || 1) : 1 / denom;
  return {
    x: p.x * scale,
    y: p.y * scale,
    z: p.z * scale,
  };
}

/**
 * Generate an array of 3D points tracing a Hopf fiber after
 * stereographic projection. Returns `segments + 1` points.
 */
export function generateFiberPoints(
  theta: number,
  phi: number,
  segments: number = 128
): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * 2 * Math.PI;
    const p4 = hopfFiber(theta, phi, t);
    points.push(stereographicProject(p4));
  }
  return points;
}

/**
 * Map a point on S² to an HSL color. Longitude → hue, latitude → lightness.
 * Returns [h, s, l] with h ∈ [0, 360], s ∈ [0, 100], l ∈ [0, 100].
 */
export function basePointToColor(theta: number, phi: number): [number, number, number] {
  const hue = (phi / (2 * Math.PI)) * 360;
  const lightness = 35 + (theta / Math.PI) * 35; // 35-70 range
  return [hue, 85, lightness];
}

/**
 * Generate a grid of base points on S² for the full fibration view.
 * Returns array of { theta, phi } pairs.
 */
export function generateBasePoints(
  nTheta: number = 6,
  nPhi: number = 12
): Array<{ theta: number; phi: number }> {
  const points: Array<{ theta: number; phi: number }> = [];
  for (let i = 1; i < nTheta; i++) {
    const theta = (i / nTheta) * Math.PI;
    for (let j = 0; j < nPhi; j++) {
      const phi = (j / nPhi) * 2 * Math.PI;
      points.push({ theta, phi });
    }
  }
  return points;
}

/**
 * Compute the linking number between two Hopf fibers.
 * For the Hopf fibration, any two distinct fibers have linking number ±1.
 * We compute this numerically using the Gauss linking integral approximation.
 */
export function computeLinkingNumber(
  fiber1: Vec3[],
  fiber2: Vec3[]
): number {
  let integral = 0;
  const n1 = fiber1.length - 1;
  const n2 = fiber2.length - 1;

  for (let i = 0; i < n1; i++) {
    const dr1 = {
      x: fiber1[i + 1].x - fiber1[i].x,
      y: fiber1[i + 1].y - fiber1[i].y,
      z: fiber1[i + 1].z - fiber1[i].z,
    };
    for (let j = 0; j < n2; j++) {
      const dr2 = {
        x: fiber2[j + 1].x - fiber2[j].x,
        y: fiber2[j + 1].y - fiber2[j].y,
        z: fiber2[j + 1].z - fiber2[j].z,
      };
      const r = {
        x: fiber1[i].x - fiber2[j].x,
        y: fiber1[i].y - fiber2[j].y,
        z: fiber1[i].z - fiber2[j].z,
      };
      const rNorm = Math.sqrt(r.x * r.x + r.y * r.y + r.z * r.z);
      if (rNorm < 1e-10) continue;

      // cross product dr1 × dr2
      const cross = {
        x: dr1.y * dr2.z - dr1.z * dr2.y,
        y: dr1.z * dr2.x - dr1.x * dr2.z,
        z: dr1.x * dr2.y - dr1.y * dr2.x,
      };
      // dot with r
      const dot = cross.x * r.x + cross.y * r.y + cross.z * r.z;
      integral += dot / (rNorm * rNorm * rNorm);
    }
  }

  return Math.round(integral / (4 * Math.PI));
}

/**
 * Presets for notable fiber configurations
 */
export const FIBER_PRESETS = {
  northPole: { theta: 0.001, phi: 0, label: 'North Pole (unit circle)' },
  southPole: { theta: Math.PI - 0.001, phi: 0, label: 'South Pole (line through origin)' },
  equator0: { theta: Math.PI / 2, phi: 0, label: 'Equator (φ=0)' },
  equator90: { theta: Math.PI / 2, phi: Math.PI / 2, label: 'Equator (φ=π/2)' },
  equator180: { theta: Math.PI / 2, phi: Math.PI, label: 'Equator (φ=π)' },
  mid45: { theta: Math.PI / 4, phi: 0, label: '45° latitude' },
  mid45_90: { theta: Math.PI / 4, phi: Math.PI / 2, label: '45° latitude (φ=π/2)' },
} as const;
