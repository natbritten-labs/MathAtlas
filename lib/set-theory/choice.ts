/**
 * The axiom of choice, for the "Axiom of Choice" lesson of the Set Theory module.
 *
 * Contents:
 *  - choice functions for a family of finite sets: all of them, and their number (the product of the sizes);
 *  - choice by a rule: the least element of a non-empty set of natural numbers (sets typed as text), and
 *    the least element or midpoint of a set of reals (an interval, perhaps with points removed, perhaps
 *    only its rational or irrational points), with the reason when the rule fails;
 *  - "extend until nothing more fits", the finite shadow of Zorn's lemma: a maximal linearly independent
 *    set of vectors over GF(2), a maximal matching in a graph, a maximal chain in a poset, each as the
 *    sequence of extensions;
 *  - the free group F(a, b): reduced words, multiplication, the pieces W(a), W(a⁻¹), W(b), W(b⁻¹) and the
 *    identity W(a) ∪ a·W(a⁻¹) = F that drives the Banach–Tarski paradox, checked on words up to a length.
 *
 * Words are strings over 'a', 'A', 'b', 'B', with A = a⁻¹ and B = b⁻¹; the empty string is the identity e.
 */
import type { Relation } from './relations';

// ---------------------------------------------------------------------------------------------
// Choice functions for finite families

/**
 * The number of choice functions for a family of sets of the given sizes: one element from each set,
 * so the product of the sizes. It is 0 as soon as one set is empty, and 1 for the empty family.
 */
export function choiceFunctionCount(sizes: readonly number[]): bigint {
  let total = BigInt(1);
  for (const s of sizes) {
    if (!Number.isInteger(s) || s < 0) throw new RangeError('set sizes must be whole numbers ≥ 0');
    total *= BigInt(s);
  }
  return total;
}

/**
 * Every choice function for a family of sets of the given sizes, each as the list of chosen indices
 * (index k is the element picked from set k), in lexicographic order. Null when there would be more
 * than `limit` of them.
 */
export function allChoiceFunctions(sizes: readonly number[], limit = 10_000): number[][] | null {
  const count = choiceFunctionCount(sizes);
  if (count > BigInt(limit)) return null;
  const out: number[][] = [];
  const pick: number[] = new Array(sizes.length).fill(0);
  if (count === BigInt(0)) return out;
  for (;;) {
    out.push(pick.slice());
    let k = sizes.length - 1;
    while (k >= 0 && pick[k] === sizes[k] - 1) {
      pick[k] = 0;
      k--;
    }
    if (k < 0) return out;
    pick[k]++;
  }
}

/**
 * The position (0-based) of a choice function in the lexicographic list `allChoiceFunctions` gives,
 * computed directly (mixed radix), so it works for families too large to list. Null when a pick is
 * out of range.
 */
export function choiceIndex(sizes: readonly number[], picks: readonly number[]): bigint | null {
  if (picks.length !== sizes.length) return null;
  let index = BigInt(0);
  for (let k = 0; k < sizes.length; k++) {
    if (!Number.isInteger(picks[k]) || picks[k] < 0 || picks[k] >= sizes[k]) return null;
    index = index * BigInt(sizes[k]) + BigInt(picks[k]);
  }
  return index;
}

// ---------------------------------------------------------------------------------------------
// Sets of natural numbers, typed as text, and the least-element rule

/** One piece of a typed set of naturals. */
type NatPiece =
  | { kind: 'number'; n: number }
  | { kind: 'range'; lo: number; hi: number }
  | { kind: 'from'; lo: number }
  | { kind: 'multiples'; k: number; lo: number }
  | { kind: 'odds'; lo: number }
  | { kind: 'primes'; lo: number }
  | { kind: 'squares'; lo: number };

export interface NatSet {
  pieces: NatPiece[];
  /** True when the set has infinitely many members. */
  infinite: boolean;
}

const isPrime = (n: number): boolean => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};

/** The least member of a piece, or null when the piece is empty. */
function pieceLeast(p: NatPiece): number | null {
  switch (p.kind) {
    case 'number':
      return p.n;
    case 'range':
      return p.lo <= p.hi ? p.lo : null;
    case 'from':
      return p.lo;
    case 'multiples':
      return Math.ceil(p.lo / p.k) * p.k;
    case 'odds':
      return p.lo % 2 === 1 ? p.lo : p.lo + 1;
    case 'primes': {
      let n = Math.max(2, p.lo);
      while (!isPrime(n)) n++;
      return n;
    }
    case 'squares': {
      const r = Math.ceil(Math.sqrt(p.lo) - 1e-9);
      return r * r >= p.lo ? r * r : (r + 1) * (r + 1);
    }
  }
}

function pieceHas(p: NatPiece, n: number): boolean {
  switch (p.kind) {
    case 'number':
      return n === p.n;
    case 'range':
      return n >= p.lo && n <= p.hi;
    case 'from':
      return n >= p.lo;
    case 'multiples':
      return n >= p.lo && n % p.k === 0;
    case 'odds':
      return n >= p.lo && n % 2 === 1;
    case 'primes':
      return n >= p.lo && isPrime(n);
    case 'squares': {
      const r = Math.round(Math.sqrt(n));
      return n >= p.lo && r * r === n;
    }
  }
}

const MAX_NAT = 1e12;
const MAX_PRIME_FROM = 1e9;

/**
 * Read a set of natural numbers (0, 1, 2, …) from text: items separated by commas, each a number
 * ("7"), a range ("3..9" or "3-9"), everything from a number on ("20.."), or one of "evens",
 * "odds", "primes", "squares", "multiples of k", optionally followed by "from m" or "≥ m"
 * ("primes from 100"). "{" and "}" are ignored. An empty text (or "{}") is the empty set.
 */
export function parseNatSet(text: string): { set: NatSet } | { error: string } {
  const body = text.replace(/[{}]/g, ' ').trim();
  const pieces: NatPiece[] = [];
  if (body === '' || body === '∅') return { set: { pieces, infinite: false } };
  for (const raw of body.split(',')) {
    const item = raw.trim().toLowerCase();
    if (item === '') continue;
    const num = (s: string) => {
      const v = Number(s);
      return Number.isInteger(v) && v >= 0 && v <= MAX_NAT ? v : null;
    };
    let m: RegExpMatchArray | null;
    if ((m = item.match(/^(\d+)$/))) {
      const n = num(m[1]);
      if (n === null) return { error: `“${raw.trim()}” is too large` };
      pieces.push({ kind: 'number', n });
    } else if ((m = item.match(/^(\d+)\s*(?:\.\.|-|–|to)\s*(\d+)$/))) {
      const lo = num(m[1]);
      const hi = num(m[2]);
      if (lo === null || hi === null) return { error: `“${raw.trim()}” is too large` };
      pieces.push({ kind: 'range', lo, hi });
    } else if ((m = item.match(/^(\d+)\s*(?:\.\.|…|\+)$/)) || (m = item.match(/^(?:n\s*)?(?:≥|>=)\s*(\d+)$/))) {
      const lo = num(m[1]);
      if (lo === null) return { error: `“${raw.trim()}” is too large` };
      pieces.push({ kind: 'from', lo });
    } else if ((m = item.match(/^(evens|odds|primes|squares|multiples of (\d+))(?:\s*(?:from|≥|>=)\s*(\d+))?$/))) {
      const lo = m[3] === undefined ? 0 : num(m[3]);
      if (lo === null) return { error: `“${raw.trim()}” is too large` };
      if (m[1] === 'evens') pieces.push({ kind: 'multiples', k: 2, lo });
      else if (m[1] === 'odds') pieces.push({ kind: 'odds', lo });
      else if (m[1] === 'primes') {
        if (lo > MAX_PRIME_FROM) return { error: 'primes can start from at most 1 000 000 000 here, to keep the search quick' };
        pieces.push({ kind: 'primes', lo });
      }
      else if (m[1] === 'squares') pieces.push({ kind: 'squares', lo });
      else {
        const k = num(m[2]);
        if (k === null || k === 0) return { error: 'multiples of 0 is just {0}: type 0 instead' };
        pieces.push({ kind: 'multiples', k, lo });
      }
    } else if (/^-\s*\d/.test(item)) {
      return { error: `“${raw.trim()}” is negative, and natural numbers start at 0` };
    } else {
      return { error: `could not read “${raw.trim()}”` };
    }
  }
  const infinite = pieces.some((p) => p.kind !== 'number' && p.kind !== 'range');
  return { set: { pieces, infinite } };
}

/** The least element of a set of naturals: always exists unless the set is empty (then null). */
export function leastNatural(set: NatSet): number | null {
  let best: number | null = null;
  for (const p of set.pieces) {
    const l = pieceLeast(p);
    if (l !== null && (best === null || l < best)) best = l;
  }
  return best;
}

/** The first `count` members of a set of naturals, in increasing order (fewer if the set is finite). */
export function firstMembers(set: NatSet, count: number): number[] {
  const out: number[] = [];
  let n = leastNatural(set);
  const guard = 100_000;
  let steps = 0;
  while (n !== null && out.length < count && steps < guard) {
    if (set.pieces.some((p) => pieceHas(p, n!))) out.push(n);
    // Jump to the next candidate: the least member of any piece above n.
    let next: number | null = null;
    for (const p of set.pieces) {
      const shifted = shiftPiece(p, n + 1);
      const l = shifted ? pieceLeast(shifted) : null;
      if (l !== null && (next === null || l < next)) next = l;
    }
    n = next;
    steps++;
  }
  return out;
}

/** The piece with everything below `lo` removed, or null if nothing is left. */
function shiftPiece(p: NatPiece, lo: number): NatPiece | null {
  switch (p.kind) {
    case 'number':
      return p.n >= lo ? p : null;
    case 'range':
      return Math.max(p.lo, lo) <= p.hi ? { kind: 'range', lo: Math.max(p.lo, lo), hi: p.hi } : null;
    case 'from':
      return { kind: 'from', lo: Math.max(p.lo, lo) };
    case 'multiples':
      return { ...p, lo: Math.max(p.lo, lo) };
    default:
      return { ...p, lo: Math.max(p.lo, lo) };
  }
}

// ---------------------------------------------------------------------------------------------
// Sets of real numbers and the rules that try to choose from them

/**
 * A set of reals: the interval from `lo` to `hi` (either may be infinite; `loClosed`/`hiClosed` say
 * whether a finite end belongs), minus finitely many `removed` points, and optionally only its rational
 * or only its irrational points. Endpoints and removed points are rational numbers given as floats.
 */
export interface RealSet {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
  removed?: readonly number[];
  only?: 'rationals' | 'irrationals';
}

export type RealRule = 'least' | 'midpoint';

export type RuleResult = { ok: true; value: number } | { ok: false; reason: string };

const EPS = 1e-12;

/** Is the set empty? (An interval with lo > hi, or a single point that is excluded.) */
export function realSetEmpty(s: RealSet): boolean {
  if (s.lo > s.hi) return true;
  if (s.lo === s.hi) return !(s.loClosed && s.hiClosed) || s.only === 'irrationals' || (s.removed ?? []).some((r) => Math.abs(r - s.lo) < EPS);
  return false;
}

/**
 * Does the rational number x belong to the set? (Every number the rules produce is rational, so the
 * "irrationals only" sets never contain it.)
 */
function realSetHasRational(s: RealSet, x: number): boolean {
  if (s.only === 'irrationals') return false;
  if (x < s.lo - EPS || x > s.hi + EPS) return false;
  if (Math.abs(x - s.lo) < EPS && !s.loClosed) return false;
  if (Math.abs(x - s.hi) < EPS && !s.hiClosed) return false;
  if ((s.removed ?? []).some((r) => Math.abs(r - x) < EPS)) return false;
  return Number.isFinite(x);
}

/** Apply a rule to a set of reals: the value it picks, or why it picks nothing. */
export function applyRealRule(rule: RealRule, s: RealSet): RuleResult {
  if (realSetEmpty(s)) return { ok: false, reason: 'the set is empty, so there is nothing to choose' };
  if (rule === 'least') {
    if (s.lo === -Infinity) return { ok: false, reason: 'no least element: the set goes on for ever downwards' };
    if (!s.loClosed) return { ok: false, reason: `no least element: the set gets as close as you like to ${fmtReal(s.lo)} without reaching it` };
    if (s.only === 'irrationals')
      return { ok: false, reason: `no least element: ${fmtReal(s.lo)} is rational, so not in the set, and irrationals crowd down towards it without a first one` };
    if ((s.removed ?? []).some((r) => Math.abs(r - s.lo) < EPS))
      return { ok: false, reason: `no least element: ${fmtReal(s.lo)} was removed, and nothing just above it comes first` };
    return { ok: true, value: s.lo };
  }
  if (s.lo === -Infinity || s.hi === Infinity) return { ok: false, reason: 'no midpoint: the set is unbounded' };
  const m = (s.lo + s.hi) / 2;
  if (!realSetHasRational(s, m))
    return {
      ok: false,
      reason:
        s.only === 'irrationals'
          ? `the midpoint ${fmtReal(m)} is rational, so it is not in the set`
          : `the midpoint ${fmtReal(m)} is not in the set`,
    };
  return { ok: true, value: m };
}

const FRACTIONS: [number, string][] = [
  [0.5, '½'],
  [0.25, '¼'],
  [0.75, '¾'],
  [1 / 3, '⅓'],
  [2 / 3, '⅔'],
];

/** A short display of a real number: integers plainly, common fractions with a fraction glyph, ∞, real minus signs. */
export function fmtReal(x: number): string {
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '−∞';
  if (!Number.isFinite(x)) return '—';
  const sign = x < 0 ? '−' : '';
  const a = Math.abs(x);
  const whole = Math.floor(a + EPS);
  const frac = a - whole;
  if (frac < EPS) return `${sign}${whole}`;
  const glyph = FRACTIONS.find(([v]) => Math.abs(v - frac) < 1e-9);
  if (glyph) return `${sign}${whole === 0 ? '' : whole}${glyph[1]}`;
  return `${sign}${Number(a.toFixed(4))}`;
}

/** The set written out: "[0, 1)", "ℝ", "(0, 1) ∖ {½}", "ℚ ∩ [0, 1]". */
export function formatRealSet(s: RealSet): string {
  let core: string;
  if (s.lo === -Infinity && s.hi === Infinity) core = s.only === 'rationals' ? 'ℚ' : 'ℝ';
  else core = `${s.loClosed && s.lo !== -Infinity ? '[' : '('}${fmtReal(s.lo)}, ${fmtReal(s.hi)}${s.hiClosed && s.hi !== Infinity ? ']' : ')'}`;
  const removed = s.removed && s.removed.length ? ` ∖ {${s.removed.map(fmtReal).join(', ')}}` : '';
  if (s.only === 'rationals' && !(s.lo === -Infinity && s.hi === Infinity)) return `ℚ ∩ ${core}${removed}`;
  if (s.only === 'irrationals') return `${core} ∖ ℚ${removed}`;
  return `${core}${removed}`;
}

// ---------------------------------------------------------------------------------------------
// Extend until nothing more fits: the finite shadow of Zorn's lemma

/** Can candidate i be added to the chosen ones and keep the property? */
export type CanAdd = (chosen: readonly number[], i: number) => boolean;

/**
 * Go through the candidates in the given order, adding each one that still fits. Returns the
 * candidates added, in order: each prefix is one more step of the extension. The result is maximal:
 * no unused candidate can be added (see `blockedCandidates`).
 */
export function greedyExtend(order: readonly number[], canAdd: CanAdd): number[] {
  const chosen: number[] = [];
  for (const i of order) if (!chosen.includes(i) && canAdd(chosen, i)) chosen.push(i);
  return chosen;
}

/** The candidates (out of 0, …, n − 1) that are not chosen and can no longer be added. */
export function blockedCandidates(n: number, chosen: readonly number[], canAdd: CanAdd): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (!chosen.includes(i) && !canAdd(chosen, i)) out.push(i);
  return out;
}

/** True when nothing more can be added. */
export const isMaximal = (n: number, chosen: readonly number[], canAdd: CanAdd): boolean =>
  blockedCandidates(n, chosen, canAdd).length === n - chosen.length;

/** The span over GF(2) of some vectors (bit masks): every sum of a subset of them. */
export function gf2Span(vectors: readonly number[]): Set<number> {
  let span = new Set<number>([0]);
  for (const v of vectors) {
    const next = new Set(span);
    for (const s of span) next.add(s ^ v);
    span = next;
  }
  return span;
}

/** Linear independence over GF(2): add vectors one at a time, each outside the span of the earlier ones. */
export function gf2Independent(vectors: readonly number[]): boolean {
  const basis: number[] = []; // reduced row echelon by leading bit
  for (const v0 of vectors) {
    let v = v0;
    for (const b of basis) v = Math.min(v, v ^ b);
    if (v === 0) return false;
    basis.push(v);
    basis.sort((x, y) => y - x);
  }
  return true;
}

/**
 * Write `target` as a sum of some of the vectors over GF(2): the indices used (empty for the zero
 * vector), or null when the target is not in their span.
 */
export function gf2Combination(target: number, vectors: readonly number[]): number[] | null {
  const k = vectors.length;
  if (k > 20) throw new RangeError('gf2Combination tries every subset; keep to 20 vectors');
  for (let size = 0; size <= k; size++)
    for (let mask = 0; mask < 1 << k; mask++) {
      let bits = 0;
      let sum = 0;
      for (let i = 0; i < k; i++)
        if (mask & (1 << i)) {
          bits++;
          sum ^= vectors[i];
        }
      if (bits === size && sum === target) return Array.from({ length: k }, (_, i) => i).filter((i) => mask & (1 << i));
    }
  return null;
}

/** The rank over GF(2): the size of every maximal independent subset. */
export function gf2Rank(vectors: readonly number[]): number {
  const basis: number[] = [];
  for (const v0 of vectors) {
    let v = v0;
    for (const b of basis) v = Math.min(v, v ^ b);
    if (v !== 0) {
      basis.push(v);
      basis.sort((x, y) => y - x);
    }
  }
  return basis.length;
}

/** Vector i may join when it stays independent of those chosen (it is not in their span). */
export const independentRule =
  (vectors: readonly number[]): CanAdd =>
  (chosen, i) =>
    gf2Independent([...chosen.map((c) => vectors[c]), vectors[i]]);

/** Edge i may join a matching when it shares no endpoint with a chosen edge. */
export const matchingRule =
  (edges: readonly (readonly [number, number])[]): CanAdd =>
  (chosen, i) => {
    const [u, v] = edges[i];
    return chosen.every((c) => {
      const [x, y] = edges[c];
      return x !== u && x !== v && y !== u && y !== v;
    });
  };

/** Element i may join a chain when it is comparable with every chosen element. */
export const chainRule =
  (leq: Relation): CanAdd =>
  (chosen, i) =>
    chosen.every((c) => leq[c][i] || leq[i][c]);

/** The size of a largest matching, by trying every set of edges (fine for up to about 20 edges). */
export function maximumMatchingSize(edges: readonly (readonly [number, number])[]): number {
  const m = edges.length;
  if (m > 24) throw new RangeError('maximumMatchingSize is a brute-force check for small graphs');
  const rule = matchingRule(edges);
  let best = 0;
  const go = (i: number, chosen: number[]) => {
    if (chosen.length + (m - i) <= best) return;
    if (i === m) {
      best = Math.max(best, chosen.length);
      return;
    }
    if (rule(chosen, i)) go(i + 1, [...chosen, i]);
    go(i + 1, chosen);
  };
  go(0, []);
  return best;
}

// ---------------------------------------------------------------------------------------------
// The free group on a and b

export type Letter = 'a' | 'A' | 'b' | 'B';
export const LETTERS: readonly Letter[] = ['a', 'A', 'b', 'B'];

const INV: Record<Letter, Letter> = { a: 'A', A: 'a', b: 'B', B: 'b' };

export const inverseLetter = (x: Letter): Letter => INV[x];

/** Reduce a word: cancel adjacent inverse pairs (aA, Aa, bB, Bb) until none is left. Throws on other characters. */
export function reduceWord(word: string): string {
  const stack: string[] = [];
  for (const ch of word) {
    if (!(ch in INV)) throw new RangeError(`not a letter of the free group: ${ch}`);
    if (stack.length && stack[stack.length - 1] === INV[ch as Letter]) stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}

/** Is the word reduced (no adjacent inverse pair)? */
export function isReduced(word: string): boolean {
  for (let i = 1; i < word.length; i++) if (INV[word[i] as Letter] === word[i - 1]) return false;
  return true;
}

/**
 * Reduce by cancelling adjacent pairs in a random order (`pick(k)` chooses one of the k cancellable
 * positions). Used to test that the result does not depend on the order.
 */
export function reduceInAnyOrder(word: string, pick: (k: number) => number): string {
  let w = word;
  for (;;) {
    const spots: number[] = [];
    for (let i = 1; i < w.length; i++) if (INV[w[i] as Letter] === w[i - 1]) spots.push(i - 1);
    if (!spots.length) return w;
    const s = spots[pick(spots.length)];
    w = w.slice(0, s) + w.slice(s + 2);
  }
}

/** The product u·v: write v after u and reduce. */
export const multiply = (u: string, v: string): string => reduceWord(u + v);

/** The inverse word: reverse it and invert each letter. */
export const inverseWord = (w: string): string =>
  w
    .split('')
    .reverse()
    .map((ch) => INV[ch as Letter])
    .join('');

/** Which piece a reduced word lies in: its first letter, or 'e' for the empty word. */
export const pieceOf = (w: string): Letter | 'e' => (w === '' ? 'e' : (w[0] as Letter));

/** The number of reduced words of length exactly L: 1 for L = 0, then 4·3^(L−1). */
export const reducedCount = (L: number): number => (L === 0 ? 1 : 4 * 3 ** (L - 1));

/** All reduced words of length at most L, shortest first (each length in the order of extension). */
export function reducedWords(L: number): string[] {
  if (!Number.isInteger(L) || L < 0 || L > 10) throw new RangeError('reducedWords needs 0 ≤ L ≤ 10');
  const out = [''];
  let layer = [''];
  for (let k = 1; k <= L; k++) {
    const next: string[] = [];
    for (const w of layer)
      for (const x of LETTERS) if (w === '' || INV[x] !== w[w.length - 1]) next.push(w + x);
    out.push(...next);
    layer = next;
  }
  return out;
}

/** Counts of reduced words of each length 0, …, L in each piece (e, a, A, b, B), by enumeration. */
export function pieceCounts(L: number): Record<Letter | 'e', number[]> {
  const counts = { e: [] as number[], a: [] as number[], A: [] as number[], b: [] as number[], B: [] as number[] };
  for (const key of Object.keys(counts) as (Letter | 'e')[]) counts[key] = new Array(L + 1).fill(0);
  for (const w of reducedWords(L)) counts[pieceOf(w)][w.length]++;
  return counts;
}

/** Is F (words up to length L) the disjoint union {e} ∪ W(a) ∪ W(A) ∪ W(b) ∪ W(B)? Checks every word lands in exactly one piece. */
export function checkPartition(L: number): { ok: boolean; total: number; sizes: Record<Letter | 'e', number> } {
  const sizes = { e: 0, a: 0, A: 0, b: 0, B: 0 };
  const words = reducedWords(L);
  let ok = true;
  for (const w of words) {
    const inPieces = (['e', ...LETTERS] as (Letter | 'e')[]).filter((p) => (p === 'e' ? w === '' : w[0] === p));
    if (inPieces.length !== 1) ok = false;
    sizes[pieceOf(w)]++;
  }
  const expected = Array.from({ length: L + 1 }, (_, k) => reducedCount(k)).reduce((s, c) => s + c, 0);
  return { ok: ok && words.length === expected, total: words.length, sizes };
}

/**
 * The key identity W(x) ∪ x·W(x⁻¹) = F, checked on the words of length ≤ L.
 *
 * Truncation: multiplying a word of W(x⁻¹) on the left by x cancels its first letter, so a word of
 * length k becomes a word of length k − 1. To get every word of length ≤ L from the shifted piece we
 * therefore shift the words of W(x⁻¹) of length ≤ L + 1: their images are exactly the reduced words
 * of length ≤ L that do not start with x. Together with W(x) (length ≤ L) they should give every word
 * of length ≤ L, each once.
 */
export function checkKeyIdentity(
  x: Letter,
  L: number,
): { ok: boolean; shifted: string[]; missing: string[]; overlap: string[]; total: number } {
  const xi = INV[x];
  const shifted = reducedWords(L + 1)
    .filter((w) => w[0] === xi)
    .map((w) => multiply(x, w));
  const whole = reducedWords(L);
  const own = whole.filter((w) => w[0] === x);
  const covered = new Map<string, number>();
  for (const w of [...own, ...shifted]) covered.set(w, (covered.get(w) ?? 0) + 1);
  const missing = whole.filter((w) => !covered.has(w));
  const overlap = Array.from(covered.entries())
    .filter(([, c]) => c > 1)
    .map(([w]) => w);
  const strays = shifted.filter((w) => w.length > L);
  return { ok: missing.length === 0 && overlap.length === 0 && strays.length === 0 && covered.size === whole.length, shifted, missing, overlap, total: whole.length };
}

/**
 * Read a word typed by the reader: letters a and b, each optionally followed by an inverse mark
 * (⁻¹, ^-1, ^{-1}, -1, ', or written as capital A, B); spaces and · are ignored; "e", "1" or nothing
 * is the identity. Returns the reduced word, or null if the text is not a word.
 */
export function parseWord(text: string): string | null {
  const t = text.replace(/[\s·*]/g, '').replace(/\^\{?[−-]1\}?|⁻¹|[−-]1|['’′]/g, '~');
  if (t === '' || t === 'e' || t === '1') return '';
  let out = '';
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch !== 'a' && ch !== 'b' && ch !== 'A' && ch !== 'B') return null;
    const inv = t[i + 1] === '~';
    if (inv) i++;
    const base = ch.toLowerCase();
    const upper = ch === 'A' || ch === 'B';
    out += inv !== upper ? base.toUpperCase() : base;
  }
  return reduceWord(out);
}

/** A word written with real inverses: "ab⁻¹a", and "e" for the empty word. */
export function formatWord(w: string): string {
  if (w === '') return 'e';
  return w.replace(/A/g, 'a⁻¹').replace(/B/g, 'b⁻¹');
}

/** The direction of each letter in the fractal cross: a right, a⁻¹ left, b up, b⁻¹ down. */
const DIRECTION: Record<Letter, [number, number]> = { a: [1, 0], A: [-1, 0], b: [0, 1], B: [0, -1] };

/**
 * The position of a reduced word in the Cayley graph drawn as a fractal cross: start at the origin and
 * move in the direction of each letter, the k-th step `ratio`^(k−1) long. For ratio < ½ different words
 * land at different points.
 */
export function crossPosition(w: string, ratio = 0.5): [number, number] {
  let x = 0;
  let y = 0;
  let len = 1;
  for (const ch of w) {
    const [dx, dy] = DIRECTION[ch as Letter];
    x += dx * len;
    y += dy * len;
    len *= ratio;
  }
  return [x, y];
}
