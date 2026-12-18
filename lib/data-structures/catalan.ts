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
  let c = 1n;
  for (let k = 0; k < n; k++) c = (c * BigInt(2 * (2 * k + 1))) / BigInt(k + 2);
  return c;
}

/** Cₙ as a number (exact up to n = 30, then rounded). */
export function catalan(n: number): number {
  return Number(catalanBig(n));
}

/** Cₙ by the recurrence Cₙ = Σ Cᵢ Cₙ₋₁₋ᵢ: choose the root, then a shape on each side. */
export function catalanByRecurrence(n: number): bigint[] {
  const c: bigint[] = [1n];
  for (let m = 1; m <= n; m++) {
    let s = 0n;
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
  let num = 1n;
  let den = 1n;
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

/**
 * The exact distribution of the height (levels) of a random BST on n keys: P[height ≤ h] by the
 * recurrence p(n, h) = (1/n) Σ_r p(r − 1, h − 1) p(n − r, h − 1), each root rank r equally likely.
 * Returns the expected height and P[height = h] for each h. O(n² · n) time; n ≤ 400.
 */
export function heightDistribution(n: number): { expected: number; pmf: number[] } {
  const N = Math.max(0, Math.min(400, Math.floor(n)));
  // atMost[h][m] = P(height of random BST on m keys ≤ h)
  const atMost: Float64Array[] = [];
  const row0 = new Float64Array(N + 1);
  row0[0] = 1;
  atMost.push(row0);
  for (let hgt = 1; hgt <= N; hgt++) {
    const prev = atMost[hgt - 1];
    const row = new Float64Array(N + 1);
    row[0] = 1;
    for (let m = 1; m <= N; m++) {
      let s = 0;
      for (let r = 1; r <= m; r++) s += prev[r - 1] * prev[m - r];
      row[m] = s / m;
    }
    atMost.push(row);
    if (row[N] > 1 - 1e-15) break;
  }
  const pmf: number[] = [];
  let expected = 0;
  for (let hgt = 0; hgt < atMost.length; hgt++) {
    const p = atMost[hgt][N] - (hgt ? atMost[hgt - 1][N] : 0);
    pmf.push(Math.max(0, p));
    expected += hgt * Math.max(0, p);
  }
  return { expected, pmf };
}
