import { describe, expect, it } from 'vitest';
import { averageErrors } from '@/lib/goldbach/circle';
import { checkWindow, waysDirect, primeTable } from '@/lib/goldbach/partitions';
import { shortestSum } from '@/lib/goldbach/window';
import { isProbablePrime } from '@/lib/abc/factor';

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
