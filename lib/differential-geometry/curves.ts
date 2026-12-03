/**
 * Space curve computations
 * Curvature, torsion, and Frenet-Serret frames
 */

import { Vec3, SpaceCurve, FrenetFrame, vec3 } from './types';

const EPSILON = 1e-6;
// Larger step for the third-derivative stencil: with h = 1e-6 the 2h³
// denominator amplifies floating-point cancellation noise past the signal.
const TORSION_STEP = 1e-3;

/**
 * Compute the derivative of a curve at parameter t using central differences
 */
function curveDerivative(
  curve: SpaceCurve,
  t: number,
  h: number = EPSILON
): Vec3 {
  const p1 = curve.position(t + h);
  const p2 = curve.position(t - h);
  return vec3.scale(vec3.sub(p1, p2), 1 / (2 * h));
}

/**
 * Compute the second derivative of a curve
 */
function curveSecondDerivative(
  curve: SpaceCurve,
  t: number,
  h: number = EPSILON
): Vec3 {
  const p0 = curve.position(t - h);
  const p1 = curve.position(t);
  const p2 = curve.position(t + h);
  return vec3.scale(
    vec3.add(vec3.sub(p2, vec3.scale(p1, 2)), p0),
    1 / (h * h)
  );
}

/**
 * Compute torsion τ at parameter t
 * τ = (r' × r'') · r''' / |r' × r''|²
 */
function computeTorsion(curve: SpaceCurve, t: number, h: number = TORSION_STEP): number {
  const rPrime = curveDerivative(curve, t, h);
  const rDoublePrime = curveSecondDerivative(curve, t, h);

  // Third derivative
  const p0 = curve.position(t - 2 * h);
  const p1 = curve.position(t - h);
  const p2 = curve.position(t + h);
  const p3 = curve.position(t + 2 * h);
  const rTriplePrime = vec3.scale(
    vec3.add(
      vec3.sub(p3, vec3.scale(p2, 2)),
      vec3.add(vec3.scale(p1, 2), vec3.scale(p0, -1))
    ),
    1 / (2 * h * h * h)
  );

  const cross = vec3.cross(rPrime, rDoublePrime);
  const crossMagSq = vec3.dot(cross, cross);

  if (crossMagSq < EPSILON * EPSILON) return 0;
  return vec3.dot(cross, rTriplePrime) / crossMagSq;
}

/**
 * Compute the complete Frenet-Serret frame at parameter t
 */
export function computeFrenetFrame(curve: SpaceCurve, t: number): FrenetFrame {
  const position = curve.position(t);
  const rPrime = curveDerivative(curve, t);
  const rDoublePrime = curveSecondDerivative(curve, t);

  // Tangent vector T = r' / |r'|
  const T = vec3.normalize(rPrime);

  // Cross product for binormal direction
  const cross = vec3.cross(rPrime, rDoublePrime);
  const crossMag = vec3.length(cross);

  // Curvature
  const primeMag = vec3.length(rPrime);
  const kappa = primeMag > EPSILON ? crossMag / (primeMag * primeMag * primeMag) : 0;

  // Binormal B = (r' × r'') / |r' × r''|
  const B = crossMag > EPSILON ? vec3.scale(cross, 1 / crossMag) : { x: 0, y: 0, z: 1 };

  // Normal N = B × T
  const N = vec3.cross(B, T);

  // Torsion
  const tau = computeTorsion(curve, t);

  return { T, N, B, kappa, tau, position };
}

/**
 * Sample a curve uniformly in parameter space
 */
export function sampleCurve(
  curve: SpaceCurve,
  numSamples: number
): { position: Vec3; t: number }[] {
  const [tMin, tMax] = curve.domain;
  const samples: { position: Vec3; t: number }[] = [];

  for (let i = 0; i < numSamples; i++) {
    const t = tMin + (i / (numSamples - 1)) * (tMax - tMin);
    samples.push({ position: curve.position(t), t });
  }

  return samples;
}

/**
 * Famous space curves
 */
export const FAMOUS_CURVES: Record<string, SpaceCurve> = {
  helix: {
    name: 'Helix',
    description: 'A curve that spirals around the z-axis with constant curvature and torsion',
    domain: [0, 4 * Math.PI],
    closed: false,
    position: (t: number): Vec3 => ({
      x: Math.cos(t),
      y: Math.sin(t),
      z: t / (2 * Math.PI),
    }),
  },

  viviani: {
    name: 'Viviani Curve',
    description: 'The intersection of a sphere and a cylinder tangent to it',
    domain: [0, 4 * Math.PI],
    closed: true,
    position: (t: number): Vec3 => ({
      x: (1 + Math.cos(t)) / 2,
      y: Math.sin(t) / 2,
      z: Math.sin(t / 2),
    }),
  },

  trefoil: {
    name: 'Trefoil Knot',
    description: 'The simplest non-trivial knot',
    domain: [0, 2 * Math.PI],
    closed: true,
    position: (t: number): Vec3 => ({
      x: Math.sin(t) + 2 * Math.sin(2 * t),
      y: Math.cos(t) - 2 * Math.cos(2 * t),
      z: -Math.sin(3 * t),
    }),
  },

  figureEight: {
    name: 'Figure-Eight Curve',
    description: 'A curve that traces a figure-eight pattern in 3D',
    domain: [0, 2 * Math.PI],
    closed: true,
    position: (t: number): Vec3 => ({
      x: Math.sin(t),
      y: Math.sin(t) * Math.cos(t),
      z: Math.sin(2 * t) / 2,
    }),
  },

  torusKnot23: {
    name: 'Torus Knot (2,3)',
    description: 'A knot that winds around a torus 2 times in one direction and 3 in the other',
    domain: [0, 2 * Math.PI],
    closed: true,
    position: (t: number): Vec3 => {
      const r = 0.5;
      const R = 1;
      const p = 2;
      const q = 3;
      return {
        x: (R + r * Math.cos(q * t)) * Math.cos(p * t),
        y: (R + r * Math.cos(q * t)) * Math.sin(p * t),
        z: r * Math.sin(q * t),
      };
    },
  },

  lissajous: {
    name: 'Lissajous Curve',
    description: 'A 3D Lissajous curve with frequencies 3:4:5',
    domain: [0, 2 * Math.PI],
    closed: true,
    position: (t: number): Vec3 => ({
      x: Math.sin(3 * t),
      y: Math.sin(4 * t),
      z: Math.sin(5 * t),
    }),
  },

  circle: {
    name: 'Circle',
    description: 'A simple circle in the xy-plane',
    domain: [0, 2 * Math.PI],
    closed: true,
    position: (t: number): Vec3 => ({
      x: Math.cos(t),
      y: Math.sin(t),
      z: 0,
    }),
  },
};
