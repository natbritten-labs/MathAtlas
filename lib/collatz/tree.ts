/**
 * The Collatz map run backwards, and the tree of numbers that reach 1.
 *
 * Every m has the predecessor 2m, since halving 2m gives m. It has a second, odd predecessor
 * (m − 1)/3 exactly when m ≡ 4 (mod 6): then (m − 1)/3 is a whole number and odd, and 3 · it + 1 = m.
 * Growing these predecessors level by level from 1 lists every number with total stopping time k at
 * level k (OEIS A005186 counts them). The odd predecessor of 4 is 1 itself, the trivial cycle, and is
 * left out so the tree is a tree.
 *
 * Multiples of 3 never branch: m ≡ 0 (mod 3) is not ≡ 4 (mod 6), and its only predecessor 2m is again a
 * multiple of 3, so everything above a multiple of 3 is the bare chain m, 2m, 4m, …
 *
 * The coral (Edmund Harriss's "Collatz seaweed", 2016) draws each orbit backwards from 1 as a path
 * that turns one way at each halving and the other way at each odd step.
 */

import { ONE, shortcutStep } from './core';

/** The predecessors of m under the Collatz map C, apart from the trivial 1 → 4. */
export function predecessors(m: number): number[] {
  const out = [2 * m];
  if (m % 6 === 4 && m !== 4) out.push((m - 1) / 3);
  return out;
}

/** Whether m has an odd predecessor (a branch point of the tree). */
export const branches = (m: number) => m % 6 === 4 && m !== 4;

/** The deepest level treeLevels lists: level k reaches 2ᵏ, so k ≤ 53 keeps every value an exact Number. */
export const MAX_TREE_LEVEL = 53;

/**
 * Levels 0..depth of the tree: level k holds every number with total stopping time exactly k, in
 * increasing order. Stops early (with `truncated`) once more than `maxNodes` numbers are listed, and
 * never goes past MAX_TREE_LEVEL (also reported as `truncated`).
 */
export function treeLevels(depth: number, maxNodes = 2_000_000): { levels: number[][]; truncated: boolean } {
  const asked = Number.isFinite(depth) ? Math.max(0, Math.floor(depth)) : 0;
  const D = Math.min(MAX_TREE_LEVEL, asked);
  const levels: number[][] = [[1]];
  let total = 1;
  for (let k = 1; k <= D; k++) {
    const next: number[] = [];
    for (const m of levels[k - 1]) for (const p of predecessors(m)) next.push(p);
    next.sort((a, b) => a - b);
    total += next.length;
    levels.push(next);
    if (total > maxNodes) return { levels, truncated: k < asked };
  }
  return { levels, truncated: D < asked };
}

export interface TreeNode {
  value: number;
  depth: number;
  /** Index of the parent (the next value on the way to 1), −1 for the root 1. */
  parent: number;
  /** Horizontal position in [0, 1]. */
  x: number;
  /** True if this node took the odd branch, (m − 1)/3, from its parent. */
  odd: boolean;
}

/**
 * The tree down to `depth`, laid out so the leaves (all at the deepest level, since every node has
 * the child 2m) are evenly spaced and each parent sits above the middle of its children. The even
 * child 2m is drawn on the left of the odd child (m − 1)/3. Returns at most `maxNodes` nodes.
 */
export function layoutTree(depth: number, maxNodes = 4000): { nodes: TreeNode[]; depth: number; truncated: boolean } {
  let D = Math.max(0, Math.min(40, Math.floor(depth)));
  // Shrink the depth until the tree fits.
  for (;;) {
    let size = 1;
    let level = [1];
    for (let k = 1; k <= D && size <= maxNodes; k++) {
      level = level.flatMap(predecessors);
      size += level.length;
    }
    if (size <= maxNodes || D === 0) break;
    D--;
  }
  const truncated = D < Math.floor(depth);
  const nodes: TreeNode[] = [{ value: 1, depth: 0, parent: -1, x: 0, odd: false }];
  const children: number[][] = [[]];
  let frontier = [0];
  for (let k = 1; k <= D; k++) {
    const next: number[] = [];
    for (const i of frontier) {
      const preds = predecessors(nodes[i].value);
      preds.forEach((value, j) => {
        nodes.push({ value, depth: k, parent: i, x: 0, odd: j === 1 });
        children.push([]);
        children[i].push(nodes.length - 1);
        next.push(nodes.length - 1);
      });
    }
    frontier = next;
  }
  // Leaves in depth-first order get evenly spaced positions; parents average their children.
  const leaves = frontier.length;
  let slot = 0;
  const place = (i: number): number => {
    if (children[i].length === 0) {
      nodes[i].x = leaves <= 1 ? 0.5 : slot++ / (leaves - 1);
      return nodes[i].x;
    }
    const xs = children[i].map(place);
    nodes[i].x = (Math.min(...xs) + Math.max(...xs)) / 2;
    return nodes[i].x;
  };
  place(0);
  return { nodes, depth: D, truncated };
}

/** Counts of the numbers on each level by their residue mod 3: [≡ 0, ≡ 1, ≡ 2]. */
export function residueCountsByLevel(levels: number[][]): [number, number, number][] {
  return levels.map((level) => {
    const c: [number, number, number] = [0, 0, 0];
    for (const m of level) c[m % 3]++;
    return c;
  });
}

/**
 * Where a branch point's odd predecessor lands mod 3, by the branch point m mod 18:
 * m ≡ 4 gives (m − 1)/3 ≡ 1, m ≡ 10 gives ≡ 0 (a dead chain), m ≡ 16 gives ≡ 2 (mod 3).
 */
export function oddPredecessorResidue(m: number): 0 | 1 | 2 | null {
  if (!branches(m)) return null;
  return (((m - 1) / 3) % 3) as 0 | 1 | 2;
}

/**
 * Turtle path for the coral: the shortcut orbit of n (T(m) = m/2 or (3m + 1)/2) reversed so it starts
 * at 1, each step a unit segment. Before each step the heading turns by `evenTurn` if the value is
 * even (it was halved on the way down) and by −`oddTurn` if odd. Returns x, y pairs, starting at the
 * origin heading up. Orbits longer than `maxSteps` are cut off at their start end.
 */
export function coralPath(n: number, evenTurn: number, oddTurn: number, maxSteps = 2000): Float32Array {
  if (!Number.isSafeInteger(n) || n < 1) return new Float32Array([0, 0]);
  const values: number[] = [];
  if (n < 2 ** 40) {
    let x = n;
    while (x !== 1 && values.length < maxSteps) {
      values.push(x);
      x = x % 2 === 0 ? x / 2 : (3 * x + 1) / 2;
    }
  } else {
    let x = BigInt(n);
    while (x !== ONE && values.length < maxSteps) {
      values.push(Number(x & ONE));
      x = shortcutStep(x);
    }
  }
  const pts = new Float32Array(2 * (values.length + 1));
  let px = 0;
  let py = 0;
  let heading = Math.PI / 2;
  for (let i = values.length - 1, j = 1; i >= 0; i--, j++) {
    heading += values[i] % 2 === 0 ? evenTurn : -oddTurn;
    px += Math.cos(heading);
    py += Math.sin(heading);
    pts[2 * j] = px;
    pts[2 * j + 1] = py;
  }
  return pts;
}


/** For each segment of coralPath(n), whether it was a halving (0) or an odd step (1), in drawing order. */
export function coralParities(n: number, maxSteps = 2000): Uint8Array {
  if (!Number.isSafeInteger(n) || n < 1) return new Uint8Array(0);
  const values: number[] = [];
  let x = BigInt(n);
  while (x !== ONE && values.length < maxSteps) {
    values.push(Number(x & ONE));
    x = shortcutStep(x);
  }
  const out = new Uint8Array(values.length);
  for (let i = values.length - 1, j = 0; i >= 0; i--, j++) out[j] = values[i];
  return out;
}
