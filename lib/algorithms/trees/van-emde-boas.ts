/**
 * Van Emde Boas Tree Implementation
 *
 * vEB trees achieve O(log log U) operations on integers in range [0, U-1].
 * This is possible through recursive universe splitting:
 * - Split universe of size U into √U clusters of size √U
 * - Use a summary structure to track non-empty clusters
 * - Recurse with universe √U, giving depth log log U
 */

export interface VEBTree {
  universeSize: number;
  min: number | null;
  max: number | null;
  summary: VEBTree | null;
  clusters: Map<number, VEBTree>;
}

export interface VEBOperation {
  type: 'insert' | 'delete' | 'search' | 'successor' | 'predecessor';
  value: number;
  universeSize: number;
  recursionDepth: number;
  description: string;
}

/**
 * Create an empty vEB tree.
 */
export function createVEB(universeSize: number): VEBTree {
  // Universe size should be a power of 2 for simplicity
  const u = Math.pow(2, Math.ceil(Math.log2(universeSize)));

  return {
    universeSize: u,
    min: null,
    max: null,
    summary: null,
    clusters: new Map(),
  };
}

/**
 * Get the high bits (cluster index).
 * Must split by lowerSqrt(u) — the size of each cluster — so that low
 * values always fit in the cluster universe (u = 8, 32, ... are not
 * perfect squares, where ceil(√u) would overflow the clusters).
 */
function high(x: number, u: number): number {
  return Math.floor(x / lowerSqrt(u));
}

/**
 * Get the low bits (position within cluster).
 */
function low(x: number, u: number): number {
  return x % lowerSqrt(u);
}

/**
 * Reconstruct value from high and low.
 */
function index(h: number, l: number, u: number): number {
  return h * lowerSqrt(u) + l;
}

/**
 * Get sqrt of universe (upper or lower).
 */
function upperSqrt(u: number): number {
  return Math.pow(2, Math.ceil(Math.log2(u) / 2));
}

function lowerSqrt(u: number): number {
  return Math.pow(2, Math.floor(Math.log2(u) / 2));
}

/**
 * Check if a value is in the tree. O(log log U)
 */
export function vebContains(tree: VEBTree, x: number, operations: VEBOperation[] = [], depth = 0): boolean {
  operations.push({
    type: 'search',
    value: x,
    universeSize: tree.universeSize,
    recursionDepth: depth,
    description: `Search for ${x} in universe [0, ${tree.universeSize - 1}]`,
  });

  if (tree.min === null) return false;
  if (x === tree.min || x === tree.max) return true;

  if (tree.universeSize <= 2) return false;

  const h = high(x, tree.universeSize);
  const l = low(x, tree.universeSize);
  const cluster = tree.clusters.get(h);

  if (!cluster) return false;
  return vebContains(cluster, l, operations, depth + 1);
}

/**
 * Insert a value. O(log log U)
 */
export function vebInsert(tree: VEBTree, x: number, operations: VEBOperation[] = [], depth = 0): VEBTree {
  operations.push({
    type: 'insert',
    value: x,
    universeSize: tree.universeSize,
    recursionDepth: depth,
    description: `Insert ${x} into universe [0, ${tree.universeSize - 1}]`,
  });

  // Empty tree
  if (tree.min === null) {
    return { ...tree, min: x, max: x };
  }

  // x becomes new min, insert old min
  let valueToInsert = x;
  if (x < tree.min) {
    valueToInsert = tree.min;
    tree = { ...tree, min: x };
  }

  // Base case
  if (tree.universeSize <= 2) {
    if (valueToInsert > tree.min!) {
      return { ...tree, max: valueToInsert };
    }
    return tree;
  }

  const h = high(valueToInsert, tree.universeSize);
  const l = low(valueToInsert, tree.universeSize);

  // Get or create cluster
  let cluster = tree.clusters.get(h);
  const newClusters = new Map(tree.clusters);

  if (!cluster) {
    // New cluster, update summary
    cluster = createVEB(lowerSqrt(tree.universeSize));
    const newSummary = tree.summary
      ? vebInsert(tree.summary, h, operations, depth + 1)
      : vebInsert(createVEB(upperSqrt(tree.universeSize)), h, operations, depth + 1);

    const newCluster = vebInsert(cluster, l, operations, depth + 1);
    newClusters.set(h, newCluster);

    return {
      ...tree,
      summary: newSummary,
      clusters: newClusters,
      max: valueToInsert > (tree.max ?? -1) ? valueToInsert : tree.max,
    };
  }

  // Insert into existing cluster
  const newCluster = vebInsert(cluster, l, operations, depth + 1);
  newClusters.set(h, newCluster);

  return {
    ...tree,
    clusters: newClusters,
    max: valueToInsert > (tree.max ?? -1) ? valueToInsert : tree.max,
  };
}

/**
 * Find successor. O(log log U)
 */
export function vebSuccessor(tree: VEBTree, x: number, operations: VEBOperation[] = [], depth = 0): number | null {
  operations.push({
    type: 'successor',
    value: x,
    universeSize: tree.universeSize,
    recursionDepth: depth,
    description: `Find successor of ${x} in universe [0, ${tree.universeSize - 1}]`,
  });

  // Empty tree
  if (tree.min === null) return null;

  // x is less than min
  if (x < tree.min) return tree.min;

  // Base case
  if (tree.universeSize <= 2) {
    if (x === 0 && tree.max === 1) return 1;
    return null;
  }

  const h = high(x, tree.universeSize);
  const l = low(x, tree.universeSize);

  const cluster = tree.clusters.get(h);

  // Check if successor is in same cluster
  if (cluster && cluster.max !== null && l < cluster.max) {
    const succ = vebSuccessor(cluster, l, operations, depth + 1);
    if (succ !== null) {
      return index(h, succ, tree.universeSize);
    }
  }

  // Find next non-empty cluster
  if (tree.summary) {
    const nextCluster = vebSuccessor(tree.summary, h, operations, depth + 1);
    if (nextCluster !== null) {
      const c = tree.clusters.get(nextCluster);
      if (c && c.min !== null) {
        return index(nextCluster, c.min, tree.universeSize);
      }
    }
  }

  return null;
}

/**
 * Find predecessor. O(log log U)
 */
export function vebPredecessor(tree: VEBTree, x: number, operations: VEBOperation[] = [], depth = 0): number | null {
  operations.push({
    type: 'predecessor',
    value: x,
    universeSize: tree.universeSize,
    recursionDepth: depth,
    description: `Find predecessor of ${x} in universe [0, ${tree.universeSize - 1}]`,
  });

  if (tree.min === null) return null;
  if (x > tree.max!) return tree.max;

  if (tree.universeSize <= 2) {
    if (x === 1 && tree.min === 0) return 0;
    return null;
  }

  const h = high(x, tree.universeSize);
  const l = low(x, tree.universeSize);

  const cluster = tree.clusters.get(h);

  // Check same cluster
  if (cluster && cluster.min !== null && l > cluster.min) {
    const pred = vebPredecessor(cluster, l, operations, depth + 1);
    if (pred !== null) {
      return index(h, pred, tree.universeSize);
    }
  }

  // Check summary for previous cluster
  if (tree.summary) {
    const prevCluster = vebPredecessor(tree.summary, h, operations, depth + 1);
    if (prevCluster !== null) {
      const c = tree.clusters.get(prevCluster);
      if (c && c.max !== null) {
        return index(prevCluster, c.max, tree.universeSize);
      }
    }
  }

  // Check if tree.min is predecessor
  if (tree.min !== null && tree.min < x) {
    return tree.min;
  }

  return null;
}

/**
 * Get all elements in sorted order.
 */
export function vebToArray(tree: VEBTree): number[] {
  const result: number[] = [];
  if (tree.min === null) return result;

  let current: number | null = tree.min;
  while (current !== null) {
    result.push(current);
    current = vebSuccessor(tree, current);
  }

  return result;
}

/**
 * Demonstrate why vEB achieves O(log log U).
 */
export function vebComplexityDemo(universeSize: number): {
  u: number;
  logU: number;
  logLogU: number;
  levels: number[];
} {
  const u = Math.pow(2, Math.ceil(Math.log2(universeSize)));
  const logU = Math.log2(u);
  const logLogU = Math.ceil(Math.log2(logU));

  // Show recursion levels
  const levels: number[] = [];
  let current = u;
  while (current > 2) {
    levels.push(current);
    current = Math.ceil(Math.sqrt(current));
  }
  levels.push(current);

  return { u, logU, logLogU, levels };
}

/**
 * Compare vEB with other data structures.
 */
export function compareComplexities(universeSize: number): {
  structure: string;
  insert: string;
  search: string;
  successor: string;
}[] {
  const logU = Math.ceil(Math.log2(universeSize));
  const logLogU = Math.ceil(Math.log2(logU));

  return [
    { structure: 'Sorted Array', insert: 'O(n)', search: 'O(log n)', successor: 'O(log n)' },
    { structure: 'BST / AVL / RB', insert: 'O(log n)', search: 'O(log n)', successor: 'O(log n)' },
    { structure: 'Hash Table', insert: 'O(1)', search: 'O(1)', successor: 'O(n)' },
    { structure: 'Bit Vector', insert: 'O(1)', search: 'O(1)', successor: `O(U) = O(${universeSize})` },
    { structure: 'van Emde Boas', insert: `O(log log U) = O(${logLogU})`, search: `O(log log U) = O(${logLogU})`, successor: `O(log log U) = O(${logLogU})` },
  ];
}
