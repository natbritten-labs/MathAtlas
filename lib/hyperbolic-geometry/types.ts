/**
 * Core types for hyperbolic geometry computations.
 * Supports the four standard models: Poincare disk, upper half-plane,
 * Klein disk, and hyperboloid.
 */

/** 2D point in the Poincare disk model (|z| < 1) */
export interface PoincareDiskPoint {
  x: number;
  y: number;
}

/** 2D point in the upper half-plane model (y > 0) */
export interface UpperHalfPlanePoint {
  x: number;
  y: number;
}

/** 2D point in the Klein disk model (|z| < 1) */
export interface KleinPoint {
  x: number;
  y: number;
}

/** 3D point on the hyperboloid x^2 + y^2 - t^2 = -1, t > 0 */
export interface HyperboloidPoint {
  x: number;
  y: number;
  t: number;
}

/** Complex number representation */
export interface Complex {
  re: number;
  im: number;
}

/** 2x2 complex matrix (for SL(2,C), SU(1,1), SL(2,R)) */
export interface Matrix2x2 {
  a: Complex;
  b: Complex;
  c: Complex;
  d: Complex;
}

/** A geodesic segment in the Poincare disk */
export interface PoincareDiskGeodesic {
  startPoint: PoincareDiskPoint;
  endPoint: PoincareDiskPoint;
  /** Center of the circular arc (null for diameters) */
  arcCenter: { x: number; y: number } | null;
  /** Radius of the circular arc (Infinity for diameters) */
  arcRadius: number;
  /** Start and end angles on the arc */
  arcAngles: [number, number];
}

/** A geodesic in the upper half-plane */
export interface UpperHalfPlaneGeodesic {
  startPoint: UpperHalfPlanePoint;
  endPoint: UpperHalfPlanePoint;
  /** Center on the x-axis (null for vertical lines) */
  semicircleCenter: number | null;
  /** Radius of the semicircle (Infinity for vertical lines) */
  semicircleRadius: number;
  isVertical: boolean;
}

/** A hyperbolic polygon (vertices in Poincare disk) */
export interface HyperbolicPolygon {
  vertices: PoincareDiskPoint[];
  edges: PoincareDiskGeodesic[];
}

/** A tile in a hyperbolic tiling */
export interface HyperbolicTile {
  vertices: PoincareDiskPoint[];
  center: PoincareDiskPoint;
  depth: number;
  colorIndex: number;
}

/** Isometry classification */
type IsometryType = 'elliptic' | 'parabolic' | 'hyperbolic';

/** Result of classifying a Mobius transformation */
export interface IsometryClassification {
  type: IsometryType;
  fixedPoints: PoincareDiskPoint[];
  trace: Complex;
  parameter: number;
}

/** Color type */
export interface Color {
  r: number;
  g: number;
  b: number;
}

/** Complex number operations */
export const complex = {
  create: (re: number, im: number): Complex => ({ re, im }),

  add: (a: Complex, b: Complex): Complex => ({
    re: a.re + b.re,
    im: a.im + b.im,
  }),

  sub: (a: Complex, b: Complex): Complex => ({
    re: a.re - b.re,
    im: a.im - b.im,
  }),

  mul: (a: Complex, b: Complex): Complex => ({
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  }),

  div: (a: Complex, b: Complex): Complex => {
    const denom = b.re * b.re + b.im * b.im;
    return {
      re: (a.re * b.re + a.im * b.im) / denom,
      im: (a.im * b.re - a.re * b.im) / denom,
    };
  },

  conj: (z: Complex): Complex => ({ re: z.re, im: -z.im }),

  abs: (z: Complex): number => Math.sqrt(z.re * z.re + z.im * z.im),

  abs2: (z: Complex): number => z.re * z.re + z.im * z.im,

  arg: (z: Complex): number => Math.atan2(z.im, z.re),

  fromPolar: (r: number, theta: number): Complex => ({
    re: r * Math.cos(theta),
    im: r * Math.sin(theta),
  }),

  scale: (z: Complex, s: number): Complex => ({
    re: z.re * s,
    im: z.im * s,
  }),

  neg: (z: Complex): Complex => ({ re: -z.re, im: -z.im }),

  sqrt: (z: Complex): Complex => {
    const r = complex.abs(z);
    const theta = complex.arg(z);
    return complex.fromPolar(Math.sqrt(r), theta / 2);
  },

  zero: (): Complex => ({ re: 0, im: 0 }),
  one: (): Complex => ({ re: 1, im: 0 }),
  i: (): Complex => ({ re: 0, im: 1 }),

  fromPoint: (p: PoincareDiskPoint): Complex => ({ re: p.x, im: p.y }),
  toPoint: (z: Complex): PoincareDiskPoint => ({ x: z.re, y: z.im }),
};
