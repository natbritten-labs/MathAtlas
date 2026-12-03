/**
 * Decision Tree Analysis
 *
 * Decision trees model comparison-based algorithms. Each internal node
 * is a comparison, and leaves represent outcomes. The tree depth is
 * the worst-case number of comparisons needed.
 */

export interface DecisionTreeNode {
  id: string;
  type: 'comparison' | 'outcome';
  label: string;
  depth: number;
  left?: DecisionTreeNode;  // "yes" or "<" branch
  right?: DecisionTreeNode; // "no" or ">" branch
}

interface DecisionTreeStats {
  depth: number;           // Max depth (worst case)
  numLeaves: number;       // Number of outcomes
  numInternal: number;     // Number of comparisons
  avgDepth: number;        // Average path length
  infoLowerBound: number;  // log₂(leaves) lower bound
}

/**
 * Build a decision tree for binary search on sorted array.
 */
export function buildBinarySearchTree(n: number): DecisionTreeNode {
  let nodeId = 0;

  function build(left: number, right: number, depth: number): DecisionTreeNode {
    if (left > right) {
      return {
        id: `outcome-${nodeId++}`,
        type: 'outcome',
        label: 'Not found',
        depth,
      };
    }

    if (left === right) {
      return {
        id: `outcome-${nodeId++}`,
        type: 'outcome',
        label: `Found at ${left}`,
        depth,
      };
    }

    const mid = Math.floor((left + right) / 2);

    return {
      id: `compare-${nodeId++}`,
      type: 'comparison',
      label: `x vs A[${mid}]`,
      depth,
      left: build(left, mid - 1, depth + 1),  // x < A[mid]
      right: build(mid + 1, right, depth + 1), // x > A[mid]
    };
  }

  return build(0, n - 1, 0);
}

/**
 * Build a decision tree for sorting 3 elements.
 * Shows the optimal comparison tree.
 */
export function buildSort3Tree(): DecisionTreeNode {
  // Optimal decision tree for sorting [a, b, c]
  return {
    id: 'c1',
    type: 'comparison',
    label: 'a < b?',
    depth: 0,
    left: {
      id: 'c2',
      type: 'comparison',
      label: 'b < c?',
      depth: 1,
      left: {
        id: 'o1',
        type: 'outcome',
        label: 'a < b < c',
        depth: 2,
      },
      right: {
        id: 'c3',
        type: 'comparison',
        label: 'a < c?',
        depth: 2,
        left: {
          id: 'o2',
          type: 'outcome',
          label: 'a < c < b',
          depth: 3,
        },
        right: {
          id: 'o3',
          type: 'outcome',
          label: 'c < a < b',
          depth: 3,
        },
      },
    },
    right: {
      id: 'c4',
      type: 'comparison',
      label: 'b < c?',
      depth: 1,
      left: {
        id: 'c5',
        type: 'comparison',
        label: 'a < c?',
        depth: 2,
        left: {
          id: 'o4',
          type: 'outcome',
          label: 'b < a < c',
          depth: 3,
        },
        right: {
          id: 'o5',
          type: 'outcome',
          label: 'b < c < a',
          depth: 3,
        },
      },
      right: {
        id: 'o6',
        type: 'outcome',
        label: 'c < b < a',
        depth: 2,
      },
    },
  };
}

/**
 * Calculate statistics for a decision tree.
 */
export function getTreeStats(root: DecisionTreeNode): DecisionTreeStats {
  let maxDepth = 0;
  let numLeaves = 0;
  let numInternal = 0;
  let totalLeafDepth = 0;

  function traverse(node: DecisionTreeNode) {
    if (node.type === 'outcome') {
      numLeaves++;
      totalLeafDepth += node.depth;
      maxDepth = Math.max(maxDepth, node.depth);
    } else {
      numInternal++;
      if (node.left) traverse(node.left);
      if (node.right) traverse(node.right);
    }
  }

  traverse(root);

  return {
    depth: maxDepth,
    numLeaves,
    numInternal,
    avgDepth: numLeaves > 0 ? totalLeafDepth / numLeaves : 0,
    infoLowerBound: Math.log2(numLeaves),
  };
}

/**
 * Generate all permutations of [1, 2, ..., n].
 * Used to enumerate sorting outcomes.
 */
export function generatePermutations(n: number): number[][] {
  if (n === 0) return [[]];
  if (n === 1) return [[1]];

  const result: number[][] = [];

  function permute(arr: number[], start: number) {
    if (start === n) {
      result.push([...arr]);
      return;
    }

    for (let i = start; i < n; i++) {
      [arr[start], arr[i]] = [arr[i], arr[start]];
      permute(arr, start + 1);
      [arr[start], arr[i]] = [arr[i], arr[start]];
    }
  }

  permute(Array.from({ length: n }, (_, i) => i + 1), 0);
  return result;
}

/**
 * Count permutations to derive sorting lower bound.
 */
export function sortingDecisionTreeBounds(n: number): {
  numPermutations: number;
  lowerBound: number;
  bestPossible: number;
  comparison: string;
} {
  // n! permutations
  let numPermutations = 1;
  for (let i = 2; i <= n; i++) {
    numPermutations *= i;
  }

  // Information-theoretic lower bound
  const lowerBound = Math.ceil(Math.log2(numPermutations));

  // Best known algorithm (merge sort): ⌈n log₂ n⌉
  const bestPossible = Math.ceil(n * Math.log2(n));

  return {
    numPermutations,
    lowerBound,
    bestPossible,
    comparison: `log₂(${n}!) = ${lowerBound} ≤ comparisons ≤ ${bestPossible}`,
  };
}

/**
 * Adversary argument state for proving lower bounds.
 * The adversary answers comparisons to maximize the number of questions.
 */
export interface AdversaryState {
  possibleOutcomes: number[][];  // Remaining consistent permutations
  comparisons: Array<{
    pair: [number, number];
    answer: '<' | '>';
    eliminated: number;
    remaining: number;
  }>;
  resolved: boolean;
  winner: number[] | null;
}

/**
 * Create initial adversary state for sorting n elements.
 */
export function createAdversaryState(n: number): AdversaryState {
  return {
    possibleOutcomes: generatePermutations(n),
    comparisons: [],
    resolved: false,
    winner: null,
  };
}

/**
 * Adversary responds to a comparison, eliminating as few outcomes as possible.
 */
export function adversaryRespond(
  state: AdversaryState,
  i: number,
  j: number
): AdversaryState {
  const { possibleOutcomes } = state;

  // Count outcomes where i < j vs i > j
  let lessCount = 0;
  let greaterCount = 0;
  const lessOutcomes: number[][] = [];
  const greaterOutcomes: number[][] = [];

  for (const perm of possibleOutcomes) {
    const posI = perm.indexOf(i);
    const posJ = perm.indexOf(j);

    if (posI < posJ) {
      lessCount++;
      lessOutcomes.push(perm);
    } else {
      greaterCount++;
      greaterOutcomes.push(perm);
    }
  }

  // Adversary picks the answer that eliminates fewer outcomes
  const answer: '<' | '>' = lessCount >= greaterCount ? '<' : '>';
  const remaining = answer === '<' ? lessOutcomes : greaterOutcomes;
  const eliminated = possibleOutcomes.length - remaining.length;

  const newComparisons = [
    ...state.comparisons,
    {
      pair: [i, j] as [number, number],
      answer,
      eliminated,
      remaining: remaining.length,
    },
  ];

  const resolved = remaining.length === 1;
  const winner = resolved ? remaining[0] : null;

  return {
    possibleOutcomes: remaining,
    comparisons: newComparisons,
    resolved,
    winner,
  };
}
