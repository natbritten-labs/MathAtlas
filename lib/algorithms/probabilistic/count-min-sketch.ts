/**
 * Count-Min Sketch Implementation
 *
 * A probabilistic data structure for frequency estimation in data streams.
 * Uses multiple hash functions and counters to estimate item counts
 * with controlled error probability.
 */

/**
 * Calculate the error bound.
 * Error ≤ ε * ||a||₁ with probability ≥ 1 - δ
 * where ε = e/w (width) and δ = 1/e^d (depth)
 *
 * @param width - Number of counters per row
 * @param depth - Number of hash functions (rows)
 */
function errorBound(width: number, depth: number, totalCount: number): {
  epsilon: number;
  delta: number;
  maxError: number;
} {
  const epsilon = Math.E / width;
  const delta = Math.pow(1 / Math.E, depth);

  return {
    epsilon,
    delta,
    maxError: epsilon * totalCount,
  };
}

/**
 * Calculate required dimensions for target error bounds.
 *
 * @param epsilon - Error parameter (error ≤ ε * N)
 * @param delta - Failure probability
 */
export function requiredDimensions(
  epsilon: number,
  delta: number
): { width: number; depth: number } {
  const width = Math.ceil(Math.E / epsilon);
  const depth = Math.ceil(Math.log(1 / delta));

  return { width, depth };
}

/**
 * Simple Count-Min Sketch implementation.
 */
export class CountMinSketch {
  private counters: number[][];
  private width: number;
  private depth: number;
  private totalCount: number = 0;

  constructor(width: number, depth: number) {
    this.width = width;
    this.depth = depth;
    this.counters = Array.from({ length: depth }, () =>
      new Array(width).fill(0)
    );
  }

  /**
   * Simple hash function for demonstration.
   */
  private hash(item: string, row: number): number {
    let hash = row * 0x9e3779b9;
    for (let i = 0; i < item.length; i++) {
      hash = ((hash << 5) - hash + item.charCodeAt(i)) >>> 0;
    }
    return hash % this.width;
  }

  /**
   * Add an item with optional count.
   */
  add(item: string, count: number = 1): { positions: number[]; newCounts: number[] } {
    const positions: number[] = [];
    const newCounts: number[] = [];

    for (let row = 0; row < this.depth; row++) {
      const col = this.hash(item, row);
      this.counters[row][col] += count;
      positions.push(col);
      newCounts.push(this.counters[row][col]);
    }

    this.totalCount += count;
    return { positions, newCounts };
  }

  /**
   * Estimate the count of an item.
   * Returns the minimum count across all hash positions.
   */
  estimate(item: string): { count: number; positions: number[]; counts: number[] } {
    const positions: number[] = [];
    const counts: number[] = [];

    for (let row = 0; row < this.depth; row++) {
      const col = this.hash(item, row);
      positions.push(col);
      counts.push(this.counters[row][col]);
    }

    return {
      count: Math.min(...counts),
      positions,
      counts,
    };
  }

  /**
   * Get the counter matrix for visualization.
   */
  getCounters(): number[][] {
    return this.counters.map(row => [...row]);
  }

  /**
   * Get statistics about the sketch.
   */
  getStats(): {
    width: number;
    depth: number;
    totalCount: number;
    epsilon: number;
    delta: number;
    maxError: number;
    spaceBytes: number;
  } {
    const bounds = errorBound(this.width, this.depth, this.totalCount);

    return {
      width: this.width,
      depth: this.depth,
      totalCount: this.totalCount,
      ...bounds,
      spaceBytes: this.width * this.depth * 4, // Assuming 4 bytes per counter
    };
  }
}

/**
 * Heavy hitters estimation using Count-Min Sketch.
 * Items with count ≥ threshold * totalCount are "heavy hitters".
 */
export function findHeavyHitters(
  sketch: CountMinSketch,
  candidates: string[],
  threshold: number = 0.01
): Array<{ item: string; count: number }> {
  const stats = sketch.getStats();
  const minCount = threshold * stats.totalCount;

  const heavyHitters: Array<{ item: string; count: number }> = [];

  for (const item of candidates) {
    const { count } = sketch.estimate(item);
    if (count >= minCount) {
      heavyHitters.push({ item, count });
    }
  }

  return heavyHitters.sort((a, b) => b.count - a.count);
}
