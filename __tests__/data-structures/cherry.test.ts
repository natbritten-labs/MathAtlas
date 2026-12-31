import { describe, expect, it } from 'vitest';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { arrivals, bough, census, crown, limbRadius, mostLevels, pathTo, worldX, type Census, type Places, type Plot } from '@/lib/data-structures/cherry';
import { build, insert, insertFast, search, type TreeNode } from '@/lib/data-structures/trees';

const PLOTS: [number, Plot][] = [
  [13, { wide: 5.0, high: 2.4, deep: 2.2, fork: 1.4, bough: 5.5 }],
  [13, { wide: 2.72, high: 3.75, deep: 1.9, fork: 1.9, bough: 4.0 }],
];

/** Keys from left to right, by the definition and not by the library */
const read = (t: TreeNode | null): number[] => {
  const [out, stack]: [number[], TreeNode[]] = [[], []];
  let at = t;
  while (at || stack.length) {
    while (at) { stack.push(at); at = at.left; }
    at = stack.pop()!;
    out.push(at.key);
    at = at.right;
  }
  return out;
};
const rising = (keys: number[]) => keys.every((k, i) => !i || keys[i - 1] < k);
/** Levels, or −1 if two branches of some fork differ by more than one level. Uses no stored heights. */
const levels = (t: TreeNode | null): number => {
  if (!t) return 0;
  const [l, r] = [levels(t.left), levels(t.right)];
  return l < 0 || r < 0 || Math.abs(l - r) > 1 ? -1 : 1 + Math.max(l, r);
};
/** The bound of the AVL height theorem, as the lesson proves it */
const phi = (1 + Math.sqrt(5)) / 2;
const bound = (n: number) => Math.log(n + 1) / Math.log(phi);

describe('the cherry tree is a real AVL tree', () => {
  const orders: [string, number[]][] = [
    ['the room’s own order', arrivals(400)],
    ['rising', Array.from({ length: 400 }, (_, i) => i + 1)],
    ['falling', Array.from({ length: 400 }, (_, i) => 400 - i)],
    ['random', shuffled(Array.from({ length: 400 }, (_, i) => i + 1), seededRng(5))],
  ];
  for (const [name, keys] of orders)
    it(`${name}: is sorted and in balance after every number, and no turn changes the order`, () => {
      let tree: TreeNode | null = null;
      keys.forEach((key, i) => {
        const done = insert('avl', tree, key, i < 150);
        // Every picture after the number went in shows the same numbers in the same order
        const attached = done.frames.findIndex((f) => f.kind === 'insert');
        const now = read(done.root);
        expect(rising(now)).toBe(true);
        expect(now.length).toBe(i + 1);
        if (attached >= 0) for (const f of done.frames.slice(attached)) expect(read(f.root)).toEqual(now);
        tree = done.root;
        const h = levels(tree);
        expect(h).toBeGreaterThan(0);
        expect(h).toBeLessThan(bound(i + 1));
        expect(h).toBeLessThanOrEqual(mostLevels(i + 1));
      });
    });

  it('4,000 numbers make 12 levels, and 2,000 make 11', () => {
    expect(levels(build('avl', arrivals(4000)))).toBe(12);
    expect(levels(build('avl', arrivals(2000)))).toBe(11);
  });

  it('a tree of h levels can be as small as the proof says, and no smaller', () => {
    // The thinnest tree: a fork over the thinnest of h − 1 levels and the thinnest of h − 2
    const thinnest = [0, 1];
    for (let h = 2; h < 40; h++) thinnest[h] = 1 + thinnest[h - 1] + thinnest[h - 2];
    for (let h = 1; h < 35; h++) {
      expect(mostLevels(thinnest[h])).toBe(h);
      expect(mostLevels(thinnest[h] - 1)).toBe(h - 1);
    }
    expect(mostLevels(1_000_000)).toBe(28);
    expect(thinnest[28]).toBe(832_039);
    expect(thinnest[29]).toBe(1_346_268);
  });
});

describe('the tree that is never turned', () => {
  it('has as many levels as numbers when they arrive in rising order', () => {
    const c = census(build('bst', Array.from({ length: 500 }, (_, i) => i + 1))!, 500);
    expect(c.tall[c.root]).toBe(500);
  });
  it('has 3,996 levels for the room’s 4,000 numbers, and 44 for 48', () => {
    expect(census(build('bst', arrivals(4000))!, 4000).level[4000]).toBe(3996);
    expect(census(build('bst', arrivals(48))!, 48).level[48]).toBe(44);
  });
});

describe('the drawn tree', () => {
  const trees: [string, TreeNode, number][] = [7, 8, 10, 33, 48, 700, 1999, 2000, 3071, 4000].flatMap((n) => [
    [`avl ${n}`, build('avl', arrivals(n))!, n] as [string, TreeNode, number],
    [`plain ${n}`, build('bst', arrivals(n))!, n] as [string, TreeNode, number],
  ]);

  it('counts a search as the search itself does', () => {
    for (const [, tree, n] of trees) {
      const c = census(tree, n);
      for (let k = 1; k <= n; k += 1 + Math.floor(n / 60)) {
        const { found, path } = search(tree, k, false);
        expect(found).toBe(true);
        expect(pathTo(c, k)).toEqual(path);
        expect(c.level[k]).toBe(path.length);
      }
    }
  });

  /** Where the eye in front sees each key, from left to right. A plain perspective division. */
  const seen = (p: Places, n: number, eye: number) => Array.from({ length: n }, (_, i) => worldX(p[3 * i + 3], p[3 * i + 5], eye) / (eye - p[3 * i + 5]));
  const draw = (c: Census, plain: boolean, plot: Plot) => (plain ? bough(c, plot) : crown(c, plot));

  it('keeps the numbers in order from left to right, seen from the front, also while it moves', () => {
    for (const [eye, plot] of PLOTS)
      for (const [name, tree, n] of trees) {
        const c = census(tree, n);
        const p = draw(c, name.startsWith('plain'), plot);
        expect(p.every(Number.isFinite), name).toBe(true);
        expect(rising(seen(p, n, eye)), name).toBe(true);
        const q = draw(c, !name.startsWith('plain'), plot);
        for (const t of [0.2, 0.5, 0.8]) expect(rising(seen(p.map((x, i) => x + (q[i] - x) * t), n, eye)), `${name} at ${t}`).toBe(true);
      }
  });

  it('keeps the order through every number that arrives', () => {
    const [eye, plot] = PLOTS[0];
    let tree: TreeNode | null = null;
    arrivals(300).forEach((key, i) => {
      tree = insertFast('avl', tree, key);
      if (i >= 6) expect(rising(seen(crown(census(tree!, i + 1), plot), i + 1, eye))).toBe(true);
    });
  });

  it('shares out the wood by Leonardo’s rule, less one part for the fork’s own flower', () => {
    const c = census(build('avl', arrivals(4000))!, 4000);
    const wood = (k: number) => (k ? limbRadius(c.size[k], 4000, 0.3) ** 2 : 0);
    for (let k = 1; k <= 4000; k++) expect(wood(k)).toBeCloseTo(wood(c.left[k]) + wood(c.right[k]) + 0.3 ** 2 / 4000, 12);
    expect(wood(c.root)).toBeCloseTo(0.09, 12);
  });
});
