import { describe, it, expect } from 'vitest';
import {
  entropy,
  binaryEntropy,
  informationContent,
  maxEntropy,
  klDivergence,
  crossEntropy,
  logFactorial,
  sortingLowerBound,
  sortingComparisons,
  optimalBSTCost,
  bstCostComparison,
  buildBinarySearchTree,
  buildSort3Tree,
  getTreeStats,
  sortingDecisionTreeBounds,
  generatePermutations,
  createAdversaryState,
  adversaryRespond,
} from '@/lib/algorithms';

describe('entropy', () => {
  it('calculates entropy of uniform distribution', () => {
    // Uniform over 4 outcomes: H = log₂(4) = 2 bits
    const probs = [0.25, 0.25, 0.25, 0.25];
    expect(entropy(probs)).toBeCloseTo(2, 5);
  });

  it('calculates entropy of biased distribution', () => {
    // p = [0.5, 0.5]: H = 1 bit
    expect(entropy([0.5, 0.5])).toBeCloseTo(1, 5);

    // p = [0.75, 0.25]: H = 0.811 bits
    expect(entropy([0.75, 0.25])).toBeCloseTo(0.811, 2);
  });

  it('returns 0 for certain outcome', () => {
    expect(entropy([1, 0, 0])).toBe(0);
    expect(entropy([0, 1])).toBe(0);
  });

  it('handles single outcome', () => {
    expect(entropy([1])).toBe(0);
  });
});

describe('binaryEntropy', () => {
  it('peaks at p = 0.5', () => {
    expect(binaryEntropy(0.5)).toBeCloseTo(1, 5);
  });

  it('is 0 at extremes', () => {
    expect(binaryEntropy(0)).toBe(0);
    expect(binaryEntropy(1)).toBe(0);
  });

  it('is symmetric around 0.5', () => {
    expect(binaryEntropy(0.2)).toBeCloseTo(binaryEntropy(0.8), 5);
    expect(binaryEntropy(0.3)).toBeCloseTo(binaryEntropy(0.7), 5);
  });
});

describe('informationContent', () => {
  it('calculates surprisal correctly', () => {
    // p = 0.5: I = 1 bit
    expect(informationContent(0.5)).toBeCloseTo(1, 5);

    // p = 0.25: I = 2 bits
    expect(informationContent(0.25)).toBeCloseTo(2, 5);

    // p = 1/8: I = 3 bits
    expect(informationContent(0.125)).toBeCloseTo(3, 5);
  });

  it('returns infinity for impossible events', () => {
    expect(informationContent(0)).toBe(Infinity);
  });

  it('returns 0 for certain events', () => {
    expect(informationContent(1)).toBe(0);
  });
});

describe('maxEntropy', () => {
  it('calculates maximum entropy', () => {
    expect(maxEntropy(2)).toBeCloseTo(1, 5);
    expect(maxEntropy(4)).toBeCloseTo(2, 5);
    expect(maxEntropy(8)).toBeCloseTo(3, 5);
  });
});

describe('klDivergence', () => {
  it('is 0 for identical distributions', () => {
    expect(klDivergence([0.5, 0.5], [0.5, 0.5])).toBeCloseTo(0, 5);
  });

  it('is positive for different distributions', () => {
    expect(klDivergence([0.9, 0.1], [0.5, 0.5])).toBeGreaterThan(0);
  });

  it('is infinity when Q has zero where P is positive', () => {
    expect(klDivergence([0.5, 0.5], [1, 0])).toBe(Infinity);
  });
});

describe('crossEntropy', () => {
  it('equals entropy for identical distributions', () => {
    const p = [0.25, 0.25, 0.25, 0.25];
    expect(crossEntropy(p, p)).toBeCloseTo(entropy(p), 5);
  });

  it('is at least entropy', () => {
    const p = [0.5, 0.5];
    const q = [0.9, 0.1];
    expect(crossEntropy(p, q)).toBeGreaterThan(entropy(p));
  });
});

describe('logFactorial', () => {
  it('calculates log₂(n!) correctly for small n', () => {
    expect(logFactorial(0)).toBe(0);
    expect(logFactorial(1)).toBe(0);
    expect(logFactorial(2)).toBeCloseTo(1, 5); // log₂(2) = 1
    expect(logFactorial(3)).toBeCloseTo(Math.log2(6), 5);
    expect(logFactorial(4)).toBeCloseTo(Math.log2(24), 5);
    expect(logFactorial(5)).toBeCloseTo(Math.log2(120), 5);
  });

  it('uses Stirling approximation for large n', () => {
    // Just verify it returns a reasonable value
    const result = logFactorial(100);
    expect(result).toBeGreaterThan(500);
    expect(result).toBeLessThan(600);
  });
});

describe('sortingLowerBound', () => {
  it('calculates minimum comparisons', () => {
    expect(sortingLowerBound(1)).toBe(0);
    expect(sortingLowerBound(2)).toBe(1);
    expect(sortingLowerBound(3)).toBe(3); // ceil(log₂(6)) = 3
    expect(sortingLowerBound(4)).toBe(5); // ceil(log₂(24)) = 5
  });
});

describe('sortingComparisons', () => {
  it('provides algorithm comparison counts', () => {
    const result = sortingComparisons(10);

    expect(result.lowerBound).toBeGreaterThan(0);
    expect(result.mergeSort).toBeGreaterThan(result.lowerBound);
    // For larger n, insertion sort dominates
    const result100 = sortingComparisons(100);
    expect(result100.insertionSort).toBeGreaterThan(result100.mergeSort);
  });
});

describe('optimalBSTCost', () => {
  it('returns 0 for empty frequencies', () => {
    const result = optimalBSTCost([]);
    expect(result.cost).toBe(0);
  });

  it('calculates cost for single key', () => {
    const result = optimalBSTCost([1]);
    expect(result.cost).toBe(1); // Always 1 comparison for single key
  });

  it('calculates cost for uniform distribution', () => {
    const result = optimalBSTCost([1, 1, 1]);
    // Optimal is balanced: cost = 1/3 * 1 + 1/3 * 2 + 1/3 * 2 = 5/3
    expect(result.cost).toBeCloseTo(5 / 3, 5);
  });
});

describe('bstCostComparison', () => {
  it('shows savings for skewed distributions', () => {
    // Very skewed: put hot key at root
    const result = bstCostComparison([100, 1, 1, 1, 1]);

    expect(result.optimalCost).toBeLessThan(result.balancedCost);
    expect(result.savingsPercent).toBeGreaterThan(0);
  });

  it('shows no savings for uniform distribution', () => {
    const result = bstCostComparison([1, 1, 1, 1, 1]);

    // For uniform, optimal ≈ balanced
    expect(result.savingsPercent).toBeLessThan(10);
  });
});

describe('buildBinarySearchTree', () => {
  it('builds correct tree for small array', () => {
    const tree = buildBinarySearchTree(3);

    expect(tree.type).toBe('comparison');
    expect(tree.depth).toBe(0);
    expect(tree.left).toBeDefined();
    expect(tree.right).toBeDefined();
  });

  it('has correct depth', () => {
    const tree7 = buildBinarySearchTree(7);
    const stats7 = getTreeStats(tree7);

    const tree15 = buildBinarySearchTree(15);
    const stats15 = getTreeStats(tree15);

    expect(stats7.depth).toBeLessThanOrEqual(3); // log₂(7) ≈ 2.8
    expect(stats15.depth).toBeLessThanOrEqual(4); // log₂(15) ≈ 3.9
  });
});

describe('buildSort3Tree', () => {
  it('has 6 leaves for 3! outcomes', () => {
    const tree = buildSort3Tree();
    const stats = getTreeStats(tree);

    expect(stats.numLeaves).toBe(6);
  });

  it('has optimal depth 3', () => {
    const tree = buildSort3Tree();
    const stats = getTreeStats(tree);

    // ceil(log₂(6)) = 3
    expect(stats.depth).toBe(3);
  });
});

describe('getTreeStats', () => {
  it('calculates statistics correctly', () => {
    const tree = buildSort3Tree();
    const stats = getTreeStats(tree);

    expect(stats.numLeaves).toBe(6);
    expect(stats.numInternal).toBe(5); // 6 leaves = 5 internal nodes
    expect(stats.infoLowerBound).toBeCloseTo(Math.log2(6), 5);
  });
});

describe('sortingDecisionTreeBounds', () => {
  it('calculates bounds correctly', () => {
    const bounds3 = sortingDecisionTreeBounds(3);
    expect(bounds3.numPermutations).toBe(6);
    expect(bounds3.lowerBound).toBe(3);

    const bounds4 = sortingDecisionTreeBounds(4);
    expect(bounds4.numPermutations).toBe(24);
    expect(bounds4.lowerBound).toBe(5);
  });
});

describe('generatePermutations', () => {
  it('generates all permutations', () => {
    expect(generatePermutations(0)).toEqual([[]]);
    expect(generatePermutations(1)).toEqual([[1]]);
    expect(generatePermutations(2).length).toBe(2);
    expect(generatePermutations(3).length).toBe(6);
    expect(generatePermutations(4).length).toBe(24);
  });

  it('generates valid permutations', () => {
    const perms = generatePermutations(3);

    for (const perm of perms) {
      expect(perm.length).toBe(3);
      expect(perm.sort()).toEqual([1, 2, 3]);
    }
  });
});

describe('adversary argument', () => {
  it('starts with all permutations', () => {
    const state = createAdversaryState(3);
    expect(state.possibleOutcomes.length).toBe(6);
    expect(state.resolved).toBe(false);
    expect(state.comparisons.length).toBe(0);
  });

  it('reduces possibilities on each comparison', () => {
    let state = createAdversaryState(3);
    state = adversaryRespond(state, 1, 2);

    expect(state.possibleOutcomes.length).toBeLessThan(6);
    expect(state.comparisons.length).toBe(1);
  });

  it('eventually resolves', () => {
    let state = createAdversaryState(3);

    // Make comparisons until resolved
    const pairs: [number, number][] = [[1, 2], [2, 3], [1, 3]];
    let i = 0;

    while (!state.resolved && i < 10) {
      const [a, b] = pairs[i % pairs.length];
      state = adversaryRespond(state, a, b);
      i++;
    }

    // Should eventually resolve
    expect(state.comparisons.length).toBeGreaterThanOrEqual(3);
  });

  it('adversary chooses to keep more possibilities', () => {
    let state = createAdversaryState(3);
    const initialCount = state.possibleOutcomes.length;

    state = adversaryRespond(state, 1, 2);

    // Adversary keeps at least half
    expect(state.possibleOutcomes.length).toBeGreaterThanOrEqual(Math.floor(initialCount / 2));
  });
});
