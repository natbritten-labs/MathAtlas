import { describe, expect, it } from 'vitest';
import { HIT_CYCLES, MISS_CYCLES, leakString, spectreRound } from '@/lib/computers/spectre';

describe('the Spectre model', () => {
  it('a trained predictor leaks the secret byte through the cache', () => {
    const r = spectreRound({ trainings: 5, secret: 83, mitigation: 'none' });
    expect(r.predictedInBounds).toBe(true);
    expect(r.speculated).toBe(true);
    expect(r.recovered).toBe(83);
    expect(r.timings.filter((t) => t === HIT_CYCLES)).toHaveLength(1);
    expect(r.timings.filter((t) => t === MISS_CYCLES)).toHaveLength(255);
  });
  it('an untrained predictor does not speculate past the check', () => {
    const r = spectreRound({ trainings: 0, secret: 83, mitigation: 'none' });
    expect(r.predictedInBounds).toBe(false);
    expect(r.recovered).toBeNull();
    expect(spectreRound({ trainings: 1, secret: 83, mitigation: 'none' }).recovered).toBe(83);
  });
  it('a fence stops the leak', () => {
    expect(spectreRound({ trainings: 10, secret: 83, mitigation: 'fence' }).recovered).toBeNull();
    expect(spectreRound({ trainings: 10, secret: 83, mitigation: 'no-speculation' }).recovered).toBeNull();
  });
  it('leaks a string byte by byte', () => {
    expect(leakString('Hi!', 3, 'none')).toBe('Hi!');
    expect(leakString('Hi!', 3, 'fence')).toBe('···');
  });
});
