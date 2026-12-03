import { describe, it, expect } from 'vitest';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import { TRACY_WIDOM_MOMENTS, logLogSlope } from '@/components/RandomMatrix/TracyWidom/edge';
import {
  lisScale,
  longestIncreasingLength,
  longestIncreasingSubsequence,
  randomPermutation,
} from '@/components/RandomMatrix/Everywhere/lis';
import {
  diagonalPassageTime,
  exponential,
  limitShapeY,
  passageScale,
  passageTimes,
} from '@/components/RandomMatrix/Everywhere/growth';

/**
 * The claim this lesson makes is that two problems with no matrix in them
 * produce the Tracy-Widom distribution. That is only worth saying if the
 * centring constants, the scaling exponents and the resulting moments are all
 * checked, so all three are checked here.
 *
 * Where the measured numbers do not reach the theory — and for the longest
 * increasing subsequence the exponent fit does not — the test asserts the
 * measured behaviour and the direction of travel rather than the limit, and the
 * lesson says the same thing in prose.
 */

const TW2 = TRACY_WIDOM_MOMENTS[2];

describe('patience sorting', () => {
  it('agrees with a brute-force longest increasing subsequence', () => {
    // The O(n^2) dynamic program is obviously correct and hopelessly slow; the
    // O(n log n) algorithm the demo uses has to match it exactly.
    const brute = (sequence: readonly number[]) => {
      const best = sequence.map(() => 1);
      for (let i = 0; i < sequence.length; i++) {
        for (let j = 0; j < i; j++) {
          if (sequence[j] < sequence[i]) best[i] = Math.max(best[i], best[j] + 1);
        }
      }
      return sequence.length === 0 ? 0 : Math.max(...best);
    };

    const random = makeSeededRandom(4);
    for (let trial = 0; trial < 300; trial++) {
      const n = 2 + Math.floor(random() * 40);
      const permutation = randomPermutation(n, random);
      expect(longestIncreasingLength(permutation)).toBe(brute(permutation));
    }
  });

  it('handles the extreme cases exactly', () => {
    const ascending = Array.from({ length: 50 }, (_, i) => i);
    expect(longestIncreasingLength(ascending)).toBe(50);
    const descending = [...ascending].reverse();
    expect(longestIncreasingLength(descending)).toBe(1);
    expect(longestIncreasingLength([])).toBe(0);
  });

  it('returns a subsequence that is genuinely increasing and of the right length', () => {
    const random = makeSeededRandom(8);
    for (let trial = 0; trial < 200; trial++) {
      const permutation = randomPermutation(60, random);
      const indices = longestIncreasingSubsequence(permutation);
      expect(indices.length).toBe(longestIncreasingLength(permutation));
      for (let i = 1; i < indices.length; i++) {
        expect(indices[i]).toBeGreaterThan(indices[i - 1]);
        expect(permutation[indices[i]]).toBeGreaterThan(permutation[indices[i - 1]]);
      }
    }
  });

  it('shuffles uniformly', () => {
    // If Fisher-Yates were biased the whole demo would be measuring the bug.
    // Every value must land in every position equally often.
    const random = makeSeededRandom(20);
    const n = 6;
    const counts = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const trials = 60000;
    for (let t = 0; t < trials; t++) {
      const permutation = randomPermutation(n, random);
      for (let i = 0; i < n; i++) counts[i][permutation[i]]++;
    }
    const expectedCount = trials / n;
    for (let i = 0; i < n; i++) {
      for (let v = 0; v < n; v++) {
        expect(Math.abs(counts[i][v] - expectedCount) / expectedCount).toBeLessThan(0.06);
      }
    }
  }, 30000);
});

describe('the longest increasing subsequence follows Tracy–Widom', () => {
  const lengths = (n: number, trials: number, seed: number) => {
    const random = makeSeededRandom(seed);
    const out: number[] = [];
    for (let t = 0; t < trials; t++) out.push(longestIncreasingLength(randomPermutation(n, random)));
    return out;
  };

  it('concentrates at 2 sqrt(n), approaching from below', () => {
    // Measured ratios: 0.940, 0.962, 0.976, 0.984 at n = 2,500 to 160,000.
    // The approach is slow and monotone, and the lesson says so.
    const ratios = [2500, 10000, 40000].map((n) => {
      const mean = moments(lengths(n, 800, 9090 + n)).mean;
      return mean / (2 * Math.sqrt(n));
    });
    for (const ratio of ratios) {
      expect(ratio).toBeGreaterThan(0.9);
      expect(ratio).toBeLessThan(1);
    }
    expect(ratios[1]).toBeGreaterThan(ratios[0]);
    expect(ratios[2]).toBeGreaterThan(ratios[1]);
  }, 60000);

  it('has a spread that settles onto the Tracy–Widom scale after dividing by n^(1/6)', () => {
    // This is the sharp form of the n^(1/6) claim, and it is the one that works:
    // sd / n^(1/6) measured 0.843, 0.879, 0.895, 0.903 across n = 2,500 to
    // 160,000, against sqrt(0.8132) = 0.9018.
    const target = Math.sqrt(TW2.variance);
    const ratio = (n: number, trials: number) =>
      Math.sqrt(moments(lengths(n, trials, 9090 + n)).variance) / Math.pow(n, 1 / 6);
    const small = ratio(2500, 1500);
    const large = ratio(40000, 700);
    expect(small).toBeLessThan(target);
    expect(large).toBeGreaterThan(small);
    expect(Math.abs(large - target)).toBeLessThan(0.06);
  }, 120000);

  it('gives a crude exponent fit above 1/6 that falls as n grows — reported, not hidden', () => {
    // Fitting log(sd) against log(n) over a range this short mixes the exponent
    // with the still-moving constant, so the fit comes out near 0.18-0.20 rather
    // than 0.167. The honest statement is that it is decreasing toward 1/6, and
    // that is what is asserted.
    const points = [2500, 10000, 40000].map((n) => ({
      x: n,
      y: Math.sqrt(moments(lengths(n, 900, 9090 + n)).variance),
    }));
    const overall = logLogSlope(points);
    const firstSegment = Math.log(points[1].y / points[0].y) / Math.log(points[1].x / points[0].x);
    const lastSegment = Math.log(points[2].y / points[1].y) / Math.log(points[2].x / points[1].x);
    expect(overall).toBeGreaterThan(1 / 6);
    expect(overall).toBeLessThan(0.24);
    expect(lastSegment).toBeLessThan(firstSegment);
  }, 60000);

  it('matches the Tracy–Widom moments at large n', () => {
    // At n = 160,000 over 900 shuffles: mean -1.7657 against -1.7711, variance
    // 0.8145 against 0.8132. Both within a percent.
    const random = makeSeededRandom(9090 + 160000);
    const scaled: number[] = [];
    for (let t = 0; t < 700; t++) {
      scaled.push(lisScale(longestIncreasingLength(randomPermutation(160000, random)), 160000));
    }
    const m = moments(scaled);
    expect(Math.abs(m.mean - TW2.mean)).toBeLessThan(0.12);
    expect(Math.abs(m.variance - TW2.variance)).toBeLessThan(0.12);
    // Skewed the same way, and clearly not symmetric.
    expect(m.skewness).toBeGreaterThan(0.05);
  }, 180000);
});

describe('corner growth', () => {
  it('draws exponential waiting times with the right mean and variance', () => {
    const random = makeSeededRandom(3);
    const values = Array.from({ length: 200000 }, () => exponential(random));
    const m = moments(values);
    expect(m.mean).toBeCloseTo(1, 1);
    expect(m.variance).toBeCloseTo(1, 1);
    // Exponential skewness is exactly 2 — the marker for this universality class.
    expect(m.skewness).toBeGreaterThan(1.85);
    expect(m.skewness).toBeLessThan(2.15);
  });

  it('computes the same diagonal time both ways', () => {
    // The memory-light routine and the full table must agree exactly, or the
    // animation and the statistics are showing different processes.
    for (const size of [5, 20, 60]) {
      const full = passageTimes(size, makeSeededRandom(11 + size));
      const cheap = diagonalPassageTime(size, makeSeededRandom(11 + size));
      expect(cheap).toBeCloseTo(full[(size - 1) * size + (size - 1)], 9);
    }
  });

  it('grows like 4n along the diagonal', () => {
    // Measured ratios of mean T(n,n) to 4n: 0.920, 0.950, 0.967, 0.980 at
    // n = 50, 100, 200, 400 — monotone and heading for 1.
    const ratios = [50, 100, 200].map((n) => {
      const random = makeSeededRandom(606 + n);
      const trials = n <= 100 ? 400 : 200;
      let total = 0;
      for (let t = 0; t < trials; t++) total += diagonalPassageTime(n, random);
      return total / trials / (4 * n);
    });
    for (const ratio of ratios) {
      expect(ratio).toBeGreaterThan(0.88);
      expect(ratio).toBeLessThan(1);
    }
    expect(ratios[1]).toBeGreaterThan(ratios[0]);
    expect(ratios[2]).toBeGreaterThan(ratios[1]);
  }, 60000);

  it('settles onto the limit shape (sqrt x + sqrt y)^2', () => {
    // T(i, j) divided by the predicted shape, measured on a 500x500 grid:
    // 0.928 at (100,100), 0.959 at (200,200), 0.978 at (400,400) and 0.987 at
    // (499,499). Converging to 1 along the diagonal and off it alike.
    const size = 500;
    const table = passageTimes(size, makeSeededRandom(11));
    const ratio = (i: number, j: number) =>
      table[i * size + j] / (Math.sqrt(i + 1) + Math.sqrt(j + 1)) ** 2;
    const near = ratio(100, 100);
    const far = ratio(400, 400);
    expect(near).toBeGreaterThan(0.85);
    expect(far).toBeGreaterThan(near);
    expect(far).toBeLessThan(1.02);
    // Away from the diagonal too.
    expect(ratio(100, 400)).toBeGreaterThan(0.9);
    expect(ratio(100, 400)).toBeLessThan(1.05);
  }, 30000);

  it('has a limit shape that agrees with the 4n law on the diagonal', () => {
    // Two statements that must be consistent: the shape at time t reaches
    // (n, n) exactly when t = 4n. If either constant were wrong this fails.
    for (const n of [10, 100, 1000]) {
      expect(limitShapeY(n, 4 * n)).toBeCloseTo(n, 8);
    }
    // And the shape is decreasing in x, reaching zero at x = t.
    expect(limitShapeY(400, 400)).toBeCloseTo(0, 12);
    expect(limitShapeY(50, 400)).toBeGreaterThan(limitShapeY(200, 400));
  });

  it('fluctuates like n^(1/3), not n^(1/2)', () => {
    // Measured exponent 0.350 over n = 40 to 640 against a predicted 1/3.
    const points = [40, 80, 160, 320].map((n) => {
      const random = makeSeededRandom(70 + n);
      const trials = n <= 160 ? 500 : 250;
      const times: number[] = [];
      for (let t = 0; t < trials; t++) times.push(diagonalPassageTime(n, random));
      return { x: n, y: Math.sqrt(moments(times).variance) };
    });
    const slope = logLogSlope(points);
    expect(slope).toBeGreaterThan(0.26);
    expect(slope).toBeLessThan(0.42);
    // And decisively not the exponent for a sum of independent waiting times.
    expect(Math.abs(slope - 1 / 3)).toBeLessThan(Math.abs(slope - 0.5));
  }, 60000);

  it('lands on the Tracy–Widom moments once rescaled', () => {
    // This is the punchline of the lesson, and it reproduces well: at n = 100
    // over 6,000 growths the rescaled sample gave mean -1.7518, variance 0.7782
    // and skewness 0.2569 against Tracy-Widom's -1.7711, 0.8132 and 0.2241.
    const random = makeSeededRandom(4321 + 100);
    const scaled: number[] = [];
    for (let t = 0; t < 3000; t++) scaled.push(passageScale(diagonalPassageTime(100, random), 100));
    const m = moments(scaled);
    expect(Math.abs(m.mean - TW2.mean)).toBeLessThan(0.1);
    expect(Math.abs(m.variance - TW2.variance)).toBeLessThan(0.1);
    expect(m.skewness).toBeGreaterThan(0.1);
    expect(m.skewness).toBeLessThan(0.45);
  }, 60000);

  it('produces the same law as the longest increasing subsequence', () => {
    // The two demos on this page are unrelated problems. Their rescaled
    // distributions must nonetheless agree with each other, not merely each with
    // a table of constants — this compares them directly.
    const growthRandom = makeSeededRandom(4321 + 100);
    const growth: number[] = [];
    for (let t = 0; t < 2000; t++) {
      growth.push(passageScale(diagonalPassageTime(100, growthRandom), 100));
    }
    const shuffleRandom = makeSeededRandom(9090 + 40000);
    const shuffles: number[] = [];
    for (let t = 0; t < 700; t++) {
      shuffles.push(lisScale(longestIncreasingLength(randomPermutation(40000, shuffleRandom)), 40000));
    }
    const a = moments(growth);
    const b = moments(shuffles);
    expect(Math.abs(a.mean - b.mean)).toBeLessThan(0.15);
    expect(Math.abs(a.variance - b.variance)).toBeLessThan(0.15);
  }, 120000);
});
