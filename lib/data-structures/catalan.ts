/**
 * Counting binary search trees. There are Cₙ = (2n choose n)/(n + 1) shapes of binary tree with n
 * nodes, the Catalan numbers, and each shape is the BST of n!/∏(subtree sizes) of the n! insertion
 * orders, so random insertion strongly favours bushy shapes. Also the exact average depth of a
 * random BST, 2(1 + 1/n)Hₙ − 4, and the exact distribution of its height by dynamic programming.
 */

export interface Shape {
  left: Shape | null;
  right: Shape | null;
}

/** Cₙ exactly, as a BigInt. */
export function catalanBig(n: number): bigint {
  let c = BigInt(1);
  for (let k = 0; k < n; k++) c = (c * BigInt(2 * (2 * k + 1))) / BigInt(k + 2);
  return c;
}

/** Cₙ as a number (exact up to n = 30, then rounded). */
export function catalan(n: number): number {
  return Number(catalanBig(n));
}

/** Cₙ by the recurrence Cₙ = Σ Cᵢ Cₙ₋₁₋ᵢ: choose the root, then a shape on each side. */
export function catalanByRecurrence(n: number): bigint[] {
  const c: bigint[] = [BigInt(1)];
  for (let m = 1; m <= n; m++) {
    let s = BigInt(0);
    for (let i = 0; i < m; i++) s += c[i] * c[m - 1 - i];
    c.push(s);
  }
  return c;
}

const MAX_ENUMERATE = 9;

/** Every binary tree shape with n nodes (n ≤ 9: C₉ = 4862), in a fixed order: by size of the left subtree, then recursively. */
export function allShapes(n: number): Shape[] {
  if (n > MAX_ENUMERATE) throw new RangeError(`at most ${MAX_ENUMERATE} nodes`);
  const memo: Shape[][] = [[null as unknown as Shape]];
  for (let m = 1; m <= n; m++) {
    const out: Shape[] = [];
    for (let i = 0; i < m; i++) for (const l of memo[i]) for (const r of memo[m - 1 - i]) out.push({ left: l, right: r });
    memo.push(out);
  }
  return n === 0 ? [] : memo[n];
}

export function shapeSize(s: Shape | null): number {
  return s ? 1 + shapeSize(s.left) + shapeSize(s.right) : 0;
}

export function shapeHeight(s: Shape | null): number {
  return s ? 1 + Math.max(shapeHeight(s.left), shapeHeight(s.right)) : 0;
}

/** Sum of node depths (root at 0): the total comparisons to find every key, less n. */
export function internalPathLength(s: Shape | null, d = 0): number {
  return s ? d + internalPathLength(s.left, d + 1) + internalPathLength(s.right, d + 1) : 0;
}

/** A canonical string for a shape: "(" left ")" right, the bijection with balanced parentheses. */
export function shapeKey(s: Shape | null): string {
  return s ? `(${shapeKey(s.left)})${shapeKey(s.right)}` : '';
}

/** The Dyck path of a shape: up for "(", down for ")". */
export function dyckPath(s: Shape | null): number[] {
  return [...shapeKey(s)].map((c) => (c === '(' ? 1 : -1));
}

/** The number of insertion orders of n distinct keys that produce this BST shape: n!/∏ subtree sizes. */
export function ordersForShape(s: Shape | null): bigint {
  let num = BigInt(1);
  let den = BigInt(1);
  const n = shapeSize(s);
  for (let k = 2; k <= n; k++) num *= BigInt(k);
  const walk = (t: Shape | null): number => {
    if (!t) return 0;
    const m = 1 + walk(t.left) + walk(t.right);
    den *= BigInt(m);
    return m;
  };
  walk(s);
  return num / den;
}

/** The shape of the BST made by inserting the keys in order. */
export function shapeOfOrder(keys: readonly number[]): Shape | null {
  type N = { key: number; left: N | null; right: N | null };
  let root: N | null = null;
  for (const k of keys) {
    const node: N = { key: k, left: null, right: null };
    if (!root) {
      root = node;
      continue;
    }
    let n: N = root;
    for (;;) {
      if (k < n.key) {
        if (!n.left) {
          n.left = node;
          break;
        }
        n = n.left;
      } else {
        if (!n.right) {
          n.right = node;
          break;
        }
        n = n.right;
      }
    }
  }
  const strip = (n: N | null): Shape | null => (n ? { left: strip(n.left), right: strip(n.right) } : null);
  return strip(root);
}

export function harmonic(n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += 1 / k;
  return s;
}

/** Exact average depth of a node (root at 0) in a BST built from a random order of n keys: 2(1 + 1/n)Hₙ − 4. */
export function averageDepthExact(n: number): number {
  if (n < 1) return 0;
  return 2 * (1 + 1 / n) * harmonic(n) - 4;
}

/** Heights h = 0, 1, 2, … with P[height = h], and the expected height. */
export interface HeightDistribution {
  expected: number;
  pmf: number[];
}

/**
 * Let a(n, h) be the weight of trees on n nodes with height at most h. Splitting at the root,
 * a(n, h) = w(n) Σ_r a(r − 1, h − 1) a(n − r, h − 1). With w(n) = 1/n the weights are probabilities
 * for a random insertion order; with w(n) = 1 they count shapes, to be divided by Cₙ. n ≤ 400.
 */
function heightsBy(n: number, weight: (m: number) => number, total: number): HeightDistribution {
  const N = Math.max(0, Math.min(400, Math.floor(n)));
  let prev = new Float64Array(N + 1);
  prev[0] = 1;
  const atMost = [prev[N] / total];
  for (let hgt = 1; hgt <= N; hgt++) {
    const row = new Float64Array(N + 1);
    row[0] = 1;
    for (let m = 1; m <= N; m++) {
      let s = 0;
      for (let r = 1; r <= m; r++) s += prev[r - 1] * prev[m - r];
      row[m] = s * weight(m);
    }
    atMost.push(row[N] / total);
    prev = row;
    if (row[N] / total > 1 - 1e-12) break;
  }
  const pmf = atMost.map((p, h) => Math.max(0, p - (h ? atMost[h - 1] : 0)));
  return { expected: pmf.reduce((s, p, h) => s + p * h, 0), pmf };
}

/** The exact distribution of the height (levels) of a BST built from a random order of n keys. */
export function heightDistribution(n: number): HeightDistribution {
  return heightsBy(n, (m) => 1 / m, 1);
}

/** The exact distribution of the height when every one of the Cₙ shapes is equally likely. */
export function uniformHeightDistribution(n: number): HeightDistribution {
  const N = Math.max(0, Math.min(400, Math.floor(n)));
  return heightsBy(N, () => 1, catalan(N));
}
