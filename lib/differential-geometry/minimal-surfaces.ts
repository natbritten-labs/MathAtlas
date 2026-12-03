/**
 * Minimal surface definitions and utilities
 * Surfaces with mean curvature H = 0 everywhere
 */

import { Vec3, ParametricSurface } from './types';

/**
 * Famous minimal surfaces
 */
export const MINIMAL_SURFACES: Record<string, ParametricSurface> = {
  catenoid: {
    name: 'Catenoid',
    description: 'The only minimal surface of revolution (besides the plane)',
    uDomain: [0, 2 * Math.PI],
    vDomain: [-1.5, 1.5],
    uPeriodic: true,
    position: (u: number, v: number): Vec3 => ({
      x: Math.cosh(v) * Math.cos(u),
      y: Math.cosh(v) * Math.sin(u),
      z: v,
    }),
  },

  helicoid: {
    name: 'Helicoid',
    description: 'A ruled minimal surface shaped like a helical ramp',
    uDomain: [-1.5, 1.5],
    vDomain: [-Math.PI * 2, Math.PI * 2],
    position: (u: number, v: number): Vec3 => ({
      x: u * Math.cos(v),
      y: u * Math.sin(v),
      z: v,
    }),
  },

  enneper: {
    name: 'Enneper Surface',
    description: 'A self-intersecting minimal surface with 2-fold symmetry',
    uDomain: [-1.5, 1.5],
    vDomain: [-1.5, 1.5],
    position: (u: number, v: number): Vec3 => ({
      x: u - (u * u * u) / 3 + u * v * v,
      y: v - (v * v * v) / 3 + v * u * u,
      z: u * u - v * v,
    }),
  },

  scherk: {
    name: "Scherk's Surface",
    description: 'A doubly periodic minimal surface',
    uDomain: [-0.95 * Math.PI / 2, 0.95 * Math.PI / 2],
    vDomain: [-0.95 * Math.PI / 2, 0.95 * Math.PI / 2],
    position: (u: number, v: number): Vec3 => {
      // Scherk's first surface: z = ln(cos(y)/cos(x))
      const cosU = Math.cos(u);
      const cosV = Math.cos(v);
      const z = Math.log(Math.abs(cosV / cosU));
      return { x: u, y: v, z: isFinite(z) ? z : 0 };
    },
  },

  catalan: {
    name: 'Catalan Surface',
    description: 'A minimal surface named after Eugène Catalan, containing a cycloid as a geodesic',
    uDomain: [-Math.PI, Math.PI],
    vDomain: [-2, 2],
    position: (u: number, v: number): Vec3 => ({
      x: u - Math.sin(u) * Math.cosh(v),
      y: 1 - Math.cos(u) * Math.cosh(v),
      z: 4 * Math.sin(u / 2) * Math.sinh(v / 2),
    }),
  },

  henneberg: {
    name: 'Henneberg Surface',
    description: 'A non-orientable minimal surface',
    uDomain: [0.05, 1.0],
    vDomain: [0.1, 2 * Math.PI - 0.1],
    position: (u: number, v: number): Vec3 => {
      const sinh = Math.sinh(u);
      const sinh3 = Math.sinh(3 * u);
      return {
        x: 2 * sinh * Math.cos(v) - (2 / 3) * sinh3 * Math.cos(3 * v),
        y: 2 * sinh * Math.sin(v) + (2 / 3) * sinh3 * Math.sin(3 * v),
        z: 2 * Math.cosh(2 * u) * Math.cos(2 * v),
      };
    },
  },

  richmond: {
    name: 'Richmond Surface',
    description: 'A minimal surface with an umbilic point',
    uDomain: [0.3, 2],
    vDomain: [0, 2 * Math.PI],
    vPeriodic: true,
    position: (u: number, v: number): Vec3 => {
      const r = u;
      const theta = v;
      // Weierstrass data f = 1/z^2, g = z^2 with z = r e^(i theta)
      return {
        x: -Math.cos(theta) / (2 * r) - (r * r * r / 6) * Math.cos(3 * theta),
        y: -Math.sin(theta) / (2 * r) - (r * r * r / 6) * Math.sin(3 * theta),
        z: r * Math.cos(theta),
      };
    },
  },
};

/**
 * The associate family connecting catenoid and helicoid
 * theta = 0: catenoid
 * theta = π/2: helicoid
 */
export function catenoidHelicoidFamily(theta: number): ParametricSurface {
  return {
    name: `Catenoid-Helicoid (θ=${(theta * 180 / Math.PI).toFixed(0)}°)`,
    description: `Associate family interpolation at θ=${(theta * 180 / Math.PI).toFixed(0)}°`,
    uDomain: [0, 2 * Math.PI],
    vDomain: [-1.5, 1.5],
    uPeriodic: true,
    position: (u: number, v: number): Vec3 => {
      // The Weierstrass representation gives us the associate family
      const cosTheta = Math.cos(theta);
      const sinTheta = Math.sin(theta);
      const coshV = Math.cosh(v);
      const sinhV = Math.sinh(v);

      return {
        x: cosTheta * coshV * Math.cos(u) + sinTheta * sinhV * Math.sin(u),
        y: cosTheta * coshV * Math.sin(u) - sinTheta * sinhV * Math.cos(u),
        z: cosTheta * v + sinTheta * u,
      };
    },
  };
}

