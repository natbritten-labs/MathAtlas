/**
 * Bloom Filter Implementation and Analysis
 *
 * A Bloom filter is a space-efficient probabilistic data structure
 * for set membership. It may return false positives but never false negatives.
 */

/**
 * Calculate the optimal number of hash functions.
 * k_opt = (m/n) * ln(2)
 *
 * @param m - Number of bits in filter
 * @param n - Expected number of elements
 */
export function optimalHashCount(m: number, n: number): number {
  if (n === 0) return 1;
  return Math.max(1, Math.round((m / n) * Math.LN2));
}

/**
 * Calculate the false positive probability.
 * p ≈ (1 - e^(-kn/m))^k
 *
 * @param m - Number of bits
 * @param n - Number of elements
 * @param k - Number of hash functions
 */
export function falsePositiveRate(m: number, n: number, k: number): number {
  if (m === 0 || k === 0) return 1;
  if (n === 0) return 0;

  // Probability that a specific bit is 0 after inserting n elements
  const p0 = Math.exp((-k * n) / m);

  // Probability of false positive: all k bits are 1
  return Math.pow(1 - p0, k);
}

/**
 * Calculate optimal false positive rate.
 * When k is optimal, p ≈ (1/2)^k ≈ (0.6185)^(m/n)
 */
export function optimalFalsePositiveRate(m: number, n: number): number {
  if (n === 0) return 0;
  const k = optimalHashCount(m, n);
  return falsePositiveRate(m, n, k);
}

/**
 * Calculate required bits for target false positive rate.
 * m = -n * ln(p) / (ln(2))^2
 */
export function requiredBits(n: number, targetFPR: number): number {
  if (n === 0 || targetFPR >= 1) return 0;
  if (targetFPR <= 0) return Infinity;

  return Math.ceil(-n * Math.log(targetFPR) / (Math.LN2 * Math.LN2));
}

/**
 * Simple Bloom filter implementation for demonstration.
 */
export class BloomFilter {
  private bits: boolean[];
  private size: number;
  private numHashes: number;
  private count: number = 0;

  constructor(size: number, numHashes: number) {
    this.size = size;
    this.numHashes = numHashes;
    this.bits = new Array(size).fill(false);
  }

  /**
   * Simple hash function for demonstration.
   * In production, use proper hash functions like MurmurHash.
   */
  private hash(item: string, seed: number): number {
    let hash = seed;
    for (let i = 0; i < item.length; i++) {
      hash = ((hash << 5) + hash + item.charCodeAt(i)) >>> 0;
    }
    return hash % this.size;
  }

  /**
   * Add an item to the filter.
   */
  add(item: string): number[] {
    const positions: number[] = [];
    for (let i = 0; i < this.numHashes; i++) {
      const pos = this.hash(item, i * 0x9e3779b9);
      this.bits[pos] = true;
      positions.push(pos);
    }
    this.count++;
    return positions;
  }

  /**
   * Check if an item might be in the set.
   */
  contains(item: string): { result: boolean; positions: number[] } {
    const positions: number[] = [];
    for (let i = 0; i < this.numHashes; i++) {
      const pos = this.hash(item, i * 0x9e3779b9);
      positions.push(pos);
      if (!this.bits[pos]) {
        return { result: false, positions };
      }
    }
    return { result: true, positions };
  }

  /**
   * Get filter statistics.
   */
  getStats(): {
    size: number;
    numHashes: number;
    count: number;
    fillRatio: number;
    theoreticalFPR: number;
    bitsSet: number;
  } {
    const bitsSet = this.bits.filter(b => b).length;
    return {
      size: this.size,
      numHashes: this.numHashes,
      count: this.count,
      fillRatio: bitsSet / this.size,
      theoreticalFPR: falsePositiveRate(this.size, this.count, this.numHashes),
      bitsSet,
    };
  }

  /**
   * Get the bit array for visualization.
   */
  getBits(): boolean[] {
    return [...this.bits];
  }
}

/**
 * Analyze false positive rate vs parameters.
 */
export function analyzeFPRCurve(
  n: number,
  maxBits: number = 1000
): Array<{ bits: number; fpr: number; optimalK: number }> {
  const results: Array<{ bits: number; fpr: number; optimalK: number }> = [];

  for (let m = n; m <= maxBits; m += Math.max(1, Math.floor(maxBits / 50))) {
    const k = optimalHashCount(m, n);
    const fpr = falsePositiveRate(m, n, k);
    results.push({ bits: m, fpr, optimalK: k });
  }

  return results;
}
