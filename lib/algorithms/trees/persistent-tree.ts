/**
 * Persistent Tree Implementation
 *
 * Persistent (immutable) data structures preserve all previous versions.
 * Using path copying, we can update a tree while keeping old versions intact,
 * with only O(log n) space overhead per update.
 */

export interface PersistentNode<T> {
  value: T;
  left: PersistentNode<T> | null;
  right: PersistentNode<T> | null;
}

interface PersistentTreeVersion<T> {
  id: number;
  root: PersistentNode<T> | null;
  description: string;
  timestamp: number;
  nodesCreated: number;
}

export interface PersistentTreeState<T> {
  versions: PersistentTreeVersion<T>[];
  currentVersion: number;
  totalNodes: number;
}

/**
 * Create an empty persistent tree.
 */
export function createPersistentTree<T>(): PersistentTreeState<T> {
  return {
    versions: [{
      id: 0,
      root: null,
      description: 'Empty tree',
      timestamp: Date.now(),
      nodesCreated: 0,
    }],
    currentVersion: 0,
    totalNodes: 0,
  };
}

/**
 * Insert a value, creating a new version.
 */
export function persistentInsert<T>(
  tree: PersistentTreeState<T>,
  value: T,
  compare: (a: T, b: T) => number = (a, b) => (a as number) - (b as number)
): PersistentTreeState<T> {
  let nodesCreated = 0;

  function insertNode(node: PersistentNode<T> | null): PersistentNode<T> {
    if (!node) {
      nodesCreated++;
      return { value, left: null, right: null };
    }

    const cmp = compare(value, node.value);

    // Path copying: create new nodes along the path
    nodesCreated++;
    if (cmp < 0) {
      return {
        value: node.value,
        left: insertNode(node.left),
        right: node.right, // Share unchanged subtree
      };
    } else if (cmp > 0) {
      return {
        value: node.value,
        left: node.left, // Share unchanged subtree
        right: insertNode(node.right),
      };
    } else {
      // Duplicate, return copy
      return { ...node };
    }
  }

  const currentRoot = tree.versions[tree.currentVersion].root;
  const newRoot = insertNode(currentRoot);

  const newVersion: PersistentTreeVersion<T> = {
    id: tree.versions.length,
    root: newRoot,
    description: `Insert ${value}`,
    timestamp: Date.now(),
    nodesCreated,
  };

  return {
    versions: [...tree.versions, newVersion],
    currentVersion: tree.versions.length,
    totalNodes: tree.totalNodes + nodesCreated,
  };
}

/**
 * Delete a value, creating a new version.
 */
export function persistentDelete<T>(
  tree: PersistentTreeState<T>,
  value: T,
  compare: (a: T, b: T) => number = (a, b) => (a as number) - (b as number)
): PersistentTreeState<T> {
  let nodesCreated = 0;

  function findMin(node: PersistentNode<T>): T {
    while (node.left) {
      node = node.left;
    }
    return node.value;
  }

  function deleteNode(node: PersistentNode<T> | null, target: T): PersistentNode<T> | null {
    if (!node) return null;

    const cmp = compare(target, node.value);

    if (cmp < 0) {
      nodesCreated++;
      return {
        value: node.value,
        left: deleteNode(node.left, target),
        right: node.right,
      };
    } else if (cmp > 0) {
      nodesCreated++;
      return {
        value: node.value,
        left: node.left,
        right: deleteNode(node.right, target),
      };
    } else {
      // Found the node to delete
      if (!node.left) return node.right;
      if (!node.right) return node.left;

      // Two children: replace with inorder successor,
      // then remove the successor from the right subtree
      const successor = findMin(node.right);
      nodesCreated++;
      return {
        value: successor,
        left: node.left,
        right: deleteNode(node.right, successor),
      };
    }
  }

  const currentRoot = tree.versions[tree.currentVersion].root;
  const newRoot = deleteNode(currentRoot, value);

  const newVersion: PersistentTreeVersion<T> = {
    id: tree.versions.length,
    root: newRoot,
    description: `Delete ${value}`,
    timestamp: Date.now(),
    nodesCreated,
  };

  return {
    versions: [...tree.versions, newVersion],
    currentVersion: tree.versions.length,
    totalNodes: tree.totalNodes + nodesCreated,
  };
}

/**
 * Switch to a different version.
 */
export function switchVersion<T>(
  tree: PersistentTreeState<T>,
  versionId: number
): PersistentTreeState<T> {
  if (versionId < 0 || versionId >= tree.versions.length) {
    throw new Error(`Invalid version: ${versionId}`);
  }
  return { ...tree, currentVersion: versionId };
}

/**
 * Get all values in a version (in-order).
 */
export function persistentInOrder<T>(
  tree: PersistentTreeState<T>,
  versionId?: number
): T[] {
  const version = tree.versions[versionId ?? tree.currentVersion];
  const result: T[] = [];

  function traverse(node: PersistentNode<T> | null): void {
    if (!node) return;
    traverse(node.left);
    result.push(node.value);
    traverse(node.right);
  }

  traverse(version.root);
  return result;
}

/**
 * Count nodes that are shared between versions.
 */
export function countSharedNodes<T>(
  tree: PersistentTreeState<T>,
  version1: number,
  version2: number
): { shared: number; unique1: number; unique2: number } {
  const nodes1 = new Set<PersistentNode<T>>();
  const nodes2 = new Set<PersistentNode<T>>();

  function collectNodes(node: PersistentNode<T> | null, set: Set<PersistentNode<T>>): void {
    if (!node) return;
    set.add(node);
    collectNodes(node.left, set);
    collectNodes(node.right, set);
  }

  collectNodes(tree.versions[version1].root, nodes1);
  collectNodes(tree.versions[version2].root, nodes2);

  let shared = 0;
  for (const node of nodes1) {
    if (nodes2.has(node)) shared++;
  }

  return {
    shared,
    unique1: nodes1.size - shared,
    unique2: nodes2.size - shared,
  };
}

/**
 * Calculate space efficiency compared to full copies.
 */
export function spaceEfficiency<T>(tree: PersistentTreeState<T>): {
  actualNodes: number;
  fullCopyNodes: number;
  savings: number;
} {
  // If we made full copies, we'd have sum of all tree sizes
  let fullCopyNodes = 0;
  for (const version of tree.versions) {
    fullCopyNodes += countVersionNodes(version);
  }

  function countVersionNodes(version: PersistentTreeVersion<T>): number {
    let count = 0;
    function traverse(node: PersistentNode<T> | null): void {
      if (!node) return;
      count++;
      traverse(node.left);
      traverse(node.right);
    }
    traverse(version.root);
    return count;
  }

  return {
    actualNodes: tree.totalNodes,
    fullCopyNodes,
    savings: fullCopyNodes > 0
      ? Math.round(((fullCopyNodes - tree.totalNodes) / fullCopyNodes) * 100)
      : 0,
  };
}
