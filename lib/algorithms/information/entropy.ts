/**
 * Information-Theoretic Concepts
 *
 * Entropy and information theory provide fundamental lower bounds
 * for algorithms. Shannon entropy H(X) = -Σ p(x) log₂ p(x) measures
 * the expected "surprise" or information content of a random variable.
 */

/**
 * Calculate binary entropy for a single probability.
 * H(p) = -p log₂ p - (1-p) log₂ (1-p)
 */
export function binaryEntropy(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  const q = 1 - p;
  return -p * Math.log2(p) - q * Math.log2(q);
}

/**
 * Calculate Shannon entropy for a probability distribution.
 * H(X) = -Σ p(x) log₂ p(x)
 *
 * @param probabilities - Array of probabilities (must sum to 1)
 * @returns Entropy in bits
 */
export function entropy(probabilities: number[]): number {
  let h = 0;
  for (const p of probabilities) {
    if (p > 0) {
      h -= p * Math.log2(p);
    }
  }
  return h;
}

/**
 * Maximum entropy for n equally likely outcomes.
 * H_max = log₂(n)
 */
export function maxEntropy(n: number): number {
  return Math.log2(n);
}

/**
 * Calculate the information content (surprisal) of an event.
 * I(x) = -log₂(p(x))
 */
export function informationContent(probability: number): number {
  if (probability <= 0) return Infinity;
  if (probability >= 1) return 0;
  return -Math.log2(probability);
}

/**
 * Kullback-Leibler divergence D_KL(P || Q).
 * Measures how much P diverges from Q.
 */
export function klDivergence(p: number[], q: number[]): number {
  if (p.length !== q.length) {
    throw new Error('Distributions must have same length');
  }

  let dkl = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] > 0) {
      if (q[i] <= 0) return Infinity;
      dkl += p[i] * Math.log2(p[i] / q[i]);
    }
  }
  return dkl;
}

/**
 * Cross entropy H(P, Q) = -Σ p(x) log₂ q(x).
 * Related to KL divergence: H(P, Q) = H(P) + D_KL(P || Q)
 */
export function crossEntropy(p: number[], q: number[]): number {
  if (p.length !== q.length) {
    throw new Error('Distributions must have same length');
  }

  let h = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] > 0) {
      if (q[i] <= 0) return Infinity;
      h -= p[i] * Math.log2(q[i]);
    }
  }
  return h;
}

/**
 * Calculate log(n!) efficiently using Stirling's approximation for large n.
 * For small n, compute exactly.
 */
export function logFactorial(n: number): number {
  if (n < 0) return NaN;
  if (n <= 1) return 0;

  // For small n, compute exactly
  if (n <= 20) {
    let result = 0;
    for (let i = 2; i <= n; i++) {
      result += Math.log2(i);
    }
    return result;
  }

  // Stirling's approximation: log₂(n!) ≈ n log₂(n) - n log₂(e) + 0.5 log₂(2πn)
  const LOG2_E = Math.LOG2E;
  const LOG2_2PI = Math.log2(2 * Math.PI);
  return n * Math.log2(n) - n * LOG2_E + 0.5 * (LOG2_2PI + Math.log2(n));
}

/**
 * Information-theoretic lower bound for comparison-based sorting.
 * At least ⌈log₂(n!)⌉ comparisons are needed.
 */
export function sortingLowerBound(n: number): number {
  if (n <= 1) return 0;
  return Math.ceil(logFactorial(n));
}

/**
 * Expected number of comparisons for various sorting algorithms.
 */
export function sortingComparisons(n: number): {
  lowerBound: number;
  mergeSort: number;
  quickSort: number;
  heapSort: number;
  insertionSort: number;
} {
  const lowerBound = sortingLowerBound(n);

  // Merge sort: n log₂ n (approximately)
  const mergeSort = n * Math.log2(Math.max(n, 2));

  // Quick sort: 1.39 n log₂ n on average
  const quickSort = 1.39 * n * Math.log2(Math.max(n, 2));

  // Heap sort: 2n log₂ n (approximately)
  const heapSort = 2 * n * Math.log2(Math.max(n, 2));

  // Insertion sort: n(n-1)/4 on average
  const insertionSort = n * (n - 1) / 4;

  return { lowerBound, mergeSort, quickSort, heapSort, insertionSort };
}

/**
 * Calculate expected comparisons for optimal binary search tree
 * given access frequencies using dynamic programming.
 */
export function optimalBSTCost(frequencies: number[]): {
  cost: number;
  root: number[];
  costTable: number[][];
} {
  const n = frequencies.length;
  if (n === 0) return { cost: 0, root: [], costTable: [] };

  const total = frequencies.reduce((a, b) => a + b, 0);
  const probs = frequencies.map(f => f / total);

  // cost[i][j] = minimum cost for keys i..j
  // root[i][j] = optimal root for keys i..j
  const cost: number[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
  const root: number[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));

  // Base case: single keys
  for (let i = 0; i < n; i++) {
    cost[i][i] = probs[i];
    root[i][i] = i;
  }

  // Fill table for increasing chain lengths
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i <= n - len; i++) {
      const j = i + len - 1;

      // Sum of probabilities for this range
      let sumP = 0;
      for (let k = i; k <= j; k++) {
        sumP += probs[k];
      }

      cost[i][j] = Infinity;

      // Try each key as root
      for (let r = i; r <= j; r++) {
        const leftCost = r > i ? cost[i][r - 1] : 0;
        const rightCost = r < j ? cost[r + 1][j] : 0;
        const totalCost = leftCost + rightCost + sumP;

        if (totalCost < cost[i][j]) {
          cost[i][j] = totalCost;
          root[i][j] = r;
        }
      }
    }
  }

  // Flatten root table for simpler output
  const flatRoot: number[] = [];
  for (let i = 0; i < n; i++) {
    flatRoot.push(root[i][i]);
  }

  return {
    cost: cost[0][n - 1],
    root: flatRoot,
    costTable: cost,
  };
}

/**
 * Compare optimal BST cost to balanced BST cost.
 */
export function bstCostComparison(frequencies: number[]): {
  optimalCost: number;
  balancedCost: number;
  savings: number;
  savingsPercent: number;
} {
  const n = frequencies.length;
  if (n === 0) return { optimalCost: 0, balancedCost: 0, savings: 0, savingsPercent: 0 };

  const total = frequencies.reduce((a, b) => a + b, 0);
  const probs = frequencies.map(f => f / total);

  // Optimal cost from DP
  const { cost: optimalCost } = optimalBSTCost(frequencies);

  // Balanced BST cost: each element at depth ⌊log₂(rank)⌋ + 1
  let balancedCost = 0;
  const depths: number[] = [];

  function assignDepths(start: number, end: number, depth: number) {
    if (start > end) return;
    const mid = Math.floor((start + end) / 2);
    depths[mid] = depth;
    assignDepths(start, mid - 1, depth + 1);
    assignDepths(mid + 1, end, depth + 1);
  }

  assignDepths(0, n - 1, 1);

  for (let i = 0; i < n; i++) {
    balancedCost += probs[i] * depths[i];
  }

  const savings = balancedCost - optimalCost;
  const savingsPercent = (savings / balancedCost) * 100;

  return { optimalCost, balancedCost, savings, savingsPercent };
}
