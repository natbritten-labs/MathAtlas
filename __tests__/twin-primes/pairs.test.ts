import { describe, expect, it } from 'vitest';
import { classify, residueTable, tripleMultipleOfThree, twinPairsIn, twinResidues, ulamCoords } from '@/lib/twin-primes/pairs';

describe('twin pairs', () => {
  it('lists the first pairs and the first pair above a million', () => {
    expect(twinPairsIn(0, 75)).toEqual([3, 5, 11, 17, 29, 41, 59, 71]);
    expect(twinPairsIn(1_000_000, 1_000_040)).toEqual([1_000_037]);
    expect(twinPairsIn(10, 2)).toEqual([]);
  });

  it('puts every pair after (3, 5) around a multiple of 6', () => {
    for (const p of twinPairsIn(5, 200_000)) expect((p + 1) % 6).toBe(0);
  });

  it('classifies numbers, with the share of twin primes the narration quotes', () => {
    const share = (N: number) => {
      const k = classify(N);
      let primes = 0;
      let twins = 0;
      for (let n = 2; n <= N; n++) {
        if (k[n] !== 'composite') primes++;
        if (k[n] === 'twin') twins++;
      }
      return twins / primes;
    };
    expect(share(100)).toBeCloseTo(15 / 25, 12);
    expect(share(1e5)).toBeGreaterThan(0.25);
    expect(share(1e5)).toBeLessThan(0.26);
    const k = classify(13);
    expect(k[11]).toBe('twin');
    expect(k[13]).toBe('twin');
    expect(k[1]).toBe('unit');
    expect(k[9]).toBe('composite');
    expect(classify(-1)).toHaveLength(1);
  });

  it('walks the Ulam spiral one step at a time', () => {
    expect(ulamCoords(1)).toEqual([0, 0]);
    expect(ulamCoords(2)).toEqual([1, 0]);
    expect(ulamCoords(3)).toEqual([1, 1]);
    expect(ulamCoords(5)).toEqual([-1, 1]);
    expect(ulamCoords(9)).toEqual([1, -1]);
    const seen = new Set<string>();
    for (let n = 1; n < 10_000; n++) {
      const [x, y] = ulamCoords(n);
      const [u, v] = ulamCoords(n + 1);
      expect(Math.abs(x - u) + Math.abs(y - v), `n = ${n}`).toBe(1);
      seen.add(`${x},${y}`);
    }
    expect(seen.size).toBe(9999);
  });
});

describe('residue classes', () => {
  it('finds where twin pairs can start', () => {
    expect(twinResidues(6)).toEqual([5]);
    expect(twinResidues(30)).toEqual([11, 17, 29]);
    expect(twinResidues(210)).toHaveLength(15);
    expect(twinResidues(10)).toEqual([1, 7, 9]);
  });

  it('counts primes and twin starts by class mod 6', () => {
    const rows = residueTable(6, 1_000_000);
    expect(rows[1].primes + rows[5].primes + rows[2].primes + rows[3].primes).toBe(78_498);
    expect(rows[5].twinStarts + rows[3].twinStarts).toBe(8169);
    expect(rows[3].twinStarts).toBe(1);
    expect(rows[1].twinStarts).toBe(0);
    expect(rows[0].blocked && rows[2].blocked && rows[3].blocked && rows[4].blocked).toBe(true);
  });

  it('finds the multiple of 3 in p, p + 2, p + 4', () => {
    for (let p = 3; p < 500; p += 2) {
      const off = tripleMultipleOfThree(p);
      expect((p + off) % 3).toBe(0);
    }
  });
});
