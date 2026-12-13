import { describe, expect, it } from 'vitest';
import {
  applyRule,
  continueCantorCheck,
  diagonalOf,
  diagonalReport,
  diagonalSet,
  expansionText,
  sameNumber,
  sameSequence,
  sampleRows,
  setText,
  startCantorCheck,
  trapRows,
  valueOf,
} from '@/lib/proofs/diagonal';
import { seededRandom } from '@/lib/topology/plane-curves';

describe('Cantor’s diagonal on lists', () => {
  it('evaluates expansions exactly, and 0.4999… = 0.5000…', () => {
    expect(valueOf({ digits: [5], tail: 0 }, 10)).toEqual({ num: BigInt(45), den: BigInt(90) });
    expect(sameNumber({ digits: [4], tail: 9 }, { digits: [5], tail: 0 }, 10)).toBe(true);
    expect(sameNumber({ digits: [0], tail: 1 }, { digits: [1], tail: 0 }, 2)).toBe(true);
    expect(sameNumber({ digits: [3], tail: 3 }, { digits: [], tail: 3 }, 10)).toBe(true);
    expect(sameSequence({ digits: [4], tail: 9 }, { digits: [5], tail: 0 })).toBe(false);
    expect(expansionText({ digits: [1, 2], tail: 7 })).toBe('0.12777…');
  });

  it('always differs from row i at position i, under every rule', () => {
    const rand = seededRandom(9);
    for (let trial = 0; trial < 50; trial++) {
      const n = 1 + (trial % 10);
      for (const [base, rule] of [
        [2, 'flip'],
        [10, 'nine-minus'],
        [10, 'five-four'],
      ] as const) {
        const rows = sampleRows(n, base, rand);
        const r = diagonalReport(rows, rule, base);
        expect(r.differsOnDiagonal.every(Boolean)).toBe(true);
        for (const row of rows) expect(sameSequence(row, r.diagonal)).toBe(false);
        if (rule === 'five-four') {
          expect(r.equalAsNumbers).toEqual([]);
          expect(r.twoExpansions).toBe(false);
        }
      }
    }
  });

  it('springs the 0.4999… trap for the rule 9 − d, and not for 5/4', () => {
    for (const n of [2, 5, 10]) {
      const rows = trapRows(n);
      const bad = diagonalReport(rows, 'nine-minus', 10);
      expect(expansionText(bad.diagonal).startsWith('0.4' + '9'.repeat(n - 1))).toBe(true);
      expect(bad.equalAsNumbers).toEqual([0]);
      expect(bad.twoExpansions).toBe(true);
      expect(diagonalReport(rows, 'five-four', 10).equalAsNumbers).toEqual([]);
    }
    expect(trapRows(1)).toHaveLength(2);
    const binary = diagonalReport(trapRows(4, 2), 'flip', 2);
    expect(expansionText(binary.diagonal)).toBe('0.0111111…');
    expect(binary.equalAsNumbers).toEqual([0]);
  });

  it('applies the rules', () => {
    expect([0, 1].map((d) => applyRule('flip', d))).toEqual([1, 0]);
    expect(applyRule('nine-minus', 9)).toBe(0);
    expect([5, 0, 9].map((d) => applyRule('five-four', d))).toEqual([4, 5, 5]);
    expect(diagonalOf([], 'five-four')).toEqual({ digits: [], tail: 5 });
  });
});

describe('Cantor’s theorem on a finite set', () => {
  it('computes the diagonal set', () => {
    // f(0) = {0}, f(1) = ∅, f(2) = {0, 1}: D = {1, 2}
    expect(diagonalSet([0b001, 0b000, 0b011])).toBe(0b110);
    expect(setText(0b110, 3, ['a', 'b', 'c'])).toBe('{b, c}');
    expect(setText(0, 3, ['a', 'b', 'c'])).toBe('∅');
  });

  it('no map A → P(A) hits its diagonal set, checked over every map for |A| ≤ 4', () => {
    for (const n of [1, 2, 3, 4]) {
      let s = startCantorCheck(n);
      while (s.next < s.total) s = continueCantorCheck(s, 10_000);
      expect(s.total).toBe(2 ** (n * n));
      expect(s.hits).toBe(0);
    }
  });

  it('caps the set size and samples |A| = 5', () => {
    const s = startCantorCheck(99);
    expect(s.n).toBe(5);
    expect(s.total).toBe(2 ** 25);
    const part = continueCantorCheck({ ...s, next: s.total - 100_000 }, 100_000);
    expect(part.next).toBe(s.total);
    expect(part.hits).toBe(0);
  });
});
