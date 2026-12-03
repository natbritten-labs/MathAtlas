/**
 * HyperLogLog Cardinality Estimation
 *
 * A probabilistic algorithm for counting distinct elements (cardinality)
 * using only O(log log n) space. Based on observing the maximum number
 * of leading zeros in hashed values.
 */

/**
 * Count leading zeros in a 32-bit integer.
 */
export function countLeadingZeros(n: number): number {
  if (n === 0) return 32;
  let count = 0;
  let mask = 0x80000000;
  while ((n & mask) === 0 && count < 32) {
    count++;
    mask >>>= 1;
  }
  return count;
}

/**
 * Simple hash function that returns a 32-bit integer.
 */
function simpleHash(item: string, seed: number = 0): number {
  let hash = seed;
  for (let i = 0; i < item.length; i++) {
    hash = ((hash << 5) - hash + item.charCodeAt(i)) >>> 0;
  }
  // Ensure good distribution with additional mixing
  hash = ((hash ^ (hash >>> 16)) * 0x85ebca6b) >>> 0;
  hash = ((hash ^ (hash >>> 13)) * 0xc2b2ae35) >>> 0;
  hash = (hash ^ (hash >>> 16)) >>> 0;
  return hash;
}

/**
 * Calculate the HyperLogLog estimate constant alpha_m.
 * This corrects for systematic bias in the harmonic mean estimator.
 */
export function alphaM(m: number): number {
  if (m === 16) return 0.673;
  if (m === 32) return 0.697;
  if (m === 64) return 0.709;
  return 0.7213 / (1 + 1.079 / m);
}

/**
 * Bias correction thresholds for small cardinalities.
 */
function shouldUseLinearCounting(m: number, numZeroRegisters: number): boolean {
  // Use linear counting when many registers are still zero
  return numZeroRegisters > 0 && numZeroRegisters > m * 0.05;
}

/**
 * Linear counting estimate for small cardinalities.
 * Used when many registers are still zero.
 */
function linearCounting(m: number, numZeroRegisters: number): number {
  if (numZeroRegisters === 0) return Infinity;
  return m * Math.log(m / numZeroRegisters);
}

/**
 * Simple HyperLogLog implementation.
 */
export class HyperLogLog {
  private registers: number[];
  private m: number; // Number of registers (must be power of 2)
  private b: number; // log_2(m), used for register addressing
  private alpha: number;

  constructor(precision: number = 4) {
    // precision is log_2(m), typically 4-16
    this.b = Math.max(4, Math.min(16, precision));
    this.m = 1 << this.b;
    this.registers = new Array(this.m).fill(0);
    this.alpha = alphaM(this.m);
  }

  /**
   * Add an item to the HyperLogLog.
   */
  add(item: string): { register: number; leadingZeros: number; newMax: boolean } {
    const hash = simpleHash(item);

    // First b bits determine the register
    const register = hash >>> (32 - this.b);

    // Remaining bits used to count leading zeros
    const w = (hash << this.b) >>> 0;
    const leadingZeros = countLeadingZeros(w) + 1;

    const oldMax = this.registers[register];
    const newMax = leadingZeros > oldMax;

    if (newMax) {
      this.registers[register] = leadingZeros;
    }

    return { register, leadingZeros, newMax };
  }

  /**
   * Estimate the cardinality.
   */
  estimate(): {
    estimate: number;
    rawEstimate: number;
    method: 'linear' | 'hyperloglog' | 'large';
  } {
    // Calculate harmonic mean of 2^register values
    let sum = 0;
    let numZeroRegisters = 0;

    for (const reg of this.registers) {
      sum += Math.pow(2, -reg);
      if (reg === 0) numZeroRegisters++;
    }

    const rawEstimate = this.alpha * this.m * this.m / sum;

    // Small range correction using linear counting
    if (shouldUseLinearCounting(this.m, numZeroRegisters)) {
      const lcEstimate = linearCounting(this.m, numZeroRegisters);
      return {
        estimate: Math.round(lcEstimate),
        rawEstimate,
        method: 'linear',
      };
    }

    // Large range correction (for very large cardinalities)
    const TWO_32 = 4294967296; // 2^32
    if (rawEstimate > TWO_32 / 30) {
      const corrected = -TWO_32 * Math.log(1 - rawEstimate / TWO_32);
      return {
        estimate: Math.round(corrected),
        rawEstimate,
        method: 'large',
      };
    }

    return {
      estimate: Math.round(rawEstimate),
      rawEstimate,
      method: 'hyperloglog',
    };
  }

  /**
   * Get the standard error of the estimate.
   * For HyperLogLog, σ ≈ 1.04 / √m
   */
  getStandardError(): number {
    return 1.04 / Math.sqrt(this.m);
  }

  /**
   * Get register values for visualization.
   */
  getRegisters(): number[] {
    return [...this.registers];
  }

  /**
   * Get statistics about the HyperLogLog.
   */
  getStats(): {
    numRegisters: number;
    precision: number;
    bytesUsed: number;
    standardError: number;
    maxRegisterValue: number;
    numZeroRegisters: number;
  } {
    const maxRegisterValue = Math.max(...this.registers);
    const numZeroRegisters = this.registers.filter(r => r === 0).length;

    return {
      numRegisters: this.m,
      precision: this.b,
      bytesUsed: this.m, // 1 byte per register (values 0-32)
      standardError: this.getStandardError(),
      maxRegisterValue,
      numZeroRegisters,
    };
  }
}

/**
 * Demonstrate the intuition behind HyperLogLog.
 * If we flip fair coins, the probability of seeing k leading heads
 * before a tail is 1/2^k. So if we see max k, we estimate n ≈ 2^k.
 */
export function hllIntuition(numItems: number): {
  items: string[];
  leadingZeros: number[];
  maxZeros: number;
  estimate: number;
  actual: number;
} {
  const items: string[] = [];
  const leadingZeros: number[] = [];

  for (let i = 0; i < numItems; i++) {
    const item = `item_${i}_${Math.random().toString(36)}`;
    items.push(item);

    const hash = simpleHash(item);
    const zeros = countLeadingZeros(hash);
    leadingZeros.push(zeros);
  }

  const maxZeros = Math.max(...leadingZeros);

  return {
    items,
    leadingZeros,
    maxZeros,
    estimate: Math.pow(2, maxZeros),
    actual: numItems,
  };
}
