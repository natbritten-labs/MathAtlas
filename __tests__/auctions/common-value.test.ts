import { describe, expect, it } from 'vitest';
import { jarTally, winnersCurseBias } from '@/lib/auctions-and-market-design/common-value';
import { mean, mulberry32 } from '@/lib/auctions-and-market-design/random';

describe('jar of coins tally', () => {
  it('keeps every estimate unbiased while the winning ones overshoot', () => {
    const t = jarTally(mulberry32(5), 8, 10, 20000);
    expect(t.errors).toHaveLength(160000);
    expect(mean(t.errors)).toBeCloseTo(0, 1);
    expect(mean(t.winningErrors)).toBeCloseTo(winnersCurseBias(8, 10), 1);
    jarTally(mulberry32(1), 2, 0, 3, t);
    expect(t.winningErrors).toHaveLength(20003);
  });

  it('has no curse with one bidder or no noise', () => {
    expect(mean(jarTally(mulberry32(2), 1, 10, 5000).winningErrors)).toBeCloseTo(0, 0);
    expect(jarTally(mulberry32(2), 6, 0, 10).winningErrors.every((x) => x === 0)).toBe(true);
  });
});
