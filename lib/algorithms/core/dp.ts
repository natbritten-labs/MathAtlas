/**
 * Dynamic programming: Fibonacci three ways (naive recursion, memoised, bottom-up) with their call
 * counts; edit distance and longest common subsequence with their tables and a traceback; and the
 * 0/1 knapsack table, with brute force over all subsets for checking.
 */

/** Calls made by the naive recursion fib(n) = fib(n−1) + fib(n−2): 2·F(n+1) − 1. Exact up to n ≈ 75. */
export function naiveFibCalls(n: number): number {
  let a = 1; // calls(0)
  let b = 1; // calls(1)
  if (n <= 1) return 1;
  for (let k = 2; k <= n; k++) [a, b] = [b, a + b + 1];
  return b;
}

/** F(n) as a BigInt, bottom-up. */
export function fibonacci(n: number): bigint {
  let a = BigInt(0);
  let b = BigInt(1);
  for (let k = 0; k < n; k++) [a, b] = [b, a + b];
  return a;
}

export interface CallNode {
  n: number;
  /** True when the memoised version answers this call from its table. */
  cached: boolean;
  children: CallNode[];
}

/** The call tree of fib(n), naive (every call recurses) or memoised (repeat calls hit the table). n ≤ 12. */
export function fibCallTree(n: number, memo: boolean): CallNode {
  if (n > 12) throw new Error('call trees are drawn up to n = 12');
  const known = new Set<number>();
  const call = (k: number): CallNode => {
    if (memo && known.has(k)) return { n: k, cached: true, children: [] };
    const node: CallNode = { n: k, cached: false, children: k <= 1 ? [] : [call(k - 1), call(k - 2)] };
    known.add(k);
    return node;
  };
  return call(n);
}

export function countCalls(node: CallNode): number {
  return 1 + node.children.reduce((s, c) => s + countCalls(c), 0);
}

export type EditOp = { op: 'match' | 'substitute'; a: string; b: string } | { op: 'delete'; a: string } | { op: 'insert'; b: string };

/** Edit distance table D[i][j] for prefixes a[0..i) and b[0..j), with unit costs (Levenshtein, 1965). */
export function editDistanceTable(a: string, b: string): number[][] {
  const A = Array.from(a);
  const B = Array.from(b);
  const D = Array.from({ length: A.length + 1 }, (_, i) => Array.from({ length: B.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= A.length; i++)
    for (let j = 1; j <= B.length; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
  return D;
}

/** Walk back through the table from the corner to recover one cheapest alignment. */
export function editAlignment(a: string, b: string, D: number[][] = editDistanceTable(a, b)): { ops: EditOp[]; cells: [number, number][] } {
  const A = Array.from(a);
  const B = Array.from(b);
  let i = A.length;
  let j = B.length;
  const ops: EditOp[] = [];
  const cells: [number, number][] = [[i, j]];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)) {
      ops.push(A[i - 1] === B[j - 1] ? { op: 'match', a: A[i - 1], b: B[j - 1] } : { op: 'substitute', a: A[i - 1], b: B[j - 1] });
      i--;
      j--;
    } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) {
      ops.push({ op: 'delete', a: A[i - 1] });
      i--;
    } else {
      ops.push({ op: 'insert', b: B[j - 1] });
      j--;
    }
    cells.push([i, j]);
  }
  return { ops: ops.reverse(), cells: cells.reverse() };
}

/** Edit distance by plain recursion, for checking short strings. */
export function editDistanceBrute(a: string, b: string): number {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  return Math.min(
    editDistanceBrute(a.slice(1), b) + 1,
    editDistanceBrute(a, b.slice(1)) + 1,
    editDistanceBrute(a.slice(1), b.slice(1)) + (a[0] === b[0] ? 0 : 1),
  );
}

/** Longest common subsequence table L[i][j] for prefixes of a and b. */
export function lcsTable(a: string, b: string): number[][] {
  const A = Array.from(a);
  const B = Array.from(b);
  const L = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0));
  for (let i = 1; i <= A.length; i++)
    for (let j = 1; j <= B.length; j++) L[i][j] = A[i - 1] === B[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1]);
  return L;
}

/** One longest common subsequence, and the table cells its traceback visits. */
export function lcsTraceback(a: string, b: string, L: number[][] = lcsTable(a, b)): { lcs: string; cells: [number, number][] } {
  const A = Array.from(a);
  const B = Array.from(b);
  let i = A.length;
  let j = B.length;
  const out: string[] = [];
  const cells: [number, number][] = [[i, j]];
  while (i > 0 && j > 0) {
    if (A[i - 1] === B[j - 1]) {
      out.push(A[i - 1]);
      i--;
      j--;
    } else if (L[i - 1][j] >= L[i][j - 1]) i--;
    else j--;
    cells.push([i, j]);
  }
  return { lcs: out.reverse().join(''), cells: cells.reverse() };
}

/** Is s a subsequence of t? */
export function isSubsequence(s: string, t: string): boolean {
  const S = Array.from(s);
  let k = 0;
  for (const ch of Array.from(t)) if (k < S.length && S[k] === ch) k++;
  return k === S.length;
}

export interface Item {
  weight: number;
  value: number;
}

/** 0/1 knapsack: K[i][c] is the best value using the first i items within capacity c. */
export function knapsackTable(items: readonly Item[], capacity: number): number[][] {
  const K = Array.from({ length: items.length + 1 }, () => new Array<number>(capacity + 1).fill(0));
  for (let i = 1; i <= items.length; i++) {
    const { weight, value } = items[i - 1];
    for (let c = 0; c <= capacity; c++) K[i][c] = weight <= c ? Math.max(K[i - 1][c], K[i - 1][c - weight] + value) : K[i - 1][c];
  }
  return K;
}

/** The items an optimal packing takes, read back from the table. */
export function knapsackChoice(items: readonly Item[], capacity: number, K: number[][] = knapsackTable(items, capacity)): number[] {
  const take: number[] = [];
  let c = capacity;
  for (let i = items.length; i > 0; i--) {
    if (K[i][c] !== K[i - 1][c]) {
      take.push(i - 1);
      c -= items[i - 1].weight;
    }
  }
  return take.reverse();
}

/** Best value by trying all 2ⁿ subsets (n ≤ 20), and how many subsets that was. */
export function knapsackBrute(items: readonly Item[], capacity: number): { best: number; subsets: number } {
  const n = items.length;
  if (n > 20) throw new Error('brute force is limited to 20 items');
  let best = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    let w = 0;
    let v = 0;
    for (let i = 0; i < n; i++)
      if (mask & (1 << i)) {
        w += items[i].weight;
        v += items[i].value;
      }
    if (w <= capacity && v > best) best = v;
  }
  return { best, subsets: 2 ** n };
}

/** Subset sum by DP over reachable sums: which totals up to `target` can some subset make? */
export function subsetSumTable(nums: readonly number[], target: number): { reachable: boolean[]; cells: number } {
  const reachable = new Array<boolean>(target + 1).fill(false);
  reachable[0] = true;
  for (const x of nums) for (let s = target; s >= x; s--) if (reachable[s - x]) reachable[s] = true;
  return { reachable, cells: nums.length * (target + 1) };
}
