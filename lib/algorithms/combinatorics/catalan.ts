/**
 * Catalan Numbers and Related Combinatorics
 *
 * The nth Catalan number C_n counts many combinatorial structures:
 * - Binary trees with n+1 leaves
 * - Full binary trees with n internal nodes
 * - Dyck paths from (0,0) to (2n,0)
 * - Valid parenthesizations of n+1 factors
 * - Triangulations of a convex (n+2)-gon
 * - Non-crossing partitions of {1,...,n}
 *
 * Formula: C_n = (2n)! / ((n+1)! * n!) = C(2n, n) / (n+1)
 *
 * Recurrence: C_0 = 1, C_{n+1} = sum_{i=0}^{n} C_i * C_{n-i}
 */

import type { BinaryTreeNode, DyckPath, Parenthesization } from '../types';

// ============================================================================
// Catalan Number Computation
// ============================================================================

/**
 * Compute the nth Catalan number directly.
 * Uses the formula C_n = C(2n, n) / (n+1) with careful division.
 *
 * @param n - Non-negative integer
 * @returns The nth Catalan number
 */
export function catalan(n: number): number {
  if (n < 0) return 0;
  if (n <= 1) return 1;

  // Compute C(2n, n) / (n+1) avoiding overflow by dividing early
  let result = 1;
  for (let i = 0; i < n; i++) {
    result = (result * (2 * n - i)) / (i + 1);
  }
  return Math.round(result / (n + 1));
}

/**
 * Compute Catalan numbers using the recurrence relation.
 * C_0 = 1, C_{n+1} = sum_{i=0}^{n} C_i * C_{n-i}
 *
 * Returns all Catalan numbers from C_0 to C_n.
 * This shows the convolution structure clearly.
 */
export function catalanTable(n: number): number[] {
  if (n < 0) return [];

  const c: number[] = new Array(n + 1).fill(0);
  c[0] = 1;

  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < i; j++) {
      c[i] += c[j] * c[i - 1 - j];
    }
  }

  return c;
}

/**
 * Compute Catalan number using the generating function approach.
 * C(x) = (1 - sqrt(1 - 4x)) / (2x)
 *
 * Extract coefficients by Taylor expansion.
 * This is mainly for educational purposes.
 */
export function catalanFromGF(n: number): number {
  // The generating function satisfies C(x) = 1 + x*C(x)^2
  // We can iteratively compute coefficients
  const coeffs: number[] = [1];

  for (let i = 1; i <= n; i++) {
    // C_n = sum_{j=0}^{n-1} C_j * C_{n-1-j}
    let sum = 0;
    for (let j = 0; j < i; j++) {
      sum += coeffs[j] * coeffs[i - 1 - j];
    }
    coeffs.push(sum);
  }

  return coeffs[n];
}

// ============================================================================
// Binary Tree Enumeration
// ============================================================================

/**
 * Generate all binary trees with n nodes.
 * Each tree is represented with a unique string ID for visualization.
 *
 * @param n - Number of internal nodes
 * @returns Array of all distinct binary trees
 */
export function generateAllBinaryTrees(n: number): BinaryTreeNode[] {
  if (n === 0) {
    return [{ id: 'leaf' }];
  }

  const trees: BinaryTreeNode[] = [];
  let idCounter = 0;

  // For each way to split n-1 nodes between left and right subtrees
  for (let leftSize = 0; leftSize < n; leftSize++) {
    const rightSize = n - 1 - leftSize;
    const leftTrees = generateAllBinaryTrees(leftSize);
    const rightTrees = generateAllBinaryTrees(rightSize);

    for (const left of leftTrees) {
      for (const right of rightTrees) {
        trees.push({
          id: `node_${idCounter++}`,
          left: { ...left, id: `${left.id}_L${idCounter}` },
          right: { ...right, id: `${right.id}_R${idCounter}` },
        });
      }
    }
  }

  return trees;
}

/**
 * Count nodes in a binary tree.
 */
export function countNodes(tree: BinaryTreeNode): number {
  if (!tree.left && !tree.right) {
    return 0; // Leaf
  }
  const leftCount = tree.left ? countNodes(tree.left) : 0;
  const rightCount = tree.right ? countNodes(tree.right) : 0;
  return 1 + leftCount + rightCount;
}

// ============================================================================
// Dyck Paths
// ============================================================================

/**
 * Generate all Dyck paths of length 2n.
 * A Dyck path is a path from (0,0) to (2n,0) using steps +1 (up) and -1 (down)
 * that never goes below the x-axis.
 */
export function generateDyckPaths(n: number): DyckPath[] {
  if (n === 0) {
    return [{ steps: [], heights: [0] }];
  }

  const paths: DyckPath[] = [];

  function generate(steps: (1 | -1)[], ups: number, downs: number, height: number): void {
    if (ups === n && downs === n) {
      const heights = [0];
      let h = 0;
      for (const step of steps) {
        h += step;
        heights.push(h);
      }
      paths.push({ steps: [...steps], heights });
      return;
    }

    // Can always go up if we haven't used all ups
    if (ups < n) {
      steps.push(1);
      generate(steps, ups + 1, downs, height + 1);
      steps.pop();
    }

    // Can only go down if we won't go below 0
    if (downs < n && height > 0) {
      steps.push(-1);
      generate(steps, ups, downs + 1, height - 1);
      steps.pop();
    }
  }

  generate([], 0, 0, 0);
  return paths;
}

/**
 * Convert a Dyck path to its "mountain range" string visualization.
 */
export function dyckPathToString(path: DyckPath): string {
  return path.steps.map(s => (s === 1 ? '/' : '\\')).join('');
}

/**
 * Check if a sequence of steps forms a valid Dyck path.
 */
export function isValidDyckPath(steps: (1 | -1)[]): boolean {
  let height = 0;
  for (const step of steps) {
    height += step;
    if (height < 0) return false;
  }
  return height === 0;
}

// ============================================================================
// Parenthesizations
// ============================================================================

/**
 * Generate all valid parenthesizations with n pairs of parentheses.
 */
export function generateParenthesizations(n: number): Parenthesization[] {
  if (n === 0) {
    return [{ expression: '', depths: [] }];
  }

  const results: Parenthesization[] = [];

  function generate(current: string, open: number, close: number, depth: number, depths: number[]): void {
    if (open === n && close === n) {
      results.push({ expression: current, depths: [...depths] });
      return;
    }

    if (open < n) {
      generate(current + '(', open + 1, close, depth + 1, [...depths, depth + 1]);
    }

    if (close < open) {
      generate(current + ')', open, close + 1, depth - 1, [...depths, depth]);
    }
  }

  generate('', 0, 0, 0, []);
  return results;
}

/**
 * Check if a string is a valid parenthesization.
 */
export function isValidParenthesization(s: string): boolean {
  let depth = 0;
  for (const c of s) {
    if (c === '(') depth++;
    else if (c === ')') depth--;
    if (depth < 0) return false;
  }
  return depth === 0;
}

// ============================================================================
// Bijections
// ============================================================================

// ============================================================================
// Related Sequences
// ============================================================================

/**
 * Compute the Motzkin numbers M_n.
 * M_n counts paths from (0,0) to (n,0) with steps +1, 0, -1 that don't go below x-axis.
 */
export function motzkin(n: number): number {
  if (n < 0) return 0;
  if (n <= 1) return 1;

  const m: number[] = [1, 1];
  for (let i = 2; i <= n; i++) {
    // M_n = M_{n-1} + sum_{k=0}^{n-2} M_k * M_{n-2-k}
    let sum = m[i - 1];
    for (let k = 0; k <= i - 2; k++) {
      sum += m[k] * m[i - 2 - k];
    }
    m.push(sum);
  }

  return m[n];
}

/**
 * Compute the Narayana numbers N(n, k).
 * N(n, k) counts Dyck paths of length 2n with exactly k peaks.
 * Sum over k gives Catalan: C_n = sum_{k=1}^{n} N(n,k)
 */
export function narayana(n: number, k: number): number {
  if (k < 1 || k > n) return 0;
  if (n === 0) return k === 0 ? 1 : 0;

  // N(n,k) = (1/n) * C(n,k) * C(n,k-1)
  function binomial(a: number, b: number): number {
    if (b < 0 || b > a) return 0;
    if (b === 0 || b === a) return 1;
    let result = 1;
    for (let i = 0; i < b; i++) {
      result = (result * (a - i)) / (i + 1);
    }
    return Math.round(result);
  }

  return Math.round((binomial(n, k) * binomial(n, k - 1)) / n);
}

/**
 * Generate the Narayana triangle up to row n.
 */
export function narayanaTriangle(n: number): number[][] {
  const triangle: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const row: number[] = [];
    for (let k = 1; k <= i; k++) {
      row.push(narayana(i, k));
    }
    triangle.push(row);
  }
  return triangle;
}
