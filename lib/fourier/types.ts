/**
 * Core types for Fourier analysis
 */

/**
 * Complex number representation
 */
export interface Complex {
  re: number;
  im: number;
}

/**
 * A point in 2D space (for drawing paths)
 */
export interface Point2D {
  x: number;
  y: number;
}

/**
 * A single Fourier coefficient with its properties
 */
export interface FourierCoefficient {
  /** Frequency index (can be negative) */
  freq: number;
  /** Amplitude (magnitude) */
  amplitude: number;
  /** Phase angle in radians */
  phase: number;
  /** Complex coefficient */
  complex: Complex;
}

/**
 * Frequency bin from FFT
 */
export interface FrequencyBin {
  frequency: number;
  magnitude: number;
  phase: number;
  complex: Complex;
}

/**
 * Complex number operations
 */
export const complex = {
  create: (re: number, im: number = 0): Complex => ({ re, im }),

  fromPolar: (magnitude: number, phase: number): Complex => ({
    re: magnitude * Math.cos(phase),
    im: magnitude * Math.sin(phase),
  }),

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

  scale: (c: Complex, s: number): Complex => ({
    re: c.re * s,
    im: c.im * s,
  }),

  conj: (c: Complex): Complex => ({
    re: c.re,
    im: -c.im,
  }),

  magnitude: (c: Complex): number => Math.sqrt(c.re * c.re + c.im * c.im),

  phase: (c: Complex): number => Math.atan2(c.im, c.re),

  exp: (theta: number): Complex => ({
    re: Math.cos(theta),
    im: Math.sin(theta),
  }),

  zero: (): Complex => ({ re: 0, im: 0 }),
};

/**
 * Point2D operations
 */
export const point2d = {
  create: (x: number, y: number): Point2D => ({ x, y }),

  add: (a: Point2D, b: Point2D): Point2D => ({
    x: a.x + b.x,
    y: a.y + b.y,
  }),

  sub: (a: Point2D, b: Point2D): Point2D => ({
    x: a.x - b.x,
    y: a.y - b.y,
  }),

  scale: (p: Point2D, s: number): Point2D => ({
    x: p.x * s,
    y: p.y * s,
  }),

  distance: (a: Point2D, b: Point2D): number => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return Math.sqrt(dx * dx + dy * dy);
  },

  length: (p: Point2D): number => Math.sqrt(p.x * p.x + p.y * p.y),

  normalize: (p: Point2D): Point2D => {
    const len = point2d.length(p);
    if (len < 1e-10) return { x: 0, y: 0 };
    return { x: p.x / len, y: p.y / len };
  },

  zero: (): Point2D => ({ x: 0, y: 0 }),
};
