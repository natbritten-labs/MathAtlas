/**
 * Union-Find (Disjoint Set Union) Implementation
 *
 * Supports near-O(1) union and find operations with:
 * - Path compression: flatten trees during find
 * - Union by rank: attach smaller tree under larger
 *
 * Amortized complexity: O(α(n)) per operation,
 * where α is the inverse Ackermann function.
 */

export interface UnionFindState {
  parent: number[];
  rank: number[];
  size: number[];
}

/**
 * Create a new Union-Find structure.
 */
export function createUnionFind(n: number): UnionFindState {
  return {
    parent: Array.from({ length: n }, (_, i) => i),
    rank: new Array(n).fill(0),
    size: new Array(n).fill(1),
  };
}

/**
 * Find the root of element x without path compression.
 * Returns the path traversed.
 */
export function findWithPath(state: UnionFindState, x: number): {
  root: number;
  path: number[];
} {
  const path: number[] = [x];
  let current = x;

  while (state.parent[current] !== current) {
    current = state.parent[current];
    path.push(current);
  }

  return { root: current, path };
}

/**
 * Find the root of element x with path compression.
 * Updates parent pointers to point directly to root.
 */
function findWithCompression(state: UnionFindState, x: number): {
  root: number;
  path: number[];
  compressed: boolean;
} {
  const { root, path } = findWithPath(state, x);
  const compressed = path.length > 2;

  // Path compression: point all nodes directly to root
  for (const node of path) {
    state.parent[node] = root;
  }

  return { root, path, compressed };
}

/**
 * Union two sets by rank.
 * Returns info about the operation.
 */
export function unionByRank(
  state: UnionFindState,
  x: number,
  y: number,
  useCompression: boolean = true
): {
  merged: boolean;
  rootX: number;
  rootY: number;
  newRoot: number;
  pathX: number[];
  pathY: number[];
} {
  const findFn = useCompression ? findWithCompression : findWithPath;
  const resultX = findFn(state, x);
  const resultY = findFn(state, y);

  const rootX = resultX.root;
  const rootY = resultY.root;

  if (rootX === rootY) {
    return {
      merged: false,
      rootX,
      rootY,
      newRoot: rootX,
      pathX: resultX.path,
      pathY: resultY.path,
    };
  }

  // Union by rank
  let newRoot: number;
  if (state.rank[rootX] < state.rank[rootY]) {
    state.parent[rootX] = rootY;
    state.size[rootY] += state.size[rootX];
    newRoot = rootY;
  } else if (state.rank[rootX] > state.rank[rootY]) {
    state.parent[rootY] = rootX;
    state.size[rootX] += state.size[rootY];
    newRoot = rootX;
  } else {
    state.parent[rootY] = rootX;
    state.size[rootX] += state.size[rootY];
    state.rank[rootX]++;
    newRoot = rootX;
  }

  return {
    merged: true,
    rootX,
    rootY,
    newRoot,
    pathX: resultX.path,
    pathY: resultY.path,
  };
}

/**
 * Count the number of disjoint sets.
 */
export function countSets(state: UnionFindState): number {
  let count = 0;
  for (let i = 0; i < state.parent.length; i++) {
    if (state.parent[i] === i) {
      count++;
    }
  }
  return count;
}

/**
 * Get all sets as arrays.
 */
export function getAllSets(state: UnionFindState): number[][] {
  const sets = new Map<number, number[]>();

  for (let i = 0; i < state.parent.length; i++) {
    const { root } = findWithPath(state, i);
    if (!sets.has(root)) {
      sets.set(root, []);
    }
    sets.get(root)!.push(i);
  }

  return [...sets.values()];
}

/**
 * Calculate the maximum tree height (before compression).
 */
export function maxTreeHeight(state: UnionFindState): number {
  let maxHeight = 0;

  for (let i = 0; i < state.parent.length; i++) {
    const { path } = findWithPath(state, i);
    maxHeight = Math.max(maxHeight, path.length);
  }

  return maxHeight;
}

/**
 * Ackermann function A(m, n) - grows extremely fast.
 * Uses memoization to avoid stack overflow.
 */
export function ackermann(m: number, n: number): number {
  // Return Infinity for values that are too large to compute
  if (m > 4 || (m === 4 && n > 1) || (m === 3 && n > 12)) {
    return Infinity;
  }

  // Use memoization with iterative computation for larger values
  const memo = new Map<string, number>();

  function compute(m: number, n: number): number {
    if (m === 0) return n + 1;

    const key = `${m},${n}`;
    if (memo.has(key)) return memo.get(key)!;

    let result: number;
    if (n === 0) {
      result = compute(m - 1, 1);
    } else {
      // For m >= 3, use known formulas to avoid deep recursion
      if (m === 3) {
        // A(3, n) = 2^(n+3) - 3
        result = Math.pow(2, n + 3) - 3;
      } else if (m === 4 && n === 0) {
        // A(4, 0) = A(3, 1) = 13
        result = 13;
      } else if (m === 4 && n === 1) {
        // A(4, 1) = A(3, 13) = 2^16 - 3 = 65533
        result = 65533;
      } else {
        result = compute(m - 1, compute(m, n - 1));
      }
    }

    memo.set(key, result);
    return result;
  }

  return compute(m, n);
}

/**
 * Inverse Ackermann function α(n).
 * Returns the smallest m such that A(m, m) ≥ n.
 * For any practical n, α(n) ≤ 4.
 */
export function inverseAckermann(n: number): number {
  if (n <= 1) return 0;
  if (n <= 3) return 1;
  if (n <= 7) return 2;
  if (n <= 61) return 3;
  // A(4,4) = 2^(2^(2^65536)) - 3
  return 4;
}

/**
 * Get Ackermann function values for visualization.
 */
export function ackermannTable(maxM: number, maxN: number): number[][] {
  const table: number[][] = [];

  for (let m = 0; m <= maxM; m++) {
    const row: number[] = [];
    for (let n = 0; n <= maxN; n++) {
      row.push(ackermann(m, n));
    }
    table.push(row);
  }

  return table;
}

/**
 * Simulate a sequence of union operations and track statistics.
 */
export function simulateUnions(
  n: number,
  edges: Array<[number, number]>,
  useCompression: boolean = true,
  _useUnionByRank: boolean = true
): {
  state: UnionFindState;
  operations: Array<{
    edge: [number, number];
    merged: boolean;
    pathLengths: [number, number];
    numSets: number;
  }>;
  totalPathLength: number;
  maxPathLength: number;
} {
  const state = createUnionFind(n);
  const operations: Array<{
    edge: [number, number];
    merged: boolean;
    pathLengths: [number, number];
    numSets: number;
  }> = [];

  let totalPathLength = 0;
  let maxPathLength = 0;

  for (const [x, y] of edges) {
    const result = unionByRank(state, x, y, useCompression);

    const pathLengths: [number, number] = [result.pathX.length, result.pathY.length];
    totalPathLength += pathLengths[0] + pathLengths[1];
    maxPathLength = Math.max(maxPathLength, ...pathLengths);

    operations.push({
      edge: [x, y],
      merged: result.merged,
      pathLengths,
      numSets: countSets(state),
    });
  }

  return { state, operations, totalPathLength, maxPathLength };
}
