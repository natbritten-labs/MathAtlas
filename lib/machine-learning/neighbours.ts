/**
 * Classifiers that need no gradient: k nearest neighbours (Fix and Hodges, 1951; Cover and Hart,
 * 1967), decision trees grown greedily on Gini impurity as in CART (Breiman, Friedman, Olshen and
 * Stone, 1984), and random forests of such trees (Breiman, 2001).
 */

import { mulberry32, type Rng } from '@/lib/rl/random';
import type { LabeledPoint } from './datasets';

export type Metric = 'euclidean' | 'manhattan';

const distance = (m: Metric, ax: number, ay: number, bx: number, by: number) =>
  m === 'euclidean' ? Math.hypot(ax - bx, ay - by) : Math.abs(ax - bx) + Math.abs(ay - by);

/** Majority label among the k nearest points (ties go to the nearest of the tied labels). */
export function knnPredict(data: readonly LabeledPoint[], x: number, y: number, k: number, metric: Metric = 'euclidean', skip = -1): number {
  if (data.length === 0) return 0;
  const kk = Math.max(1, Math.min(Math.floor(k), data.length - (skip >= 0 ? 1 : 0)));
  // Keep the k best in a small sorted list: fast enough for a few hundred points.
  const best: { d: number; label: number }[] = [];
  data.forEach((p, i) => {
    if (i === skip) return;
    const d = distance(metric, p.x, p.y, x, y);
    if (best.length < kk || d < best[best.length - 1].d) {
      let j = best.length;
      while (j > 0 && best[j - 1].d > d) j--;
      best.splice(j, 0, { d, label: p.label });
      if (best.length > kk) best.pop();
    }
  });
  const votes = new Map<number, number>();
  for (const b of best) votes.set(b.label, (votes.get(b.label) ?? 0) + 1);
  const top = Math.max(...votes.values());
  return best.find((b) => votes.get(b.label) === top)!.label;
}

/** Leave-one-out error of k-NN: each point classified by all the others. */
export function knnLeaveOneOutError(data: readonly LabeledPoint[], k: number, metric: Metric = 'euclidean'): number {
  if (data.length < 2) return 0;
  let wrong = 0;
  data.forEach((p, i) => {
    if (knnPredict(data, p.x, p.y, k, metric, i) !== p.label) wrong++;
  });
  return wrong / data.length;
}

export type TreeNode =
  | { leaf: true; counts: number[]; label: number }
  | { leaf: false; axis: 0 | 1; threshold: number; gini: number; counts: number[]; left: TreeNode; right: TreeNode };

function countsOf(data: readonly LabeledPoint[], classes: number): number[] {
  const c = new Array(classes).fill(0);
  for (const p of data) c[p.label]++;
  return c;
}

export function gini(counts: readonly number[]): number {
  const n = counts.reduce((a, b) => a + b, 0);
  if (n === 0) return 0;
  return 1 - counts.reduce((a, c) => a + (c / n) ** 2, 0);
}

const argmaxIndex = (c: readonly number[]) => c.reduce((bi, v, i) => (v > c[bi] ? i : bi), 0);

export interface TreeOptions {
  maxDepth: number;
  minLeaf?: number;
  /** For random forests: consider only one randomly chosen axis at each split. */
  randomAxis?: Rng;
}

/** Grow a CART tree: at each node, the axis-aligned split with the lowest weighted Gini impurity. */
export function growTree(data: readonly LabeledPoint[], classes: number, opts: TreeOptions, depth = 0): TreeNode {
  const counts = countsOf(data, classes);
  const label = argmaxIndex(counts);
  const minLeaf = opts.minLeaf ?? 1;
  if (depth >= opts.maxDepth || data.length < 2 * minLeaf || gini(counts) === 0) return { leaf: true, counts, label };
  let best: { axis: 0 | 1; threshold: number; score: number } | null = null;
  const axes: (0 | 1)[] = opts.randomAxis ? [opts.randomAxis() < 0.5 ? 0 : 1] : [0, 1];
  for (const axis of axes) {
    const sorted = [...data].sort((a, b) => (axis === 0 ? a.x - b.x : a.y - b.y));
    const left = new Array(classes).fill(0);
    const right = counts.slice();
    for (let i = 0; i < sorted.length - 1; i++) {
      left[sorted[i].label]++;
      right[sorted[i].label]--;
      const v = axis === 0 ? sorted[i].x : sorted[i].y;
      const next = axis === 0 ? sorted[i + 1].x : sorted[i + 1].y;
      if (next === v || i + 1 < minLeaf || sorted.length - i - 1 < minLeaf) continue;
      const nl = i + 1;
      const nr = sorted.length - nl;
      const score = (nl * gini(left) + nr * gini(right)) / sorted.length;
      if (!best || score < best.score - 1e-12) best = { axis, threshold: (v + next) / 2, score };
    }
  }
  if (!best || best.score >= gini(counts) - 1e-12) return { leaf: true, counts, label };
  const { axis, threshold } = best;
  const L = data.filter((p) => (axis === 0 ? p.x : p.y) < threshold);
  const R = data.filter((p) => (axis === 0 ? p.x : p.y) >= threshold);
  return {
    leaf: false,
    axis,
    threshold,
    gini: gini(counts),
    counts,
    left: growTree(L, classes, opts, depth + 1),
    right: growTree(R, classes, opts, depth + 1),
  };
}

/** The leaf a point falls in. */
export function treeLeaf(node: TreeNode, x: number, y: number): Extract<TreeNode, { leaf: true }> {
  let n = node;
  while (!n.leaf) n = (n.axis === 0 ? x : y) < n.threshold ? n.left : n.right;
  return n;
}

export const treePredict = (node: TreeNode, x: number, y: number) => treeLeaf(node, x, y).label;

export function treeStats(node: TreeNode): { leaves: number; depth: number } {
  if (node.leaf) return { leaves: 1, depth: 0 };
  const l = treeStats(node.left);
  const r = treeStats(node.right);
  return { leaves: l.leaves + r.leaves, depth: 1 + Math.max(l.depth, r.depth) };
}

export interface Forest {
  trees: TreeNode[];
  /** For each tree, which training points were left out of its bootstrap sample. */
  outOfBag: boolean[][];
  classes: number;
}

/** A random forest: each tree grown on a bootstrap resample, choosing a random axis at each split. */
export function growForest(data: readonly LabeledPoint[], classes: number, trees: number, maxDepth: number, seed: number): Forest {
  const rng = mulberry32(seed);
  const out: Forest = { trees: [], outOfBag: [], classes };
  for (let t = 0; t < Math.min(200, trees); t++) {
    const inBag = new Array(data.length).fill(false);
    const sample: LabeledPoint[] = [];
    for (let i = 0; i < data.length; i++) {
      const j = Math.floor(rng() * data.length);
      inBag[j] = true;
      sample.push(data[j]);
    }
    out.trees.push(growTree(sample, classes, { maxDepth, randomAxis: rng }));
    out.outOfBag.push(inBag.map((b) => !b));
  }
  return out;
}

/** Vote shares of the first `use` trees at a point. */
export function forestVotes(f: Forest, x: number, y: number, use = f.trees.length): number[] {
  const v = new Array(f.classes).fill(0);
  const n = Math.max(1, Math.min(use, f.trees.length));
  for (let t = 0; t < n; t++) v[treePredict(f.trees[t], x, y)] += 1 / n;
  return v;
}

export const forestPredict = (f: Forest, x: number, y: number, use?: number) => argmaxIndex(forestVotes(f, x, y, use));

/** Out-of-bag error: each training point voted on only by the trees that never saw it. */
export function outOfBagError(f: Forest, data: readonly LabeledPoint[], use = f.trees.length): number {
  let wrong = 0;
  let counted = 0;
  data.forEach((p, i) => {
    const v = new Array(f.classes).fill(0);
    let any = false;
    for (let t = 0; t < Math.min(use, f.trees.length); t++) {
      if (!f.outOfBag[t][i]) continue;
      v[treePredict(f.trees[t], p.x, p.y)]++;
      any = true;
    }
    if (!any) return;
    counted++;
    if (argmaxIndex(v) !== p.label) wrong++;
  });
  return counted ? wrong / counted : 0;
}
