import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/computers/compiler';
import { layoutTree, programTree } from '@/lib/computers/parse-tree';

describe('parse trees', () => {
  it('builds operator nodes with precedence and centres parents', () => {
    const { ast } = parse('x = 1 + 2 * y;');
    const { root, truncated } = programTree(ast!);
    expect(truncated).toBe(false);
    const assign = root.children[0];
    expect(assign.label).toBe('=');
    expect(assign.children.map((c) => c.label)).toEqual(['x', '+']);
    expect(assign.children[1].children.map((c) => c.label)).toEqual(['1', '*']);
    const { nodes, width, depth } = layoutTree(root);
    expect(width).toBe(4); // leaves x, 1, 2, y
    expect(depth).toBe(5);
    for (const n of nodes) {
      if (n.node.children.length) {
        const kids = nodes.filter((k) => k.parent === n);
        expect(n.x).toBeCloseTo((kids[0].x + kids[kids.length - 1].x) / 2);
      }
    }
  });

  it('tags every node with its statement', () => {
    const { ast } = parse('a = 1;\nwhile (a < 5) { a = a + 1; }');
    const { root } = programTree(ast!);
    const w = root.children[1];
    expect(w.label).toBe('while');
    expect(w.line).toBe(2);
    const inner = w.children[1].children[0];
    expect(inner.line).toBe(2);
    expect(inner.children[1].stmt).toBe(inner.id);
  });

  it('caps huge trees', () => {
    const src = Array.from({ length: 60 }, (_, i) => `v${i % 5} = ${i} + ${i};`).join('\n');
    const { ast } = parse(src);
    const { count, truncated } = programTree(ast!, 50);
    expect(truncated).toBe(true);
    expect(count).toBeLessThanOrEqual(52);
  });
});

describe('constant subtrees', () => {
  it('evaluates like the compiler folds', async () => {
    const { compile, interpret } = await import('@/lib/computers/compiler');
    const { constantValue } = await import('@/lib/computers/parse-tree');
    for (const e of ['1 + 2 * 3', '(7 - 10) * 3', '-5 >> 1', '1 << 31', '65536 * 65536', '3 < 4', '2 == 3', '6 & 3 | 8 ^ 1', '-(2 - 9)']) {
      const { ast } = parse(`x = ${e};`);
      const value = programTree(ast!).root.children[0].children[1];
      expect(constantValue(value)).toBe(interpret(ast!).vars.get('x'));
      expect(compile(`x = ${e};`).errors).toEqual([]);
    }
    const { ast } = parse('x = y + 1;');
    expect(constantValue(programTree(ast!).root.children[0].children[1])).toBeNull();
  });
});
