/**
 * Real Analysis - Integration Definitions and Helpers
 * Functions and utilities for Riemann integration demonstrations
 */

import { FunctionDefinition } from './types';

// ============================================
// Integrable Functions
// ============================================

export interface IntegrableFunctionDef extends FunctionDefinition {
  antiderivative?: (x: number) => number;
  definiteIntegral?: (a: number, b: number) => number;
}

export const INTEGRABLE_FUNCTIONS: IntegrableFunctionDef[] = [
  {
    id: 'constant',
    name: '2',
    formula: 'f(x) = 2',
    fn: (_x: number) => 2,
    antiderivative: (x: number) => 2 * x,
    definiteIntegral: (a: number, b: number) => 2 * (b - a),
    description: 'Constant function - integral is rectangle area',
  },
  {
    id: 'linear',
    name: 'x',
    formula: 'f(x) = x',
    fn: (x: number) => x,
    antiderivative: (x: number) => (x * x) / 2,
    definiteIntegral: (a: number, b: number) => (b * b - a * a) / 2,
    description: 'Linear function - integral is triangle/trapezoid area',
  },
  {
    id: 'quadratic',
    name: 'x²',
    formula: 'f(x) = x^2',
    fn: (x: number) => x * x,
    antiderivative: (x: number) => (x * x * x) / 3,
    definiteIntegral: (a: number, b: number) => (b * b * b - a * a * a) / 3,
    description: 'Parabola - classic example',
  },
  {
    id: 'cubic',
    name: 'x³',
    formula: 'f(x) = x^3',
    fn: (x: number) => x * x * x,
    antiderivative: (x: number) => (x * x * x * x) / 4,
    definiteIntegral: (a: number, b: number) => (Math.pow(b, 4) - Math.pow(a, 4)) / 4,
    description: 'Cubic function',
  },
  {
    id: 'sine',
    name: 'sin(x)',
    formula: 'f(x) = \\sin(x)',
    fn: (x: number) => Math.sin(x),
    antiderivative: (x: number) => -Math.cos(x),
    definiteIntegral: (a: number, b: number) => -Math.cos(b) + Math.cos(a),
    description: 'Sine function',
  },
  {
    id: 'cosine',
    name: 'cos(x)',
    formula: 'f(x) = \\cos(x)',
    fn: (x: number) => Math.cos(x),
    antiderivative: (x: number) => Math.sin(x),
    definiteIntegral: (a: number, b: number) => Math.sin(b) - Math.sin(a),
    description: 'Cosine function',
  },
  {
    id: 'exponential',
    name: 'eˣ',
    formula: 'f(x) = e^x',
    fn: (x: number) => Math.exp(x),
    antiderivative: (x: number) => Math.exp(x),
    definiteIntegral: (a: number, b: number) => Math.exp(b) - Math.exp(a),
    description: 'Exponential function',
  },
  {
    id: 'sqrt',
    name: '√x',
    formula: 'f(x) = \\sqrt{x}',
    fn: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN),
    antiderivative: (x: number) => (x >= 0 ? (2 / 3) * Math.pow(x, 1.5) : NaN),
    definiteIntegral: (a: number, b: number) =>
      a >= 0 && b >= 0 ? (2 / 3) * (Math.pow(b, 1.5) - Math.pow(a, 1.5)) : NaN,
    domain: { min: 0, max: Infinity },
    description: 'Square root function',
  },
];

// ============================================
// Non-integrable or pathological functions
// ============================================

export interface NonIntegrableFunctionDef extends FunctionDefinition {
  reason: 'unbounded' | 'too_discontinuous' | 'oscillating';
  isIntegrable: boolean;
}

export const INTEGRABILITY_EXAMPLES: NonIntegrableFunctionDef[] = [
  {
    id: 'continuous',
    name: 'x²',
    formula: 'f(x) = x^2',
    fn: (x: number) => x * x,
    reason: 'unbounded', // Actually integrable, included for comparison
    isIntegrable: true,
    description: 'Continuous functions are always integrable',
  },
  {
    id: 'step',
    name: 'step(x)',
    formula: 'f(x) = \\begin{cases} 0 & x < 0.5 \\\\ 1 & x \\geq 0.5 \\end{cases}',
    fn: (x: number) => (x < 0.5 ? 0 : 1),
    reason: 'too_discontinuous',
    isIntegrable: true, // Finitely many discontinuities is OK
    description: 'One jump discontinuity - still integrable',
  },
  {
    id: 'finite_jumps',
    name: '⌊2x⌋/2',
    formula: 'f(x) = \\lfloor 2x \\rfloor / 2',
    fn: (x: number) => Math.floor(2 * x) / 2,
    reason: 'too_discontinuous',
    isIntegrable: true,
    description: 'Finitely many jumps - integrable',
  },
  {
    id: 'dirichlet',
    name: 'D(x)',
    formula: 'D(x) = \\begin{cases} 1 & x \\in \\mathbb{Q} \\\\ 0 & x \\notin \\mathbb{Q} \\end{cases}',
    fn: (_x: number) => 0, // Can't actually compute this, approximate with 0
    reason: 'too_discontinuous',
    isIntegrable: false,
    description: 'Dirichlet function - discontinuous everywhere, NOT integrable',
  },
  {
    id: 'thomae',
    name: 'T(x)',
    formula: 'T(x) = \\begin{cases} 1/q & x = p/q \\text{ reduced} \\\\ 0 & x \\notin \\mathbb{Q} \\end{cases}',
    fn: (x: number) => {
      // Approximate Thomae's function
      for (let q = 1; q <= 20; q++) {
        for (let p = 0; p <= q; p++) {
          if (Math.abs(x - p / q) < 0.001 && gcd(p, q) === 1) {
            return 1 / q;
          }
        }
      }
      return 0;
    },
    reason: 'too_discontinuous',
    isIntegrable: true,
    description: "Thomae's function - discontinuous on rationals but integrable!",
  },
];

function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b > 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

// ============================================
// Riemann Sum Types
// ============================================

export type RiemannSumType = 'left' | 'right' | 'midpoint' | 'random';

interface Partition {
  points: number[]; // Including endpoints a and b
  widths: number[]; // Width of each subinterval
}

interface RiemannSumResult {
  sum: number;
  rectangles: { x: number; width: number; height: number }[];
}

// ============================================
// Partition and Riemann Sum Functions
// ============================================

/**
 * Create a uniform partition of [a, b] into n subintervals
 */
export function uniformPartition(a: number, b: number, n: number): Partition {
  const points: number[] = [];
  const widths: number[] = [];
  const dx = (b - a) / n;

  for (let i = 0; i <= n; i++) {
    points.push(a + i * dx);
  }
  for (let i = 0; i < n; i++) {
    widths.push(dx);
  }

  return { points, widths };
}

/**
 * Calculate Riemann sum for a given function and partition
 */
export function riemannSum(
  fn: (x: number) => number,
  partition: Partition,
  type: RiemannSumType
): RiemannSumResult {
  const rectangles: { x: number; width: number; height: number }[] = [];
  let sum = 0;

  for (let i = 0; i < partition.widths.length; i++) {
    const left = partition.points[i];
    const right = partition.points[i + 1];
    const width = partition.widths[i];

    let samplePoint: number;
    switch (type) {
      case 'left':
        samplePoint = left;
        break;
      case 'right':
        samplePoint = right;
        break;
      case 'midpoint':
        samplePoint = (left + right) / 2;
        break;
      case 'random':
        samplePoint = left + Math.random() * width;
        break;
    }

    const height = fn(samplePoint);
    if (isFinite(height)) {
      rectangles.push({ x: left, width, height });
      sum += height * width;
    }
  }

  return { sum, rectangles };
}

/**
 * Calculate upper Darboux sum (supremum on each subinterval)
 */
export function upperSum(
  fn: (x: number) => number,
  partition: Partition,
  samples: number = 50
): RiemannSumResult {
  const rectangles: { x: number; width: number; height: number }[] = [];
  let sum = 0;

  for (let i = 0; i < partition.widths.length; i++) {
    const left = partition.points[i];
    const width = partition.widths[i];

    // Find supremum by sampling
    let sup = -Infinity;
    for (let j = 0; j <= samples; j++) {
      const x = left + (j / samples) * width;
      const y = fn(x);
      if (isFinite(y) && y > sup) {
        sup = y;
      }
    }

    if (isFinite(sup)) {
      rectangles.push({ x: left, width, height: sup });
      sum += sup * width;
    }
  }

  return { sum, rectangles };
}

/**
 * Calculate lower Darboux sum (infimum on each subinterval)
 */
export function lowerSum(
  fn: (x: number) => number,
  partition: Partition,
  samples: number = 50
): RiemannSumResult {
  const rectangles: { x: number; width: number; height: number }[] = [];
  let sum = 0;

  for (let i = 0; i < partition.widths.length; i++) {
    const left = partition.points[i];
    const width = partition.widths[i];

    // Find infimum by sampling
    let inf = Infinity;
    for (let j = 0; j <= samples; j++) {
      const x = left + (j / samples) * width;
      const y = fn(x);
      if (isFinite(y) && y < inf) {
        inf = y;
      }
    }

    if (isFinite(inf)) {
      rectangles.push({ x: left, width, height: inf });
      sum += inf * width;
    }
  }

  return { sum, rectangles };
}

// ============================================
// Fundamental Theorem of Calculus helpers
// ============================================

/**
 * Numerically compute the accumulation function F(x) = ∫[a,x] f(t) dt
 */
export function accumulationFunction(
  fn: (x: number) => number,
  a: number,
  xValues: number[],
  n: number = 100
): { x: number; F: number }[] {
  const results: { x: number; F: number }[] = [];

  for (const x of xValues) {
    if (x < a) {
      // Integrate from x to a and negate
      const partition = uniformPartition(x, a, n);
      const { sum } = riemannSum(fn, partition, 'midpoint');
      results.push({ x, F: -sum });
    } else {
      const partition = uniformPartition(a, x, n);
      const { sum } = riemannSum(fn, partition, 'midpoint');
      results.push({ x, F: sum });
    }
  }

  return results;
}

// ============================================
// Improper integral helpers
// ============================================

interface ImproperIntegralResult {
  converges: boolean;
  value?: number;
  partialSums: { bound: number; sum: number }[];
}

/**
 * Evaluate improper integral ∫[a,∞) f(x) dx by computing ∫[a,N] for increasing N
 */
export function improperIntegralToInfinity(
  fn: (x: number) => number,
  a: number,
  maxN: number = 20,
  steps: number = 10
): ImproperIntegralResult {
  const partialSums: { bound: number; sum: number }[] = [];
  let prevSum = 0;

  for (let i = 1; i <= steps; i++) {
    const N = a + (i / steps) * (maxN - a);
    const partition = uniformPartition(a, N, Math.max(50, Math.ceil(50 * i / steps)));
    const { sum } = riemannSum(fn, partition, 'midpoint');
    partialSums.push({ bound: N, sum });
    prevSum = sum;
  }

  // Check convergence by looking at rate of change
  const lastFew = partialSums.slice(-3);
  const converges =
    lastFew.length >= 3 &&
    Math.abs(lastFew[2].sum - lastFew[1].sum) < 0.01 &&
    Math.abs(lastFew[1].sum - lastFew[0].sum) < 0.1;

  return {
    converges,
    value: converges ? prevSum : undefined,
    partialSums,
  };
}

/**
 * Functions for improper integral demonstrations
 */
export const IMPROPER_INTEGRAL_FUNCTIONS: (IntegrableFunctionDef & {
  convergesToInfinity: boolean;
  improperAt?: 'infinity' | 'zero' | 'both';
})[] = [
  {
    id: 'one_over_x_squared',
    name: '1/x²',
    formula: 'f(x) = 1/x^2',
    fn: (x: number) => (x > 0 ? 1 / (x * x) : NaN),
    convergesToInfinity: true,
    improperAt: 'infinity',
    description: '∫[1,∞) 1/x² dx = 1 (converges)',
  },
  {
    id: 'one_over_x',
    name: '1/x',
    formula: 'f(x) = 1/x',
    fn: (x: number) => (x > 0 ? 1 / x : NaN),
    convergesToInfinity: false,
    improperAt: 'infinity',
    description: '∫[1,∞) 1/x dx = ∞ (diverges)',
  },
  {
    id: 'exp_neg_x',
    name: 'e⁻ˣ',
    formula: 'f(x) = e^{-x}',
    fn: (x: number) => Math.exp(-x),
    convergesToInfinity: true,
    improperAt: 'infinity',
    description: '∫[0,∞) e^{-x} dx = 1 (converges)',
  },
  {
    id: 'one_over_sqrt_x',
    name: '1/√x',
    formula: 'f(x) = 1/\\sqrt{x}',
    fn: (x: number) => (x > 0 ? 1 / Math.sqrt(x) : NaN),
    convergesToInfinity: true,
    improperAt: 'zero',
    description: '∫[0,1] 1/√x dx = 2 (converges despite singularity)',
  },
  {
    id: 'gaussian',
    name: 'e^(-x²)',
    formula: 'f(x) = e^{-x^2}',
    fn: (x: number) => Math.exp(-x * x),
    convergesToInfinity: true,
    improperAt: 'both',
    description: '∫[-∞,∞) e^{-x²} dx = √π (Gaussian integral)',
  },
];
