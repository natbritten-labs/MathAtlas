/**
 * Real Analysis - Continuity Definitions and Helpers
 * Functions and utilities for continuity demonstrations
 */

import { FunctionDefinition, DiscontinuousFunctionDef } from './types';

// ============================================
// Continuous Functions
// ============================================

export const CONTINUOUS_FUNCTIONS: FunctionDefinition[] = [
  {
    id: 'identity',
    name: 'x',
    formula: 'f(x) = x',
    fn: (x: number) => x,
    description: 'Identity function - simplest continuous function',
  },
  {
    id: 'quadratic',
    name: 'x²',
    formula: 'f(x) = x^2',
    fn: (x: number) => x * x,
    description: 'Parabola - continuous everywhere',
  },
  {
    id: 'cubic',
    name: 'x³',
    formula: 'f(x) = x^3',
    fn: (x: number) => x * x * x,
    description: 'Cubic function - continuous everywhere',
  },
  {
    id: 'sine',
    name: 'sin(x)',
    formula: 'f(x) = \\sin(x)',
    fn: (x: number) => Math.sin(x),
    description: 'Sine function - continuous everywhere',
  },
  {
    id: 'cosine',
    name: 'cos(x)',
    formula: 'f(x) = \\cos(x)',
    fn: (x: number) => Math.cos(x),
    description: 'Cosine function - continuous everywhere',
  },
  {
    id: 'exponential',
    name: 'eˣ',
    formula: 'f(x) = e^x',
    fn: (x: number) => Math.exp(x),
    description: 'Exponential function - continuous everywhere',
  },
  {
    id: 'sqrt',
    name: '√x',
    formula: 'f(x) = \\sqrt{x}',
    fn: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN),
    domain: { min: 0, max: Infinity },
    description: 'Square root - continuous on [0, ∞)',
  },
  {
    id: 'abs',
    name: '|x|',
    formula: 'f(x) = |x|',
    fn: (x: number) => Math.abs(x),
    description: 'Absolute value - continuous everywhere (not differentiable at 0)',
  },
];

// ============================================
// Discontinuous Functions
// ============================================

export const DISCONTINUOUS_FUNCTIONS: DiscontinuousFunctionDef[] = [
  {
    id: 'removable',
    name: '(x²-1)/(x-1)',
    formula: 'f(x) = \\frac{x^2-1}{x-1}',
    fn: (x: number) => {
      if (Math.abs(x - 1) < 0.0001) return NaN;
      return (x * x - 1) / (x - 1);
    },
    discontinuityPoint: 1,
    discontinuityType: 'removable',
    leftLimit: 2,
    rightLimit: 2,
    valueAtPoint: null,
    description: 'Removable discontinuity at x = 1 (equals x + 1 elsewhere)',
  },
  {
    id: 'jump_step',
    name: 'step(x)',
    formula: 'f(x) = \\begin{cases} 0 & x < 0 \\\\ 1 & x \\geq 0 \\end{cases}',
    fn: (x: number) => (x >= 0 ? 1 : 0),
    discontinuityPoint: 0,
    discontinuityType: 'jump',
    leftLimit: 0,
    rightLimit: 1,
    valueAtPoint: 1,
    description: 'Heaviside step function - jump discontinuity at x = 0',
  },
  {
    id: 'jump_floor',
    name: '⌊x⌋',
    formula: 'f(x) = \\lfloor x \\rfloor',
    fn: (x: number) => Math.floor(x),
    discontinuityPoint: 1, // Jump at every integer
    discontinuityType: 'jump',
    leftLimit: 0,
    rightLimit: 1,
    valueAtPoint: 1,
    description: 'Floor function - jump at every integer',
  },
  {
    id: 'infinite_reciprocal',
    name: '1/x',
    formula: 'f(x) = \\frac{1}{x}',
    fn: (x: number) => {
      if (Math.abs(x) < 0.0001) return x > 0 ? Infinity : -Infinity;
      return 1 / x;
    },
    discontinuityPoint: 0,
    discontinuityType: 'infinite',
    leftLimit: null, // -∞
    rightLimit: null, // +∞
    valueAtPoint: null,
    description: 'Infinite discontinuity (vertical asymptote) at x = 0',
  },
  {
    id: 'essential_sin1x',
    name: 'sin(1/x)',
    formula: 'f(x) = \\sin(1/x)',
    fn: (x: number) => {
      if (Math.abs(x) < 0.0001) return NaN;
      return Math.sin(1 / x);
    },
    discontinuityPoint: 0,
    discontinuityType: 'essential',
    leftLimit: null, // Oscillates
    rightLimit: null, // Oscillates
    valueAtPoint: null,
    description: 'Essential discontinuity at x = 0 (oscillates infinitely)',
  },
  {
    id: 'piecewise_quadratic',
    name: 'piecewise',
    formula: 'f(x) = \\begin{cases} x^2 & x < 1 \\\\ 2 & x \\geq 1 \\end{cases}',
    fn: (x: number) => (x < 1 ? x * x : 2),
    discontinuityPoint: 1,
    discontinuityType: 'jump',
    leftLimit: 1,
    rightLimit: 2,
    valueAtPoint: 2,
    description: 'Piecewise function with jump at x = 1',
  },
];

// ============================================
// Epsilon-Delta Utilities
// ============================================

/**
 * Find an appropriate delta for a given epsilon at a point
 * Uses numerical search
 */
export function findDelta(
  fn: (x: number) => number,
  point: number,
  epsilon: number,
  maxDelta: number = 1,
  steps: number = 100
): number {
  const fa = fn(point);
  if (!isFinite(fa)) return 0;

  // Binary search for largest working delta
  let lo = 0;
  let hi = maxDelta;

  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (checkEpsilonDelta(fn, point, epsilon, mid, steps)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return lo;
}

/**
 * Check if delta works for given epsilon at point
 */
function checkEpsilonDelta(
  fn: (x: number) => number,
  point: number,
  epsilon: number,
  delta: number,
  samples: number = 100
): boolean {
  const fa = fn(point);
  if (!isFinite(fa)) return false;

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    // Check points in (a - delta, a + delta)
    const x1 = point - delta + t * 2 * delta;

    if (Math.abs(x1 - point) < delta) {
      const fx1 = fn(x1);
      if (isFinite(fx1) && Math.abs(fx1 - fa) >= epsilon) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Sample a function over an interval
 */
export function sampleFunction(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  numSamples: number = 200
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const dx = (xMax - xMin) / (numSamples - 1);

  for (let i = 0; i < numSamples; i++) {
    const x = xMin + i * dx;
    const y = fn(x);
    if (isFinite(y)) {
      points.push({ x, y });
    }
  }

  return points;
}

/**
 * Find a root of f(x) = target in [a, b] using bisection
 * For IVT demonstration
 */
export function bisectionRoot(
  fn: (x: number) => number,
  a: number,
  b: number,
  target: number = 0,
  tolerance: number = 0.0001,
  maxIterations: number = 50
): { root: number; iterations: number; history: { a: number; b: number; mid: number }[] } {
  const history: { a: number; b: number; mid: number }[] = [];
  let left = a;
  let right = b;

  // Adjust for target
  const g = (x: number) => fn(x) - target;

  for (let i = 0; i < maxIterations; i++) {
    const mid = (left + right) / 2;
    history.push({ a: left, b: right, mid });

    if (Math.abs(g(mid)) < tolerance || (right - left) / 2 < tolerance) {
      return { root: mid, iterations: i + 1, history };
    }

    if (g(left) * g(mid) < 0) {
      right = mid;
    } else {
      left = mid;
    }
  }

  return { root: (left + right) / 2, iterations: maxIterations, history };
}

/**
 * Find extrema of a function on [a, b]
 * For Extreme Value Theorem demonstration
 */
export function findExtrema(
  fn: (x: number) => number,
  a: number,
  b: number,
  samples: number = 500
): { min: { x: number; y: number }; max: { x: number; y: number } } {
  let minX = a;
  let minY = fn(a);
  let maxX = a;
  let maxY = fn(a);

  const dx = (b - a) / (samples - 1);

  for (let i = 0; i < samples; i++) {
    const x = a + i * dx;
    const y = fn(x);

    if (isFinite(y)) {
      if (y < minY) {
        minY = y;
        minX = x;
      }
      if (y > maxY) {
        maxY = y;
        maxX = x;
      }
    }
  }

  return {
    min: { x: minX, y: minY },
    max: { x: maxX, y: maxY },
  };
}

/**
 * Check uniform continuity: find if same delta works for all points
 */
export function checkUniformContinuity(
  fn: (x: number) => number,
  a: number,
  b: number,
  epsilon: number,
  delta: number,
  samples: number = 50
): { isUniform: boolean; worstPoint?: number; worstDelta?: number } {
  const dx = (b - a) / (samples - 1);
  let worstPoint = a;
  let worstDelta = Infinity;

  for (let i = 0; i < samples; i++) {
    const x = a + i * dx;
    const neededDelta = findDelta(fn, x, epsilon, delta * 2, 50);

    if (neededDelta < worstDelta) {
      worstDelta = neededDelta;
      worstPoint = x;
    }
  }

  return {
    isUniform: worstDelta >= delta * 0.9,
    worstPoint,
    worstDelta,
  };
}

// ============================================
// IVT Functions (for root-finding demo)
// ============================================

export const IVT_FUNCTIONS: FunctionDefinition[] = [
  {
    id: 'cubic_shifted',
    name: 'x³ - x - 1',
    formula: 'f(x) = x^3 - x - 1',
    fn: (x: number) => x * x * x - x - 1,
    description: 'Has a root between 1 and 2',
  },
  {
    id: 'cos_minus_x',
    name: 'cos(x) - x',
    formula: 'f(x) = \\cos(x) - x',
    fn: (x: number) => Math.cos(x) - x,
    description: 'Has a root near 0.739 (Dottie number)',
  },
  {
    id: 'exp_minus_3x',
    name: 'eˣ - 3x',
    formula: 'f(x) = e^x - 3x',
    fn: (x: number) => Math.exp(x) - 3 * x,
    description: 'Has roots near 0.6 and 1.5',
  },
  {
    id: 'x_squared_minus_2',
    name: 'x² - 2',
    formula: 'f(x) = x^2 - 2',
    fn: (x: number) => x * x - 2,
    description: 'Root at √2 ≈ 1.414',
  },
  {
    id: 'sin_minus_half',
    name: 'sin(x) - 0.5',
    formula: 'f(x) = \\sin(x) - 0.5',
    fn: (x: number) => Math.sin(x) - 0.5,
    description: 'Root at π/6 ≈ 0.524',
  },
];
