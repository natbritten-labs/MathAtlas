import { describe, expect, it } from 'vitest';
import { niceTicks, tickDollars } from '@/components/AuctionsAndMarketDesign/shared/ink';

describe('chart ticks', () => {
  it('gives evenly spaced round ticks inside the range', () => {
    for (const [lo, hi, count] of [[0.465, 0.767, 3], [-0.37, 0.15, 6], [0, 0.018, 3], [-0.1, 0.09, 3], [0, 4000, 3]] as const) {
      const t = niceTicks(lo, hi, count);
      expect(t.length).toBeGreaterThanOrEqual(2);
      expect(t[0]).toBeGreaterThanOrEqual(lo - 1e-9);
      expect(t[t.length - 1]).toBeLessThanOrEqual(hi + 1e-9);
      const step = t[1] - t[0];
      t.forEach((v, i) => expect(v).toBeCloseTo(t[0] + i * step, 9));
      const labels = t.map(tickDollars(t));
      expect(new Set(labels).size).toBe(labels.length);
    }
    expect(niceTicks(0.465, 0.767, 3)).toEqual([0.5, 0.6, 0.7]);
  });
});
