/**
 * The comparison lower bound. A comparison sort run on every ordering of n items traces out a
 * decision tree: each internal node is one comparison, each leaf one input ordering. Here the tree
 * is built by actually running the sort on all n! inputs; an adversary answers comparisons so as to
 * keep as many orderings alive as possible; and counting sort and radix sort, which never compare,
 * show how sorting escapes the bound when the keys are small integers.
 */
import { runSort, type SortAlgorithm, type SortOptions } from './sorting';

export type DecisionNode =
  | { kind: 'compare'; i: number; j: number; less: DecisionNode; notLess: DecisionNode }
  | { kind: 'leaf'; input: number[] };

/** All permutations of 0..n−1 in lexicographic order. */
export function permutations(n: number): number[][] {
  const out: number[][] = [];
  const a = Array.from({ length: n }, (_, i) => i);
  const rec = (k: number) => {
    if (k === n) {
      out.push(a.slice());
      return;
    }
    for (let i = k; i < n; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      rec(k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  };
  rec(0);
  return out.sort((x, y) => {
    for (let i = 0; i < n; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  });
}

/**
 * Build the decision tree of a sort on n distinct items (n ≤ 8) by running it on every input
 * ordering. Comparisons are labelled by the items' original positions: "is item i < item j?".
 */
export function buildDecisionTree(algorithm: SortAlgorithm, n: number, options: SortOptions = {}): DecisionNode {
  if (n < 1 || n > 8) throw new Error('decision trees are built for 1 to 8 items');
  type Draft = { i: number; j: number; less?: Draft | number[]; notLess?: Draft | number[] };
  let root: Draft | number[] | undefined;
  for (const input of permutations(n)) {
    const position = new Array<number>(n);
    input.forEach((v, p) => (position[v] = p));
    const { log } = runSort(algorithm, input, { ...options, logValues: true });
    if (log.length === 0) {
      root = input;
      continue;
    }
    let slot: { get: () => Draft | number[] | undefined; set: (d: Draft | number[]) => void } = { get: () => root, set: (d) => (root = d) };
    for (let k = 0; k < log.length; k++) {
      const [x, y, lt] = log[k];
      const i = position[x];
      const j = position[y];
      let node = slot.get();
      if (node === undefined) {
        node = { i, j };
        slot.set(node);
      }
      if (Array.isArray(node) || node.i !== i || node.j !== j) throw new Error('the sort is not deterministic on comparisons');
      const here = node;
      slot = lt ? { get: () => here.less, set: (d) => (here.less = d) } : { get: () => here.notLess, set: (d) => (here.notLess = d) };
    }
    if (slot.get() !== undefined) throw new Error('two inputs reached the same leaf');
    slot.set(input);
  }
  const finish = (d: Draft | number[] | undefined): DecisionNode => {
    if (d === undefined) return { kind: 'leaf', input: [] };
    if (Array.isArray(d)) return { kind: 'leaf', input: d };
    return { kind: 'compare', i: d.i, j: d.j, less: finish(d.less), notLess: finish(d.notLess) };
  };
  return finish(root);
}

export interface TreeStats {
  leaves: number;
  /** Empty branches: outcomes the sort never meets (it asked a question whose answer it knew). */
  deadEnds: number;
  height: number;
  averageDepth: number;
  internal: number;
}

export function treeStats(root: DecisionNode): TreeStats {
  let leaves = 0;
  let deadEnds = 0;
  let height = 0;
  let depthSum = 0;
  let internal = 0;
  const walk = (node: DecisionNode, depth: number) => {
    if (node.kind === 'leaf') {
      if (node.input.length === 0) {
        deadEnds++;
        return;
      }
      leaves++;
      depthSum += depth;
      if (depth > height) height = depth;
      return;
    }
    internal++;
    walk(node.less, depth + 1);
    walk(node.notLess, depth + 1);
  };
  walk(root, 0);
  return { leaves, deadEnds, height, averageDepth: leaves ? depthSum / leaves : 0, internal };
}

/** ⌈log₂ n!⌉: the fewest comparisons any comparison sort needs in its worst case. */
export function comparisonLowerBound(n: number): number {
  let s = 0;
  for (let k = 2; k <= n; k++) s += Math.log2(k);
  return Math.max(0, Math.ceil(s - 1e-9));
}

/** The worst-case comparisons of merge insertion (Ford and Johnson, 1959): the sum of ⌈log₂(3k/4)⌉ for k = 1..n. */
export function fordJohnsonWorstCase(n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += Math.ceil(Math.log2((3 * k) / 4));
  return s;
}

/** The orderings still consistent with the answers so far, each as the rank of every item. */
export interface AdversaryState {
  n: number;
  alive: number[][];
  asked: { i: number; j: number; less: boolean }[];
}

export function startAdversary(n: number): AdversaryState {
  return { n, alive: permutations(n), asked: [] };
}

/**
 * Answer "is item i smaller than item j?" the way that keeps more orderings alive: the adversary
 * never contradicts itself, but makes each answer as unhelpful as possible, so each question at
 * best halves the orderings left.
 */
export function adversaryAnswer(state: AdversaryState, i: number, j: number): AdversaryState {
  const yes = state.alive.filter((r) => r[i] < r[j]);
  const no = state.alive.filter((r) => r[i] > r[j]);
  const less = yes.length >= no.length;
  return { n: state.n, alive: less ? yes : no, asked: [...state.asked, { i, j, less }] };
}

export interface CountingSortRun {
  counts: number[];
  /** Start position of each key in the output (prefix sums of counts). */
  starts: number[];
  output: number[];
  /** Array reads and writes: one pass to count, one over the keys, one to place. */
  operations: number;
}

/** Counting sort of integers in [0, k): count each key, take prefix sums, place stably. */
export function countingSort(a: readonly number[], k: number): CountingSortRun {
  const counts = new Array<number>(k).fill(0);
  for (const v of a) {
    if (!Number.isInteger(v) || v < 0 || v >= k) throw new Error(`key ${v} outside 0..${k - 1}`);
    counts[v]++;
  }
  const starts = new Array<number>(k).fill(0);
  for (let v = 1; v < k; v++) starts[v] = starts[v - 1] + counts[v - 1];
  const next = starts.slice();
  const output = new Array<number>(a.length);
  for (const v of a) output[next[v]++] = v;
  return { counts, starts, output, operations: 2 * a.length + k };
}

export interface RadixPass {
  /** Which digit (0 = least significant). */
  digit: number;
  /** The array after this pass. */
  after: number[];
}

/** LSD radix sort in the given base: a stable counting sort on each digit, least significant first. */
export function radixSort(a: readonly number[], base = 10): { passes: RadixPass[]; output: number[]; operations: number } {
  if (base < 2) throw new Error('base must be at least 2');
  let cur = a.slice();
  const max = cur.reduce((m, v) => Math.max(m, v), 0);
  const passes: RadixPass[] = [];
  let operations = 0;
  for (let digit = 0, place = 1; digit === 0 || place <= max; digit++, place *= base) {
    const buckets: number[][] = Array.from({ length: base }, () => []);
    for (const v of cur) buckets[Math.floor(v / place) % base].push(v);
    cur = buckets.flat();
    operations += 2 * cur.length + base;
    passes.push({ digit, after: cur.slice() });
    if (place > max / base) break;
  }
  return { passes, output: cur, operations };
}
