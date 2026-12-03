/**
 * Parametric surface definitions and basic computations
 */

import { Vec3, ParametricSurface, vec3 } from './types';

const EPSILON = 1e-6;

/**
 * Compute partial derivative with respect to u
 */
export function partialU(
  surface: ParametricSurface,
  u: number,
  v: number,
  h: number = EPSILON
): Vec3 {
  const p1 = surface.position(u + h, v);
  const p2 = surface.position(u - h, v);
  return vec3.scale(vec3.sub(p1, p2), 1 / (2 * h));
}

/**
 * Compute partial derivative with respect to v
 */
export function partialV(
  surface: ParametricSurface,
  u: number,
  v: number,
  h: number = EPSILON
): Vec3 {
  const p1 = surface.position(u, v + h);
  const p2 = surface.position(u, v - h);
  return vec3.scale(vec3.sub(p1, p2), 1 / (2 * h));
}

/**
 * Compute second partial derivative ∂²S/∂u²
 */
export function partialUU(
  surface: ParametricSurface,
  u: number,
  v: number,
  h: number = EPSILON
): Vec3 {
  const p0 = surface.position(u - h, v);
  const p1 = surface.position(u, v);
  const p2 = surface.position(u + h, v);
  return vec3.scale(vec3.add(vec3.sub(p2, vec3.scale(p1, 2)), p0), 1 / (h * h));
}

/**
 * Compute second partial derivative ∂²S/∂v²
 */
export function partialVV(
  surface: ParametricSurface,
  u: number,
  v: number,
  h: number = EPSILON
): Vec3 {
  const p0 = surface.position(u, v - h);
  const p1 = surface.position(u, v);
  const p2 = surface.position(u, v + h);
  return vec3.scale(vec3.add(vec3.sub(p2, vec3.scale(p1, 2)), p0), 1 / (h * h));
}

/**
 * Compute mixed partial derivative ∂²S/∂u∂v
 */
export function partialUV(
  surface: ParametricSurface,
  u: number,
  v: number,
  h: number = EPSILON
): Vec3 {
  const p1 = surface.position(u + h, v + h);
  const p2 = surface.position(u + h, v - h);
  const p3 = surface.position(u - h, v + h);
  const p4 = surface.position(u - h, v - h);
  return vec3.scale(
    vec3.sub(vec3.sub(p1, p2), vec3.sub(p3, p4)),
    1 / (4 * h * h)
  );
}

/**
 * Compute the unit normal vector at a point
 */
export function surfaceNormal(
  surface: ParametricSurface,
  u: number,
  v: number
): Vec3 {
  const Su = partialU(surface, u, v);
  const Sv = partialV(surface, u, v);
  const cross = vec3.cross(Su, Sv);
  return vec3.normalize(cross);
}

/**
 * Famous parametric surfaces
 */
export const FAMOUS_SURFACES: Record<string, ParametricSurface> = {
  sphere: {
    name: 'Sphere',
    description: 'A unit sphere centered at the origin',
    uDomain: [0, 2 * Math.PI],
    vDomain: [0, Math.PI],
    uPeriodic: true,
    vPeriodic: false,
    position: (u: number, v: number): Vec3 => ({
      x: Math.sin(v) * Math.cos(u),
      y: Math.sin(v) * Math.sin(u),
      z: Math.cos(v),
    }),
  },

  torus: {
    name: 'Torus',
    description: 'A torus with major radius 1 and minor radius 0.4',
    uDomain: [0, 2 * Math.PI],
    vDomain: [0, 2 * Math.PI],
    uPeriodic: true,
    vPeriodic: true,
    position: (u: number, v: number): Vec3 => {
      const R = 1; // Major radius
      const r = 0.4; // Minor radius
      return {
        x: (R + r * Math.cos(v)) * Math.cos(u),
        y: (R + r * Math.cos(v)) * Math.sin(u),
        z: r * Math.sin(v),
      };
    },
  },

  paraboloid: {
    name: 'Paraboloid',
    description: 'A paraboloid z = x² + y²',
    uDomain: [-1.5, 1.5],
    vDomain: [-1.5, 1.5],
    position: (u: number, v: number): Vec3 => ({
      x: u,
      y: v,
      z: u * u + v * v,
    }),
  },

  hyperboloid: {
    name: 'Hyperboloid',
    description: 'A one-sheeted hyperboloid',
    uDomain: [0, 2 * Math.PI],
    vDomain: [-1.5, 1.5],
    uPeriodic: true,
    position: (u: number, v: number): Vec3 => ({
      x: Math.cosh(v) * Math.cos(u),
      y: Math.cosh(v) * Math.sin(u),
      z: Math.sinh(v),
    }),
  },

  saddle: {
    name: 'Saddle (Hyperbolic Paraboloid)',
    description: 'A saddle surface z = x² - y²',
    uDomain: [-1.5, 1.5],
    vDomain: [-1.5, 1.5],
    position: (u: number, v: number): Vec3 => ({
      x: u,
      y: v,
      z: u * u - v * v,
    }),
  },

  monkeySaddle: {
    name: 'Monkey Saddle',
    description: 'A surface with a saddle point for three legs: z = x³ - 3xy²',
    uDomain: [-1.2, 1.2],
    vDomain: [-1.2, 1.2],
    position: (u: number, v: number): Vec3 => ({
      x: u,
      y: v,
      z: u * u * u - 3 * u * v * v,
    }),
  },

  cylinder: {
    name: 'Cylinder',
    description: 'A unit cylinder along the z-axis',
    uDomain: [0, 2 * Math.PI],
    vDomain: [-1, 1],
    uPeriodic: true,
    position: (u: number, v: number): Vec3 => ({
      x: Math.cos(u),
      y: Math.sin(u),
      z: v,
    }),
  },

  cone: {
    name: 'Cone',
    description: 'A cone with apex at origin',
    uDomain: [0, 2 * Math.PI],
    vDomain: [0, 1.5],
    uPeriodic: true,
    position: (u: number, v: number): Vec3 => ({
      x: v * Math.cos(u),
      y: v * Math.sin(u),
      z: v,
    }),
  },

  enneper: {
    name: 'Enneper Surface',
    description: 'A famous minimal surface discovered by Alfred Enneper',
    uDomain: [-1.5, 1.5],
    vDomain: [-1.5, 1.5],
    position: (u: number, v: number): Vec3 => ({
      x: u - u * u * u / 3 + u * v * v,
      y: v - v * v * v / 3 + v * u * u,
      z: u * u - v * v,
    }),
  },

  mobiusStrip: {
    name: 'Möbius Strip',
    description: 'A non-orientable surface with only one side',
    uDomain: [0, 2 * Math.PI],
    vDomain: [-0.5, 0.5],
    uPeriodic: true,
    position: (u: number, v: number): Vec3 => ({
      x: (1 + v * Math.cos(u / 2)) * Math.cos(u),
      y: (1 + v * Math.cos(u / 2)) * Math.sin(u),
      z: v * Math.sin(u / 2),
    }),
  },

  kleinBottle: {
    name: 'Klein Bottle (Immersion)',
    description: 'An immersion of the Klein bottle in 3D',
    uDomain: [0, 2 * Math.PI],
    vDomain: [0, 2 * Math.PI],
    uPeriodic: true,
    vPeriodic: true,
    position: (u: number, v: number): Vec3 => {
      const r = 4 * (1 - Math.cos(u) / 2);
      if (u < Math.PI) {
        return {
          x: 6 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(u) * Math.cos(v),
          y: 16 * Math.sin(u) + r * Math.sin(u) * Math.cos(v),
          z: r * Math.sin(v),
        };
      } else {
        return {
          x: 6 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(v + Math.PI),
          y: 16 * Math.sin(u),
          z: r * Math.sin(v),
        };
      }
    },
  },
};
