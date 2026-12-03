/**
 * Skip List Analysis
 *
 * Skip lists are probabilistic data structures that provide O(log n)
 * expected time for search, insert, and delete operations through
 * random level assignment.
 */

/**
 * Expected maximum level in a skip list with n elements.
 * E[max level] ≈ log_{1/p}(n) = ln(n) / ln(1/p)
 */
export function expectedMaxLevel(n: number, p: number = 0.5): number {
  if (n <= 1) return 1;
  return Math.log(n) / Math.log(1 / p);
}

/**
 * Expected search time.
 * E[comparisons] ≈ (1/p) * log_{1/p}(n)
 */
export function expectedSearchTime(n: number, p: number = 0.5): number {
  if (n <= 1) return 1;
  return (1 / p) * expectedMaxLevel(n, p);
}

/**
 * Total expected number of pointers in skip list.
 * E[pointers] = n * Σ_{k=1}^∞ p^(k-1) = n / (1-p)
 */
export function expectedTotalPointers(n: number, p: number = 0.5): number {
  return n / (1 - p);
}

/**
 * Generate a random level using geometric distribution.
 */
export function generateRandomLevel(p: number = 0.5, maxLevel: number = 32): number {
  let level = 1;
  while (Math.random() < p && level < maxLevel) {
    level++;
  }
  return level;
}

/**
 * Simulate level distribution for n elements.
 */
export function simulateLevelDistribution(
  n: number,
  p: number = 0.5,
  maxLevel: number = 20
): number[] {
  const counts = new Array(maxLevel).fill(0);

  for (let i = 0; i < n; i++) {
    const level = generateRandomLevel(p, maxLevel);
    for (let k = 0; k < level; k++) {
      counts[k]++;
    }
  }

  return counts;
}

/**
 * Skip list node for visualization.
 */
interface SkipListNode {
  value: number;
  level: number;
  forward: (SkipListNode | null)[];
}

/**
 * Build a simple skip list from values.
 */
export function buildSkipList(values: number[], p: number = 0.5): {
  head: SkipListNode;
  maxLevel: number;
  nodes: SkipListNode[];
} {
  const sorted = [...values].sort((a, b) => a - b);
  const nodes: SkipListNode[] = [];
  let maxLevel = 1;

  // Create nodes with random levels
  for (const value of sorted) {
    const level = generateRandomLevel(p, 10);
    maxLevel = Math.max(maxLevel, level);
    nodes.push({
      value,
      level,
      forward: new Array(level).fill(null),
    });
  }

  // Create sentinel head node
  const head: SkipListNode = {
    value: -Infinity,
    level: maxLevel,
    forward: new Array(maxLevel).fill(null),
  };

  // Link nodes at each level
  for (let lvl = 0; lvl < maxLevel; lvl++) {
    let current = head;
    for (const node of nodes) {
      if (node.level > lvl) {
        current.forward[lvl] = node;
        current = node;
      }
    }
  }

  return { head, maxLevel, nodes };
}

/**
 * Trace a search path through the skip list.
 */
export function traceSearch(
  head: SkipListNode,
  maxLevel: number,
  target: number
): { path: Array<{ node: SkipListNode; level: number }>; found: boolean } {
  const path: Array<{ node: SkipListNode; level: number }> = [];
  let current = head;

  for (let level = maxLevel - 1; level >= 0; level--) {
    while (current.forward[level] && current.forward[level]!.value < target) {
      current = current.forward[level]!;
      path.push({ node: current, level });
    }
    path.push({ node: current, level }); // Drop down
  }

  const found = current.forward[0]?.value === target;
  if (found && current.forward[0]) {
    path.push({ node: current.forward[0], level: 0 });
  }

  return { path, found };
}

/**
 * Analyze the efficiency of different p values.
 */
export function analyzePValue(n: number): Array<{
  p: number;
  expectedSearch: number;
  expectedSpace: number;
  efficiency: number;
}> {
  const results = [];

  for (let p = 0.1; p <= 0.9; p += 0.1) {
    const expectedSearch = expectedSearchTime(n, p);
    const expectedSpace = expectedTotalPointers(n, p);

    // Efficiency = search time * space (lower is better)
    const efficiency = expectedSearch * expectedSpace;

    results.push({
      p: Math.round(p * 10) / 10,
      expectedSearch,
      expectedSpace,
      efficiency,
    });
  }

  return results;
}
