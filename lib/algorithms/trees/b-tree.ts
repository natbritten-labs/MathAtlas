/**
 * B-Tree Implementation
 *
 * B-trees are self-balancing trees optimized for systems that read/write large
 * blocks of data, like databases and file systems. By storing many keys per node,
 * they minimize disk accesses.
 */

export interface BTreeNode<T> {
  keys: T[];
  children: BTreeNode<T>[];
  isLeaf: boolean;
}

interface BTreeOperation {
  type: 'search' | 'insert' | 'split' | 'traverse';
  nodeKeys: unknown[];
  diskAccess: boolean;
  description: string;
}

export interface BTreeState<T> {
  root: BTreeNode<T> | null;
  order: number; // Maximum number of children per node
  diskAccesses: number;
  operations: BTreeOperation[];
}

/**
 * Create an empty B-tree.
 */
export function createBTree<T>(order: number): BTreeState<T> {
  if (order < 3) {
    throw new Error('B-tree order must be at least 3');
  }
  return {
    root: null,
    order,
    diskAccesses: 0,
    operations: [],
  };
}

/**
 * Create a new leaf node.
 */
function createNode<T>(isLeaf: boolean): BTreeNode<T> {
  return {
    keys: [],
    children: [],
    isLeaf,
  };
}

/**
 * Search for a key in the B-tree, tracking disk accesses.
 */
export function btreeSearch<T>(
  tree: BTreeState<T>,
  key: T,
  compare: (a: T, b: T) => number = (a, b) => (a as number) - (b as number)
): { found: boolean; state: BTreeState<T> } {
  const operations: BTreeOperation[] = [];
  let diskAccesses = 0;

  function searchNode(node: BTreeNode<T> | null): boolean {
    if (!node) return false;

    diskAccesses++;
    operations.push({
      type: 'search',
      nodeKeys: [...node.keys],
      diskAccess: true,
      description: `Load node [${node.keys.join(', ')}] from disk`,
    });

    // Find position in keys
    let i = 0;
    while (i < node.keys.length && compare(key, node.keys[i]) > 0) {
      i++;
    }

    // Check if found
    if (i < node.keys.length && compare(key, node.keys[i]) === 0) {
      operations.push({
        type: 'search',
        nodeKeys: [...node.keys],
        diskAccess: false,
        description: `Found key ${key} at position ${i}`,
      });
      return true;
    }

    // If leaf, key not found
    if (node.isLeaf) {
      operations.push({
        type: 'search',
        nodeKeys: [...node.keys],
        diskAccess: false,
        description: `Key ${key} not in leaf node`,
      });
      return false;
    }

    // Recurse to child
    operations.push({
      type: 'traverse',
      nodeKeys: [...node.keys],
      diskAccess: false,
      description: `Key ${key} not here, descending to child ${i}`,
    });
    return searchNode(node.children[i]);
  }

  const found = searchNode(tree.root);
  return {
    found,
    state: {
      ...tree,
      diskAccesses: tree.diskAccesses + diskAccesses,
      operations: [...tree.operations, ...operations],
    },
  };
}

/**
 * Insert a key into the B-tree.
 */
export function btreeInsert<T>(
  tree: BTreeState<T>,
  key: T,
  compare: (a: T, b: T) => number = (a, b) => (a as number) - (b as number)
): BTreeState<T> {
  const operations: BTreeOperation[] = [];
  let diskAccesses = 0;
  const maxKeys = tree.order - 1;

  // Helper to split a full child
  function splitChild(parent: BTreeNode<T>, index: number): void {
    const fullChild = parent.children[index];
    const midIndex = Math.floor(maxKeys / 2);
    const midKey = fullChild.keys[midIndex];

    // Create new node with right half
    const newNode = createNode<T>(fullChild.isLeaf);
    newNode.keys = fullChild.keys.slice(midIndex + 1);

    if (!fullChild.isLeaf) {
      newNode.children = fullChild.children.slice(midIndex + 1);
    }

    // Truncate original node
    fullChild.keys = fullChild.keys.slice(0, midIndex);
    if (!fullChild.isLeaf) {
      fullChild.children = fullChild.children.slice(0, midIndex + 1);
    }

    // Insert mid key into parent
    parent.keys.splice(index, 0, midKey);
    parent.children.splice(index + 1, 0, newNode);

    diskAccesses += 3; // Write parent, old child, new child
    operations.push({
      type: 'split',
      nodeKeys: [midKey],
      diskAccess: true,
      description: `Split node, promoted ${midKey} to parent`,
    });
  }

  // Insert into non-full node
  function insertNonFull(node: BTreeNode<T>): void {
    let i = node.keys.length - 1;

    if (node.isLeaf) {
      // Find position and insert
      while (i >= 0 && compare(key, node.keys[i]) < 0) {
        i--;
      }
      node.keys.splice(i + 1, 0, key);
      diskAccesses++;
      operations.push({
        type: 'insert',
        nodeKeys: [...node.keys],
        diskAccess: true,
        description: `Inserted ${key} into leaf`,
      });
    } else {
      // Find child to descend to
      while (i >= 0 && compare(key, node.keys[i]) < 0) {
        i--;
      }
      i++;

      diskAccesses++;
      operations.push({
        type: 'traverse',
        nodeKeys: [...node.keys],
        diskAccess: true,
        description: `Loading child ${i}`,
      });

      // Split child if full
      if (node.children[i].keys.length === maxKeys) {
        splitChild(node, i);
        if (compare(key, node.keys[i]) > 0) {
          i++;
        }
      }

      insertNonFull(node.children[i]);
    }
  }

  // Start insertion
  let newRoot = tree.root;

  if (!newRoot) {
    // Empty tree
    newRoot = createNode<T>(true);
    newRoot.keys.push(key);
    diskAccesses++;
    operations.push({
      type: 'insert',
      nodeKeys: [key],
      diskAccess: true,
      description: `Created root with ${key}`,
    });
  } else if (newRoot.keys.length === maxKeys) {
    // Root is full, need to split
    const oldRoot = newRoot;
    newRoot = createNode<T>(false);
    newRoot.children.push(oldRoot);
    splitChild(newRoot, 0);
    insertNonFull(newRoot);
  } else {
    insertNonFull(newRoot);
  }

  return {
    root: newRoot,
    order: tree.order,
    diskAccesses: tree.diskAccesses + diskAccesses,
    operations: [...tree.operations, ...operations],
  };
}

/**
 * Get the height of a B-tree.
 */
export function btreeHeight<T>(tree: BTreeState<T>): number {
  if (!tree.root) return 0;

  let height = 1;
  let node = tree.root;
  while (!node.isLeaf && node.children.length > 0) {
    height++;
    node = node.children[0];
  }
  return height;
}

/**
 * Count total keys in the tree.
 */
export function btreeSize<T>(tree: BTreeState<T>): number {
  function countKeys(node: BTreeNode<T> | null): number {
    if (!node) return 0;
    let count = node.keys.length;
    for (const child of node.children) {
      count += countKeys(child);
    }
    return count;
  }
  return countKeys(tree.root);
}

/**
 * Get all keys in sorted order (in-order traversal).
 */
export function btreeInOrder<T>(tree: BTreeState<T>): T[] {
  const result: T[] = [];

  function traverse(node: BTreeNode<T> | null): void {
    if (!node) return;

    for (let i = 0; i < node.keys.length; i++) {
      if (!node.isLeaf) {
        traverse(node.children[i]);
      }
      result.push(node.keys[i]);
    }
    if (!node.isLeaf && node.children.length > node.keys.length) {
      traverse(node.children[node.keys.length]);
    }
  }

  traverse(tree.root);
  return result;
}

/**
 * Demonstrate why B-trees minimize disk accesses.
 */
export function compareDiskAccess(n: number, order: number): {
  bstHeight: number;
  bstAccesses: number;
  btreeHeight: number;
  btreeAccesses: number;
  savings: number;
} {
  // BST: log_2(n) accesses
  const bstHeight = Math.ceil(Math.log2(n + 1));
  const bstAccesses = bstHeight;

  // B-tree: log_order(n) accesses
  const btreeHeight = Math.ceil(Math.log(n + 1) / Math.log(order));
  const btreeAccesses = btreeHeight;

  return {
    bstHeight,
    bstAccesses,
    btreeHeight,
    btreeAccesses,
    savings: Math.round(((bstAccesses - btreeAccesses) / bstAccesses) * 100),
  };
}
