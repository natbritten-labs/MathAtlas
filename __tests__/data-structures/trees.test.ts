import { describe, expect, it } from 'vitest';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { balancedOrder, traverse, build, height, inOrder, insert, insertFast, isAvl, isLlrb, isSearchTree, layout, remove, search, size, blackHeightOf, type TreeKind, type TreeNode } from '@/lib/data-structures/trees';
import { createSkipList, skipDelete, skipInsert, skipSearch, topLevel } from '@/lib/data-structures/skip-list';
import { bDelete, bHeight, bHeightBounds, bInsert, bKeys, bSearch, bTreeViolations, buildBTree, createBTree } from '@/lib/data-structures/b-tree';
import { buildByPushes, heapPop, heapPush, heapify, heapsort, isMinHeap } from '@/lib/data-structures/heap';

const canon = (n: TreeNode | null): string => (n ? `(${canon(n.left)} ${n.key}${n.red ? 'r' : ''}:${n.height} ${canon(n.right)})` : '.');

const check = (kind: TreeKind, root: TreeNode | null) => {
  expect(isSearchTree(root)).toBe(true);
  if (kind === 'avl') expect(isAvl(root)).toBe(true);
  if (kind === 'llrb') expect(isLlrb(root)).toBe(true);
};

describe('binary search trees', () => {
  for (const kind of ['bst', 'avl', 'llrb'] as const)
    it(`${kind}: agrees with a sorted array and keeps its invariants after each of 3,000 operations`, () => {
      const rng = seededRng(kind.length + 40);
      let root: TreeNode | null = null;
      const ref = new Set<number>();
      for (let i = 0; i < 3000; i++) {
        const k = Math.floor(rng() * 300);
        if (rng() < 0.55) {
          const r = insert(kind, root, k, i % 97 === 0);
          expect(r.changed).toBe(!ref.has(k));
          root = r.root;
          ref.add(k);
        } else {
          const r = remove(kind, root, k, i % 89 === 0);
          expect(r.changed).toBe(ref.has(k));
          root = r.root;
          ref.delete(k);
        }
        check(kind, root);
        expect(size(root)).toBe(ref.size);
        if (i % 50 === 0) expect(inOrder(root)).toEqual([...ref].sort((a, b) => a - b));
        if (i % 37 === 0) expect(search(root, k, false).found).toBe(ref.has(k));
      }
    });

  it('balanced trees stay logarithmic on sorted input, where a plain BST becomes a path', () => {
    const keys = Array.from({ length: 1023 }, (_, i) => i);
    expect(height(build('bst', keys))).toBe(1023);
    const avl = build('avl', keys);
    const rb = build('llrb', keys);
    // AVL height < 1.4405 log2(n + 2); red–black height ≤ 2 log2(n + 1).
    expect(height(avl)).toBeLessThanOrEqual(Math.floor(1.4405 * Math.log2(1025)));
    expect(height(rb)).toBeLessThanOrEqual(2 * Math.log2(1024));
    check('avl', avl);
    check('llrb', rb);
    expect(blackHeightOf(rb)).toBeGreaterThan(0);
  });

  it('fast insertion builds the same tree as the recorded insertion', () => {
    for (const kind of ['bst', 'avl', 'llrb'] as const) {
      const keys = shuffled(
        Array.from({ length: 200 }, (_, i) => i),
        seededRng(3),
      );
      let a: TreeNode | null = null;
      let b: TreeNode | null = null;
      for (const k of keys) {
        a = insert(kind, a, k, false).root;
        b = insertFast(kind, b, k);
      }
      expect(canon(a)).toBe(canon(b));
    }
  });

  it('records frames whose last tree is the result, and does not modify its input', () => {
    const root = build('avl', [5, 3, 8]);
    const before = canon(root);
    const r = insert('avl', root, 9);
    insert('avl', r.root, 10);
    expect(canon(root)).toBe(before);
    expect(canon(r.frames[r.frames.length - 1].root)).toBe(canon(r.root));
    // Inserting 1, 2, 3 into an AVL tree takes one rotation.
    const s = [1, 2].reduce<TreeNode | null>((t, k) => insertFast('avl', t, k), null);
    expect(insert('avl', s, 3).rotations).toBe(1);
    // A zig-zag takes a double rotation.
    const z = [3, 1].reduce<TreeNode | null>((t, k) => insertFast('avl', t, k), null);
    expect(insert('avl', z, 2).rotations).toBe(2);
    expect(search(r.root, 8).frames.at(-1)!.kind).toBe('found');
    expect(remove('bst', r.root, 42).changed).toBe(false);
  });

  it('lays out nodes in in-order columns', () => {
    const root = build('bst', [4, 2, 6, 1, 3]);
    expect(layout(root).map((n) => [n.key, n.x, n.depth])).toEqual([
      [1, 0, 2],
      [2, 1, 1],
      [3, 2, 2],
      [4, 3, 0],
      [6, 4, 1],
    ]);
  });
});

describe('traversals', () => {
  it('visit keys in the four orders', () => {
    const root = build('bst', [4, 2, 6, 1, 3, 5, 7]);
    expect(traverse(root, 'in')).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(traverse(root, 'pre')).toEqual([4, 2, 1, 3, 6, 5, 7]);
    expect(traverse(root, 'post')).toEqual([1, 3, 2, 5, 7, 6, 4]);
    expect(traverse(root, 'level')).toEqual([4, 2, 6, 1, 3, 5, 7]);
    expect(traverse(null, 'level')).toEqual([]);
  });

  it('builds a perfectly balanced tree from the median-first order', () => {
    for (const n of [1, 7, 15, 100, 1000]) {
      const keys = Array.from({ length: n }, (_, i) => i * 2);
      const order = balancedOrder(keys);
      expect(order.slice().sort((a, b) => a - b)).toEqual(keys);
      expect(height(build('bst', order))).toBe(Math.ceil(Math.log2(n + 1)));
    }
  });
});

describe('skip lists', () => {
  it('agrees with a Set, keeps keys sorted and searches in about log n steps', () => {
    const list = createSkipList(0.5, 4);
    const ref = new Set<number>();
    const rng = seededRng(8);
    for (let i = 0; i < 3000; i++) {
      const k = Math.floor(rng() * 1000);
      if (rng() < 0.6) {
        expect(skipInsert(list, k) > 0).toBe(!ref.has(k));
        ref.add(k);
      } else {
        expect(skipDelete(list, k)).toBe(ref.has(k));
        ref.delete(k);
      }
      if (i % 100 === 0) expect(list.keys).toEqual([...ref].sort((a, b) => a - b));
    }
    let total = 0;
    for (const k of list.keys) {
      const s = skipSearch(list, k);
      expect(s.found).toBe(true);
      total += s.comparisons;
    }
    const avg = total / list.keys.length;
    expect(avg).toBeLessThan(3 * Math.log2(list.keys.length));
    expect(topLevel(list)).toBeLessThan(20);
    // About half the keys reach level 2.
    const share = list.levels.filter((l) => l >= 2).length / list.levels.length;
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.6);
  });
});

describe('B-trees', () => {
  for (const t of [2, 3, 5])
    it(`minimum degree ${t}: keeps every rule after each insertion and finds every key`, () => {
      let tree = createBTree(t);
      const keys = shuffled(
        Array.from({ length: 600 }, (_, i) => i * 3),
        seededRng(t),
      );
      for (const k of keys) {
        tree = bInsert(tree, k, k % 7 === 0).tree;
        expect(bTreeViolations(tree)).toEqual([]);
      }
      expect(bKeys(tree.root)).toEqual(keys.slice().sort((a, b) => a - b));
      for (const k of [0, 3, 897, 1797]) expect(bSearch(tree, k).found).toBe(true);
      expect(bSearch(tree, 4).found).toBe(false);
      const { min, max } = bHeightBounds(600, t);
      expect(bHeight(tree)).toBeGreaterThanOrEqual(min);
      expect(bHeight(tree)).toBeLessThanOrEqual(max);
      expect(bSearch(tree, 1797).nodesRead).toBe(bHeight(tree));
    });

  for (const t of [2, 3, 5])
    it(`minimum degree ${t}: agrees with a Set and keeps every rule through random inserts and deletes`, () => {
      let tree = createBTree(t);
      const ref = new Set<number>();
      const rng = seededRng(t * 31);
      for (let i = 0; i < 3000; i++) {
        const k = Math.floor(rng() * 250);
        const record = i % 5 === 0;
        // Alternate growing and shrinking spells, so the tree gains and loses levels.
        if (rng() < (Math.floor(i / 500) % 2 ? 0.25 : 0.75)) {
          tree = bInsert(tree, k, record).tree;
          ref.add(k);
        } else {
          const old = record ? bKeys(tree.root) : null;
          const r = bDelete(tree, k, record);
          if (old) expect(bKeys(tree.root)).toEqual(old);
          expect(r.deleted).toBe(ref.has(k));
          tree = r.tree;
          ref.delete(k);
        }
        expect(bTreeViolations(tree)).toEqual([]);
        expect(bKeys(tree.root)).toEqual([...ref].sort((a, b) => a - b));
      }
      for (const k of [...ref]) tree = bDelete(tree, k, false).tree;
      expect(bKeys(tree.root)).toEqual([]);
      expect(bHeight(tree)).toBe(1);
    });

  it('bounds the height exactly, with no rounding at whole powers', () => {
    for (const t of [2, 3, 10, 100])
      for (let h = 1; h <= 4; h++) {
        const fullest = (2 * t) ** h - 1;
        const emptiest = 2 * t ** h - 1;
        expect(bHeightBounds(fullest, t).min).toBe(h);
        expect(bHeightBounds(fullest + 1, t).min).toBe(h + 1);
        expect(bHeightBounds(emptiest - 1, t).max).toBe(h);
        expect(bHeightBounds(emptiest, t).max).toBe(h + 1);
      }
  });

  it('grows only at the root, and holds a million keys in few levels', () => {
    const r = bInsert(buildBTree(2, [1, 2, 3]), 4);
    expect(r.splits).toBe(1);
    expect(r.frames[0].kind).toBe('split');
    expect(bHeightBounds(1_000_000, 100).max).toBeLessThanOrEqual(3);
    expect(bInsert(r.tree, 4).inserted).toBe(false);
  });
});

describe('heaps', () => {
  it('pushes and pops in sorted order, keeping heap order', () => {
    const rng = seededRng(12);
    let h: number[] = [];
    const ref: number[] = [];
    for (let i = 0; i < 3000; i++) {
      if (rng() < 0.6) {
        const v = Math.floor(rng() * 500);
        h = heapPush(h, v, i % 50 === 0).heap;
        ref.push(v);
      } else {
        const r = heapPop(h, i % 50 === 0);
        ref.sort((a, b) => a - b);
        expect(r.min).toBe(ref.length ? ref.shift()! : null);
        h = r.heap;
      }
      expect(isMinHeap(h)).toBe(true);
      expect(h.length).toBe(ref.length);
    }
  });

  it('heapifies in at most 2n comparisons; pushes one at a time take n log n on decreasing input', () => {
    for (const n of [10, 100, 1000, 10_000]) {
      const dec = Array.from({ length: n }, (_, i) => n - i);
      const fl = heapify(dec);
      expect(isMinHeap(fl.heap)).toBe(true);
      expect(fl.comparisons).toBeLessThanOrEqual(2 * n);
      const pushes = buildByPushes(dec);
      expect(isMinHeap(pushes.heap)).toBe(true);
      if (n >= 1000) expect(pushes.comparisons).toBeGreaterThan(0.8 * n * (Math.log2(n) - 2));
    }
  });

  it('heapsorts', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 30; t++) {
      const a = Array.from({ length: Math.floor(rng() * 60) }, () => Math.floor(rng() * 40));
      const r = heapsort(a, t < 3);
      expect(r.sorted).toEqual(a.slice().sort((x, y) => x - y));
    }
    expect(heapsort([]).sorted).toEqual([]);
    expect(heapPop([]).min).toBeNull();
  });
});
