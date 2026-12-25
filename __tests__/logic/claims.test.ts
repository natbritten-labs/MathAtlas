import { describe, expect, it } from 'vitest';
import { buildBdd } from '@/lib/logic/bdd';
import { read } from '@/lib/logic/formula';
import { blocks } from '@/lib/logic/forms';

/** Numbers that the pages and narrations state outright. */
describe('numbers quoted in the lessons', () => {
  const pairs = (n: number) => Array.from({ length: n }, (_, i) => `(${'abcdefghijkl'[2 * i]} ∧ ${'abcdefghijkl'[2 * i + 1]})`).join(' ∨ ');
  const spread = (n: number) => [...Array.from({ length: n }, (_, i) => 'abcdefghijkl'[2 * i]), ...Array.from({ length: n }, (_, i) => 'abcdefghijkl'[2 * i + 1])];

  it('decision diagrams of pairs, in a good and a bad order', () => {
    for (const [n, good, bad] of [[4, 8, 30], [6, 12, 126]]) {
      const f = read(pairs(n), 'propositional');
      expect(buildBdd(f, [...'abcdefghijkl'].slice(0, 2 * n)).size).toBe(good);
      expect(buildBdd(f, spread(n)).size).toBe(bad);
    }
  });

  it('clauses of n pairs joined by or', () => {
    for (const n of [2, 5, 8]) {
      const text = Array.from({ length: n }, (_, i) => `(${'abcdefgh'[i]} ∧ ${'klmnopqr'[i]})`).join(' ∨ ');
      expect(blocks(read(text, 'propositional'), 'cnf').blocks).toHaveLength(2 ** n);
    }
  });
});
