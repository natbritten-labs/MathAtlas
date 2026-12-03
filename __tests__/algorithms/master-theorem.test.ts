import { describe, it, expect } from 'vitest';
import {
  solveMasterTheorem,
  buildRecursionTree,
  workByLevel,
  totalWork,
  recursionTreeDepth,
  numLeaves,
  masterTheoremComparison,
  MASTER_THEOREM_EXAMPLES,
} from '@/lib/algorithms';

describe('solveMasterTheorem', () => {
  it('identifies Case 1 (leaf-dominated) correctly', () => {
    // Karatsuba: T(n) = 3T(n/2) + O(n)
    // log_2(3) ≈ 1.58 > 1, so d < log_b(a) → Case 1
    const result = solveMasterTheorem({ a: 3, b: 2, d: 1 });
    expect(result.case).toBe(1);
    expect(result.logBaseBA).toBeCloseTo(Math.log(3) / Math.log(2), 2);
  });

  it('identifies Case 2 (balanced) correctly', () => {
    // Merge Sort: T(n) = 2T(n/2) + O(n)
    // log_2(2) = 1 = d → Case 2
    const result = solveMasterTheorem({ a: 2, b: 2, d: 1 });
    expect(result.case).toBe(2);
    expect(result.logBaseBA).toBeCloseTo(1, 2);
    expect(result.complexity).toContain('log n');
  });

  it('identifies Case 3 (root-dominated) correctly', () => {
    // T(n) = T(n/2) + O(n)
    // log_2(1) = 0 < 1 = d → Case 3
    const result = solveMasterTheorem({ a: 1, b: 2, d: 1 });
    expect(result.case).toBe(3);
    expect(result.logBaseBA).toBeCloseTo(0, 2);
  });

  it('handles Binary Search correctly', () => {
    // T(n) = T(n/2) + O(1)
    // log_2(1) = 0 = d → Case 2
    const result = solveMasterTheorem({ a: 1, b: 2, d: 0 });
    expect(result.case).toBe(2);
    expect(result.complexity).toContain('log n');
  });

  it('handles Strassen correctly', () => {
    // T(n) = 7T(n/2) + O(n²)
    // log_2(7) ≈ 2.81 > 2 = d → Case 1
    const result = solveMasterTheorem({ a: 7, b: 2, d: 2 });
    expect(result.case).toBe(1);
    expect(result.logBaseBA).toBeCloseTo(Math.log(7) / Math.log(2), 2);
  });

  it('handles Naive Matrix Multiplication correctly', () => {
    // T(n) = 8T(n/2) + O(n²)
    // log_2(8) = 3 > 2 = d → Case 1
    const result = solveMasterTheorem({ a: 8, b: 2, d: 2 });
    expect(result.case).toBe(1);
    expect(result.logBaseBA).toBe(3);
    expect(result.complexity).toBe('Θ(n³)');
  });

  it('throws error for invalid a', () => {
    expect(() => solveMasterTheorem({ a: 0, b: 2, d: 1 })).toThrow('a must be >= 1');
    expect(() => solveMasterTheorem({ a: -1, b: 2, d: 1 })).toThrow('a must be >= 1');
  });

  it('throws error for invalid b', () => {
    expect(() => solveMasterTheorem({ a: 2, b: 1, d: 1 })).toThrow('b must be > 1');
    expect(() => solveMasterTheorem({ a: 2, b: 0, d: 1 })).toThrow('b must be > 1');
  });
});

describe('buildRecursionTree', () => {
  it('builds correct tree structure for merge sort', () => {
    const recurrence = { a: 2, b: 2, f: (n: number) => n };
    const tree = buildRecursionTree(recurrence, 8, 3);

    expect(tree.n).toBe(8);
    expect(tree.work).toBe(8);
    expect(tree.depth).toBe(0);
    expect(tree.children.length).toBe(2);

    // First level children
    expect(tree.children[0].n).toBe(4);
    expect(tree.children[0].work).toBe(4);
    expect(tree.children[0].depth).toBe(1);
    expect(tree.children[0].children.length).toBe(2);
  });

  it('respects maxDepth', () => {
    const recurrence = { a: 2, b: 2, f: (n: number) => n };
    const tree = buildRecursionTree(recurrence, 16, 2);

    // At depth 2, children should exist
    expect(tree.children[0].children.length).toBe(2);
    // But at depth 2 nodes, no further children
    expect(tree.children[0].children[0].children.length).toBe(0);
  });

  it('handles single subproblem (binary search)', () => {
    const recurrence = { a: 1, b: 2, f: () => 1 };
    const tree = buildRecursionTree(recurrence, 8, 4);

    expect(tree.children.length).toBe(1);
    expect(tree.children[0].children.length).toBe(1);
    expect(tree.children[0].children[0].children.length).toBe(1);
  });
});

describe('workByLevel', () => {
  it('calculates correct work for merge sort', () => {
    const recurrence = { a: 2, b: 2, f: (n: number) => n };
    const levels = workByLevel(recurrence, 8, 4);

    // Level 0: 1 problem of size 8, work = 8
    expect(levels[0]).toEqual({
      level: 0,
      numProblems: 1,
      problemSize: 8,
      workPerProblem: 8,
      totalWork: 8,
    });

    // Level 1: 2 problems of size 4, work = 8
    expect(levels[1]).toEqual({
      level: 1,
      numProblems: 2,
      problemSize: 4,
      workPerProblem: 4,
      totalWork: 8,
    });

    // Level 2: 4 problems of size 2, work = 8
    expect(levels[2]).toEqual({
      level: 2,
      numProblems: 4,
      problemSize: 2,
      workPerProblem: 2,
      totalWork: 8,
    });
  });

  it('shows increasing work per level for Case 1', () => {
    // Karatsuba: work increases as we go down
    const recurrence = { a: 3, b: 2, f: (n: number) => n };
    const levels = workByLevel(recurrence, 16, 5);

    // Each level should have more total work than the previous
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].totalWork).toBeGreaterThan(levels[i - 1].totalWork);
    }
  });

  it('shows decreasing work per level for Case 3', () => {
    // Linear scan + recurse: work decreases as we go down
    const recurrence = { a: 1, b: 2, f: (n: number) => n };
    const levels = workByLevel(recurrence, 16, 5);

    // Each level should have less total work than the previous
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].totalWork).toBeLessThan(levels[i - 1].totalWork);
    }
  });
});

describe('totalWork', () => {
  it('sums work correctly', () => {
    const recurrence = { a: 2, b: 2, f: (n: number) => n };
    const work = totalWork(recurrence, 8);

    // For merge sort with n=8, levels are:
    // Level 0: 1*8 = 8, Level 1: 2*4 = 8, Level 2: 4*2 = 8, Level 3: 8*1 = 8
    // Total = 32 (includes leaf level)
    expect(work).toBe(32);
  });
});

describe('recursionTreeDepth', () => {
  it('calculates correct depth', () => {
    expect(recursionTreeDepth(8, 2)).toBe(3); // log_2(8) = 3
    expect(recursionTreeDepth(16, 2)).toBe(4); // log_2(16) = 4
    expect(recursionTreeDepth(27, 3)).toBe(4); // ceil(log_3(27)) = 4 (due to ceiling)
    expect(recursionTreeDepth(10, 2)).toBe(4); // ceil(log_2(10)) = 4
  });
});

describe('numLeaves', () => {
  it('calculates correct number of leaves', () => {
    // For merge sort with n=8: depth=3, leaves = 2^3 = 8
    expect(numLeaves(8, 2, 2)).toBe(8);

    // For Karatsuba with n=8: depth=3, leaves = 3^3 = 27
    expect(numLeaves(8, 3, 2)).toBe(27);

    // For binary search with n=16: depth=4, leaves = 1^4 = 1
    expect(numLeaves(16, 1, 2)).toBe(1);
  });
});

describe('masterTheoremComparison', () => {
  it('identifies leaf-dominated recurrences', () => {
    const result = masterTheoremComparison(3, 2, 1);
    expect(result.dominant).toBe('leaves');
    expect(result.ratio).toBeGreaterThan(1);
  });

  it('identifies balanced recurrences', () => {
    const result = masterTheoremComparison(2, 2, 1);
    expect(result.dominant).toBe('balanced');
    expect(result.ratio).toBeCloseTo(1, 2);
  });

  it('identifies root-dominated recurrences', () => {
    const result = masterTheoremComparison(1, 2, 1);
    expect(result.dominant).toBe('root');
    expect(result.ratio).toBeLessThan(1);
  });
});

describe('MASTER_THEOREM_EXAMPLES', () => {
  it('has valid examples', () => {
    expect(MASTER_THEOREM_EXAMPLES.length).toBeGreaterThan(0);

    for (const example of MASTER_THEOREM_EXAMPLES) {
      expect(example.a).toBeGreaterThanOrEqual(1);
      expect(example.b).toBeGreaterThan(1);
      expect(example.d).toBeGreaterThanOrEqual(0);
      expect(example.name).toBeTruthy();
      expect(example.description).toBeTruthy();
    }
  });

  it('examples produce expected complexities', () => {
    const binarySearch = MASTER_THEOREM_EXAMPLES.find(e => e.name === 'Binary Search');
    expect(binarySearch).toBeDefined();
    const bsResult = solveMasterTheorem({ a: binarySearch!.a, b: binarySearch!.b, d: binarySearch!.d });
    expect(bsResult.complexity).toContain('log n');

    const mergeSort = MASTER_THEOREM_EXAMPLES.find(e => e.name === 'Merge Sort');
    expect(mergeSort).toBeDefined();
    const msResult = solveMasterTheorem({ a: mergeSort!.a, b: mergeSort!.b, d: mergeSort!.d });
    expect(msResult.complexity).toContain('log n');
  });
});
