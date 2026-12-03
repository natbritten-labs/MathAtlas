/**
 * Counting by bijection, for the Set Theory lesson "Counting by Bijection".
 *
 * Each pairing comes with its inverse, so the tests can check that the two compose to the identity:
 *  - a subset of {0, …, n − 1} and its bit string (via finite.ts);
 *  - a balanced bracket word, its Dyck path (up for "(", down for ")") and its binary tree (the
 *    first-return decomposition: a non-empty word is "(" L ")" R, and becomes a node whose left
 *    subtree comes from L and right subtree from R, so each node is one bracket pair);
 *  - a lattice path of E and N steps, its word, and the set of positions holding an E;
 *  - the reflection principle: a path of n up and n down steps that dips below the axis has the part
 *    after its first visit to −1 flipped, and lands at −2 instead of 0.
 * Plus the pigeonhole helpers (the guarantee ⌈n/m⌉, the best spread, quarters of a square, odd
 * parts) and derangements by inclusion–exclusion with the per-term breakdown.
 */
import { binomial, factorial } from './counting';
import { bitString, fullMask, type Mask } from './finite';
import { randomInt, type Rng } from '@/lib/crypto/random';

// ---------------------------------------------------------------------------------------------
// Subsets and bit strings
// ---------------------------------------------------------------------------------------------

/** The subset of {0, …, n − 1} as its bit string, element 0 first ("101" is {0, 2}). */
export function subsetToBits(mask: Mask, n: number): string {
  return bitString(mask & fullMask(n), n);
}

/** The inverse: a string of 0s and 1s back to its subset (null if a character is not 0 or 1). */
export function bitsToSubset(bits: string): Mask | null {
  if (bits.length > 30) return null;
  let m = 0;
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') m |= 1 << i;
    else if (bits[i] !== '0') return null;
  }
  return m;
}

// ---------------------------------------------------------------------------------------------
// Balanced brackets, Dyck paths, binary trees
// ---------------------------------------------------------------------------------------------

/** Is the word a balanced bracket word in "(" and ")"? */
export function isBalanced(word: string): boolean {
  let h = 0;
  for (const ch of word) {
    if (ch === '(') h++;
    else if (ch === ')') {
      h--;
      if (h < 0) return false;
    } else return false;
  }
  return h === 0;
}

/** Every balanced bracket word with n pairs, in dictionary order with "(" before ")" (0 ≤ n ≤ 8). */
export function dyckWords(n: number): string[] {
  if (!Number.isInteger(n) || n < 0 || n > 8) throw new RangeError('dyckWords needs 0 ≤ n ≤ 8');
  const out: string[] = [];
  const go = (prefix: string, open: number, close: number) => {
    if (open === n && close === n) {
      out.push(prefix);
      return;
    }
    if (open < n) go(prefix + '(', open + 1, close);
    if (close < open) go(prefix + ')', open, close + 1);
  };
  go('', 0, 0);
  return out;
}

/** The steps of the path: +1 for each "(", −1 for each ")". */
export function bracketsToPath(word: string): number[] {
  return Array.from(word, (ch) => (ch === '(' ? 1 : -1));
}

/** The inverse of bracketsToPath. */
export function pathToBrackets(steps: readonly number[]): string {
  return steps.map((s) => (s > 0 ? '(' : ')')).join('');
}

/** The heights of a path after 0, 1, …, len steps (heights[0] = 0). */
export function heights(steps: readonly number[]): number[] {
  const h = [0];
  for (const s of steps) h.push(h[h.length - 1] + s);
  return h;
}

/**
 * For each position of a balanced word, the number of its bracket pair: pairs are numbered 0, 1, …
 * in the order their "(" appears, and a ")" gets the number of the "(" it closes. An up step of the
 * Dyck path and the down step that first returns to its starting level share the number.
 * Returns null if the word is not balanced.
 */
export function pairIds(word: string): number[] | null {
  if (!isBalanced(word)) return null;
  const ids: number[] = [];
  const stack: number[] = [];
  let next = 0;
  for (const ch of word) {
    if (ch === '(') {
      stack.push(next);
      ids.push(next++);
    } else ids.push(stack.pop() as number);
  }
  return ids;
}

/** A binary tree: null is the empty tree; each node remembers the number of its bracket pair. */
export type BinaryTree = null | { left: BinaryTree; right: BinaryTree; pair: number };

/**
 * Balanced word to binary tree by the first-return decomposition: w = "(" L ")" R becomes a node
 * with left subtree from L and right subtree from R. Returns undefined if the word is not balanced.
 */
export function wordToTree(word: string): BinaryTree | undefined {
  const ids = pairIds(word);
  if (!ids) return undefined;
  const build = (lo: number, hi: number): BinaryTree => {
    if (lo >= hi) return null;
    // word[lo] is "("; find where its pair closes (the first return to the starting level).
    let h = 0;
    let close = lo;
    for (let i = lo; i < hi; i++) {
      h += word[i] === '(' ? 1 : -1;
      if (h === 0) {
        close = i;
        break;
      }
    }
    return { pair: ids[lo], left: build(lo + 1, close), right: build(close + 1, hi) };
  };
  return build(0, word.length);
}

/** The inverse: a node becomes "(" + word(left) + ")" + word(right). */
export function treeToWord(tree: BinaryTree): string {
  return tree ? `(${treeToWord(tree.left)})${treeToWord(tree.right)}` : '';
}

/** Number of nodes. */
export function treeSize(tree: BinaryTree): number {
  return tree ? 1 + treeSize(tree.left) + treeSize(tree.right) : 0;
}

export interface PlacedNode {
  pair: number;
  x: number;
  depth: number;
  /** Index of the parent in the list, or −1 for the root. */
  parent: number;
  side: 'left' | 'right' | 'root';
}

export interface PlacedLeaf {
  x: number;
  depth: number;
  parent: number;
  side: 'left' | 'right';
}

/**
 * Lay a binary tree out for drawing as a full binary tree: every empty subtree becomes a leaf, and
 * x is the in-order position (leaves and nodes alternate, so x runs over 0, …, 2·size). An empty
 * tree is a single leaf.
 */
export function layoutTree(tree: BinaryTree): { nodes: PlacedNode[]; leaves: PlacedLeaf[]; width: number; depth: number } {
  const nodes: PlacedNode[] = [];
  const leaves: PlacedLeaf[] = [];
  let x = 0;
  let maxDepth = 0;
  const visit = (t: BinaryTree, depth: number, parent: number, side: 'left' | 'right' | 'root') => {
    maxDepth = Math.max(maxDepth, depth);
    if (!t) {
      leaves.push({ x: x++, depth, parent, side: side === 'root' ? 'left' : side });
      return;
    }
    const idx = nodes.length;
    nodes.push({ pair: t.pair, x: 0, depth, parent, side });
    visit(t.left, depth + 1, idx, 'left');
    nodes[idx].x = x++;
    visit(t.right, depth + 1, idx, 'right');
  };
  visit(tree, 0, -1, 'root');
  return { nodes, leaves, width: x, depth: maxDepth };
}

// ---------------------------------------------------------------------------------------------
// Lattice paths, words in E and N, and positions
// ---------------------------------------------------------------------------------------------

/** Every word with a letters E and b letters N, in dictionary order (E before N); a + b ≤ 16. */
export function latticeWords(a: number, b: number): string[] {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a + b > 16) throw new RangeError('latticeWords needs a, b ≥ 0 and a + b ≤ 16');
  const out: string[] = [];
  const go = (prefix: string, e: number, nn: number) => {
    if (e === a && nn === b) {
      out.push(prefix);
      return;
    }
    if (e < a) go(prefix + 'E', e + 1, nn);
    if (nn < b) go(prefix + 'N', e, nn + 1);
  };
  go('', 0, 0);
  return out;
}

/** The lattice points a word visits, starting at (0, 0): E adds 1 to x, N adds 1 to y. */
export function wordToPoints(word: string): [number, number][] {
  const pts: [number, number][] = [[0, 0]];
  let x = 0;
  let y = 0;
  for (const ch of word) {
    if (ch === 'E') x++;
    else y++;
    pts.push([x, y]);
  }
  return pts;
}

/** The inverse: a staircase of unit steps east or north back to its word (null if a step is not one). */
export function pointsToWord(points: readonly (readonly [number, number])[]): string | null {
  let w = '';
  for (let i = 1; i < points.length; i++) {
    const dx = points[i][0] - points[i - 1][0];
    const dy = points[i][1] - points[i - 1][1];
    if (dx === 1 && dy === 0) w += 'E';
    else if (dx === 0 && dy === 1) w += 'N';
    else return null;
  }
  return w;
}

/** The positions (counting from 1) of the E steps: a word with a Es is an a-element subset of {1, …, a + b}. */
export function wordToPositions(word: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < word.length; i++) if (word[i] === 'E') out.push(i + 1);
  return out;
}

/** The inverse: Es at the given positions (from 1), N everywhere else, length `len`. */
export function positionsToWord(positions: readonly number[], len: number): string {
  const set = new Set(positions);
  let w = '';
  for (let i = 1; i <= len; i++) w += set.has(i) ? 'E' : 'N';
  return w;
}

// ---------------------------------------------------------------------------------------------
// The reflection principle
// ---------------------------------------------------------------------------------------------

/** Every sequence of `ups` steps +1 and `downs` steps −1, ups first in dictionary order (ups + downs ≤ 16). */
export function stepSequences(ups: number, downs: number): number[][] {
  return latticeWords(ups, downs).map((w) => Array.from(w, (ch) => (ch === 'E' ? 1 : -1)));
}

/**
 * The index of the step at which the path first reaches height −1 (so the path's height after
 * step i + 1… is below the axis), or −1 if it never dips below 0.
 */
export function firstBadStep(steps: readonly number[]): number {
  let h = 0;
  for (let i = 0; i < steps.length; i++) {
    h += steps[i];
    if (h === -1) return i;
  }
  return -1;
}

/**
 * The reflection map: flip every step after the first visit to −1. On paths from 0 to 0 that dip
 * below the axis it lands on paths from 0 to −2, and applying it again undoes it, so it is a
 * bijection between the two sets. Returns null for a path that never reaches −1.
 */
export function reflect(steps: readonly number[]): number[] | null {
  const t = firstBadStep(steps);
  if (t < 0) return null;
  return steps.map((s, i) => (i > t ? -s : s));
}

/** The counts the reflection principle relates, for paths of n up and n down steps. */
export function reflectionCounts(n: number): { all: bigint; bad: bigint; good: bigint } {
  const all = binomial(2 * n, n);
  const bad = binomial(2 * n, n + 1);
  return { all, bad, good: all - bad };
}

// ---------------------------------------------------------------------------------------------
// Pigeonholes
// ---------------------------------------------------------------------------------------------

/** The pigeonhole guarantee: n pigeons in m holes put at least ⌈n/m⌉ in some hole (null when m = 0). */
export function pigeonholeBound(n: number, m: number): number | null {
  if (m <= 0) return null;
  return Math.ceil(n / m);
}

/** The most even spread of n pigeons over m holes: pigeon i goes to hole i mod m. Empty when m = 0. */
export function bestSpread(n: number, m: number): number[] {
  if (m <= 0) return [];
  return Array.from({ length: n }, (_, i) => i % m);
}

/** A random assignment of n pigeons to m holes. */
export function randomDrop(rng: Rng, n: number, m: number): number[] {
  if (m <= 0) return [];
  return Array.from({ length: n }, () => randomInt(rng, m));
}

/** How many pigeons sit in each hole (unplaced pigeons, null, are ignored). */
export function holeCounts(assign: readonly (number | null)[], m: number): number[] {
  const c = new Array(Math.max(0, m)).fill(0);
  for (const h of assign) if (h !== null && h >= 0 && h < m) c[h]++;
  return c;
}

/** The quarter of the unit square holding (x, y): 0 bottom left, 1 bottom right, 2 top left, 3 top right. */
export function quarterOf(x: number, y: number): number {
  return (x < 0.5 ? 0 : 1) + (y < 0.5 ? 0 : 2);
}

/** The closest pair of points (null for fewer than two). */
export function closestPair(points: readonly (readonly [number, number])[]): { i: number; j: number; d: number } | null {
  let best: { i: number; j: number; d: number } | null = null;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) {
      const d = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
      if (!best || d < best.d) best = { i, j, d };
    }
  return best;
}

/** The odd part of a positive whole number: k with every factor 2 divided out (12 → 3). */
export function oddPart(k: number): number {
  if (!Number.isInteger(k) || k <= 0) throw new RangeError('oddPart needs a positive integer');
  let x = k;
  while (x % 2 === 0) x /= 2;
  return x;
}

/**
 * Sort chosen numbers from 1…2n into the n holes labelled by the odd numbers 1, 3, …, 2n − 1 (hole
 * h holds the numbers with odd part 2h + 1), and report a pair that divides one another if two
 * share a hole: they are 2ⁱ·q and 2ʲ·q, so the smaller divides the larger.
 */
export function oddPartHoles(chosen: readonly number[], n: number): { holes: number[][]; pair: [number, number] | null } {
  const holes: number[][] = Array.from({ length: n }, () => []);
  for (const k of [...chosen].sort((a, b) => a - b)) {
    if (k >= 1 && k <= 2 * n) holes[(oddPart(k) - 1) / 2].push(k);
  }
  const crowded = holes.find((h) => h.length >= 2);
  return { holes, pair: crowded ? [crowded[0], crowded[1]] : null };
}

// ---------------------------------------------------------------------------------------------
// Derangements
// ---------------------------------------------------------------------------------------------

/** The people a permutation leaves in place (p[i] = i): the ones who got their own hat. */
export function fixedPoints(p: readonly number[]): number[] {
  const out: number[] = [];
  p.forEach((v, i) => {
    if (v === i) out.push(i);
  });
  return out;
}

/** A uniformly random permutation of {0, …, n − 1} (Fisher–Yates). */
export function randomPermutation(rng: Rng, n: number): number[] {
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

/** Every permutation of {0, …, n − 1} with no fixed point, in dictionary order (n ≤ 8). */
export function allDerangements(n: number): number[][] {
  if (!Number.isInteger(n) || n < 0 || n > 8) throw new RangeError('allDerangements needs 0 ≤ n ≤ 8');
  const out: number[][] = [];
  const p: number[] = [];
  const used = new Array(n).fill(false);
  const go = (i: number) => {
    if (i === n) {
      out.push(p.slice());
      return;
    }
    for (let v = 0; v < n; v++) {
      if (used[v] || v === i) continue;
      used[v] = true;
      p.push(v);
      go(i + 1);
      p.pop();
      used[v] = false;
    }
  };
  go(0);
  return out;
}

/** Brute force: the number of permutations of {0, …, n − 1} with no fixed point, counted one by one (n ≤ 8). */
export function countDerangementsBruteForce(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 8) throw new RangeError('needs 0 ≤ n ≤ 8');
  // Heap's algorithm over every permutation, checking each for a fixed point.
  const a = Array.from({ length: n }, (_, i) => i);
  const c = new Array(n).fill(0);
  const noFixed = () => a.every((v, i) => v !== i);
  let count = noFixed() ? 1 : 0;
  let i = 0;
  while (i < n) {
    if (c[i] < i) {
      if (i % 2 === 0) [a[0], a[i]] = [a[i], a[0]];
      else [a[c[i]], a[i]] = [a[i], a[c[i]]];
      if (noFixed()) count++;
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
  return count;
}

export interface InclusionExclusionTerm {
  k: number;
  /** C(n, k): the ways to choose k people who certainly get their own hats. */
  choose: bigint;
  /** (n − k)!: the shuffles of everybody else. */
  rest: bigint;
  /** C(n, k)·(n − k)! = n!/k!, without its sign. */
  size: bigint;
  sign: 1 | -1;
  /** The sum of the terms 0…k with their signs. */
  running: bigint;
}

/** !n = Σₖ (−1)ᵏ C(n, k)(n − k)!, term by term with the running total. */
export function inclusionExclusionTerms(n: number): InclusionExclusionTerm[] {
  const out: InclusionExclusionTerm[] = [];
  let running = BigInt(0);
  for (let k = 0; k <= n; k++) {
    const choose = binomial(n, k);
    const rest = factorial(n - k);
    const size = choose * rest;
    const sign = k % 2 === 0 ? 1 : -1;
    running += sign === 1 ? size : -size;
    out.push({ k, choose, rest, size, sign, running });
  }
  return out;
}

/**
 * n!/e to `digits` decimal places, computed exactly from 1/e = Σ (−1)ᵏ/k! with enough terms that the
 * error is far below the last digit, and the nearest whole number to it (0 ≤ n ≤ 30).
 */
export function factorialOverE(n: number, digits = 3): { text: string; rounded: bigint } {
  const SCALE_DIGITS = 60;
  const scale = BigInt(10) ** BigInt(SCALE_DIGITS);
  // 1/e · 10^60 from 71 terms of the alternating series; the tail and the rounding of each term are
  // far below 10^−30 even after multiplying by n! ≤ 30! ≈ 2.7 · 10^32.
  let inv = BigInt(0);
  let term = scale; // 10^60 / k!
  for (let k = 0; k <= 70; k++) {
    if (k > 0) term /= BigInt(k);
    inv += k % 2 === 0 ? term : -term;
  }
  const value = factorial(n) * inv; // n!/e · 10^60
  const half = scale / BigInt(2);
  const rounded = (value + half) / scale;
  const shown = (value * BigInt(10) ** BigInt(digits) + half) / scale; // n!/e · 10^digits, rounded
  const s = shown.toString().padStart(digits + 1, '0');
  const text = digits > 0 ? `${s.slice(0, s.length - digits)}.${s.slice(s.length - digits)}` : s;
  return { text, rounded };
}

/** Hand out hats on `nights` random nights; how many nights was nobody given their own hat? */
export function simulateNights(rng: Rng, n: number, nights: number): number {
  let count = 0;
  for (let t = 0; t < nights; t++) if (fixedPoints(randomPermutation(rng, n)).length === 0) count++;
  return count;
}
