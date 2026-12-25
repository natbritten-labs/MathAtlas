/**
 * Real Analysis - Differentiation Definitions and Helpers
 * Functions and utilities for differentiation demonstrations
 */

import { FunctionDefinition } from './types';

// ============================================
// Differentiable Functions
// ============================================

export interface DifferentiableFunctionDef extends FunctionDefinition {
  derivative: (x: number) => number;
  secondDerivative?: (x: number) => number;
  taylorCoefficients?: (a: number, n: number) => number[]; // Returns coefficients for Taylor expansion at a
}

export const DIFFERENTIABLE_FUNCTIONS: DifferentiableFunctionDef[] = [
  {
    id: 'quadratic',
    name: 'x²',
    formula: 'f(x) = x^2',
    fn: (x: number) => x * x,
    derivative: (x: number) => 2 * x,
    secondDerivative: (_x: number) => 2,
    description: 'Parabola - differentiable everywhere',
    taylorCoefficients: (a: number, n: number) => {
      // f(x) = x² expanded at a: f(a) + f'(a)(x-a) + f''(a)(x-a)²/2!
      const coeffs = [a * a, 2 * a, 1]; // a², 2a, 1
      while (coeffs.length <= n) coeffs.push(0);
      return coeffs.slice(0, n + 1);
    },
  },
  {
    id: 'cubic',
    name: 'x³',
    formula: 'f(x) = x^3',
    fn: (x: number) => x * x * x,
    derivative: (x: number) => 3 * x * x,
    secondDerivative: (x: number) => 6 * x,
    description: 'Cubic function - differentiable everywhere',
    taylorCoefficients: (a: number, n: number) => {
      const coeffs = [a * a * a, 3 * a * a, 3 * a, 1];
      while (coeffs.length <= n) coeffs.push(0);
      return coeffs.slice(0, n + 1);
    },
  },
  {
    id: 'sine',
    name: 'sin(x)',
    formula: 'f(x) = \\sin(x)',
    fn: (x: number) => Math.sin(x),
    derivative: (x: number) => Math.cos(x),
    secondDerivative: (x: number) => -Math.sin(x),
    description: 'Sine function - infinitely differentiable',
    taylorCoefficients: (a: number, n: number) => {
      // Taylor coefficients at point a
      const coeffs: number[] = [];
      for (let k = 0; k <= n; k++) {
        const deriv = k % 4 === 0 ? Math.sin(a) : k % 4 === 1 ? Math.cos(a) : k % 4 === 2 ? -Math.sin(a) : -Math.cos(a);
        coeffs.push(deriv / factorial(k));
      }
      return coeffs;
    },
  },
  {
    id: 'cosine',
    name: 'cos(x)',
    formula: 'f(x) = \\cos(x)',
    fn: (x: number) => Math.cos(x),
    derivative: (x: number) => -Math.sin(x),
    secondDerivative: (x: number) => -Math.cos(x),
    description: 'Cosine function - infinitely differentiable',
    taylorCoefficients: (a: number, n: number) => {
      const coeffs: number[] = [];
      for (let k = 0; k <= n; k++) {
        const deriv = k % 4 === 0 ? Math.cos(a) : k % 4 === 1 ? -Math.sin(a) : k % 4 === 2 ? -Math.cos(a) : Math.sin(a);
        coeffs.push(deriv / factorial(k));
      }
      return coeffs;
    },
  },
  {
    id: 'exponential',
    name: 'eˣ',
    formula: 'f(x) = e^x',
    fn: (x: number) => Math.exp(x),
    derivative: (x: number) => Math.exp(x),
    secondDerivative: (x: number) => Math.exp(x),
    description: 'Exponential - its own derivative!',
    taylorCoefficients: (a: number, n: number) => {
      const ea = Math.exp(a);
      const coeffs: number[] = [];
      for (let k = 0; k <= n; k++) {
        coeffs.push(ea / factorial(k));
      }
      return coeffs;
    },
  },
  {
    id: 'ln',
    name: 'ln(x)',
    formula: 'f(x) = \\ln(x)',
    fn: (x: number) => (x > 0 ? Math.log(x) : NaN),
    derivative: (x: number) => (x > 0 ? 1 / x : NaN),
    secondDerivative: (x: number) => (x > 0 ? -1 / (x * x) : NaN),
    domain: { min: 0.01, max: Infinity },
    description: 'Natural log - differentiable on (0, ∞)',
    taylorCoefficients: (a: number, n: number) => {
      if (a <= 0) return Array(n + 1).fill(NaN);
      const coeffs: number[] = [Math.log(a)];
      for (let k = 1; k <= n; k++) {
        const sign = k % 2 === 1 ? 1 : -1;
        coeffs.push((sign * factorial(k - 1)) / Math.pow(a, k) / factorial(k));
      }
      return coeffs;
    },
  },
];

// ============================================
// Functions for Mean Value Theorem demos
// ============================================

export const MVT_FUNCTIONS: DifferentiableFunctionDef[] = [
  {
    id: 'quadratic_mvt',
    name: 'x²',
    formula: 'f(x) = x^2',
    fn: (x: number) => x * x,
    derivative: (x: number) => 2 * x,
    description: 'Simple parabola - easy to find c',
  },
  {
    id: 'cubic_mvt',
    name: 'x³ - 3x',
    formula: 'f(x) = x^3 - 3x',
    fn: (x: number) => x * x * x - 3 * x,
    derivative: (x: number) => 3 * x * x - 3,
    description: 'Cubic with local extrema',
  },
  {
    id: 'sine_mvt',
    name: 'sin(x)',
    formula: 'f(x) = \\sin(x)',
    fn: (x: number) => Math.sin(x),
    derivative: (x: number) => Math.cos(x),
    description: 'Periodic function',
  },
  {
    id: 'sqrt_mvt',
    name: '√x',
    formula: 'f(x) = \\sqrt{x}',
    fn: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN),
    derivative: (x: number) => (x > 0 ? 0.5 / Math.sqrt(x) : NaN),
    domain: { min: 0, max: Infinity },
    description: 'Square root - steeper near 0',
  },
  {
    id: 'exp_minus_x',
    name: 'e⁻ˣ',
    formula: 'f(x) = e^{-x}',
    fn: (x: number) => Math.exp(-x),
    derivative: (x: number) => -Math.exp(-x),
    description: 'Decaying exponential',
  },
];

// ============================================
// Non-differentiable functions (for comparison)
// ============================================

export interface NonDifferentiableFunctionDef extends FunctionDefinition {
  nonDiffPoint: number;
  reason: 'corner' | 'cusp' | 'vertical_tangent' | 'discontinuous';
  leftDerivative?: number;
  rightDerivative?: number;
}

export const NON_DIFFERENTIABLE_FUNCTIONS: NonDifferentiableFunctionDef[] = [
  {
    id: 'abs',
    name: '|x|',
    formula: 'f(x) = |x|',
    fn: (x: number) => Math.abs(x),
    nonDiffPoint: 0,
    reason: 'corner',
    leftDerivative: -1,
    rightDerivative: 1,
    description: 'Absolute value - corner at x = 0',
  },
  {
    id: 'cbrt',
    name: '∛x',
    formula: 'f(x) = \\sqrt[3]{x}',
    fn: (x: number) => Math.cbrt(x),
    nonDiffPoint: 0,
    reason: 'vertical_tangent',
    description: 'Cube root - vertical tangent at x = 0',
  },
  {
    id: 'x_to_two_thirds',
    name: 'x^(2/3)',
    formula: 'f(x) = x^{2/3}',
    fn: (x: number) => Math.pow(Math.abs(x), 2 / 3),
    nonDiffPoint: 0,
    reason: 'cusp',
    description: 'Cusp at x = 0',
  },
  {
    id: 'step',
    name: 'step(x)',
    formula: 'f(x) = \\begin{cases} 0 & x < 0 \\\\ 1 & x \\geq 0 \\end{cases}',
    fn: (x: number) => (x >= 0 ? 1 : 0),
    nonDiffPoint: 0,
    reason: 'discontinuous',
    description: 'Step function - discontinuous at x = 0',
  },
];

// ============================================
// Helper Functions
// ============================================

function factorial(n: number): number {
  if (n <= 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

/**
 * Compute the difference quotient [f(a+h) - f(a)] / h
 */
export function differenceQuotient(
  fn: (x: number) => number,
  a: number,
  h: number
): number {
  if (Math.abs(h) < 1e-15) return NaN;
  return (fn(a + h) - fn(a)) / h;
}

/**
 * Find c where f'(c) = slope using bisection (for MVT)
 */
export function findMVTPoint(
  derivative: (x: number) => number,
  a: number,
  b: number,
  targetSlope: number,
  tolerance: number = 0.0001
): number | null {
  // Search for c where derivative(c) = targetSlope
  // Using numerical search

  const samples = 200;
  let bestC = (a + b) / 2;
  let bestDiff = Infinity;

  for (let i = 0; i <= samples; i++) {
    const c = a + (i / samples) * (b - a);
    const diff = Math.abs(derivative(c) - targetSlope);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestC = c;
    }
  }

  // Refine with bisection if we have a sign change
  let lo = a;
  let hi = b;

  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const derivAtMid = derivative(mid);

    if (Math.abs(derivAtMid - targetSlope) < tolerance) {
      return mid;
    }

    // Check which half to search
    const derivAtLo = derivative(lo);
    if ((derivAtLo - targetSlope) * (derivAtMid - targetSlope) < 0) {
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return bestC;
}

/**
 * Compute secant line between two points
 */
export function secantLine(
  fn: (x: number) => number,
  x1: number,
  x2: number
): { slope: number; intercept: number; y1: number; y2: number } {
  const y1 = fn(x1);
  const y2 = fn(x2);
  const slope = (y2 - y1) / (x2 - x1);
  const intercept = y1 - slope * x1;
  return { slope, intercept, y1, y2 };
}

/**
 * Compute tangent line at a point
 */
export function tangentLine(
  fn: (x: number) => number,
  derivative: (x: number) => number,
  a: number
): { slope: number; intercept: number; y: number } {
  const y = fn(a);
  const slope = derivative(a);
  const intercept = y - slope * a;
  return { slope, intercept, y };
}

/**
 * Evaluate Taylor polynomial at x
 */
export function evaluateTaylor(
  coefficients: number[],
  center: number,
  x: number
): number {
  let result = 0;
  const dx = x - center;
  let power = 1;

  for (const coef of coefficients) {
    result += coef * power;
    power *= dx;
  }

  return result;
}

/**
 * Generate Taylor polynomial coefficients for common functions at x = 0
 */
function taylorCoefficientsAt0(
  fnId: string,
  n: number
): number[] {
  const coeffs: number[] = [];

  switch (fnId) {
    case 'exponential':
      // e^x = sum(x^n / n!)
      for (let k = 0; k <= n; k++) {
        coeffs.push(1 / factorial(k));
      }
      break;

    case 'sine':
      // sin(x) = x - x³/3! + x⁵/5! - ...
      for (let k = 0; k <= n; k++) {
        if (k % 2 === 0) {
          coeffs.push(0);
        } else {
          const sign = ((k - 1) / 2) % 2 === 0 ? 1 : -1;
          coeffs.push(sign / factorial(k));
        }
      }
      break;

    case 'cosine':
      // cos(x) = 1 - x²/2! + x⁴/4! - ...
      for (let k = 0; k <= n; k++) {
        if (k % 2 === 1) {
          coeffs.push(0);
        } else {
          const sign = (k / 2) % 2 === 0 ? 1 : -1;
          coeffs.push(sign / factorial(k));
        }
      }
      break;

    case 'ln1px':
      // ln(1+x) = x - x²/2 + x³/3 - x⁴/4 + ...
      coeffs.push(0); // constant term is 0
      for (let k = 1; k <= n; k++) {
        const sign = k % 2 === 1 ? 1 : -1;
        coeffs.push(sign / k);
      }
      break;

    default:
      // Return zeros for unknown function
      for (let k = 0; k <= n; k++) {
        coeffs.push(0);
      }
  }

  return coeffs;
}

/**
 * Functions suitable for Taylor series demonstration
 */
export const TAYLOR_FUNCTIONS: (DifferentiableFunctionDef & { taylorAt0: (n: number) => number[] })[] = [
  {
    id: 'exponential',
    name: 'eˣ',
    formula: 'e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}',
    fn: (x: number) => Math.exp(x),
    derivative: (x: number) => Math.exp(x),
    description: 'The exponential function',
    taylorAt0: (n: number) => taylorCoefficientsAt0('exponential', n),
  },
  {
    id: 'sine',
    name: 'sin(x)',
    formula: '\\sin(x) = \\sum_{n=0}^{\\infty} \\frac{(-1)^n x^{2n+1}}{(2n+1)!}',
    fn: (x: number) => Math.sin(x),
    derivative: (x: number) => Math.cos(x),
    description: 'Sine function',
    taylorAt0: (n: number) => taylorCoefficientsAt0('sine', n),
  },
  {
    id: 'cosine',
    name: 'cos(x)',
    formula: '\\cos(x) = \\sum_{n=0}^{\\infty} \\frac{(-1)^n x^{2n}}{(2n)!}',
    fn: (x: number) => Math.cos(x),
    derivative: (x: number) => -Math.sin(x),
    description: 'Cosine function',
    taylorAt0: (n: number) => taylorCoefficientsAt0('cosine', n),
  },
  {
    id: 'ln1px',
    name: 'ln(1+x)',
    formula: '\\ln(1+x) = \\sum_{n=1}^{\\infty} \\frac{(-1)^{n+1} x^n}{n}',
    fn: (x: number) => Math.log(1 + x),
    derivative: (x: number) => 1 / (1 + x),
    domain: { min: -0.99, max: Infinity },
    description: 'Natural log of (1+x)',
    taylorAt0: (n: number) => taylorCoefficientsAt0('ln1px', n),
  },
];
