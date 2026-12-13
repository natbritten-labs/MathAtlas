import { describe, expect, it } from 'vitest';
import { INPUTS, PROGRAMS, collatzSteps, defaultOracle, diagonalRow, firstDifference, goldbachCounterexample, oracleErrors, trueTable } from '@/lib/proofs/halting';

describe('the halting table', () => {
  it('settles the programs it can', () => {
    const t = trueTable();
    expect(t).toHaveLength(PROGRAMS.length);
    expect(t[0].every((v) => v.behaviour === 'halts')).toBe(true);
    expect(t[1].every((v) => v.behaviour === 'loops')).toBe(true);
    expect(t[2].map((v) => v.behaviour)).toEqual(['halts', 'loops', 'halts', 'loops', 'halts', 'loops']);
    expect(t[3].every((v) => v.behaviour === 'halts')).toBe(true);
    expect(t[4].map((v) => v.behaviour)).toEqual(['halts', 'halts', 'halts', 'halts', 'loops', 'loops']);
    expect(t[5].every((v) => v.behaviour === 'open')).toBe(true);
  });

  it('runs Collatz and Goldbach', () => {
    expect(collatzSteps(1)).toBe(0);
    expect(collatzSteps(6)).toBe(8);
    expect(collatzSteps(27)).toBe(111);
    expect(collatzSteps(27, 50)).toBeNull();
    expect(goldbachCounterexample(4, 10_000)).toBeNull();
  });

  it('the diagonal row differs from every row on the diagonal, whatever the table says', () => {
    const truth = trueTable();
    const oracle = defaultOracle(truth);
    expect(oracleErrors(oracle, truth)).toEqual([]);
    for (let trial = 0; trial < 64; trial++) {
      const o = oracle.map((row, i) => row.map((v, j) => (i === j ? Boolean((trial >> i) & 1) : v)));
      const d = diagonalRow(o);
      for (let k = 0; k < INPUTS; k++) {
        expect(d[k]).toBe(!o[k][k]);
        expect(firstDifference(o, k)).toBeLessThanOrEqual(k);
        expect(firstDifference(o, k)).toBeGreaterThanOrEqual(0);
      }
    }
    const flipped = oracle.map((r) => r.slice());
    flipped[1][0] = true;
    expect(oracleErrors(flipped, truth)).toEqual([[1, 0]]);
  });
});
