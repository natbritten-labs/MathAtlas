import { describe, expect, it } from 'vitest';
import { consecutivePowerful } from '@/lib/abc/radical';
import { ELKIES_HALL, hallPair, hallSearch, isPowerfulBig, pellPowerfulPair, pellSolutions, powerGaps } from '@/lib/abc/powers';

describe('gaps between perfect powers', () => {
  it('has gap 1 only at 8, 9 (Catalan, Mihăilescu)', () => {
    const g = powerGaps(1_000_000, 10);
    expect(g.get(1)!.map(([u, v]) => [u.value, v.value])).toEqual([[8, 9]]);
    // gap 2: 25 and 27 (Fermat: the only solution of y² + 2 = x³)
    expect(g.get(2)!.map(([u, v]) => [u.value, v.value])).toEqual([[25, 27]]);
    expect(g.get(3)!.some(([u, v]) => u.value === 1 || v.value - u.value !== 3)).toBe(false);
  });
});

describe('Hall’s conjecture', () => {
  it('verifies Elkies’s record exactly', () => {
    const p = hallPair(BigInt(ELKIES_HALL.x), BigInt(ELKIES_HALL.y));
    expect(p.k).toBe(BigInt(ELKIES_HALL.k));
    expect(p.ratio).toBeCloseTo(46.6, 1);
  });

  it('finds the small near-misses, including 5234³ − 378661²', () => {
    const found = hallSearch(2, 10_000, 1);
    expect(found.every((p) => p.k !== BigInt(0) && p.ratio >= 1)).toBe(true);
    const x5234 = found.find((p) => p.x === BigInt(5234));
    expect(x5234?.y).toBe(BigInt(378661));
    expect(x5234!.ratio).toBeGreaterThan(4);
    const best = found.reduce((m, p) => (p.ratio > m.ratio ? p : m));
    expect(best.x).toBe(BigInt(5234));
  });

  it('skips perfect squares and handles empty ranges', () => {
    expect(hallSearch(4, 5, 0)).toEqual([]);
    expect(hallSearch(10, 3)).toEqual([]);
  });
});

describe('consecutive powerful numbers', () => {
  it('gets (8, 9), (288, 289), (9800, 9801), … from x² − 8y² = 1', () => {
    const pairs = pellSolutions(8, [3, 1], 4).map(pellPowerfulPair);
    expect(pairs.map(([u, v]) => [Number(u), Number(v)])).toEqual([
      [8, 9],
      [288, 289],
      [9800, 9801],
      [332928, 332929],
    ]);
    for (const [u, v] of pellSolutions(8, [3, 1], 8).map(pellPowerfulPair)) {
      expect(v - u).toBe(BigInt(1));
      expect(isPowerfulBig(u) && isPowerfulBig(v)).toBe(true);
    }
  });

  it('agrees with the sieve below a million and finds no three in a row', () => {
    const sieved = consecutivePowerful(1_000_000);
    expect(sieved.length).toBeGreaterThan(5);
    for (const [u, v] of sieved) expect(isPowerfulBig(BigInt(u)) && isPowerfulBig(BigInt(v))).toBe(true);
    for (let i = 1; i < sieved.length; i++) expect(sieved[i][0]).not.toBe(sieved[i - 1][1]);
    expect(isPowerfulBig(BigInt(12))).toBe(false);
  });
});
