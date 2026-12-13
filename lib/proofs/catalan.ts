/**
 * Catalan objects and the bijections between them. A balanced bracket string is read as a Dyck
 * path (“(” up, “)” down), as a full binary tree (via lib/proofs/binaryTrees: "(" + left + ")" +
 * right), and as a triangulation of a polygon with n + 2 sides: each internal node of the tree is
 * a triangle, its left subtree triangulates the polygon cut off by one side of that triangle and
 * its right subtree the polygon cut off by the other.
 */
import { internal, parseBrackets, type Tree } from './binaryTrees';

const ZERO = BigInt(0);
const ONE = BigInt(1);

/** The Catalan number C_n = (2n)! / (n! (n + 1)!), exactly (OEIS A000108). */
export function catalan(n: number): bigint {
  let c = ONE;
  for (let i = 0; i < n; i++) c = (c * BigInt(2 * (2 * i + 1))) / BigInt(i + 2);
  return c;
}

/**
 * Ballot numbers: the number of ways to finish a bracket string that has `open` unmatched “(”
 * with `left` characters still to write.
 */
function completions(left: number, open: number): bigint {
  if (open < 0 || open > left || (left - open) % 2 !== 0) return ZERO;
  // Paths of `left` steps from height `open` to 0 that stay at or above 0 (reflection principle).
  const ups = (left - open) / 2;
  return binom(left, ups) - binom(left, ups - 1);
}

function binom(n: number, k: number): bigint {
  if (k < 0 || k > n) return ZERO;
  const m = Math.min(k, n - k);
  let r = ONE;
  for (let i = 1; i <= m; i++) r = (r * BigInt(n - m + i)) / BigInt(i);
  return r;
}

/** The index-th balanced string of n pairs, in lexicographic order with “(” before “)”. */
export function bracketsAt(n: number, index: bigint): string {
  const total = catalan(n);
  let i = ((index % total) + total) % total;
  let open = 0;
  let out = '';
  for (let pos = 0; pos < 2 * n; pos++) {
    const left = 2 * n - pos - 1;
    const withOpen = completions(left, open + 1);
    if (i < withOpen) {
      out += '(';
      open++;
    } else {
      i -= withOpen;
      out += ')';
      open--;
    }
  }
  return out;
}

/** The position of a balanced string among all balanced strings of its length. */
export function bracketsIndex(s: string): bigint {
  let open = 0;
  let i = ZERO;
  for (let pos = 0; pos < s.length; pos++) {
    const left = s.length - pos - 1;
    if (s[pos] === ')') {
      i += completions(left, open + 1);
      open--;
    } else open++;
  }
  return i;
}

/** Heights of the Dyck path of a bracket string, starting from 0. */
export function dyckHeights(s: string): number[] {
  const h = [0];
  for (const ch of s) h.push(h[h.length - 1] + (ch === '(' ? 1 : -1));
  return h;
}

export interface Triangulation {
  /** Vertices of the polygon are 0, 1, …, n + 1. */
  sides: number;
  /** Each triangle [i, k, j] with i < k < j; the root triangle sits on the side (0, n + 1). */
  triangles: [number, number, number][];
  /** The n − 1 diagonals, as pairs i < j. */
  diagonals: [number, number][];
}

/** The triangulation of the (n + 2)-gon that matches a full binary tree with n internal nodes. */
export function triangulationOf(tree: Tree): Triangulation {
  const n = internal(tree);
  const triangles: [number, number, number][] = [];
  const diagonals: [number, number][] = [];
  const walk = (t: Tree, i: number, j: number) => {
    if (t.kind === 'leaf') return;
    const k = i + internal(t.left) + 1;
    triangles.push([i, k, j]);
    if (k - i > 1) diagonals.push([i, k]);
    if (j - k > 1) diagonals.push([k, j]);
    walk(t.left, i, k);
    walk(t.right, k, j);
  };
  walk(tree, 0, n + 1);
  return { sides: n + 2, triangles, diagonals };
}

/** The inverse map: rebuild the bracket string from a triangulation's triangles. */
export function bracketsOfTriangulation(tri: Triangulation): string {
  const byBase = new Map<string, number>();
  for (const [i, k, j] of tri.triangles) byBase.set(`${i}-${j}`, k);
  const read = (i: number, j: number): string => {
    if (j - i < 2) return '';
    const k = byBase.get(`${i}-${j}`);
    if (k === undefined) return '';
    return `(${read(i, k)})${read(k, j)}`;
  };
  return read(0, tri.sides - 1);
}

/** Bracket string → tree, for strings already known to be balanced. */
export function treeOf(s: string): Tree | null {
  const r = parseBrackets(s);
  return r.ok ? r.tree : null;
}
