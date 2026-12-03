/**
 * Splay Tree Amortized Analysis
 *
 * Splay trees are self-adjusting BSTs that move accessed nodes to the root.
 * Individual operations can be O(n), but amortized cost is O(log n).
 *
 * Potential function: Φ = Σ rank(x) where rank(x) = ⌊log₂(size(x))⌋
 * The rank of a node depends on the size of its subtree.
 */

export interface SplayNode {
  key: number;
  left: SplayNode | null;
  right: SplayNode | null;
  size: number;
}

interface SplayOperation {
  type: 'zig' | 'zig-zig' | 'zig-zag' | 'access';
  node: number;
  rotations: number;
  potentialBefore: number;
  potentialAfter: number;
  amortizedCost: number;
}

/**
 * Calculate the rank of a node (log of subtree size).
 */
function rank(node: SplayNode | null): number {
  if (!node) return 0;
  return Math.floor(Math.log2(node.size));
}

/**
 * Calculate the size of a subtree.
 */
function subtreeSize(node: SplayNode | null): number {
  if (!node) return 0;
  return node.size;
}

/**
 * Update size of a node based on children.
 */
function updateSize(node: SplayNode): void {
  node.size = 1 + subtreeSize(node.left) + subtreeSize(node.right);
}

/**
 * Calculate total potential of a tree.
 */
export function treePotential(root: SplayNode | null): number {
  if (!root) return 0;

  let total = rank(root);
  total += treePotential(root.left);
  total += treePotential(root.right);
  return total;
}

/**
 * Right rotation (zig).
 */
function rotateRight(node: SplayNode): SplayNode {
  const left = node.left!;
  node.left = left.right;
  left.right = node;
  updateSize(node);
  updateSize(left);
  return left;
}

/**
 * Left rotation (zig).
 */
function rotateLeft(node: SplayNode): SplayNode {
  const right = node.right!;
  node.right = right.left;
  right.left = node;
  updateSize(node);
  updateSize(right);
  return right;
}

/**
 * Create a new splay node.
 */
function createNode(key: number): SplayNode {
  return { key, left: null, right: null, size: 1 };
}

/**
 * Insert into a regular BST (without splaying).
 */
function bstInsert(root: SplayNode | null, key: number): SplayNode {
  if (!root) return createNode(key);

  if (key < root.key) {
    root.left = bstInsert(root.left, key);
  } else if (key > root.key) {
    root.right = bstInsert(root.right, key);
  }

  updateSize(root);
  return root;
}

/**
 * Splay operation: move a node to the root.
 */
export function splay(root: SplayNode | null, key: number): {
  root: SplayNode | null;
  steps: Array<{ type: string; description: string }>;
} {
  if (!root) return { root: null, steps: [] };

  const steps: Array<{ type: string; description: string }> = [];

  // Simple top-down splay implementation
  function splayHelper(node: SplayNode | null): SplayNode | null {
    if (!node || node.key === key) return node;

    if (key < node.key) {
      if (!node.left) return node;

      if (key < node.left.key) {
        // Zig-zig (left-left)
        node.left.left = splayHelper(node.left.left);
        node = rotateRight(node);
        steps.push({ type: 'zig-zig', description: `Zig-zig at ${node.key}` });
      } else if (key > node.left.key) {
        // Zig-zag (left-right)
        node.left.right = splayHelper(node.left.right);
        if (node.left.right) {
          node.left = rotateLeft(node.left);
          steps.push({ type: 'zig-zag', description: `Zig-zag at ${node.key}` });
        }
      }

      if (!node.left) return node;
      node = rotateRight(node);
      steps.push({ type: 'zig', description: `Zig at ${node.key}` });
      return node;
    } else {
      if (!node.right) return node;

      if (key > node.right.key) {
        // Zig-zig (right-right)
        node.right.right = splayHelper(node.right.right);
        node = rotateLeft(node);
        steps.push({ type: 'zig-zig', description: `Zig-zig at ${node.key}` });
      } else if (key < node.right.key) {
        // Zig-zag (right-left)
        node.right.left = splayHelper(node.right.left);
        if (node.right.left) {
          node.right = rotateRight(node.right);
          steps.push({ type: 'zig-zag', description: `Zig-zag at ${node.key}` });
        }
      }

      if (!node.right) return node;
      node = rotateLeft(node);
      steps.push({ type: 'zig', description: `Zig at ${node.key}` });
      return node;
    }
  }

  return { root: splayHelper(root), steps };
}

/**
 * Build a splay tree from sorted values (for visualization).
 */
export function buildSplayTree(values: number[]): SplayNode | null {
  let root: SplayNode | null = null;
  for (const v of values) {
    root = bstInsert(root, v);
  }
  return root;
}

/**
 * Get tree depth.
 */
export function treeDepth(node: SplayNode | null): number {
  if (!node) return 0;
  return 1 + Math.max(treeDepth(node.left), treeDepth(node.right));
}

/**
 * Demonstrate amortized cost with a sequence of accesses.
 */
export function demonstrateSplayAmortized(
  values: number[],
  accessSequence: number[]
): {
  initialPotential: number;
  operations: SplayOperation[];
  finalPotential: number;
  totalActual: number;
  totalAmortized: number;
} {
  let root = buildSplayTree(values);
  let potential = treePotential(root);
  const initialPotential = potential;

  const operations: SplayOperation[] = [];
  let totalActual = 0;
  let totalAmortized = 0;

  for (const key of accessSequence) {
    const potentialBefore = potential;
    const result = splay(root, key);
    root = result.root;
    const potentialAfter = treePotential(root);

    const rotations = result.steps.length;
    const actualCost = 1 + rotations; // Access + rotations
    const amortizedCost = actualCost + (potentialAfter - potentialBefore);

    operations.push({
      type: result.steps.length > 0 ? result.steps[0].type as 'zig' | 'zig-zig' | 'zig-zag' : 'access',
      node: key,
      rotations,
      potentialBefore,
      potentialAfter,
      amortizedCost,
    });

    potential = potentialAfter;
    totalActual += actualCost;
    totalAmortized += amortizedCost;
  }

  return {
    initialPotential,
    operations,
    finalPotential: potential,
    totalActual,
    totalAmortized,
  };
}
