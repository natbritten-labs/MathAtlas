import { describe, expect, it } from 'vitest';
import { baseFromRate, claimedRate, crossoverLog2n, ppszRate, schoningRate } from '@/lib/complexity/bounds';

describe('bounds', () => {
  it('Schöning: (4/3)^n for 3-SAT', () => {
    expect(baseFromRate(schoningRate(3))).toBeCloseTo(4 / 3, 10);
  });

  it('PPSZ: 2 ln 2 − 1 for 3-SAT, about 1.307^n', () => {
    expect(ppszRate(3)).toBeCloseTo(2 * Math.log(2) - 1, 5);
    expect(baseFromRate(ppszRate(3))).toBeCloseTo(1.307, 3);
  });

  it('PPSZ beats Schöning and both tend to brute force as k grows', () => {
    for (const k of [3, 4, 5, 6, 8]) expect(ppszRate(k)).toBeLessThan(schoningRate(k));
    expect(ppszRate(4)).toBeGreaterThan(ppszRate(3));
    // rate ≈ 1 − (π²/6)/(k − 1) for large k
    expect(ppszRate(50)).toBeCloseTo(1 - Math.PI ** 2 / 6 / 49, 2);
  });

  it('claimed rates fall to zero, slowly', () => {
    expect(claimedRate('sparse', 16)).toBeCloseTo(0.25, 10);
    expect(claimedRate('manuscript', 16)).toBeCloseTo(1, 10);
    expect(claimedRate('lean', 65536)).toBeCloseTo(1, 10);
    expect(claimedRate('lean', 1e6)).toBeLessThan(claimedRate('lean', 1e5));
  });

  it('crossovers with brute force (c = 1)', () => {
    // manuscript: log L = √L at L = 16, i.e. n = 65 536
    expect(crossoverLog2n('manuscript', 1)).toBeCloseTo(16, 6);
    // Lean: (log L)² = √L at L = 65 536, i.e. n = 2^65536
    expect(crossoverLog2n('lean', 1)).toBeCloseTo(65536, 3);
    expect(crossoverLog2n('sparse', 1)).toBe(2);
  });

  it('crossovers with PPSZ come much later', () => {
    expect(crossoverLog2n('lean', ppszRate(3))).toBeGreaterThan(65536 * 10);
    expect(crossoverLog2n('sparse', ppszRate(3))).toBeCloseTo(1 / ppszRate(3) ** 2, 6);
  });
});
