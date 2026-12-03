/**
 * Real Analysis - Series Definitions and Helpers
 * Predefined series and utility functions for series manipulation
 */

import { SeriesDefinition, PartialSum, ConvergenceTestResult } from './types';

// ============================================
// Convergent Series
// ============================================

export const CONVERGENT_SERIES: SeriesDefinition[] = [
  {
    id: 'geometric_half',
    name: 'Σ(1/2)ⁿ',
    formula: 'a_n = \\left(\\frac{1}{2}\\right)^n',
    termGenerator: (n: number) => Math.pow(0.5, n),
    sum: 1, // Sum from n=1 to ∞ of (1/2)^n = 1
    isConvergent: true,
    convergenceType: 'absolute',
    description: 'Geometric series with r = 1/2, converges to 1',
  },
  {
    id: 'p_series_2',
    name: 'Σ1/n²',
    formula: 'a_n = \\frac{1}{n^2}',
    termGenerator: (n: number) => 1 / (n * n),
    sum: Math.PI * Math.PI / 6, // Basel problem: π²/6
    isConvergent: true,
    convergenceType: 'absolute',
    description: 'p-series with p = 2 (Basel problem), converges to π²/6',
  },
  {
    id: 'p_series_3',
    name: 'Σ1/n³',
    formula: 'a_n = \\frac{1}{n^3}',
    termGenerator: (n: number) => 1 / (n * n * n),
    sum: 1.202056903159594, // Apéry's constant ζ(3)
    isConvergent: true,
    convergenceType: 'absolute',
    description: 'p-series with p = 3 (Apéry\'s constant)',
  },
  {
    id: 'alternating_harmonic',
    name: 'Σ(-1)ⁿ⁺¹/n',
    formula: 'a_n = \\frac{(-1)^{n+1}}{n}',
    termGenerator: (n: number) => Math.pow(-1, n + 1) / n,
    sum: Math.LN2, // ln(2)
    isConvergent: true,
    convergenceType: 'conditional',
    description: 'Alternating harmonic series, conditionally converges to ln(2)',
  },
  {
    id: 'geometric_third',
    name: 'Σ(1/3)ⁿ',
    formula: 'a_n = \\left(\\frac{1}{3}\\right)^n',
    termGenerator: (n: number) => Math.pow(1 / 3, n),
    sum: 0.5, // 1/(1-1/3) - 1 = 1/2 for n starting at 1
    isConvergent: true,
    convergenceType: 'absolute',
    description: 'Geometric series with r = 1/3',
  },
  {
    id: 'factorial_reciprocal',
    name: 'Σ1/n!',
    formula: 'a_n = \\frac{1}{n!}',
    termGenerator: (n: number) => {
      let factorial = 1;
      for (let i = 2; i <= n; i++) factorial *= i;
      return 1 / factorial;
    },
    sum: Math.E - 1, // e - 1 (starting from n=1)
    isConvergent: true,
    convergenceType: 'absolute',
    description: 'Reciprocal factorial series, converges to e - 1',
  },
  {
    id: 'geometric_two_thirds',
    name: 'Σ(2/3)ⁿ',
    formula: 'a_n = \\left(\\frac{2}{3}\\right)^n',
    termGenerator: (n: number) => Math.pow(2 / 3, n),
    sum: 2, // (2/3)/(1-2/3) = 2
    isConvergent: true,
    convergenceType: 'absolute',
    description: 'Geometric series with r = 2/3, converges to 2',
  },
  {
    id: 'alternating_squares',
    name: 'Σ(-1)ⁿ⁺¹/n²',
    formula: 'a_n = \\frac{(-1)^{n+1}}{n^2}',
    termGenerator: (n: number) => Math.pow(-1, n + 1) / (n * n),
    sum: Math.PI * Math.PI / 12,
    isConvergent: true,
    convergenceType: 'absolute',
    description: 'Alternating p-series with p = 2',
  },
];

// ============================================
// Divergent Series
// ============================================

export const DIVERGENT_SERIES: SeriesDefinition[] = [
  {
    id: 'harmonic',
    name: 'Σ1/n',
    formula: 'a_n = \\frac{1}{n}',
    termGenerator: (n: number) => 1 / n,
    sum: null,
    isConvergent: false,
    convergenceType: null,
    description: 'Harmonic series - famously divergent despite terms → 0',
  },
  {
    id: 'p_series_half',
    name: 'Σ1/√n',
    formula: 'a_n = \\frac{1}{\\sqrt{n}}',
    termGenerator: (n: number) => 1 / Math.sqrt(n),
    sum: null,
    isConvergent: false,
    convergenceType: null,
    description: 'p-series with p = 1/2 < 1, diverges',
  },
  {
    id: 'constant_one',
    name: 'Σ1',
    formula: 'a_n = 1',
    termGenerator: () => 1,
    sum: null,
    isConvergent: false,
    convergenceType: null,
    description: 'Constant series, clearly divergent',
  },
  {
    id: 'geometric_divergent',
    name: 'Σ(3/2)ⁿ',
    formula: 'a_n = \\left(\\frac{3}{2}\\right)^n',
    termGenerator: (n: number) => Math.pow(1.5, n),
    sum: null,
    isConvergent: false,
    convergenceType: null,
    description: 'Geometric series with |r| > 1, diverges',
  },
  {
    id: 'log_reciprocal',
    name: 'Σ1/(n·ln(n))',
    formula: 'a_n = \\frac{1}{n \\ln(n)}',
    termGenerator: (n: number) => n > 1 ? 1 / (n * Math.log(n)) : 0,
    sum: null,
    isConvergent: false,
    convergenceType: null,
    description: 'Diverges by integral test (slower than harmonic)',
  },
];

// ============================================
// Series Computation Utilities
// ============================================

/**
 * Compute partial sums of a series
 */
export function computePartialSums(
  series: SeriesDefinition,
  count: number,
  startIndex: number = 1
): PartialSum[] {
  const partialSums: PartialSum[] = [];
  let sum = 0;

  for (let n = startIndex; n < startIndex + count; n++) {
    sum += series.termGenerator(n);
    partialSums.push({ n, value: sum });
  }

  return partialSums;
}

/**
 * Generate geometric series with custom ratio
 */
export function createGeometricSeries(r: number): SeriesDefinition {
  const absR = Math.abs(r);
  const isConvergent = absR < 1;
  const sum = isConvergent ? r / (1 - r) : null;

  return {
    id: `geometric_${r}`,
    name: `Σ(${r})ⁿ`,
    formula: `a_n = (${r})^n`,
    termGenerator: (n: number) => Math.pow(r, n),
    sum,
    isConvergent,
    convergenceType: isConvergent ? 'absolute' : null,
    description: isConvergent
      ? `Geometric series with |r| = ${absR.toFixed(2)} < 1, converges`
      : `Geometric series with |r| = ${absR.toFixed(2)} ≥ 1, diverges`,
  };
}

/**
 * Generate p-series with custom p
 */
export function createPSeries(p: number): SeriesDefinition {
  const isConvergent = p > 1;

  return {
    id: `p_series_${p}`,
    name: `Σ1/n^${p}`,
    formula: `a_n = \\frac{1}{n^{${p}}}`,
    termGenerator: (n: number) => 1 / Math.pow(n, p),
    sum: isConvergent ? null : null, // Would need special functions for exact value
    isConvergent,
    convergenceType: isConvergent ? 'absolute' : null,
    description: isConvergent
      ? `p-series with p = ${p} > 1, converges`
      : `p-series with p = ${p} ≤ 1, diverges`,
  };
}

// ============================================
// Convergence Tests
// ============================================

/**
 * Apply ratio test to a series
 */
export function ratioTest(series: SeriesDefinition, testTerms: number = 20): ConvergenceTestResult {
  // Compute |a_{n+1}/a_n| for several n and take limit
  const ratios: number[] = [];

  for (let n = 10; n < 10 + testTerms; n++) {
    const an = series.termGenerator(n);
    const an1 = series.termGenerator(n + 1);
    if (an !== 0) {
      ratios.push(Math.abs(an1 / an));
    }
  }

  if (ratios.length === 0) {
    return {
      testName: 'Ratio Test',
      conclusion: 'inconclusive',
      explanation: 'Could not compute ratios (terms may be zero)',
    };
  }

  // Estimate limit as average of last few ratios
  const limitEstimate = ratios.slice(-5).reduce((a, b) => a + b, 0) / 5;

  if (limitEstimate < 0.99) {
    return {
      testName: 'Ratio Test',
      conclusion: 'converges',
      ratio: limitEstimate,
      explanation: `L = ${limitEstimate.toFixed(4)} < 1, so the series converges absolutely`,
    };
  } else if (limitEstimate > 1.01) {
    return {
      testName: 'Ratio Test',
      conclusion: 'diverges',
      ratio: limitEstimate,
      explanation: `L = ${limitEstimate.toFixed(4)} > 1, so the series diverges`,
    };
  } else {
    return {
      testName: 'Ratio Test',
      conclusion: 'inconclusive',
      ratio: limitEstimate,
      explanation: `L = ${limitEstimate.toFixed(4)} ≈ 1, ratio test is inconclusive`,
    };
  }
}

/**
 * Apply root test to a series
 */
export function rootTest(series: SeriesDefinition, testTerms: number = 20): ConvergenceTestResult {
  // Compute |a_n|^(1/n) for several n and take limit
  const roots: number[] = [];

  for (let n = 10; n < 10 + testTerms; n++) {
    const an = Math.abs(series.termGenerator(n));
    if (an > 0) {
      roots.push(Math.pow(an, 1 / n));
    }
  }

  if (roots.length === 0) {
    return {
      testName: 'Root Test',
      conclusion: 'inconclusive',
      explanation: 'Could not compute roots',
    };
  }

  const limitEstimate = roots.slice(-5).reduce((a, b) => a + b, 0) / 5;

  if (limitEstimate < 0.99) {
    return {
      testName: 'Root Test',
      conclusion: 'converges',
      ratio: limitEstimate,
      explanation: `L = ${limitEstimate.toFixed(4)} < 1, so the series converges absolutely`,
    };
  } else if (limitEstimate > 1.01) {
    return {
      testName: 'Root Test',
      conclusion: 'diverges',
      ratio: limitEstimate,
      explanation: `L = ${limitEstimate.toFixed(4)} > 1, so the series diverges`,
    };
  } else {
    return {
      testName: 'Root Test',
      conclusion: 'inconclusive',
      ratio: limitEstimate,
      explanation: `L = ${limitEstimate.toFixed(4)} ≈ 1, root test is inconclusive`,
    };
  }
}

/**
 * Apply divergence test (nth term test)
 */
export function divergenceTest(series: SeriesDefinition): ConvergenceTestResult {
  // Check if lim a_n = 0
  const largeN = [100, 500, 1000, 5000];
  const terms = largeN.map((n) => series.termGenerator(n));

  const seemsToConvergeToZero = terms.every((t) => Math.abs(t) < 0.01);

  if (!seemsToConvergeToZero) {
    return {
      testName: 'Divergence Test',
      conclusion: 'diverges',
      explanation: `lim aₙ ≠ 0 (a₁₀₀₀ ≈ ${terms[2].toFixed(4)}), so the series diverges`,
    };
  } else {
    return {
      testName: 'Divergence Test',
      conclusion: 'inconclusive',
      explanation: 'lim aₙ = 0, so the test is inconclusive (series may still diverge)',
    };
  }
}

/**
 * Check if series is alternating and apply alternating series test
 */
export function alternatingSeriesTest(series: SeriesDefinition): ConvergenceTestResult {
  // Check if terms alternate in sign
  const signs: number[] = [];
  for (let n = 1; n <= 10; n++) {
    signs.push(Math.sign(series.termGenerator(n)));
  }

  const isAlternating = signs.every((s, i) => i === 0 || s !== signs[i - 1]);

  if (!isAlternating) {
    return {
      testName: 'Alternating Series Test',
      conclusion: 'inconclusive',
      explanation: 'Series is not alternating, test does not apply',
    };
  }

  // Check if |a_n| is decreasing and → 0
  const absTerms: number[] = [];
  for (let n = 1; n <= 50; n++) {
    absTerms.push(Math.abs(series.termGenerator(n)));
  }

  const isDecreasing = absTerms.every((t, i) => i === 0 || t <= absTerms[i - 1] * 1.001);
  const goesToZero = absTerms[absTerms.length - 1] < 0.1;

  if (isDecreasing && goesToZero) {
    return {
      testName: 'Alternating Series Test',
      conclusion: 'converges',
      explanation: 'Series is alternating, |aₙ| is decreasing, and lim |aₙ| = 0, so it converges',
    };
  } else {
    return {
      testName: 'Alternating Series Test',
      conclusion: 'inconclusive',
      explanation: isDecreasing
        ? '|aₙ| may not approach 0'
        : '|aₙ| is not monotonically decreasing',
    };
  }
}

// ============================================
// Rearrangement Utilities (Riemann Rearrangement Theorem)
// ============================================

/**
 * Generate a rearrangement of the alternating harmonic series to sum to a target
 * Uses Riemann's rearrangement theorem construction
 */
export function generateRearrangement(
  targetSum: number,
  numTerms: number = 50
): { indices: number[]; partialSums: number[] } {
  const indices: number[] = [];
  const partialSums: number[] = [];
  let currentSum = 0;
  let positiveIndex = 1; // Next positive term: 1/(2k-1) for k = positiveIndex
  let negativeIndex = 1; // Next negative term: -1/(2k) for k = negativeIndex

  for (let i = 0; i < numTerms; i++) {
    if (currentSum < targetSum) {
      // Add positive terms until we exceed target
      const term = 1 / (2 * positiveIndex - 1);
      currentSum += term;
      indices.push(2 * positiveIndex - 1); // Odd index (positive term)
      positiveIndex++;
    } else {
      // Add negative terms until we go below target
      const term = -1 / (2 * negativeIndex);
      currentSum += term;
      indices.push(2 * negativeIndex); // Even index (negative term)
      negativeIndex++;
    }
    partialSums.push(currentSum);
  }

  return { indices, partialSums };
}

/**
 * Get term of alternating harmonic series by its original index
 */
export function getAlternatingHarmonicTerm(originalIndex: number): number {
  return Math.pow(-1, originalIndex + 1) / originalIndex;
}
