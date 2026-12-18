/**
 * Core type definitions for the Algorithms module
 * Focuses on algebraic structures, combinatorics, and algorithm analysis
 *
 * NOTE: Types that are also defined in specific module files (like SkipListNode
 * and BTreeNode) should be imported from those modules
 * to avoid duplicate export conflicts.
 */

// ============================================================================
// Algebraic Structures
// ============================================================================

/**
 * A monoid is a set with an associative binary operation and identity element.
 * Examples: (numbers, +, 0), (numbers, *, 1), (strings, concat, ""), (numbers, max, -Infinity)
 */
export interface Monoid<T> {
  /** The identity element: combine(identity, x) = combine(x, identity) = x */
  identity: T;
  /** Associative binary operation: combine(combine(a, b), c) = combine(a, combine(b, c)) */
  combine: (a: T, b: T) => T;
  /** Human-readable name for display */
  name?: string;
}

/**
 * A semigroup has an associative operation but no identity requirement.
 * Every monoid is a semigroup, but not vice versa.
 */
export interface Semigroup<T> {
  combine: (a: T, b: T) => T;
  name?: string;
}

// ============================================================================
// Segment Tree
// ============================================================================

/** A step in a segment tree query or update operation */
export interface SegmentTreeStep<T> {
  nodeIndex: number;
  action: 'visit' | 'include' | 'update' | 'propagate';
  value: T;
  range: [number, number];
}

// ============================================================================
// Combinatorics
// ============================================================================

/** A binary tree node for Catalan number visualizations */
export interface BinaryTreeNode {
  id: string;
  left?: BinaryTreeNode;
  right?: BinaryTreeNode;
}

/** A Dyck path step (up = +1, down = -1) */
export interface DyckPath {
  steps: (1 | -1)[];
  /** Running height at each position */
  heights: number[];
}

/** A balanced parenthesization */
export interface Parenthesization {
  expression: string;
  /** Depth at each character position */
  depths: number[];
}

// ============================================================================
// Probabilistic Data Structures
// ============================================================================

// NOTE: SkipListNode is defined in probabilistic/skip-list.ts

// ============================================================================
// Amortized Analysis
// ============================================================================

// NOTE: DynamicArrayState is defined in amortized/dynamic-array.ts

// ============================================================================
// Union-Find
// ============================================================================

// NOTE: UnionFindState is defined in structures/union-find.ts

// ============================================================================
// Advanced Trees
// ============================================================================

// NOTE: BTreeNode and BTreeState are defined in trees/b-tree.ts

