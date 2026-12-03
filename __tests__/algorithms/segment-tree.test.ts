import { describe, it, expect } from 'vitest';
import {
  buildSegmentTree,
  query,
  update,
  queryWithSteps,
  updateWithSteps,
  buildWithSteps,
  getTreeNodes,
  getTreeDepth,
} from '@/lib/algorithms/algebraic/segment-tree';
import { SumMonoid, MaxMonoid, MinMonoid, GcdMonoid } from '@/lib/algorithms/algebraic/monoid';

describe('buildSegmentTree', () => {
  it('builds a tree with correct root value for SumMonoid', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4, 5]);
    expect(query(tree, 0, 4)).toBe(15); // 1+2+3+4+5
  });

  it('builds a tree with correct root value for MaxMonoid', () => {
    const tree = buildSegmentTree(MaxMonoid, [3, 1, 4, 1, 5, 9, 2, 6]);
    expect(query(tree, 0, 7)).toBe(9);
  });

  it('handles empty array', () => {
    const tree = buildSegmentTree(SumMonoid, []);
    expect(tree.size).toBe(0);
    expect(query(tree, 0, 0)).toBe(0);
  });

  it('handles single element', () => {
    const tree = buildSegmentTree(SumMonoid, [42]);
    expect(query(tree, 0, 0)).toBe(42);
  });
});

describe('query', () => {
  const values = [1, 3, 5, 7, 9, 11];
  const tree = buildSegmentTree(SumMonoid, values);

  it('queries full range', () => {
    expect(query(tree, 0, 5)).toBe(36);
  });

  it('queries single element', () => {
    expect(query(tree, 2, 2)).toBe(5);
    expect(query(tree, 0, 0)).toBe(1);
    expect(query(tree, 5, 5)).toBe(11);
  });

  it('queries partial ranges', () => {
    expect(query(tree, 0, 2)).toBe(9); // 1+3+5
    expect(query(tree, 1, 4)).toBe(24); // 3+5+7+9
    expect(query(tree, 3, 5)).toBe(27); // 7+9+11
  });

  it('returns identity for empty/invalid range', () => {
    expect(query(tree, 3, 2)).toBe(0); // left > right
  });
});

describe('query with MaxMonoid', () => {
  const values = [3, 1, 4, 1, 5, 9, 2, 6];
  const tree = buildSegmentTree(MaxMonoid, values);

  it('finds maximum in range', () => {
    expect(query(tree, 0, 7)).toBe(9);
    expect(query(tree, 0, 3)).toBe(4);
    expect(query(tree, 4, 7)).toBe(9);
    expect(query(tree, 2, 2)).toBe(4);
  });
});

describe('query with GcdMonoid', () => {
  const values = [48, 18, 30, 12];
  const tree = buildSegmentTree(GcdMonoid, values);

  it('finds gcd in range', () => {
    expect(query(tree, 0, 3)).toBe(6); // gcd(48, 18, 30, 12)
    expect(query(tree, 0, 1)).toBe(6); // gcd(48, 18)
    expect(query(tree, 1, 2)).toBe(6); // gcd(18, 30)
  });
});

describe('update', () => {
  it('updates single element and returns new tree', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4, 5]);
    expect(query(tree, 0, 4)).toBe(15);

    const newTree = update(tree, 2, 10); // Change 3 to 10
    expect(query(newTree, 0, 4)).toBe(22); // 1+2+10+4+5

    // Original tree unchanged (immutable)
    expect(query(tree, 0, 4)).toBe(15);
  });

  it('updates correctly at boundaries', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4, 5]);

    const newTree1 = update(tree, 0, 100);
    expect(query(newTree1, 0, 0)).toBe(100);
    expect(query(newTree1, 0, 4)).toBe(114);

    const newTree2 = update(tree, 4, 100);
    expect(query(newTree2, 4, 4)).toBe(100);
    expect(query(newTree2, 0, 4)).toBe(110);
  });

  it('handles out of bounds gracefully', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3]);
    const newTree = update(tree, 10, 100);
    expect(query(newTree, 0, 2)).toBe(6); // Unchanged
  });
});

describe('queryWithSteps', () => {
  it('returns result and steps', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4]);
    const { result, steps } = queryWithSteps(tree, 0, 3);

    expect(result).toBe(10);
    expect(steps.length).toBeGreaterThan(0);

    // Should have some 'include' actions
    const includeSteps = steps.filter(s => s.action === 'include');
    expect(includeSteps.length).toBeGreaterThan(0);
  });

  it('tracks visited nodes', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4, 5, 6, 7, 8]);
    const { steps } = queryWithSteps(tree, 2, 5);

    // Should visit the root
    const visitSteps = steps.filter(s => s.action === 'visit');
    expect(visitSteps.length).toBeGreaterThan(0);
  });
});

describe('updateWithSteps', () => {
  it('returns new tree and steps', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4]);
    const { tree: newTree, steps } = updateWithSteps(tree, 2, 10);

    expect(query(newTree, 0, 3)).toBe(17); // 1+2+10+4
    expect(steps.length).toBeGreaterThan(0);

    // Should have update and propagate actions
    const updateSteps = steps.filter(s => s.action === 'update');
    const propagateSteps = steps.filter(s => s.action === 'propagate');
    expect(updateSteps.length).toBe(1);
    expect(propagateSteps.length).toBeGreaterThan(0);
  });
});

describe('buildWithSteps', () => {
  it('returns tree and build steps', () => {
    const { tree, steps } = buildWithSteps(SumMonoid, [1, 2, 3, 4]);

    expect(query(tree, 0, 3)).toBe(10);
    expect(steps.length).toBeGreaterThan(0);

    // Should have leaf and combine actions
    const leafSteps = steps.filter(s => s.action === 'leaf');
    const combineSteps = steps.filter(s => s.action === 'combine');
    expect(leafSteps.length).toBe(4); // One for each element
    expect(combineSteps.length).toBeGreaterThan(0);
  });
});

describe('getTreeNodes', () => {
  it('returns all nodes in tree', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4]);
    const nodes = getTreeNodes(tree);

    // Should have 7 nodes: 4 leaves + 3 internal
    expect(nodes.length).toBe(7);

    // Root should cover full range
    const root = nodes.find(n => n.nodeIndex === 0);
    expect(root).toBeDefined();
    expect(root!.left).toBe(0);
    expect(root!.right).toBe(3);
    expect(root!.value).toBe(10);
  });

  it('correctly identifies leaves', () => {
    const tree = buildSegmentTree(SumMonoid, [1, 2, 3, 4]);
    const nodes = getTreeNodes(tree);

    const leaves = nodes.filter(n => n.isLeaf);
    expect(leaves.length).toBe(4);
    expect(leaves.every(l => l.left === l.right)).toBe(true);
  });
});

describe('getTreeDepth', () => {
  it('returns correct depth', () => {
    expect(getTreeDepth(1)).toBe(1);
    expect(getTreeDepth(2)).toBe(2);
    expect(getTreeDepth(4)).toBe(3);
    expect(getTreeDepth(8)).toBe(4);
    expect(getTreeDepth(5)).toBe(4); // ceil(log2(5)) + 1 = 4
  });

  it('handles empty', () => {
    expect(getTreeDepth(0)).toBe(0);
  });
});

describe('segment tree with different monoids', () => {
  it('works with MinMonoid', () => {
    const tree = buildSegmentTree(MinMonoid, [5, 3, 8, 1, 9, 2]);
    expect(query(tree, 0, 5)).toBe(1);
    expect(query(tree, 0, 2)).toBe(3);
    expect(query(tree, 3, 5)).toBe(1);
  });

  it('same structure, different results', () => {
    const values = [5, 3, 8, 1, 9, 2];
    const sumTree = buildSegmentTree(SumMonoid, values);
    const maxTree = buildSegmentTree(MaxMonoid, values);
    const minTree = buildSegmentTree(MinMonoid, values);

    expect(query(sumTree, 0, 5)).toBe(28);
    expect(query(maxTree, 0, 5)).toBe(9);
    expect(query(minTree, 0, 5)).toBe(1);
  });
});
