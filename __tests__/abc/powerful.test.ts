import { describe, expect, it } from 'vitest';
import { MAX_POWERFUL_N, pellForm, powerfulData, predictedPowerful } from '@/lib/abc/powerful';

describe('powerful numbers', () => {
  it('matches the Bateman–Grosswald two-term count closely', () => {
    for (const N of [10_000, 100_000, 1_000_000]) {
      const count = powerfulData(N).list.length;
      expect(Math.abs(count - predictedPowerful(N)) / Math.sqrt(N), `N = ${N}`).toBeLessThan(0.05);
      // The one-term count overshoots: the second term is negative.
      expect(predictedPowerful(N, 1)).toBeGreaterThan(count);
    }
  });

  it('finds the consecutive pairs and their Pell equations', () => {
    const { pairs } = powerfulData(400_000);
    expect(pairs.slice(0, 4)).toEqual([
      [8, 9],
      [288, 289],
      [675, 676],
      [9800, 9801],
    ]);
    expect(pellForm([288, 289])).toEqual({ x: 17, d: 2, y: 12, sign: 1 });
    expect(pellForm([675, 676])).toEqual({ x: 26, d: 3, y: 15, sign: 1 });
    // 332928 = 2·408², 332929 = 577²
    expect(pairs.some(([m]) => m === 332928)).toBe(true);
    for (const pr of pairs) {
      const f = pellForm(pr);
      if (f) expect(f.x * f.x - f.d * f.y * f.y).toBe(f.sign);
    }
  });

  it('clamps N', () => {
    expect(powerfulData(Number.NaN).list).toEqual([1]);
    expect(powerfulData(1e12).N).toBe(MAX_POWERFUL_N);
    expect(predictedPowerful(-1)).toBe(0);
  });
});
