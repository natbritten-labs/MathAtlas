import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  alignTable,
  applyOps,
  cellAt,
  editDistance,
  lcsLength,
  opsCost,
  randomString,
  tableResult,
  traceback,
} from '@/lib/complexity/edit-distance';

function naiveEdit(s: string, t: string): number {
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  return Math.min(
    naiveEdit(s.slice(1), t.slice(1)) + (s[0] === t[0] ? 0 : 1),
    naiveEdit(s.slice(1), t) + 1,
    naiveEdit(s, t.slice(1)) + 1
  );
}

function naiveLcs(s: string, t: string): number {
  if (!s.length || !t.length) return 0;
  if (s[0] === t[0]) return 1 + naiveLcs(s.slice(1), t.slice(1));
  return Math.max(naiveLcs(s.slice(1), t), naiveLcs(s, t.slice(1)));
}

describe('edit distance', () => {
  it('matches known values', () => {
    expect(editDistance('INTENTION', 'EXECUTION')).toBe(5);
    expect(editDistance('KITTEN', 'SITTING')).toBe(3);
    expect(editDistance('', 'ABC')).toBe(3);
    expect(editDistance('ABC', 'ABC')).toBe(0);
  });

  it('agrees with a naive recursion on 300 random short strings', () => {
    const rng = mulberry32(1974);
    for (let trial = 0; trial < 300; trial++) {
      const s = randomString(Math.floor(rng() * 7), rng, 'ACG');
      const t = randomString(Math.floor(rng() * 7), rng, 'ACG');
      expect(editDistance(s, t)).toBe(naiveEdit(s, t));
    }
  });

  it('traceback ops replay s into t at cost equal to the distance', () => {
    const rng = mulberry32(1966);
    for (let trial = 0; trial < 300; trial++) {
      const s = randomString(Math.floor(rng() * 15), rng);
      const t = randomString(Math.floor(rng() * 15), rng);
      const table = alignTable(s, t, 'edit');
      const { ops, path } = traceback(table);
      expect(applyOps(s, t, ops)).toBe(t);
      expect(opsCost(ops)).toBe(tableResult(table));
      expect(path[0]).toEqual([0, 0]);
      expect(path[path.length - 1]).toEqual([s.length, t.length]);
      // each match is a real match, each substitution a real mismatch
      for (const o of ops) {
        if (o.op === 'match') expect(s[o.i]).toBe(t[o.j]);
        if (o.op === 'sub') expect(s[o.i]).not.toBe(t[o.j]);
      }
    }
  });

  it('is symmetric and obeys the triangle inequality', () => {
    const rng = mulberry32(5);
    for (let trial = 0; trial < 100; trial++) {
      const [a, b, c] = [0, 1, 2].map(() => randomString(1 + Math.floor(rng() * 10), rng));
      expect(editDistance(a, b)).toBe(editDistance(b, a));
      expect(editDistance(a, c)).toBeLessThanOrEqual(editDistance(a, b) + editDistance(b, c));
    }
  });
});

describe('longest common subsequence', () => {
  it('matches known pairs', () => {
    expect(lcsLength('ABCBDAB', 'BDCABA')).toBe(4);
    expect(lcsLength('AGGTAB', 'GXTXAYB')).toBe(4);
    expect(lcsLength('ABC', 'DEF')).toBe(0);
    expect(lcsLength('INTENTION', 'EXECUTION')).toBe(5);
  });

  it('agrees with a naive recursion and its traceback is an indel alignment', () => {
    const rng = mulberry32(2015);
    for (let trial = 0; trial < 300; trial++) {
      const s = randomString(Math.floor(rng() * 8), rng, 'ABC');
      const t = randomString(Math.floor(rng() * 8), rng, 'ABC');
      const table = alignTable(s, t, 'lcs');
      const L = tableResult(table);
      expect(L).toBe(naiveLcs(s, t));
      const { ops } = traceback(table);
      expect(ops.every((o) => o.op !== 'sub')).toBe(true);
      expect(ops.filter((o) => o.op === 'match')).toHaveLength(L);
      expect(applyOps(s, t, ops)).toBe(t);
      expect(opsCost(ops)).toBe(s.length + t.length - 2 * L);
    }
  });
});

describe('fill order', () => {
  it('visits every cell of the (n+1)×(m+1) table once, row by row', () => {
    const m = 4;
    const cells = Array.from({ length: 3 * (m + 1) }, (_, k) => cellAt(k, m).join(','));
    expect(new Set(cells).size).toBe(15);
    expect(cellAt(5, m)).toEqual([1, 0]);
    expect(cellAt(14, m)).toEqual([2, 4]);
  });
});
