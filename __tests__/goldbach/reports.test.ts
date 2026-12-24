import { describe, expect, it } from 'vitest';
import { averageErrors } from '@/lib/goldbach/circle';
import { checkWindow, waysDirect, primeTable } from '@/lib/goldbach/partitions';
import { shortestSum } from '@/lib/goldbach/window';
import { isProbablePrime } from '@/lib/abc/factor';
import { fairStride } from '@/components/Goldbach/shared/counts';

describe('checking a window', () => {
  it('finds the same hardest number as trying every prime', () => {
    const start = 1_000_000;
    const table = primeTable(start + 4000);
    let hardest = { n: 0, p: 0 };
    for (let n = start; n < start + 4000; n += 2) {
      let p = 2;
      while (!(table[p] && table[n - p])) p++;
      if (p > hardest.p) hardest = { n, p };
    }
    expect(checkWindow(start, 2000)).toEqual({ checked: 2000, hardest, missed: 0 });
  });
});

describe('averaging the errors', () => {
  it('never rules out more from size alone than from the true errors', () => {
    for (const N of [512, 2048])
      for (const Q of [1, 6, 14, 24]) {
        const r = averageErrors(N, Q);
        expect(r.provable).toBeGreaterThanOrEqual(r.actual - 1e-6);
        expect(r.provable).toBeLessThanOrEqual(r.numbers);
      }
  });
});

describe('the shortest sum', () => {
  it('agrees with a search over all short sums up to 3000', () => {
    const N = 3000;
    const table = primeTable(N);
    const ways = waysDirect(N);
    for (let n = 2; n <= N; n++) {
      const best = table[n] ? 1 : ways[n] || (n % 2 && table[n - 2]) ? 2 : 3;
      const parts = shortestSum(BigInt(n))!;
      expect(parts.length, String(n)).toBe(best);
      expect(parts.reduce((a, b) => a + b)).toBe(BigInt(n));
      expect(parts.every((p) => isProbablePrime(p))).toBe(true);
    }
    expect(shortestSum(BigInt(1))).toBeNull();
  });
});

describe('thinning a scatter', () => {
  it('keeps the bands of the comet in proportion', () => {
    for (const count of [500, 20_000, 50_000, 70_000, 100_000]) {
      const step = 2 * fairStride(count, 8000);
      const shown = Array.from({ length: Math.floor((2 * count) / step) }, (_, i) => 200 + i * step);
      expect(shown.length).toBeLessThanOrEqual(8000);
      for (const p of [3, 5, 7, 11]) expect(shown.filter((n) => n % p === 0).length / shown.length).toBeCloseTo(1 / p, 1);
    }
  });
});
