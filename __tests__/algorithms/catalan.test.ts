import { describe, it, expect } from 'vitest';
import {
  catalan,
  catalanTable,
  catalanFromGF,
  generateAllBinaryTrees,
  countNodes,
  generateDyckPaths,
  dyckPathToString,
  isValidDyckPath,
  generateParenthesizations,
  isValidParenthesization,
  motzkin,
  narayana,
  narayanaTriangle,
} from '@/lib/algorithms/combinatorics/catalan';

describe('catalan', () => {
  it('computes first several Catalan numbers', () => {
    expect(catalan(0)).toBe(1);
    expect(catalan(1)).toBe(1);
    expect(catalan(2)).toBe(2);
    expect(catalan(3)).toBe(5);
    expect(catalan(4)).toBe(14);
    expect(catalan(5)).toBe(42);
    expect(catalan(6)).toBe(132);
    expect(catalan(7)).toBe(429);
    expect(catalan(8)).toBe(1430);
    expect(catalan(9)).toBe(4862);
    expect(catalan(10)).toBe(16796);
  });

  it('handles negative input', () => {
    expect(catalan(-1)).toBe(0);
  });
});

describe('catalanTable', () => {
  it('returns table of Catalan numbers', () => {
    const table = catalanTable(5);
    expect(table).toEqual([1, 1, 2, 5, 14, 42]);
  });

  it('handles n=0', () => {
    expect(catalanTable(0)).toEqual([1]);
  });

  it('handles negative n', () => {
    expect(catalanTable(-1)).toEqual([]);
  });
});

describe('catalanFromGF', () => {
  it('gives same results as catalan()', () => {
    for (let n = 0; n <= 10; n++) {
      expect(catalanFromGF(n)).toBe(catalan(n));
    }
  });
});

describe('generateAllBinaryTrees', () => {
  it('generates correct number of trees (Catalan)', () => {
    expect(generateAllBinaryTrees(0).length).toBe(1); // Just a leaf
    expect(generateAllBinaryTrees(1).length).toBe(1); // One internal node
    expect(generateAllBinaryTrees(2).length).toBe(2);
    expect(generateAllBinaryTrees(3).length).toBe(5);
    expect(generateAllBinaryTrees(4).length).toBe(14);
  });

  it('trees have correct structure', () => {
    const trees = generateAllBinaryTrees(1);
    expect(trees.length).toBe(1);
    expect(trees[0].left).toBeDefined();
    expect(trees[0].right).toBeDefined();
  });
});

describe('countNodes', () => {
  it('counts internal nodes in trees', () => {
    const trees = generateAllBinaryTrees(3);
    for (const tree of trees) {
      expect(countNodes(tree)).toBe(3);
    }
  });

  it('leaf has 0 internal nodes', () => {
    const [leaf] = generateAllBinaryTrees(0);
    expect(countNodes(leaf)).toBe(0);
  });
});

describe('generateDyckPaths', () => {
  it('generates correct number of paths (Catalan)', () => {
    expect(generateDyckPaths(0).length).toBe(1); // Empty path
    expect(generateDyckPaths(1).length).toBe(1); // UD
    expect(generateDyckPaths(2).length).toBe(2); // UUDD, UDUD
    expect(generateDyckPaths(3).length).toBe(5);
    expect(generateDyckPaths(4).length).toBe(14);
  });

  it('all paths are valid', () => {
    const paths = generateDyckPaths(4);
    for (const path of paths) {
      expect(isValidDyckPath(path.steps)).toBe(true);
    }
  });

  it('paths have correct length', () => {
    const paths = generateDyckPaths(3);
    for (const path of paths) {
      expect(path.steps.length).toBe(6); // 2n steps
    }
  });

  it('heights are computed correctly', () => {
    const [path] = generateDyckPaths(2).filter(p =>
      dyckPathToString(p) === '//\\\\'
    );
    expect(path.heights).toEqual([0, 1, 2, 1, 0]);
  });
});

describe('dyckPathToString', () => {
  it('converts path to visual string', () => {
    const paths = generateDyckPaths(2);
    const strings = paths.map(dyckPathToString).sort();
    expect(strings).toContain('//\\\\');
    expect(strings).toContain('/\\/\\');
  });
});

describe('isValidDyckPath', () => {
  it('validates correct paths', () => {
    expect(isValidDyckPath([1, -1])).toBe(true);
    expect(isValidDyckPath([1, 1, -1, -1])).toBe(true);
    expect(isValidDyckPath([1, -1, 1, -1])).toBe(true);
  });

  it('rejects invalid paths', () => {
    expect(isValidDyckPath([-1, 1])).toBe(false); // Goes below 0
    expect(isValidDyckPath([1, 1, -1])).toBe(false); // Doesn't return to 0
    expect(isValidDyckPath([1])).toBe(false); // Doesn't return to 0
  });

  it('empty path is valid', () => {
    expect(isValidDyckPath([])).toBe(true);
  });
});

describe('generateParenthesizations', () => {
  it('generates correct number (Catalan)', () => {
    expect(generateParenthesizations(0).length).toBe(1); // Empty string
    expect(generateParenthesizations(1).length).toBe(1); // ()
    expect(generateParenthesizations(2).length).toBe(2); // (()), ()()
    expect(generateParenthesizations(3).length).toBe(5);
    expect(generateParenthesizations(4).length).toBe(14);
  });

  it('all are valid', () => {
    const parens = generateParenthesizations(4);
    for (const p of parens) {
      expect(isValidParenthesization(p.expression)).toBe(true);
    }
  });

  it('computes depths correctly', () => {
    const parens = generateParenthesizations(2);
    const nested = parens.find(p => p.expression === '(())');
    expect(nested).toBeDefined();
    expect(nested!.depths).toEqual([1, 2, 2, 1]);
  });
});

describe('isValidParenthesization', () => {
  it('validates correct strings', () => {
    expect(isValidParenthesization('')).toBe(true);
    expect(isValidParenthesization('()')).toBe(true);
    expect(isValidParenthesization('(())')).toBe(true);
    expect(isValidParenthesization('()()')).toBe(true);
    expect(isValidParenthesization('((()))')).toBe(true);
    expect(isValidParenthesization('(()())')).toBe(true);
  });

  it('rejects invalid strings', () => {
    expect(isValidParenthesization('(')).toBe(false);
    expect(isValidParenthesization(')')).toBe(false);
    expect(isValidParenthesization(')(')).toBe(false);
    expect(isValidParenthesization('(()')).toBe(false);
    expect(isValidParenthesization('())')).toBe(false);
  });
});

describe('motzkin', () => {
  it('computes Motzkin numbers', () => {
    expect(motzkin(0)).toBe(1);
    expect(motzkin(1)).toBe(1);
    expect(motzkin(2)).toBe(2);
    expect(motzkin(3)).toBe(4);
    expect(motzkin(4)).toBe(9);
    expect(motzkin(5)).toBe(21);
    expect(motzkin(6)).toBe(51);
  });

  it('handles negative input', () => {
    expect(motzkin(-1)).toBe(0);
  });
});

describe('narayana', () => {
  it('computes Narayana numbers', () => {
    // N(1,1) = 1
    expect(narayana(1, 1)).toBe(1);

    // N(2,1) = 1, N(2,2) = 1
    expect(narayana(2, 1)).toBe(1);
    expect(narayana(2, 2)).toBe(1);

    // N(3,1) = 1, N(3,2) = 3, N(3,3) = 1
    expect(narayana(3, 1)).toBe(1);
    expect(narayana(3, 2)).toBe(3);
    expect(narayana(3, 3)).toBe(1);

    // N(4,1) = 1, N(4,2) = 6, N(4,3) = 6, N(4,4) = 1
    expect(narayana(4, 1)).toBe(1);
    expect(narayana(4, 2)).toBe(6);
    expect(narayana(4, 3)).toBe(6);
    expect(narayana(4, 4)).toBe(1);
  });

  it('sums to Catalan number', () => {
    for (let n = 1; n <= 6; n++) {
      let sum = 0;
      for (let k = 1; k <= n; k++) {
        sum += narayana(n, k);
      }
      expect(sum).toBe(catalan(n));
    }
  });

  it('returns 0 for invalid k', () => {
    expect(narayana(3, 0)).toBe(0);
    expect(narayana(3, 4)).toBe(0);
    expect(narayana(3, -1)).toBe(0);
  });
});

describe('narayanaTriangle', () => {
  it('generates correct triangle', () => {
    const triangle = narayanaTriangle(4);
    expect(triangle).toEqual([
      [],           // n=0
      [1],          // n=1: N(1,1)
      [1, 1],       // n=2: N(2,1), N(2,2)
      [1, 3, 1],    // n=3
      [1, 6, 6, 1], // n=4
    ]);
  });

  it('handles n=0', () => {
    const triangle = narayanaTriangle(0);
    expect(triangle).toEqual([[]]);
  });
});

describe('Catalan bijection consistency', () => {
  it('binary trees, Dyck paths, and parenthesizations have same count', () => {
    for (let n = 0; n <= 5; n++) {
      const treeCount = generateAllBinaryTrees(n).length;
      const pathCount = generateDyckPaths(n).length;
      const parenCount = generateParenthesizations(n).length;
      const catalanN = catalan(n);

      expect(treeCount).toBe(catalanN);
      expect(pathCount).toBe(catalanN);
      expect(parenCount).toBe(catalanN);
    }
  });
});
