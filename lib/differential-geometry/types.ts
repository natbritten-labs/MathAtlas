/**
 * Core types for differential geometry computations
 */

/**
 * 3D Vector
 */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * 2D Vector (for parameter space)
 */
export interface Vec2 {
  u: number;
  v: number;
}

/**
 * Space curve definition
 */
export interface SpaceCurve {
  /** Parametric position function */
  position: (t: number) => Vec3;
  /** Parameter domain [min, max] */
  domain: [number, number];
  /** Display name */
  name: string;
  /** Description of the curve */
  description?: string;
  /** Whether the curve is closed (periodic) */
  closed?: boolean;
}

/**
 * Frenet-Serret frame at a point on a curve
 */
export interface FrenetFrame {
  /** Tangent vector (unit) */
  T: Vec3;
  /** Normal vector (unit) */
  N: Vec3;
  /** Binormal vector (unit) */
  B: Vec3;
  /** Curvature κ */
  kappa: number;
  /** Torsion τ */
  tau: number;
  /** Position on curve */
  position: Vec3;
}

/**
 * Parametric surface definition
 */
export interface ParametricSurface {
  /** Parametric position function (u, v) -> 3D point */
  position: (u: number, v: number) => Vec3;
  /** U parameter domain [min, max] */
  uDomain: [number, number];
  /** V parameter domain [min, max] */
  vDomain: [number, number];
  /** Display name */
  name: string;
  /** Description */
  description?: string;
  /** Whether u is periodic */
  uPeriodic?: boolean;
  /** Whether v is periodic */
  vPeriodic?: boolean;
}

/**
 * First fundamental form coefficients (metric tensor)
 */
export interface FirstFundamentalForm {
  E: number; // <Su, Su>
  F: number; // <Su, Sv>
  G: number; // <Sv, Sv>
}

/**
 * Second fundamental form coefficients
 */
interface SecondFundamentalForm {
  L: number; // <Suu, N>
  M: number; // <Suv, N>
  N: number; // <Svv, N>
}

/**
 * Complete fundamental forms at a point
 */
export interface FundamentalForms {
  first: FirstFundamentalForm;
  second: SecondFundamentalForm;
  /** Surface normal at this point */
  normal: Vec3;
  /** Tangent vector in u direction */
  Su: Vec3;
  /** Tangent vector in v direction */
  Sv: Vec3;
}

/**
 * Christoffel symbols of the second kind
 */
export interface ChristoffelSymbols {
  // Γ^1_ij
  G111: number;
  G112: number;
  G122: number;
  // Γ^2_ij
  G211: number;
  G212: number;
  G222: number;
}

/**
 * State for geodesic integration
 */
export interface GeodesicState {
  /** Position in parameter space (u, v) */
  position: Vec2;
  /** Velocity in parameter space (du/dt, dv/dt) */
  velocity: Vec2;
}

/**
 * State for parallel transport
 */
export interface TransportState {
  /** Position in parameter space */
  position: Vec2;
  /** Vector being transported (in tangent space basis) */
  vector: Vec2;
  /** Accumulated rotation angle (for holonomy) */
  accumulatedAngle: number;
}

/**
 * Vector operations
 */
export const vec3 = {
  create: (x: number, y: number, z: number): Vec3 => ({ x, y, z }),

  add: (a: Vec3, b: Vec3): Vec3 => ({
    x: a.x + b.x,
    y: a.y + b.y,
    z: a.z + b.z,
  }),

  sub: (a: Vec3, b: Vec3): Vec3 => ({
    x: a.x - b.x,
    y: a.y - b.y,
    z: a.z - b.z,
  }),

  scale: (v: Vec3, s: number): Vec3 => ({
    x: v.x * s,
    y: v.y * s,
    z: v.z * s,
  }),

  dot: (a: Vec3, b: Vec3): number =>
    a.x * b.x + a.y * b.y + a.z * b.z,

  cross: (a: Vec3, b: Vec3): Vec3 => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }),

  length: (v: Vec3): number =>
    Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z),

  normalize: (v: Vec3): Vec3 => {
    const len = vec3.length(v);
    if (len < 1e-10) return { x: 0, y: 0, z: 0 };
    return vec3.scale(v, 1 / len);
  },

  zero: (): Vec3 => ({ x: 0, y: 0, z: 0 }),
};

export const vec2 = {
  create: (u: number, v: number): Vec2 => ({ u, v }),

  add: (a: Vec2, b: Vec2): Vec2 => ({
    u: a.u + b.u,
    v: a.v + b.v,
  }),

  sub: (a: Vec2, b: Vec2): Vec2 => ({
    u: a.u - b.u,
    v: a.v - b.v,
  }),

  scale: (p: Vec2, s: number): Vec2 => ({
    u: p.u * s,
    v: p.v * s,
  }),

  dot: (a: Vec2, b: Vec2): number =>
    a.u * b.u + a.v * b.v,

  length: (p: Vec2): number =>
    Math.sqrt(p.u * p.u + p.v * p.v),

  normalize: (p: Vec2): Vec2 => {
    const len = vec2.length(p);
    if (len < 1e-10) return { u: 0, v: 0 };
    return vec2.scale(p, 1 / len);
  },

  zero: (): Vec2 => ({ u: 0, v: 0 }),
};
