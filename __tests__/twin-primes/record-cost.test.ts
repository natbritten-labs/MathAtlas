import { describe, expect, it } from 'vitest';
import { LARGEST_RECORD, estimateTestMs, fitPowerLaw, recordBits, squaringsFor, timeSquarings } from '@/lib/twin-primes/record-cost';

describe('testing a record in the browser', () => {
  it('counts the bits of the largest record: 1290000 plus the 42 bits of k', () => {
    expect(recordBits(LARGEST_RECORD)).toBe(1_290_042);
    expect(squaringsFor(0.2)).toBe(1);
  });

  it('times squarings and extrapolates to a finite, positive estimate', () => {
    const t = timeSquarings([512, 1024], 5);
    expect(t.every((x) => x.ms > 0 && Number.isFinite(x.ms))).toBe(true);
    const fit = fitPowerLaw(t);
    expect(fit.e).toBeGreaterThanOrEqual(1);
    expect(fit.e).toBeLessThanOrEqual(2.2);
    expect(estimateTestMs(LARGEST_RECORD, fit)).toBeGreaterThan(0);
    // A degenerate timing (equal sizes) falls back to the Karatsuba exponent.
    expect(fitPowerLaw([{ bits: 10, ms: 1 }, { bits: 10, ms: 1 }]).e).toBeCloseTo(1.585, 3);
  });
});
