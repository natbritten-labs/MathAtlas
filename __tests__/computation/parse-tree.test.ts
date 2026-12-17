import { describe, expect, it } from 'vitest';
import { parseGrammar, parseTrees } from '@/lib/computation/grammar';
import { evaluateTree, layoutTree } from '@/lib/computation/parse-tree';

const AMBIGUOUS = 'E -> E+E | E*E | 1 | 2 | 3';
const LAYERED = 'E -> E+T | T\nT -> T*F | F\nF -> (E) | 1 | 2 | 3';

describe('parse trees', () => {
  it('the ambiguous grammar gives two trees for 1+2*3, worth 7 and 9', () => {
    const { trees } = parseTrees(parseGrammar(AMBIGUOUS), '1+2*3');
    expect(trees).toHaveLength(2);
    expect(trees.map(evaluateTree).sort()).toEqual([7, 9]);
  });

  it('the layered grammar gives one tree, worth 7', () => {
    const { trees } = parseTrees(parseGrammar(LAYERED), '1+2*3');
    expect(trees).toHaveLength(1);
    expect(evaluateTree(trees[0])).toBe(7);
    expect(evaluateTree(parseTrees(parseGrammar(LAYERED), '(1+2)*3').trees[0])).toBe(9);
  });

  it('a+a+a+a has five trees (a Catalan number)', () => {
    expect(parseTrees(parseGrammar('E -> E+E | a'), 'a+a+a+a').trees).toHaveLength(5);
  });

  it('lays leaves out in order with parents centred', () => {
    const { trees } = parseTrees(parseGrammar(AMBIGUOUS), '1+2*3');
    const l = layoutTree(trees[0]);
    const leaves = l.nodes.filter((n) => n.leaf);
    expect(leaves.map((n) => n.symbol).join('')).toBe('1+2*3');
    expect(leaves.map((n) => n.x)).toEqual([0, 1, 2, 3, 4]);
    expect(l.leaves).toBe(5);
    for (const n of l.nodes) {
      if (n.leaf) continue;
      const xs = l.nodes.filter((m) => l.nodes.indexOf(m) !== 0 && m.parent === l.nodes.indexOf(n)).map((m) => m.x);
      expect(n.x).toBe((Math.min(...xs) + Math.max(...xs)) / 2);
    }
    expect(l.nodes[0].parent).toBe(-1);
  });

  it('returns null for trees that are not arithmetic', () => {
    const { trees } = parseTrees(parseGrammar('S -> aSb | ε'), 'aabb');
    expect(evaluateTree(trees[0])).toBeNull();
    expect(layoutTree(trees[0]).nodes.some((n) => n.leaf && n.symbol === 'S')).toBe(true);
  });
});
