/**
 * Greedy algorithms: interval scheduling under four greedy rules (only earliest-finish is always
 * optimal), Huffman coding, and making change with coins, where greedy works for some coin systems
 * and fails for others.
 */
import { seededRng } from './random';

export interface Interval {
  start: number;
  end: number;
}

export type IntervalRule = 'earliest-finish' | 'earliest-start' | 'shortest' | 'fewest-conflicts';

export const INTERVAL_RULES: readonly { value: IntervalRule; label: string }[] = [
  { value: 'earliest-finish', label: 'Earliest finish' },
  { value: 'earliest-start', label: 'Earliest start' },
  { value: 'shortest', label: 'Shortest' },
  { value: 'fewest-conflicts', label: 'Fewest clashes' },
];

/** Do two half-open intervals [start, end) overlap? */
export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/**
 * Pick intervals greedily: repeatedly take the best remaining interval by the rule (ties by index)
 * and discard everything that clashes with it. Returns indices in the order chosen.
 */
export function greedySchedule(intervals: readonly Interval[], rule: IntervalRule): number[] {
  let left = intervals.map((_, i) => i);
  const chosen: number[] = [];
  const score = (i: number): number => {
    const iv = intervals[i];
    switch (rule) {
      case 'earliest-finish':
        return iv.end;
      case 'earliest-start':
        return iv.start;
      case 'shortest':
        return iv.end - iv.start;
      case 'fewest-conflicts':
        return left.filter((j) => j !== i && overlaps(iv, intervals[j])).length;
    }
  };
  while (left.length) {
    let best = left[0];
    let bestScore = score(best);
    for (const i of left) {
      const s = score(i);
      if (s < bestScore || (s === bestScore && i < best)) {
        best = i;
        bestScore = s;
      }
    }
    chosen.push(best);
    left = left.filter((j) => j !== best && !overlaps(intervals[best], intervals[j]));
  }
  return chosen;
}

/** The largest number of pairwise disjoint intervals, by trying every subset (n ≤ 20). */
export function maxDisjointBrute(intervals: readonly Interval[]): number {
  const n = intervals.length;
  if (n > 20) throw new Error('brute force is limited to 20 intervals');
  let best = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    const idx: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) idx.push(i);
    if (idx.length <= best) continue;
    let ok = true;
    for (let a = 0; a < idx.length && ok; a++) for (let b = a + 1; b < idx.length && ok; b++) if (overlaps(intervals[idx[a]], intervals[idx[b]])) ok = false;
    if (ok) best = idx.length;
  }
  return best;
}

/** n random intervals with whole-number ends in [0, span]. */
export function randomIntervals(n: number, seed: number, span = 24): Interval[] {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => {
    const len = 1 + Math.floor(rng() * Math.max(1, span / 4));
    const start = Math.floor(rng() * (span - len + 1));
    return { start, end: start + len };
  });
}

export type HuffmanNode = { symbol: string; weight: number; id: number } | { left: HuffmanNode; right: HuffmanNode; weight: number; id: number };

export interface HuffmanResult {
  root: HuffmanNode | null;
  /** The merges in order: the two lightest trees joined into one. */
  merges: { a: HuffmanNode; b: HuffmanNode; merged: HuffmanNode }[];
  codes: Map<string, string>;
  /** Total bits to encode the text. */
  bits: number;
  /** Shannon entropy of the symbol frequencies, in bits per symbol. */
  entropy: number;
}

/** Count each character of a text. Sorted by count (descending), then by character. */
export function symbolCounts(text: string): [string, number][] {
  const m = new Map<string, number>();
  for (const ch of Array.from(text)) m.set(ch, (m.get(ch) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

/**
 * Huffman (1952): repeatedly merge the two lightest trees. Ties break by creation order, so the
 * tree is deterministic. A single distinct symbol gets the one-bit code "0".
 */
export function huffman(counts: readonly [string, number][]): HuffmanResult {
  let id = 0;
  let pool: HuffmanNode[] = counts.filter(([, w]) => w > 0).map(([symbol, weight]) => ({ symbol, weight, id: id++ }));
  const total = pool.reduce((s, n) => s + n.weight, 0);
  const entropy = total ? -pool.reduce((s, n) => s + (n.weight / total) * Math.log2(n.weight / total), 0) : 0;
  const merges: HuffmanResult['merges'] = [];
  const codes = new Map<string, string>();
  if (!pool.length) return { root: null, merges, codes, bits: 0, entropy };
  while (pool.length > 1) {
    pool = pool.slice().sort((x, y) => x.weight - y.weight || x.id - y.id);
    const [a, b, ...rest] = pool;
    const merged: HuffmanNode = { left: a, right: b, weight: a.weight + b.weight, id: id++ };
    merges.push({ a, b, merged });
    pool = [...rest, merged];
  }
  const root = pool[0];
  const walk = (node: HuffmanNode, code: string) => {
    if ('symbol' in node) codes.set(node.symbol, code || '0');
    else {
      walk(node.left, code + '0');
      walk(node.right, code + '1');
    }
  };
  walk(root, '');
  let bits = 0;
  for (const [s, w] of counts) if (w > 0) bits += w * (codes.get(s)?.length ?? 0);
  return { root, merges, codes, bits, entropy };
}

/** Greedy change: always take the largest coin that fits. Returns coin counts (largest first), or null if stuck. */
export function greedyChange(amount: number, coins: readonly number[]): number[] | null {
  const sorted = [...new Set(coins)].filter((c) => c > 0).sort((a, b) => b - a);
  const used: number[] = [];
  let left = amount;
  for (const c of sorted) {
    while (left >= c) {
      used.push(c);
      left -= c;
    }
  }
  return left === 0 ? used : null;
}

/** Fewest coins for every amount 0..max by dynamic programming; Infinity where impossible. */
export function fewestCoinsTable(max: number, coins: readonly number[]): { count: number[]; last: number[] } {
  const count = new Array<number>(max + 1).fill(Infinity);
  const last = new Array<number>(max + 1).fill(0);
  count[0] = 0;
  const cs = [...new Set(coins)].filter((c) => c > 0).sort((a, b) => b - a);
  for (let a = 1; a <= max; a++) {
    for (const c of cs) {
      if (c <= a && count[a - c] + 1 < count[a]) {
        count[a] = count[a - c] + 1;
        last[a] = c;
      }
    }
  }
  return { count, last };
}

/** Read an optimal set of coins for `amount` back out of the table. */
export function optimalChange(amount: number, table: { count: number[]; last: number[] }): number[] | null {
  if (!(table.count[amount] < Infinity)) return null;
  const used: number[] = [];
  for (let a = amount; a > 0; a -= table.last[a]) used.push(table.last[a]);
  return used.sort((x, y) => y - x);
}

/**
 * Amounts where greedy uses more coins than necessary, up to `max`. By Kozen and Zaks (1994), if a
 * system with a 1-coin has any counterexample, it has one below the sum of its two largest coins.
 */
export function greedyCounterexamples(coins: readonly number[], max: number): number[] {
  const table = fewestCoinsTable(max, coins);
  const out: number[] = [];
  for (let a = 1; a <= max; a++) {
    const g = greedyChange(a, coins);
    if (table.count[a] < Infinity && (g === null || g.length > table.count[a])) out.push(a);
  }
  return out;
}

/** The search bound from Kozen and Zaks: the sum of the two largest coins (or the only coin). */
export function counterexampleBound(coins: readonly number[]): number {
  const s = [...new Set(coins)].filter((c) => c > 0).sort((a, b) => b - a);
  return s.length >= 2 ? s[0] + s[1] : (s[0] ?? 0);
}
