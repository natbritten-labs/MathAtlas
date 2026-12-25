/**
 * Real Analysis - Sequence Definitions and Helpers
 * Predefined sequences and utility functions for sequence manipulation
 */

import { SequenceDefinition, SequenceTerm, DivergenceType } from './types';

// ============================================
// Convergent Sequences
// ============================================

export const CONVERGENT_SEQUENCES: SequenceDefinition[] = [
  {
    id: 'one_over_n',
    name: '1/n',
    formula: 'a_n = \\frac{1}{n}',
    generator: (n: number) => 1 / n,
    limit: 0,
    isConvergent: true,
    isMonotone: 'decreasing',
    isBounded: true,
    description: 'The harmonic sequence converges to 0',
  },
  {
    id: 'one_over_n_squared',
    name: '1/n²',
    formula: 'a_n = \\frac{1}{n^2}',
    generator: (n: number) => 1 / (n * n),
    limit: 0,
    isConvergent: true,
    isMonotone: 'decreasing',
    isBounded: true,
    description: 'Converges to 0 faster than 1/n',
  },
  {
    id: 'alternating_over_n',
    name: '(-1)ⁿ/n',
    formula: 'a_n = \\frac{(-1)^n}{n}',
    generator: (n: number) => Math.pow(-1, n) / n,
    limit: 0,
    isConvergent: true,
    isMonotone: 'neither',
    isBounded: true,
    description: 'Alternating sequence that converges to 0',
  },
  {
    id: 'n_plus_one_over_n',
    name: '(n+1)/n',
    formula: 'a_n = \\frac{n+1}{n}',
    generator: (n: number) => (n + 1) / n,
    limit: 1,
    isConvergent: true,
    isMonotone: 'decreasing',
    isBounded: true,
    description: 'Converges to 1 from above',
  },
  {
    id: 'euler_sequence',
    name: '(1+1/n)ⁿ',
    formula: 'a_n = \\left(1 + \\frac{1}{n}\\right)^n',
    generator: (n: number) => Math.pow(1 + 1 / n, n),
    limit: Math.E,
    isConvergent: true,
    isMonotone: 'increasing',
    isBounded: true,
    description: 'Converges to e ≈ 2.71828',
  },
  {
    id: 'n_minus_one_over_n',
    name: '(n-1)/n',
    formula: 'a_n = \\frac{n-1}{n}',
    generator: (n: number) => (n - 1) / n,
    limit: 1,
    isConvergent: true,
    isMonotone: 'increasing',
    isBounded: true,
    description: 'Converges to 1 from below',
  },
  {
    id: 'sqrt_n_plus_one_minus_sqrt_n',
    name: '√(n+1)-√n',
    formula: 'a_n = \\sqrt{n+1} - \\sqrt{n}',
    generator: (n: number) => Math.sqrt(n + 1) - Math.sqrt(n),
    limit: 0,
    isConvergent: true,
    isMonotone: 'decreasing',
    isBounded: true,
    description: 'Difference of square roots converges to 0',
  },
  {
    id: 'geometric_half',
    name: '(1/2)ⁿ',
    formula: 'a_n = \\left(\\frac{1}{2}\\right)^n',
    generator: (n: number) => Math.pow(0.5, n),
    limit: 0,
    isConvergent: true,
    isMonotone: 'decreasing',
    isBounded: true,
    description: 'Geometric sequence with ratio 1/2',
  },
];

// ============================================
// Divergent Sequences
// ============================================

export interface DivergentSequence extends Omit<SequenceDefinition, 'limit' | 'isConvergent'> {
  limit: null;
  isConvergent: false;
  divergenceType: DivergenceType;
}

export const DIVERGENT_SEQUENCES: DivergentSequence[] = [
  {
    id: 'linear_n',
    name: 'n',
    formula: 'a_n = n',
    generator: (n: number) => n,
    limit: null,
    isConvergent: false,
    divergenceType: 'unbounded_positive',
    isMonotone: 'increasing',
    isBounded: false,
    description: 'Diverges to +∞ (unbounded)',
  },
  {
    id: 'alternating_one',
    name: '(-1)ⁿ',
    formula: 'a_n = (-1)^n',
    generator: (n: number) => Math.pow(-1, n),
    limit: null,
    isConvergent: false,
    divergenceType: 'oscillating',
    isMonotone: 'neither',
    isBounded: true,
    description: 'Oscillates between -1 and 1, never settles',
  },
  {
    id: 'sin_n',
    name: 'sin(n)',
    formula: 'a_n = \\sin(n)',
    generator: (n: number) => Math.sin(n),
    limit: null,
    isConvergent: false,
    divergenceType: 'chaotic',
    isMonotone: 'neither',
    isBounded: true,
    description: 'Bounded but chaotic, no convergence pattern',
  },
  {
    id: 'quadratic_n',
    name: 'n²',
    formula: 'a_n = n^2',
    generator: (n: number) => n * n,
    limit: null,
    isConvergent: false,
    divergenceType: 'unbounded_positive',
    isMonotone: 'increasing',
    isBounded: false,
    description: 'Diverges to +∞ quickly (quadratic growth)',
  },
  {
    id: 'negative_n',
    name: '-n',
    formula: 'a_n = -n',
    generator: (n: number) => -n,
    limit: null,
    isConvergent: false,
    divergenceType: 'unbounded_negative',
    isMonotone: 'decreasing',
    isBounded: false,
    description: 'Diverges to -∞',
  },
  {
    id: 'cos_n',
    name: 'cos(n)',
    formula: 'a_n = \\cos(n)',
    generator: (n: number) => Math.cos(n),
    limit: null,
    isConvergent: false,
    divergenceType: 'chaotic',
    isMonotone: 'neither',
    isBounded: true,
    description: 'Another chaotic bounded sequence',
  },
];

// ============================================
// Sequence Generation Utilities
// ============================================

/**
 * Generate terms of a sequence
 */
export function generateTerms(
  sequence: SequenceDefinition,
  startIndex: number = 1,
  count: number = 50
): SequenceTerm[] {
  const terms: SequenceTerm[] = [];
  for (let n = startIndex; n < startIndex + count; n++) {
    terms.push({
      n,
      value: sequence.generator(n),
    });
  }
  return terms;
}

/**
 * Find N for a given epsilon (the smallest N such that |aₙ - L| < ε for all n > N)
 */
export function findN(
  sequence: SequenceDefinition,
  epsilon: number,
  maxSearch: number = 10000
): number | null {
  if (sequence.limit === null || sequence.limit === undefined || !sequence.isConvergent) {
    return null;
  }

  const limit = sequence.limit;

  for (let n = 1; n <= maxSearch; n++) {
    // Check if all terms from n onwards are within epsilon
    let allWithin = true;
    // Check the next few terms to be sure
    const checkCount = Math.min(100, maxSearch - n);
    for (let k = n; k < n + checkCount; k++) {
      const value = sequence.generator(k);
      if (Math.abs(value - limit) >= epsilon) {
        allWithin = false;
        break;
      }
    }

    if (allWithin) {
      return n;
    }
  }

  return null;
}

/**
 * Get auto-scale bounds for a sequence
 */
export function getSequenceBounds(terms: SequenceTerm[], padding: number = 0.1): {
  yMin: number;
  yMax: number;
} {
  if (terms.length === 0) {
    return { yMin: -1, yMax: 1 };
  }

  const values = terms.map((t) => t.value).filter((v) => isFinite(v));
  if (values.length === 0) {
    return { yMin: -1, yMax: 1 };
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  return {
    yMin: min - range * padding,
    yMax: max + range * padding,
  };
}

/**
 * Create a bounded monotone sequence that converges to a given bound
 */
export function createBoundedMonotoneSequence(
  bound: number,
  isIncreasing: boolean
): SequenceDefinition {
  if (isIncreasing) {
    return {
      id: `bounded_monotone_inc_${bound}`,
      name: `${bound} - 1/n`,
      formula: `a_n = ${bound} - \\frac{1}{n}`,
      generator: (n: number) => bound - 1 / n,
      limit: bound,
      isConvergent: true,
      isMonotone: 'increasing',
      isBounded: true,
      description: `Increasing sequence bounded above by ${bound}`,
    };
  } else {
    return {
      id: `bounded_monotone_dec_${bound}`,
      name: `${bound} + 1/n`,
      formula: `a_n = ${bound} + \\frac{1}{n}`,
      generator: (n: number) => bound + 1 / n,
      limit: bound,
      isConvergent: true,
      isMonotone: 'decreasing',
      isBounded: true,
      description: `Decreasing sequence bounded below by ${bound}`,
    };
  }
}

/**
 * Generate a random bounded sequence for Bolzano-Weierstrass
 */
export function generateRandomBoundedSequence(
  count: number,
  min: number = -1,
  max: number = 1
): SequenceTerm[] {
  const terms: SequenceTerm[] = [];
  for (let n = 1; n <= count; n++) {
    terms.push({
      n,
      value: min + Math.random() * (max - min),
    });
  }
  return terms;
}

/**
 * Generate a chaotic bounded sequence
 */
export function generateChaoticSequence(count: number): SequenceTerm[] {
  const terms: SequenceTerm[] = [];
  let x = 0.5; // Initial value for logistic map
  const r = 3.99; // Chaos parameter

  for (let n = 1; n <= count; n++) {
    x = r * x * (1 - x); // Logistic map iteration
    terms.push({
      n,
      value: x * 2 - 1, // Map to [-1, 1]
    });
  }
  return terms;
}

/**
 * Extract a convergent subsequence via bisection (for Bolzano-Weierstrass)
 */
export function bisectionStep(
  terms: SequenceTerm[],
  interval: { min: number; max: number }
): {
  newInterval: { min: number; max: number };
  midpoint: number;
  leftCount: number;
  rightCount: number;
  chosenSide: 'left' | 'right';
} {
  const midpoint = (interval.min + interval.max) / 2;

  const leftTerms = terms.filter((t) => t.value >= interval.min && t.value < midpoint);
  const rightTerms = terms.filter((t) => t.value >= midpoint && t.value <= interval.max);

  const chosenSide = leftTerms.length >= rightTerms.length ? 'left' : 'right';

  const newInterval =
    chosenSide === 'left'
      ? { min: interval.min, max: midpoint }
      : { min: midpoint, max: interval.max };

  return {
    newInterval,
    midpoint,
    leftCount: leftTerms.length,
    rightCount: rightTerms.length,
    chosenSide,
  };
}

/**
 * Get a term from a half-interval for subsequence extraction
 */
export function getTermFromInterval(
  terms: SequenceTerm[],
  interval: { min: number; max: number },
  excludeIndices: Set<number>
): SequenceTerm | null {
  for (const term of terms) {
    if (
      term.value >= interval.min &&
      term.value <= interval.max &&
      !excludeIndices.has(term.n)
    ) {
      return term;
    }
  }
  return null;
}
