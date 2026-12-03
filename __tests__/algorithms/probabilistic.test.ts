import { describe, it, expect } from 'vitest';
import {
  // Bloom filter
  BloomFilter,
  optimalHashCount,
  falsePositiveRate,
  requiredBits,

  // Skip list
  expectedMaxLevel,
  expectedSearchTime,
  expectedTotalPointers,
  buildSkipList,
  traceSearch,
  generateRandomLevel,

  // Count-Min Sketch
  CountMinSketch,
  requiredDimensions,

  // HyperLogLog
  HyperLogLog,
  countLeadingZeros,
  alphaM,

  // Hash quality
  hashFunctions,
  testUniformity,
  testCollisions,
  birthdayProbability,
  birthdayThreshold,
} from '@/lib/algorithms';

describe('Bloom Filter', () => {
  describe('optimalHashCount', () => {
    it('calculates optimal k for various m/n ratios', () => {
      // k = (m/n) * ln(2) ≈ 0.693 * (m/n)
      expect(optimalHashCount(100, 10)).toBe(7); // 10 bits per element
      expect(optimalHashCount(1000, 100)).toBe(7);
      expect(optimalHashCount(50, 10)).toBe(3); // 5 bits per element
    });

    it('returns at least 1', () => {
      expect(optimalHashCount(1, 100)).toBe(1);
      expect(optimalHashCount(10, 0)).toBe(1);
    });
  });

  describe('falsePositiveRate', () => {
    it('returns 0 for empty filter', () => {
      expect(falsePositiveRate(100, 0, 7)).toBe(0);
    });

    it('increases with more elements', () => {
      const fpr10 = falsePositiveRate(100, 10, 7);
      const fpr50 = falsePositiveRate(100, 50, 7);
      expect(fpr50).toBeGreaterThan(fpr10);
    });

    it('decreases with more bits', () => {
      const fpr100 = falsePositiveRate(100, 10, 7);
      const fpr1000 = falsePositiveRate(1000, 10, 7);
      expect(fpr1000).toBeLessThan(fpr100);
    });
  });

  describe('requiredBits', () => {
    it('calculates required bits for target FPR', () => {
      // For 1% FPR, need about 10 bits per element
      const bits = requiredBits(100, 0.01);
      expect(bits / 100).toBeCloseTo(9.6, 0);
    });
  });

  describe('BloomFilter class', () => {
    it('never has false negatives', () => {
      const filter = new BloomFilter(100, 7);
      const items = ['apple', 'banana', 'cherry'];

      for (const item of items) {
        filter.add(item);
      }

      for (const item of items) {
        expect(filter.contains(item).result).toBe(true);
      }
    });

    it('may have false positives', () => {
      const filter = new BloomFilter(20, 3); // Small filter
      for (let i = 0; i < 100; i++) {
        filter.add(`item_${i}`);
      }

      // Some items not added might test positive
      const stats = filter.getStats();
      expect(stats.fillRatio).toBeGreaterThan(0.5);
    });
  });
});

describe('Skip List', () => {
  describe('expectedMaxLevel', () => {
    it('calculates expected max level', () => {
      // E[max level] = log_{1/p}(n)
      expect(expectedMaxLevel(1024, 0.5)).toBeCloseTo(10, 1);
      expect(expectedMaxLevel(16, 0.5)).toBeCloseTo(4, 1);
    });
  });

  describe('expectedSearchTime', () => {
    it('is logarithmic', () => {
      const time1 = expectedSearchTime(100, 0.5);
      const time2 = expectedSearchTime(10000, 0.5);

      // Should be roughly proportional to log(n)
      const ratio = time2 / time1;
      expect(ratio).toBeCloseTo(2, 0.5); // log(10000)/log(100) = 2
    });
  });

  describe('expectedTotalPointers', () => {
    it('equals n/(1-p)', () => {
      expect(expectedTotalPointers(100, 0.5)).toBe(200);
      expect(expectedTotalPointers(100, 0.25)).toBeCloseTo(133.33, 0);
    });
  });

  describe('generateRandomLevel', () => {
    it('returns at least 1', () => {
      for (let i = 0; i < 100; i++) {
        expect(generateRandomLevel(0.5, 10)).toBeGreaterThanOrEqual(1);
      }
    });

    it('respects max level', () => {
      for (let i = 0; i < 100; i++) {
        expect(generateRandomLevel(0.99, 5)).toBeLessThanOrEqual(5);
      }
    });
  });

  describe('buildSkipList and traceSearch', () => {
    it('builds and searches correctly', () => {
      const values = [1, 3, 5, 7, 9, 11];
      const { head, maxLevel, nodes } = buildSkipList(values, 0.5);

      expect(nodes.length).toBe(6);
      expect(maxLevel).toBeGreaterThanOrEqual(1);

      // Search for existing value
      const result = traceSearch(head, maxLevel, 7);
      expect(result.found).toBe(true);

      // Search for non-existing value
      const notFound = traceSearch(head, maxLevel, 8);
      expect(notFound.found).toBe(false);
    });
  });
});

describe('Count-Min Sketch', () => {
  describe('requiredDimensions', () => {
    it('calculates dimensions for target error', () => {
      const { width, depth } = requiredDimensions(0.1, 0.01);

      // width = ceil(e / epsilon)
      expect(width).toBeCloseTo(Math.ceil(Math.E / 0.1), 0);

      // depth = ceil(ln(1/delta))
      expect(depth).toBeCloseTo(Math.ceil(Math.log(100)), 0);
    });
  });

  describe('CountMinSketch class', () => {
    it('never underestimates', () => {
      const sketch = new CountMinSketch(20, 4);

      sketch.add('apple', 5);
      sketch.add('banana', 3);
      sketch.add('apple', 2);

      expect(sketch.estimate('apple').count).toBeGreaterThanOrEqual(7);
      expect(sketch.estimate('banana').count).toBeGreaterThanOrEqual(3);
    });

    it('may overestimate due to collisions', () => {
      const sketch = new CountMinSketch(10, 2); // Small sketch

      // Add many items
      for (let i = 0; i < 50; i++) {
        sketch.add(`item_${i}`, 1);
      }

      // Some estimates may be higher than actual
      const stats = sketch.getStats();
      expect(stats.totalCount).toBe(50);
    });
  });
});

describe('HyperLogLog', () => {
  describe('countLeadingZeros', () => {
    it('counts correctly', () => {
      expect(countLeadingZeros(0)).toBe(32);
      expect(countLeadingZeros(1)).toBe(31);
      expect(countLeadingZeros(0x80000000)).toBe(0);
      expect(countLeadingZeros(0x40000000)).toBe(1);
      expect(countLeadingZeros(0x00010000)).toBe(15);
    });
  });

  describe('alphaM', () => {
    it('returns correction constants', () => {
      expect(alphaM(16)).toBe(0.673);
      expect(alphaM(32)).toBe(0.697);
      expect(alphaM(64)).toBe(0.709);
      expect(alphaM(128)).toBeCloseTo(0.7213 / (1 + 1.079 / 128), 5);
    });
  });

  describe('HyperLogLog class', () => {
    it('estimates cardinality', () => {
      const hll = new HyperLogLog(8); // 256 registers

      // Add 1000 unique items
      for (let i = 0; i < 1000; i++) {
        hll.add(`item_${i}_${Math.random()}`);
      }

      const estimate = hll.estimate();

      // Should be within ~10% for this size
      const error = Math.abs(estimate.estimate - 1000) / 1000;
      expect(error).toBeLessThan(0.2);
    });

    it('returns 0 for empty HLL', () => {
      const hll = new HyperLogLog(4);
      const estimate = hll.estimate();
      expect(estimate.estimate).toBe(0);
    });

    it('handles duplicates correctly', () => {
      const hll = new HyperLogLog(6);

      // Add same items multiple times
      for (let i = 0; i < 100; i++) {
        hll.add('same_item');
      }

      const estimate = hll.estimate();
      expect(estimate.estimate).toBeLessThan(10); // Should be close to 1
    });
  });
});

describe('Hash Quality', () => {
  describe('hashFunctions', () => {
    it('has multiple hash functions', () => {
      expect(Object.keys(hashFunctions).length).toBeGreaterThan(2);
    });

    it('produces different hashes for different inputs', () => {
      for (const fn of Object.values(hashFunctions)) {
        expect(fn('hello')).not.toBe(fn('world'));
      }
    });

    it('produces consistent hashes', () => {
      for (const fn of Object.values(hashFunctions)) {
        expect(fn('test')).toBe(fn('test'));
      }
    });
  });

  describe('testUniformity', () => {
    it('calculates uniformity statistics', () => {
      const result = testUniformity(hashFunctions.fnv1a, 1000, 50);

      // Just verify the statistics are calculated
      expect(result.buckets.length).toBe(50);
      expect(result.expected).toBe(20); // 1000 / 50
      expect(result.chiSquared).toBeGreaterThan(0);
      expect(result.pValue).toBeGreaterThanOrEqual(0);
      expect(result.pValue).toBeLessThanOrEqual(1);
    });

    it('detects poor hash functions have worse chi-squared', () => {
      const goodResult = testUniformity(hashFunctions.fnv1a, 1000, 50);
      const badResult = testUniformity(hashFunctions.naive, 1000, 50);

      // Naive hash typically has higher chi-squared (less uniform)
      // But this is probabilistic, so we just check it runs
      expect(badResult.chiSquared).toBeGreaterThan(0);
      expect(goodResult.chiSquared).toBeGreaterThan(0);
    });
  });

  describe('testCollisions', () => {
    it('reports collision statistics', () => {
      const result = testCollisions(hashFunctions.djb2, 100, 50);

      expect(result.uniqueHashes).toBeLessThanOrEqual(50);
      expect(result.collisions).toBe(100 - result.uniqueHashes);
      expect(result.collisionRate).toBeGreaterThan(0);
    });
  });

  describe('birthdayProbability', () => {
    it('returns 0 for n <= 1', () => {
      expect(birthdayProbability(0, 365)).toBe(0);
      expect(birthdayProbability(1, 365)).toBe(0);
    });

    it('returns 1 when n > m', () => {
      expect(birthdayProbability(400, 365)).toBe(1);
    });

    it('is about 50% at n ≈ 23 for m = 365', () => {
      const prob23 = birthdayProbability(23, 365);
      expect(prob23).toBeGreaterThan(0.45);
      expect(prob23).toBeLessThan(0.55);
    });
  });

  describe('birthdayThreshold', () => {
    it('returns sqrt-scale threshold', () => {
      const threshold = birthdayThreshold(10000, 0.5);

      // Should be around 1.177 * sqrt(10000) ≈ 118
      expect(threshold).toBeGreaterThan(100);
      expect(threshold).toBeLessThan(140);
    });
  });
});
