/**
 * Hash Function Quality Testing
 *
 * Tools for analyzing hash function quality including
 * uniformity, collision analysis, and the birthday paradox.
 */

/**
 * Simple hash function implementations for comparison.
 */
export const hashFunctions = {
  /**
   * Very simple (bad) hash - just sum of char codes.
   */
  naive: (s: string): number => {
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
      hash += s.charCodeAt(i);
    }
    return hash >>> 0;
  },

  /**
   * djb2 hash - classic string hash.
   */
  djb2: (s: string): number => {
    let hash = 5381;
    for (let i = 0; i < s.length; i++) {
      hash = ((hash << 5) + hash + s.charCodeAt(i)) >>> 0;
    }
    return hash;
  },

  /**
   * FNV-1a hash - good distribution.
   */
  fnv1a: (s: string): number => {
    let hash = 2166136261;
    for (let i = 0; i < s.length; i++) {
      hash ^= s.charCodeAt(i);
      hash = (hash * 16777619) >>> 0;
    }
    return hash;
  },

  /**
   * Simple Java-style hash.
   */
  javaStyle: (s: string): number => {
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
      hash = ((hash << 5) - hash + s.charCodeAt(i)) >>> 0;
    }
    return hash;
  },
};

export type HashFunctionName = keyof typeof hashFunctions;

/**
 * Test uniformity by hashing many strings and checking distribution.
 */
export function testUniformity(
  hashFn: (s: string) => number,
  numSamples: number,
  numBuckets: number
): {
  buckets: number[];
  expected: number;
  chiSquared: number;
  pValue: number;
  isUniform: boolean;
} {
  const buckets = new Array(numBuckets).fill(0);

  for (let i = 0; i < numSamples; i++) {
    const key = `test_${i}_${Math.random().toString(36)}`;
    const hash = hashFn(key);
    const bucket = hash % numBuckets;
    buckets[bucket]++;
  }

  const expected = numSamples / numBuckets;

  // Calculate chi-squared statistic
  let chiSquared = 0;
  for (const count of buckets) {
    chiSquared += Math.pow(count - expected, 2) / expected;
  }

  // Approximate p-value using normal approximation for large degrees of freedom
  const df = numBuckets - 1;
  const z = (chiSquared - df) / Math.sqrt(2 * df);
  const pValue = 1 - normalCDF(z);

  return {
    buckets,
    expected,
    chiSquared,
    pValue,
    isUniform: pValue > 0.05,
  };
}

/**
 * Standard normal CDF approximation.
 */
function normalCDF(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = z < 0 ? -1 : 1;
  z = Math.abs(z) / Math.sqrt(2);

  const t = 1 / (1 + p * z);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);

  return 0.5 * (1 + sign * y);
}

/**
 * Test for collisions.
 */
export function testCollisions(
  hashFn: (s: string) => number,
  numSamples: number,
  hashSpace: number = 1000
): {
  uniqueHashes: number;
  collisions: number;
  collisionRate: number;
  maxCollisions: number;
  expectedCollisions: number;
} {
  const hashCounts = new Map<number, number>();

  for (let i = 0; i < numSamples; i++) {
    const key = `key_${i}`;
    const hash = hashFn(key) % hashSpace;
    hashCounts.set(hash, (hashCounts.get(hash) || 0) + 1);
  }

  const uniqueHashes = hashCounts.size;
  const collisions = numSamples - uniqueHashes;
  const maxCollisions = Math.max(...hashCounts.values());

  // Expected collisions using birthday paradox approximation
  const expectedCollisions = numSamples - hashSpace * (1 - Math.pow(1 - 1 / hashSpace, numSamples));

  return {
    uniqueHashes,
    collisions,
    collisionRate: collisions / numSamples,
    maxCollisions,
    expectedCollisions,
  };
}

/**
 * Birthday paradox: probability of at least one collision.
 * P(collision) ≈ 1 - e^(-n(n-1)/(2m))
 *
 * @param n - Number of items
 * @param m - Hash space size
 */
export function birthdayProbability(n: number, m: number): number {
  if (n <= 1) return 0;
  if (n > m) return 1;

  // Use exact formula for small n, approximation for large n
  if (n <= 100) {
    let prob = 1;
    for (let i = 0; i < n; i++) {
      prob *= (m - i) / m;
    }
    return 1 - prob;
  }

  // Approximation
  return 1 - Math.exp(-(n * (n - 1)) / (2 * m));
}

/**
 * Calculate n needed for 50% collision probability.
 * n ≈ √(2m * ln(2)) ≈ 1.177 √m
 */
export function birthdayThreshold(m: number, targetProb: number = 0.5): number {
  // Solve: 1 - e^(-n²/(2m)) = p
  // n = √(-2m * ln(1-p))
  return Math.sqrt(-2 * m * Math.log(1 - targetProb));
}

/**
 * Visualize birthday paradox.
 */
export function birthdayParadoxData(
  hashSpace: number
): Array<{ n: number; probability: number }> {
  const data: Array<{ n: number; probability: number }> = [];
  const threshold = birthdayThreshold(hashSpace, 0.99);

  for (let n = 1; n <= Math.min(threshold * 1.5, hashSpace); n++) {
    data.push({
      n,
      probability: birthdayProbability(n, hashSpace),
    });
  }

  return data;
}

/**
 * Avalanche test: small input changes should cause ~50% bit changes.
 */
export function testAvalanche(
  hashFn: (s: string) => number,
  numTests: number = 1000
): {
  avgBitFlips: number;
  idealBitFlips: number;
  avalancheRatio: number;
} {
  let totalFlips = 0;

  for (let i = 0; i < numTests; i++) {
    const base = `test_${i}`;
    const modified = base.slice(0, -1) + String.fromCharCode(base.charCodeAt(base.length - 1) ^ 1);

    const hash1 = hashFn(base);
    const hash2 = hashFn(modified);

    // Count differing bits
    let diff = hash1 ^ hash2;
    let flips = 0;
    while (diff) {
      flips += diff & 1;
      diff >>>= 1;
    }

    totalFlips += flips;
  }

  const avgBitFlips = totalFlips / numTests;
  const idealBitFlips = 16; // Half of 32 bits

  return {
    avgBitFlips,
    idealBitFlips,
    avalancheRatio: avgBitFlips / idealBitFlips,
  };
}

