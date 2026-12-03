/**
 * Master Theorem Analysis
 *
 * The Master Theorem solves recurrences of the form:
 *   T(n) = a·T(n/b) + f(n)
 *
 * Where:
 *   a ≥ 1: number of subproblems
 *   b > 1: factor by which input size shrinks
 *   f(n): cost of dividing and combining
 *
 * The theorem compares f(n) to n^(log_b(a)) to determine complexity.
 */

import type { DivideConquerRecurrence, MasterTheoremResult, RecursionTreeNode } from '../types';

/**
 * Solve a divide-and-conquer recurrence using the Master Theorem.
 *
 * @param a - Number of subproblems (a ≥ 1)
 * @param b - Size reduction factor (b > 1)
 * @param d - Exponent if f(n) = Θ(n^d)
 * @returns Master theorem result with case and complexity
 */
export function solveMasterTheorem(params: {
  a: number;
  b: number;
  d: number;
}): MasterTheoremResult {
  const { a, b, d } = params;

  if (a < 1) {
    throw new Error('a must be >= 1');
  }
  if (b <= 1) {
    throw new Error('b must be > 1');
  }

  const logBaseBA = Math.log(a) / Math.log(b);

  // Compare d with log_b(a)
  const epsilon = 0.0001;

  if (d < logBaseBA - epsilon) {
    // Case 1: f(n) = O(n^c) where c < log_b(a)
    // Work dominated by leaves
    return {
      case: 1,
      complexity: formatComplexity(logBaseBA),
      logBaseBA,
      explanation: `f(n) = Θ(n^${d}) grows slower than n^(log_${b}(${a})) = n^${logBaseBA.toFixed(2)}. ` +
        `Work is dominated by the leaves of the recursion tree.`,
    };
  } else if (d > logBaseBA + epsilon) {
    // Case 3: f(n) = Ω(n^c) where c > log_b(a)
    // Work dominated by root
    return {
      case: 3,
      complexity: formatComplexity(d),
      logBaseBA,
      explanation: `f(n) = Θ(n^${d}) grows faster than n^(log_${b}(${a})) = n^${logBaseBA.toFixed(2)}. ` +
        `Work is dominated by the root (divide/combine cost).`,
    };
  } else {
    // Case 2: f(n) = Θ(n^(log_b(a)))
    // Work balanced across levels
    return {
      case: 2,
      complexity: d === 0 ? 'Θ(log n)' : d === 1 ? 'Θ(n log n)' : `Θ(n^${d} log n)`,
      logBaseBA,
      explanation: `f(n) = Θ(n^${d}) matches n^(log_${b}(${a})) = n^${logBaseBA.toFixed(2)}. ` +
        `Work is evenly distributed across all log_${b}(n) levels.`,
    };
  }
}

function formatComplexity(exponent: number): string {
  const rounded = Math.round(exponent * 100) / 100;
  if (rounded === 0) return 'Θ(1)';
  if (rounded === 1) return 'Θ(n)';
  if (rounded === 2) return 'Θ(n²)';
  if (rounded === 3) return 'Θ(n³)';
  if (Number.isInteger(rounded)) {
    return `Θ(n^${rounded})`;
  }
  return `Θ(n^${rounded.toFixed(2)})`;
}

/**
 * Common algorithm examples for the Master Theorem
 */
export const MASTER_THEOREM_EXAMPLES = [
  {
    name: 'Binary Search',
    a: 1,
    b: 2,
    d: 0,
    f: 'Θ(1)',
    description: 'T(n) = T(n/2) + Θ(1)',
    expected: 'Θ(log n)',
  },
  {
    name: 'Merge Sort',
    a: 2,
    b: 2,
    d: 1,
    f: 'Θ(n)',
    description: 'T(n) = 2T(n/2) + Θ(n)',
    expected: 'Θ(n log n)',
  },
  {
    name: 'Karatsuba Multiplication',
    a: 3,
    b: 2,
    d: 1,
    f: 'Θ(n)',
    description: 'T(n) = 3T(n/2) + Θ(n)',
    expected: 'Θ(n^1.58)',
  },
  {
    name: 'Strassen Matrix Mult',
    a: 7,
    b: 2,
    d: 2,
    f: 'Θ(n²)',
    description: 'T(n) = 7T(n/2) + Θ(n²)',
    expected: 'Θ(n^2.81)',
  },
  {
    name: 'Naive Matrix Mult',
    a: 8,
    b: 2,
    d: 2,
    f: 'Θ(n²)',
    description: 'T(n) = 8T(n/2) + Θ(n²)',
    expected: 'Θ(n³)',
  },
  {
    name: 'Linear Scan + Recurse',
    a: 1,
    b: 2,
    d: 1,
    f: 'Θ(n)',
    description: 'T(n) = T(n/2) + Θ(n)',
    expected: 'Θ(n)',
  },
];

/**
 * Build a recursion tree for visualization.
 *
 * @param recurrence - The recurrence relation
 * @param n - Initial problem size
 * @param maxDepth - Maximum tree depth to generate
 */
export function buildRecursionTree(
  recurrence: DivideConquerRecurrence,
  n: number,
  maxDepth: number = 5
): RecursionTreeNode {
  const { a, b, f } = recurrence;

  function build(size: number, depth: number): RecursionTreeNode {
    const work = f(size);
    const children: RecursionTreeNode[] = [];

    if (depth < maxDepth && size > 1) {
      const childSize = Math.floor(size / b);
      if (childSize >= 1) {
        for (let i = 0; i < a; i++) {
          children.push(build(childSize, depth + 1));
        }
      }
    }

    return { n: size, work, depth, children };
  }

  return build(n, 0);
}

/**
 * Calculate work at each level of the recursion tree.
 */
export function workByLevel(
  recurrence: DivideConquerRecurrence,
  n: number,
  maxLevels: number = 10
): Array<{ level: number; numProblems: number; problemSize: number; workPerProblem: number; totalWork: number }> {
  const { a, b, f } = recurrence;
  const levels: Array<{ level: number; numProblems: number; problemSize: number; workPerProblem: number; totalWork: number }> = [];

  let numProblems = 1;
  let problemSize = n;

  for (let level = 0; level < maxLevels && problemSize >= 1; level++) {
    const workPerProblem = f(problemSize);
    const totalWork = numProblems * workPerProblem;

    levels.push({
      level,
      numProblems,
      problemSize: Math.floor(problemSize),
      workPerProblem,
      totalWork,
    });

    numProblems *= a;
    problemSize /= b;
  }

  return levels;
}

/**
 * Sum work across all levels (approximation of total complexity).
 */
export function totalWork(
  recurrence: DivideConquerRecurrence,
  n: number
): number {
  const levels = workByLevel(recurrence, n);
  return levels.reduce((sum, level) => sum + level.totalWork, 0);
}

/**
 * Compute the recursion tree depth (number of levels).
 */
export function recursionTreeDepth(n: number, b: number): number {
  return Math.ceil(Math.log(n) / Math.log(b));
}

/**
 * Compute the number of leaves.
 */
export function numLeaves(n: number, a: number, b: number): number {
  const depth = recursionTreeDepth(n, b);
  return Math.pow(a, depth);
}

/**
 * Determine which case of the Master Theorem applies visually.
 * Returns growth rates for comparison.
 */
export function masterTheoremComparison(
  a: number,
  b: number,
  d: number
): {
  leafGrowth: number;
  rootGrowth: number;
  ratio: number;
  dominant: 'leaves' | 'balanced' | 'root';
} {
  const logBaseBA = Math.log(a) / Math.log(b);
  const leafGrowth = logBaseBA;
  const rootGrowth = d;
  const ratio = a / Math.pow(b, d);

  let dominant: 'leaves' | 'balanced' | 'root';
  if (ratio > 1.001) {
    dominant = 'leaves';
  } else if (ratio < 0.999) {
    dominant = 'root';
  } else {
    dominant = 'balanced';
  }

  return { leafGrowth, rootGrowth, ratio, dominant };
}
