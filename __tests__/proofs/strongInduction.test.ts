import { describe, expect, it } from 'vitest';
import { countFibonacciSums, countNonConsecutiveSums, fibonacciUpTo, hasConsecutive, listFibonacciSums, zeckendorf, zeckendorfWord } from '@/lib/proofs/zeckendorf';
import { MAX_TROMINO_ORDER, isLTromino, tileBoard } from '@/lib/proofs/tromino';
import { LEAF, MAX_INTERNAL, brackets, grow, internal, layout, leaves, parseBrackets, prune, type Tree } from '@/lib/proofs/binaryTrees';
import { parseNatural } from '@/lib/proofs/naturalInput';

const B = BigInt;

describe('Zeckendorf representations', () => {
  it('match the OEIS for small n', () => {
    // A014417: n written in Fibonacci (Zeckendorf) base.
    const words = Array.from({ length: 13 }, (_, n) => zeckendorfWord(zeckendorf(B(n)).indices));
    expect(words).toEqual(['0', '1', '10', '100', '101', '1000', '1001', '1010', '10000', '10001', '10010', '10100', '10101']);
    // A007895: number of terms in the Zeckendorf representation.
    const terms = Array.from({ length: 21 }, (_, n) => zeckendorf(B(n)).indices.length);
    expect(terms).toEqual([0, 1, 1, 1, 2, 1, 2, 2, 1, 2, 2, 2, 3, 1, 2, 2, 2, 3, 2, 3, 3]);
  });

  it('sums back to n with no consecutive indices, and each rest is below the bound', () => {
    const f = fibonacciUpTo(B(10) ** B(60));
    for (const n of [1, 2, 3, 100, 1000, 123456789].map(B).concat([B(10) ** B(60) - B(1), B('31415926535897932384626433832795028841971')])) {
      const z = zeckendorf(n);
      expect(z.indices.reduce((s, j) => s + f[j], B(0))).toBe(n);
      expect(hasConsecutive(z.indices)).toBe(false);
      for (const s of z.steps) expect(s.rest < s.bound).toBe(true);
    }
  });

  it('handles 300-digit numbers', () => {
    const n = B('9'.repeat(300));
    const z = zeckendorf(n);
    expect(z.indices.length).toBeGreaterThan(100);
  });

  it('counts sums of distinct Fibonacci numbers as in OEIS A000119', () => {
    const counts = Array.from({ length: 30 }, (_, n) => Number(countFibonacciSums(B(n))));
    expect(counts).toEqual([1, 1, 1, 2, 1, 2, 2, 1, 3, 2, 2, 3, 1, 3, 3, 2, 4, 2, 3, 3, 1, 4, 3, 3, 5, 2, 4, 4, 2, 5]);
  });

  it('has exactly one sum without consecutive indices, the greedy one', () => {
    for (let n = 1; n <= 400; n++) {
      const all = listFibonacciSums(B(n), 1000);
      expect(all.length).toBe(Number(countFibonacciSums(B(n))));
      const clean = all.filter((s) => !hasConsecutive(s));
      expect(clean).toEqual([zeckendorf(B(n)).indices]);
    }
  });

  it('counts the sums without consecutive indices independently, and finds exactly one', () => {
    for (let n = 1; n <= 2000; n++) expect(countNonConsecutiveSums(B(n)), String(n)).toBe(B(1));
    expect(countNonConsecutiveSums(B('9'.repeat(300)))).toBe(B(1));
    expect(countNonConsecutiveSums(B(10) ** B(299))).toBe(B(1));
  });

  it('counts quickly for large inputs', () => {
    const t = Date.now();
    countFibonacciSums(B('9'.repeat(40)));
    countFibonacciSums(B(10) ** B(39));
    expect(Date.now() - t).toBeLessThan(1500);
  });
});

describe('reading whole numbers', () => {
  it('accepts digits with separators and refuses the rest', () => {
    expect(parseNatural('1,000 000')).toEqual({ ok: true, value: B(1000000) });
    for (const bad of ['', ' ', '-1', 'abc', '1/0', '()', '√2', '3.5', '1e9', '-0']) expect(parseNatural(bad).ok, bad).toBe(false);
    expect(parseNatural('0', { min: 1 }).ok).toBe(false);
    expect(parseNatural('9'.repeat(301)).ok).toBe(false);
    expect(parseNatural('007')).toEqual({ ok: true, value: B(7) });
  });
});

describe('tromino tilings', () => {
  it('tile every 2ⁿ board minus any square, for every hole up to 16 × 16', () => {
    for (let order = 1; order <= 4; order++) {
      const size = 2 ** order;
      for (let r = 0; r < size; r++)
        for (let c = 0; c < size; c++) {
          const { trominoes } = tileBoard(order, [r, c]);
          expect(trominoes.length).toBe((4 ** order - 1) / 3);
          const seen = new Set<string>([`${r},${c}`]);
          for (const t of trominoes) {
            expect(isLTromino(t.cells)).toBe(true);
            for (const [a, b] of t.cells) {
              const key = `${a},${b}`;
              expect(seen.has(key)).toBe(false);
              seen.add(key);
            }
          }
          expect(seen.size).toBe(size * size);
        }
    }
  });

  it('places trominoes level by level, (4ᵈ) at depth d', () => {
    const { trominoes } = tileBoard(MAX_TROMINO_ORDER, [5, 40]);
    for (let d = 0; d < MAX_TROMINO_ORDER; d++) expect(trominoes.filter((t) => t.depth === d).length).toBe(4 ** d);
    for (let i = 1; i < trominoes.length; i++) expect(trominoes[i].depth).toBeGreaterThanOrEqual(trominoes[i - 1].depth);
  });

  it('refuses boards out of range', () => {
    expect(() => tileBoard(0, [0, 0])).toThrow();
    expect(() => tileBoard(MAX_TROMINO_ORDER + 1, [0, 0])).toThrow();
    expect(() => tileBoard(2, [4, 0])).toThrow();
  });
});

describe('full binary trees and brackets', () => {
  const random = (seed: number): Tree => {
    let t: Tree = LEAF;
    let s = seed;
    for (let i = 0; i < 30; i++) {
      s = (s * 1103515245 + 12345) % 2147483648;
      const leavesNow = layout(t).filter((n) => n.kind === 'leaf');
      t = grow(t, leavesNow[s % leavesNow.length].path);
    }
    return t;
  };

  it('every tree has one more leaf than internal node', () => {
    for (let seed = 1; seed < 60; seed++) {
      const t = random(seed);
      expect(leaves(t)).toBe(internal(t) + 1);
      expect(internal(t)).toBeLessThanOrEqual(MAX_INTERNAL);
    }
  });

  it('brackets and parsing are inverse, and the strings are balanced', () => {
    for (let seed = 1; seed < 60; seed++) {
      const t = random(seed);
      const s = brackets(t);
      expect(s.length).toBe(2 * internal(t));
      const back = parseBrackets(s);
      expect(back.ok && brackets(back.tree)).toBe(s);
    }
  });

  it('there are Catalan many trees with m internal nodes (OEIS A000108)', () => {
    // Every balanced string of length 2m parses to a distinct tree.
    const catalan = [1, 1, 2, 5, 14, 42, 132];
    for (let m = 0; m <= 6; m++) {
      let count = 0;
      for (let mask = 0; mask < 1 << (2 * m); mask++) {
        const s = Array.from({ length: 2 * m }, (_, i) => ((mask >> i) & 1 ? '(' : ')')).join('');
        if (parseBrackets(s).ok) count++;
      }
      expect(count).toBe(catalan[m]);
    }
  });

  it('refuses unbalanced strings with a position', () => {
    const r = parseBrackets('())(');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.position).toBe(2);
    expect(parseBrackets('((').ok).toBe(false);
    expect(parseBrackets('abc').ok).toBe(false);
    expect(parseBrackets('()'.repeat(MAX_INTERNAL + 1)).ok).toBe(false);
  });

  it('grow and prune respect the tree', () => {
    const t = grow(grow(LEAF, ''), 'L');
    expect(brackets(t)).toBe('(())');
    expect(prune(t, 'L')).toEqual(grow(LEAF, ''));
    expect(grow(t, 'X')).toBe(t);
  });
});
