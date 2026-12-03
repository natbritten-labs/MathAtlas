/**
 * Segment Tree over Monoids
 *
 * A segment tree is a binary tree data structure that allows efficient:
 * - Range queries: combine(a[l], a[l+1], ..., a[r]) in O(log n)
 * - Point updates: a[i] = v in O(log n)
 *
 * The key insight is that segment trees work for ANY monoid operation!
 * This is because:
 * 1. We need an identity element for "empty" ranges
 * 2. We need associativity to combine partial results
 *
 * This implementation focuses on educational visualization with step tracking.
 */

import type { Monoid, SegmentTreeStep } from '../types';

// ============================================================================
// Segment Tree Implementation
// ============================================================================

interface SegmentTree<T> {
  /** The underlying array values */
  readonly values: T[];
  /** The tree nodes (size 4n for safety) */
  readonly nodes: T[];
  /** The monoid being used */
  readonly monoid: Monoid<T>;
  /** Number of leaf elements */
  readonly size: number;
}

/**
 * Build a segment tree from an array of values using a monoid.
 *
 * Time: O(n)
 * Space: O(n)
 *
 * @example
 * const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4, 5]);
 * query(tree, 1, 3); // 2 + 3 + 4 = 9
 */
export function buildSegmentTree<T>(monoid: Monoid<T>, values: T[]): SegmentTree<T> {
  const n = values.length;
  if (n === 0) {
    return { values: [], nodes: [], monoid, size: 0 };
  }

  // Allocate 4n nodes to handle all cases
  const nodes: T[] = new Array(4 * n).fill(monoid.identity);

  function build(nodeIdx: number, left: number, right: number): void {
    if (left === right) {
      nodes[nodeIdx] = values[left];
      return;
    }

    const mid = Math.floor((left + right) / 2);
    const leftChild = 2 * nodeIdx + 1;
    const rightChild = 2 * nodeIdx + 2;

    build(leftChild, left, mid);
    build(rightChild, mid + 1, right);

    nodes[nodeIdx] = monoid.combine(nodes[leftChild], nodes[rightChild]);
  }

  build(0, 0, n - 1);

  return { values: [...values], nodes, monoid, size: n };
}

/**
 * Query a range [queryLeft, queryRight] inclusive.
 *
 * Time: O(log n)
 */
export function query<T>(tree: SegmentTree<T>, queryLeft: number, queryRight: number): T {
  if (tree.size === 0 || queryLeft > queryRight) {
    return tree.monoid.identity;
  }

  function queryHelper(nodeIdx: number, left: number, right: number): T {
    // No overlap
    if (queryRight < left || queryLeft > right) {
      return tree.monoid.identity;
    }

    // Complete overlap
    if (queryLeft <= left && right <= queryRight) {
      return tree.nodes[nodeIdx];
    }

    // Partial overlap
    const mid = Math.floor((left + right) / 2);
    const leftChild = 2 * nodeIdx + 1;
    const rightChild = 2 * nodeIdx + 2;

    const leftResult = queryHelper(leftChild, left, mid);
    const rightResult = queryHelper(rightChild, mid + 1, right);

    return tree.monoid.combine(leftResult, rightResult);
  }

  return queryHelper(0, 0, tree.size - 1);
}

/**
 * Update a single element and return a new tree.
 * (Immutable update for easier visualization of history)
 *
 * Time: O(log n)
 */
export function update<T>(
  tree: SegmentTree<T>,
  index: number,
  value: T
): SegmentTree<T> {
  if (index < 0 || index >= tree.size) {
    return tree;
  }

  const newValues = [...tree.values];
  newValues[index] = value;

  const newNodes = [...tree.nodes];

  function updateHelper(nodeIdx: number, left: number, right: number): void {
    if (left === right) {
      newNodes[nodeIdx] = value;
      return;
    }

    const mid = Math.floor((left + right) / 2);
    const leftChild = 2 * nodeIdx + 1;
    const rightChild = 2 * nodeIdx + 2;

    if (index <= mid) {
      updateHelper(leftChild, left, mid);
    } else {
      updateHelper(rightChild, mid + 1, right);
    }

    newNodes[nodeIdx] = tree.monoid.combine(newNodes[leftChild], newNodes[rightChild]);
  }

  updateHelper(0, 0, tree.size - 1);

  return { values: newValues, nodes: newNodes, monoid: tree.monoid, size: tree.size };
}

// ============================================================================
// Step-by-Step Visualization
// ============================================================================

/**
 * Query with step tracking for animation.
 * Returns both the result and each step taken.
 */
export function queryWithSteps<T>(
  tree: SegmentTree<T>,
  queryLeft: number,
  queryRight: number
): { result: T; steps: SegmentTreeStep<T>[] } {
  const steps: SegmentTreeStep<T>[] = [];

  if (tree.size === 0 || queryLeft > queryRight) {
    return { result: tree.monoid.identity, steps };
  }

  function queryHelper(nodeIdx: number, left: number, right: number): T {
    // No overlap
    if (queryRight < left || queryLeft > right) {
      steps.push({
        nodeIndex: nodeIdx,
        action: 'visit',
        value: tree.monoid.identity,
        range: [left, right],
      });
      return tree.monoid.identity;
    }

    // Complete overlap
    if (queryLeft <= left && right <= queryRight) {
      steps.push({
        nodeIndex: nodeIdx,
        action: 'include',
        value: tree.nodes[nodeIdx],
        range: [left, right],
      });
      return tree.nodes[nodeIdx];
    }

    // Partial overlap - visit this node then recurse
    steps.push({
      nodeIndex: nodeIdx,
      action: 'visit',
      value: tree.nodes[nodeIdx],
      range: [left, right],
    });

    const mid = Math.floor((left + right) / 2);
    const leftChild = 2 * nodeIdx + 1;
    const rightChild = 2 * nodeIdx + 2;

    const leftResult = queryHelper(leftChild, left, mid);
    const rightResult = queryHelper(rightChild, mid + 1, right);

    return tree.monoid.combine(leftResult, rightResult);
  }

  const result = queryHelper(0, 0, tree.size - 1);
  return { result, steps };
}

/**
 * Update with step tracking for animation.
 */
export function updateWithSteps<T>(
  tree: SegmentTree<T>,
  index: number,
  value: T
): { tree: SegmentTree<T>; steps: SegmentTreeStep<T>[] } {
  const steps: SegmentTreeStep<T>[] = [];

  if (index < 0 || index >= tree.size) {
    return { tree, steps };
  }

  const newValues = [...tree.values];
  newValues[index] = value;

  const newNodes = [...tree.nodes];

  function updateHelper(nodeIdx: number, left: number, right: number): void {
    if (left === right) {
      steps.push({
        nodeIndex: nodeIdx,
        action: 'update',
        value,
        range: [left, right],
      });
      newNodes[nodeIdx] = value;
      return;
    }

    steps.push({
      nodeIndex: nodeIdx,
      action: 'visit',
      value: newNodes[nodeIdx],
      range: [left, right],
    });

    const mid = Math.floor((left + right) / 2);
    const leftChild = 2 * nodeIdx + 1;
    const rightChild = 2 * nodeIdx + 2;

    if (index <= mid) {
      updateHelper(leftChild, left, mid);
    } else {
      updateHelper(rightChild, mid + 1, right);
    }

    const newValue = tree.monoid.combine(newNodes[leftChild], newNodes[rightChild]);
    steps.push({
      nodeIndex: nodeIdx,
      action: 'propagate',
      value: newValue,
      range: [left, right],
    });
    newNodes[nodeIdx] = newValue;
  }

  updateHelper(0, 0, tree.size - 1);

  return {
    tree: { values: newValues, nodes: newNodes, monoid: tree.monoid, size: tree.size },
    steps,
  };
}

// ============================================================================
// Build with Steps (for initial construction visualization)
// ============================================================================

interface BuildStep<T> {
  nodeIndex: number;
  left: number;
  right: number;
  action: 'leaf' | 'combine';
  value: T;
  leftChildValue?: T;
  rightChildValue?: T;
}

/**
 * Build a segment tree with step tracking for animation.
 */
export function buildWithSteps<T>(
  monoid: Monoid<T>,
  values: T[]
): { tree: SegmentTree<T>; steps: BuildStep<T>[] } {
  const n = values.length;
  const steps: BuildStep<T>[] = [];

  if (n === 0) {
    return { tree: { values: [], nodes: [], monoid, size: 0 }, steps };
  }

  const nodes: T[] = new Array(4 * n).fill(monoid.identity);

  function build(nodeIdx: number, left: number, right: number): void {
    if (left === right) {
      nodes[nodeIdx] = values[left];
      steps.push({
        nodeIndex: nodeIdx,
        left,
        right,
        action: 'leaf',
        value: values[left],
      });
      return;
    }

    const mid = Math.floor((left + right) / 2);
    const leftChild = 2 * nodeIdx + 1;
    const rightChild = 2 * nodeIdx + 2;

    build(leftChild, left, mid);
    build(rightChild, mid + 1, right);

    nodes[nodeIdx] = monoid.combine(nodes[leftChild], nodes[rightChild]);
    steps.push({
      nodeIndex: nodeIdx,
      left,
      right,
      action: 'combine',
      value: nodes[nodeIdx],
      leftChildValue: nodes[leftChild],
      rightChildValue: nodes[rightChild],
    });
  }

  build(0, 0, n - 1);

  return { tree: { values: [...values], nodes, monoid, size: n }, steps };
}

// ============================================================================
// Tree Structure for Visualization
// ============================================================================

interface TreeNodeInfo<T> {
  nodeIndex: number;
  left: number;
  right: number;
  value: T;
  depth: number;
  isLeaf: boolean;
}

/**
 * Get all nodes as a flat array for visualization.
 */
export function getTreeNodes<T>(tree: SegmentTree<T>): TreeNodeInfo<T>[] {
  const nodes: TreeNodeInfo<T>[] = [];

  if (tree.size === 0) return nodes;

  function traverse(nodeIdx: number, left: number, right: number, depth: number): void {
    nodes.push({
      nodeIndex: nodeIdx,
      left,
      right,
      value: tree.nodes[nodeIdx],
      depth,
      isLeaf: left === right,
    });

    if (left < right) {
      const mid = Math.floor((left + right) / 2);
      traverse(2 * nodeIdx + 1, left, mid, depth + 1);
      traverse(2 * nodeIdx + 2, mid + 1, right, depth + 1);
    }
  }

  traverse(0, 0, tree.size - 1, 0);
  return nodes;
}

/**
 * Get the depth (height) of the tree.
 */
export function getTreeDepth(size: number): number {
  if (size === 0) return 0;
  return Math.ceil(Math.log2(size)) + 1;
}

// ============================================================================
// Range Operations (Lazy Propagation)
// ============================================================================

