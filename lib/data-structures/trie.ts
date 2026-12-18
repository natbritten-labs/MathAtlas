/**
 * Tries (de la Briandais, 1959; named by Fredkin, 1960, from "retrieval"): a tree of characters in
 * which every word is a path from the root, so looking a word up costs one step per letter however
 * many words are stored, and all words with a given prefix sit in one subtree. Also suffix arrays
 * (Manber and Myers, 1990): every suffix of a text, sorted, so any substring can be found by binary
 * search, with the longest-common-prefix array computed by Kasai et al.'s (2001) method.
 */
import { ALICE_CHAPTER_ONE } from '@/lib/algorithms/core/alice';

export interface TrieNode {
  children: Map<string, TrieNode>;
  /** How many times the word ending here was inserted (0: no word ends here). */
  count: number;
  /** Total count of all words in this subtree (for ranking completions). */
  total: number;
}

const newTrieNode = (): TrieNode => ({ children: new Map(), count: 0, total: 0 });

export interface Trie {
  root: TrieNode;
  nodes: number;
  words: number;
}

export function createTrie(): Trie {
  return { root: newTrieNode(), nodes: 1, words: 0 };
}

/** Insert a word (count times). Returns the number of new nodes made. */
export function trieInsert(trie: Trie, word: string, count = 1): number {
  let n = trie.root;
  let made = 0;
  n.total += count;
  for (const c of word) {
    let next = n.children.get(c);
    if (!next) {
      next = newTrieNode();
      n.children.set(c, next);
      made++;
    }
    n = next;
    n.total += count;
  }
  if (n.count === 0) trie.words++;
  n.count += count;
  trie.nodes += made;
  return made;
}

/** Follow a prefix down the trie: the node reached (or null) and the steps taken. */
export function trieWalk(trie: Trie, prefix: string): { node: TrieNode | null; steps: number } {
  let n: TrieNode | null = trie.root;
  let steps = 0;
  for (const c of prefix) {
    n = n.children.get(c) ?? null;
    steps++;
    if (!n) return { node: null, steps };
  }
  return { node: n, steps };
}

export function trieHas(trie: Trie, word: string): boolean {
  const { node } = trieWalk(trie, word);
  return !!node && node.count > 0;
}

/**
 * The k most frequent words starting with `prefix`, found by best-first search through the
 * prefix's subtree using each subtree's total as a bound. Returns the nodes visited, too.
 */
export function autocomplete(trie: Trie, prefix: string, k: number): { words: { word: string; count: number }[]; visited: number; walk: number } {
  const { node, steps } = trieWalk(trie, prefix);
  if (!node) return { words: [], visited: 0, walk: steps };
  const out: { word: string; count: number }[] = [];
  // A frontier ordered by subtree total; a word is emitted when its own count beats every bound left.
  type Item = { node: TrieNode; word: string; key: number; isWord: boolean };
  const frontier: Item[] = [{ node, word: prefix, key: node.total, isWord: false }];
  let visited = 0;
  const K = Math.max(1, Math.min(50, Math.floor(k)));
  while (frontier.length && out.length < K) {
    let best = 0;
    for (let i = 1; i < frontier.length; i++) {
      const a = frontier[i];
      const b = frontier[best];
      if (a.key > b.key || (a.key === b.key && (a.isWord ? 0 : 1) < (b.isWord ? 0 : 1)) || (a.key === b.key && a.isWord === b.isWord && a.word < b.word)) best = i;
    }
    const item = frontier.splice(best, 1)[0];
    if (item.isWord) {
      out.push({ word: item.word, count: item.key });
      continue;
    }
    visited++;
    if (item.node.count > 0) frontier.push({ node: item.node, word: item.word, key: item.node.count, isWord: true });
    for (const [c, child] of item.node.children) frontier.push({ node: child, word: item.word + c, key: child.total, isWord: false });
  }
  return { words: out, visited, walk: steps };
}

/** All words in the trie with their counts, in alphabetical order. */
export function trieWords(trie: Trie): { word: string; count: number }[] {
  const out: { word: string; count: number }[] = [];
  const walk = (n: TrieNode, w: string) => {
    if (n.count) out.push({ word: w, count: n.count });
    for (const c of [...n.children.keys()].sort()) walk(n.children.get(c)!, w + c);
  };
  walk(trie.root, '');
  return out;
}

/** Nodes in the compressed (radix, or Patricia) form: chains of single-child, non-word nodes merged into one edge. */
export function radixNodeCount(trie: Trie): number {
  let count = 1;
  const walk = (n: TrieNode) => {
    for (const child of n.children.values()) {
      let c = child;
      while (c.children.size === 1 && c.count === 0) c = c.children.values().next().value!;
      count++;
      walk(c);
    }
  };
  walk(trie.root);
  return count;
}

// ---------------------------------------------------------------------------------------------
// Words of Alice
// ---------------------------------------------------------------------------------------------

/** The words of a text in lower case, in order, splitting on anything but letters and in-word apostrophes. */
export function wordsOf(text: string): string[] {
  return (text.toLowerCase().replace(/[’']/g, "'").match(/[a-z]+(?:'[a-z]+)*/g) ?? []).map((w) => w.replace(/'/g, '’'));
}

let aliceCache: string[] | null = null;
/** The words of chapter one of Alice's Adventures in Wonderland, in order. */
export function aliceWords(): string[] {
  aliceCache ??= wordsOf(ALICE_CHAPTER_ONE);
  return aliceCache;
}

/** Each distinct word of chapter one with how often it occurs, most frequent first (ties alphabetical). */
export function aliceFrequencies(): { word: string; count: number }[] {
  const m = new Map<string, number>();
  for (const w of aliceWords()) m.set(w, (m.get(w) ?? 0) + 1);
  return [...m].map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count || (a.word < b.word ? -1 : 1));
}

// ---------------------------------------------------------------------------------------------
// Suffix arrays
// ---------------------------------------------------------------------------------------------

/**
 * The suffix array of s: starting positions of its suffixes in sorted order, by prefix doubling
 * (rank pairs sorted at lengths 1, 2, 4, …), O(n log² n). Compares UTF-16 code units.
 */
export function suffixArray(s: string): number[] {
  const n = s.length;
  if (!n) return [];
  let sa = Array.from({ length: n }, (_, i) => i);
  let rank = Array.from({ length: n }, (_, i) => s.charCodeAt(i));
  const tmp = new Array<number>(n);
  for (let k = 1; ; k *= 2) {
    const key = (i: number) => (i + k < n ? rank[i + k] : -1);
    sa.sort((a, b) => rank[a] - rank[b] || key(a) - key(b));
    tmp[sa[0]] = 0;
    for (let i = 1; i < n; i++) {
      const a = sa[i - 1];
      const b = sa[i];
      tmp[b] = tmp[a] + (rank[a] !== rank[b] || key(a) !== key(b) ? 1 : 0);
    }
    rank = tmp.slice();
    if (rank[sa[n - 1]] === n - 1 || k >= n) break;
  }
  sa = sa.slice();
  return sa;
}

/** Kasai et al.: lcp[i] is the length of the common prefix of suffixes sa[i − 1] and sa[i] (lcp[0] = 0), in O(n). */
export function lcpArray(s: string, sa: readonly number[]): number[] {
  const n = s.length;
  const rank = new Array<number>(n);
  sa.forEach((p, i) => (rank[p] = i));
  const lcp = new Array<number>(n).fill(0);
  let h = 0;
  for (let i = 0; i < n; i++) {
    if (rank[i] > 0) {
      const j = sa[rank[i] - 1];
      while (i + h < n && j + h < n && s[i + h] === s[j + h]) h++;
      lcp[rank[i]] = h;
      if (h > 0) h--;
    } else h = 0;
  }
  return lcp;
}

/** Compare the suffix at p with pattern, looking only at the pattern's length. Returns sign and characters compared. */
function comparePrefix(s: string, p: number, pattern: string): { cmp: number; chars: number } {
  let i = 0;
  while (i < pattern.length && p + i < s.length) {
    const a = s.charCodeAt(p + i);
    const b = pattern.charCodeAt(i);
    if (a !== b) return { cmp: a < b ? -1 : 1, chars: i + 1 };
    i++;
  }
  return { cmp: i === pattern.length ? 0 : -1, chars: Math.max(1, i) };
}

/** Every occurrence of a pattern, by two binary searches over the suffix array for the block of suffixes it begins. */
export function suffixSearch(s: string, sa: readonly number[], pattern: string): { from: number; to: number; positions: number[]; probes: number; chars: number } {
  if (!pattern) return { from: 0, to: 0, positions: [], probes: 0, chars: 0 };
  let probes = 0;
  let chars = 0;
  const bound = (upper: boolean) => {
    let lo = 0;
    let hi = sa.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const c = comparePrefix(s, sa[mid], pattern);
      probes++;
      chars += c.chars;
      if (c.cmp < 0 || (upper && c.cmp === 0)) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const from = bound(false);
  const to = bound(true);
  return { from, to, positions: sa.slice(from, to).slice().sort((a, b) => a - b), probes, chars };
}
