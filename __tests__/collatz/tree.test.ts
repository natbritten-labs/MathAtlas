import { describe, expect, it } from 'vitest';
import { totalStoppingTime } from '@/lib/collatz/core';
import { MAX_TREE_LEVEL, branches, coralParities, coralPath, layoutTree, oddPredecessorResidue, predecessors, residueCountsByLevel, treeLevels } from '@/lib/collatz/tree';

// OEIS A005186: the number of n with total stopping time k, k = 0..50 (CC BY-SA 4.0, b-file retrieved 2026-12-13).
const A005186 = [
  1, 1, 1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 10, 14, 18, 24, 29, 36, 44, 58, 72, 91, 113, 143, 179, 227, 287, 366, 460, 578, 732, 926, 1174, 1489, 1879, 2365,
  2988, 3780, 4788, 6049, 7628, 9635, 12190, 15409, 19452, 24561, 31025, 39229, 49580, 62680, 79255,
];

describe('the inverse map', () => {
  it('lists 2m always and (m − 1)/3 exactly when m ≡ 4 mod 6, leaving out 1 → 4', () => {
    expect(predecessors(1)).toEqual([2]);
    expect(predecessors(4)).toEqual([8]);
    expect(predecessors(16)).toEqual([32, 5]);
    expect(predecessors(10)).toEqual([20, 3]);
    expect(predecessors(9)).toEqual([18]);
    for (let m = 5; m < 2000; m++) {
      for (const p of predecessors(m)) expect(p % 2 === 0 ? p / 2 : 3 * p + 1).toBe(m);
      expect(predecessors(m).length).toBe(m % 6 === 4 ? 2 : 1);
    }
  });

  it('grows levels whose sizes match OEIS A005186 for k = 0..50', () => {
    const { levels, truncated } = treeLevels(50);
    expect(truncated).toBe(false);
    expect(levels.map((l) => l.length)).toEqual(A005186);
  });

  it('stops at level 53, where Number arithmetic would start miscounting, and says so', () => {
    // A005186 terms 51 to 53 (b-file); past level 53 values exceed 2⁵³ and the counts used to drift
    // (408,002 instead of 408,009 at level 57).
    const { levels, truncated } = treeLevels(80, 1e8);
    expect(levels).toHaveLength(MAX_TREE_LEVEL + 1);
    expect(truncated).toBe(true);
    expect(levels.slice(51).map((l) => l.length)).toEqual([100144, 126542, 159930]);
    expect(treeLevels(Number.NaN).levels).toHaveLength(1);
  });

  it('puts every number on the level of its total stopping time', () => {
    const { levels } = treeLevels(25);
    levels.forEach((level, k) => {
      for (const m of level) expect(totalStoppingTime(BigInt(m))).toBe(k);
    });
  });

  it('never branches at a multiple of 3, and a third of odd predecessors are multiples of 3', () => {
    for (let m = 3; m < 3000; m += 3) expect(branches(m)).toBe(false);
    expect(oddPredecessorResidue(22)).toBe(1); // 22 ≡ 4 mod 18 → 7
    expect(oddPredecessorResidue(10)).toBe(0); // 10 ≡ 10 mod 18 → 3
    expect(oddPredecessorResidue(16)).toBe(2); // 16 ≡ 16 mod 18 → 5
    expect(oddPredecessorResidue(8)).toBeNull();
    const counts = residueCountsByLevel(treeLevels(30).levels);
    expect(counts[0]).toEqual([0, 1, 0]);
    for (const c of counts) expect(c[0] + c[1] + c[2]).toBeGreaterThan(0);
  });

  it('lays out a tree with the leaves evenly spaced and every parent above its children', () => {
    const { nodes, depth, truncated } = layoutTree(12);
    expect(depth).toBe(12);
    expect(truncated).toBe(false);
    expect(nodes.length).toBe(A005186.slice(0, 13).reduce((a, b) => a + b, 0));
    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(1);
      if (node.parent >= 0) {
        const parent = nodes[node.parent];
        expect(predecessors(parent.value)).toContain(node.value);
        expect(node.depth).toBe(parent.depth + 1);
      }
    }
    const capped = layoutTree(40, 500);
    expect(capped.truncated).toBe(true);
    expect(capped.nodes.length).toBeLessThanOrEqual(500);
    expect(layoutTree(-3).nodes).toHaveLength(1);
  });
});

describe('the coral', () => {
  it('draws one unit segment per shortcut step, starting at the origin', () => {
    const p = coralPath(27, 0.2, 0.4);
    // 27 takes 70 steps of T(n) = n/2 or (3n + 1)/2 to reach 1.
    expect(p.length).toBe(2 * 71);
    expect(p[0]).toBe(0);
    expect(p[1]).toBe(0);
    for (let i = 2; i < p.length; i += 2) expect(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])).toBeCloseTo(1, 5);
    expect(coralPath(1, 0.2, 0.4)).toHaveLength(2);
    expect(coralPath(-5, 0.2, 0.4)).toHaveLength(2);
    expect(coralPath(2 ** 45 + 1, 0.2, 0.4).length).toBeGreaterThan(2);
  });

  it('turns only at even steps when the odd angle is zero', () => {
    // 2⁸ halves eight times: the path turns by the even angle at each step.
    const p = coralPath(256, Math.PI / 2, 0);
    expect(p.length).toBe(18);
    expect(p[2]).toBeCloseTo(-1, 5);
    expect(p[3]).toBeCloseTo(0, 5);
  });
});

describe('coral parities', () => {
  it('lists one parity per segment, the last one being the start’s own', () => {
    const p = coralParities(27);
    expect(p).toHaveLength(70);
    expect(p[p.length - 1]).toBe(1); // 27 is odd
    expect(p[0]).toBe(0); // the last step into 1 is a halving of 2
    expect(Array.from(p).reduce((a, b) => a + b, 0)).toBe(41);
    expect(coralParities(0)).toHaveLength(0);
  });
});
