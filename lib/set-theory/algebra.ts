/**
 * The algebra of sets, for the "Set Operations" lesson.
 *
 * A tiny expression language for sets built from A, B and C (and ∅ and the universe U) with union ∪,
 * intersection ∩, difference ∖, symmetric difference △ and complement ′, plus the facts that make it
 * work:
 *
 *  - A Venn diagram with k sets has 2ᵏ regions. Region r holds the elements that are in set j exactly
 *    when bit j of r is set (region 0 is "in none of them"), the same numbering as `vennRegion` in
 *    finite.ts. Every expression covers some collection of regions, stored as a bitmask over the 2ᵏ
 *    regions (`regionsOf`).
 *  - Two expressions are equal for every choice of sets exactly when they cover the same regions: if
 *    they differ on a region, one element placed in that region tells them apart, and if they agree on
 *    every region, they agree on every element, since each element lies in exactly one region. So the
 *    laws of set algebra can be checked by shading (`equivalent`, `counterexample`).
 *  - The shortest expression for a collection of regions is found by an exact search over expressions
 *    in order of length (`simplest`).
 *
 * Grammar (complement binds tightest, then ∩, then ∪, ∖ and △, which group from the left):
 *   expr   := term (("∪" | "∖" | "△") term)*
 *   term   := factor ("∩" factor)*
 *   factor := "not" factor | primary "′"*
 *   primary:= A | B | C | ∅ | U | "(" expr ")"
 * The printer always brackets a mixed combination, so what it writes is never ambiguous.
 */
import { complement, difference, fromMembers, has, intersection, size, symmetricDifference, union, type Mask } from './finite';

export type BinaryOp = 'union' | 'inter' | 'minus' | 'xor';

export type SetExpr =
  | { kind: 'set'; index: number }
  | { kind: 'empty' }
  | { kind: 'universe' }
  | { kind: 'not'; arg: SetExpr }
  | { kind: 'bin'; op: BinaryOp; left: SetExpr; right: SetExpr };

const SET_NAMES = ['A', 'B', 'C'] as const;

export const OP_SYMBOL: Record<BinaryOp, string> = { union: '∪', inter: '∩', minus: '∖', xor: '△' };

// ---------------------------------------------------------------------------------------------------
// Parsing

type Token =
  | { type: 'set'; index: number; pos: number; text: string }
  | { type: 'empty'; pos: number; text: string }
  | { type: 'universe'; pos: number; text: string }
  | { type: 'op'; op: BinaryOp; pos: number; text: string }
  | { type: 'not'; pos: number; text: string }
  | { type: 'prime'; pos: number; text: string }
  | { type: 'open'; pos: number; text: string }
  | { type: 'close'; pos: number; text: string };

export type ParseResult = { ok: true; expr: SetExpr } | { ok: false; message: string; position: number };

const SYMBOLS: Record<string, { type: 'op'; op: BinaryOp } | { type: 'empty' | 'universe' | 'not' | 'prime' | 'open' | 'close' }> = {
  '∪': { type: 'op', op: 'union' },
  '+': { type: 'op', op: 'union' },
  '|': { type: 'op', op: 'union' },
  '∨': { type: 'op', op: 'union' },
  '∩': { type: 'op', op: 'inter' },
  '&': { type: 'op', op: 'inter' },
  '∧': { type: 'op', op: 'inter' },
  '*': { type: 'op', op: 'inter' },
  '·': { type: 'op', op: 'inter' },
  '∖': { type: 'op', op: 'minus' },
  '\\': { type: 'op', op: 'minus' },
  '-': { type: 'op', op: 'minus' },
  '−': { type: 'op', op: 'minus' },
  '–': { type: 'op', op: 'minus' },
  '△': { type: 'op', op: 'xor' },
  'Δ': { type: 'op', op: 'xor' },
  '∆': { type: 'op', op: 'xor' },
  '^': { type: 'op', op: 'xor' },
  '⊕': { type: 'op', op: 'xor' },
  '′': { type: 'prime' },
  "'": { type: 'prime' },
  '’': { type: 'prime' },
  'ᶜ': { type: 'prime' },
  '¬': { type: 'not' },
  '~': { type: 'not' },
  '!': { type: 'not' },
  '∅': { type: 'empty' },
  'Ø': { type: 'empty' },
  'ø': { type: 'empty' },
  '0': { type: 'empty' },
  '(': { type: 'open' },
  '[': { type: 'open' },
  ')': { type: 'close' },
  ']': { type: 'close' },
};

const WORDS: Record<string, { type: 'op'; op: BinaryOp } | { type: 'empty' | 'universe' | 'not' }> = {
  union: { type: 'op', op: 'union' },
  cup: { type: 'op', op: 'union' },
  or: { type: 'op', op: 'union' },
  inter: { type: 'op', op: 'inter' },
  intersect: { type: 'op', op: 'inter' },
  intersection: { type: 'op', op: 'inter' },
  cap: { type: 'op', op: 'inter' },
  and: { type: 'op', op: 'inter' },
  minus: { type: 'op', op: 'minus' },
  without: { type: 'op', op: 'minus' },
  setminus: { type: 'op', op: 'minus' },
  xor: { type: 'op', op: 'xor' },
  not: { type: 'not' },
  complement: { type: 'not' },
  empty: { type: 'empty' },
  emptyset: { type: 'empty' },
  universe: { type: 'universe' },
};

/** Single letters: a, b, c name the sets, u is union, U the universe, n intersection. */
function letterToken(ch: string, pos: number): Token | null {
  if (ch === 'U') return { type: 'universe', pos, text: ch };
  if (ch === 'u') return { type: 'op', op: 'union', pos, text: ch };
  if (ch === 'n') return { type: 'op', op: 'inter', pos, text: ch };
  const index = 'abc'.indexOf(ch.toLowerCase());
  if (index >= 0) return { type: 'set', index, pos, text: ch };
  return null;
}

function tokenize(input: string): { ok: true; tokens: Token[] } | { ok: false; message: string; position: number } {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let j = i;
      while (j < input.length && /[A-Za-z]/.test(input[j])) j++;
      const run = input.slice(i, j);
      const word = WORDS[run.toLowerCase()];
      if (word && run.length > 1) {
        tokens.push(word.type === 'op' ? { type: 'op', op: word.op, pos: i, text: run } : { type: word.type, pos: i, text: run });
      } else {
        for (let p = i; p < j; p++) {
          const t = letterToken(input[p], p);
          if (!t) return { ok: false, message: `“${input[p]}” is not a set or an operation (the sets are A, B and C)`, position: p };
          tokens.push(t);
        }
      }
      i = j;
      continue;
    }
    const sym = SYMBOLS[ch];
    if (!sym) return { ok: false, message: `“${ch}” is not a set or an operation`, position: i };
    tokens.push(sym.type === 'op' ? { type: 'op', op: sym.op, pos: i, text: ch } : { type: sym.type, pos: i, text: ch });
    i++;
  }
  return { ok: true, tokens };
}

class ParseError extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(message);
  }
}

/**
 * Read an expression. Accepts the symbols (∪ ∩ ∖ △ ′ ∅), typed words ("union", "inter", "minus", "xor",
 * "not", "empty", "universe") and keyboard shorthands (u or + for ∪, n or & for ∩, - for ∖, ^ for △,
 * ' for complement, U for the universe). Errors come back with the position (an index into the input)
 * where reading failed.
 */
export function parse(input: string): ParseResult {
  const lexed = tokenize(input);
  if (!lexed.ok) return lexed;
  const tokens = lexed.tokens;
  if (tokens.length === 0) return { ok: false, message: 'Type an expression, such as A ∪ B', position: 0 };
  let k = 0;
  const end = input.length;
  const peek = (): Token | undefined => tokens[k];

  function primary(): SetExpr {
    const t = peek();
    if (!t) throw new ParseError('The expression stops too soon: a set is missing at the end', end);
    if (t.type === 'set') {
      k++;
      return { kind: 'set', index: t.index };
    }
    if (t.type === 'empty') {
      k++;
      return { kind: 'empty' };
    }
    if (t.type === 'universe') {
      k++;
      return { kind: 'universe' };
    }
    if (t.type === 'open') {
      k++;
      const inner = expr();
      const close = peek();
      if (!close || close.type !== 'close') throw new ParseError('A “(” is never closed', close ? close.pos : end);
      k++;
      return inner;
    }
    if (t.type === 'close') throw new ParseError('This “)” has nothing to close, or a set is missing before it', t.pos);
    throw new ParseError(`A set is missing before “${t.text}”`, t.pos);
  }

  function factor(): SetExpr {
    const t = peek();
    if (t && t.type === 'not') {
      k++;
      return { kind: 'not', arg: factor() };
    }
    let e = primary();
    while (peek()?.type === 'prime') {
      k++;
      e = { kind: 'not', arg: e };
    }
    return e;
  }

  function term(): SetExpr {
    let e = factor();
    for (let t = peek(); t && t.type === 'op' && t.op === 'inter'; t = peek()) {
      k++;
      e = { kind: 'bin', op: 'inter', left: e, right: factor() };
    }
    return e;
  }

  function expr(): SetExpr {
    let e = term();
    for (let t = peek(); t && t.type === 'op' && t.op !== 'inter'; t = peek()) {
      k++;
      e = { kind: 'bin', op: t.op, left: e, right: term() };
    }
    return e;
  }

  try {
    const e = expr();
    const rest = peek();
    if (rest) {
      if (rest.type === 'close') throw new ParseError('This “)” has no matching “(”', rest.pos);
      throw new ParseError(`An operation is missing before “${rest.text}”`, rest.pos);
    }
    return { ok: true, expr: e };
  } catch (err) {
    if (err instanceof ParseError) return { ok: false, message: err.message, position: err.position };
    throw err;
  }
}

// ---------------------------------------------------------------------------------------------------
// Printing

const isAtom = (e: SetExpr) => e.kind !== 'bin';

/** Write an expression with real symbols: "(A ∪ B)′ ∩ C". Reading it back gives the same expression. */
export function format(e: SetExpr): string {
  switch (e.kind) {
    case 'set':
      return SET_NAMES[e.index] ?? '?';
    case 'empty':
      return '∅';
    case 'universe':
      return 'U';
    case 'not':
      return isAtom(e.arg) ? `${format(e.arg)}′` : `(${format(e.arg)})′`;
    case 'bin': {
      const left = e.left.kind === 'bin' && e.left.op !== e.op ? `(${format(e.left)})` : format(e.left);
      const right = e.right.kind === 'bin' ? `(${format(e.right)})` : format(e.right);
      return `${left} ${OP_SYMBOL[e.op]} ${right}`;
    }
  }
}

/** How many of A, B, C an expression needs: 3 if it mentions C, 2 if B, 1 if A, 0 if none. */
export function setsNeeded(e: SetExpr): number {
  switch (e.kind) {
    case 'set':
      return e.index + 1;
    case 'empty':
    case 'universe':
      return 0;
    case 'not':
      return setsNeeded(e.arg);
    case 'bin':
      return Math.max(setsNeeded(e.left), setsNeeded(e.right));
  }
}

/** Symbols in an expression: each letter and each operation counts one (brackets are free). */
export function exprLength(e: SetExpr): number {
  if (e.kind === 'not') return 1 + exprLength(e.arg);
  if (e.kind === 'bin') return 1 + exprLength(e.left) + exprLength(e.right);
  return 1;
}

// ---------------------------------------------------------------------------------------------------
// Evaluation

function checkK(k: number): void {
  if (!Number.isInteger(k) || k < 1 || k > 3) throw new RangeError('a Venn diagram here has 1, 2 or 3 sets');
}

/** The regions of a k-set Venn diagram lying inside set j, as a mask over the 2ᵏ regions. */
export function setRegions(j: number, k: number): Mask {
  checkK(k);
  let m = 0;
  for (let r = 0; r < 1 << k; r++) if (r & (1 << j)) m |= 1 << r;
  return m;
}

/** Apply a binary operation to two sets stored as masks. */
export function applyOp(op: BinaryOp, a: Mask, b: Mask): Mask {
  if (op === 'union') return union(a, b);
  if (op === 'inter') return intersection(a, b);
  if (op === 'minus') return difference(a, b);
  return symmetricDifference(a, b);
}

/**
 * The regions of a k-set Venn diagram an expression covers (bit r set when region r is shaded).
 * Throws if the expression mentions a set beyond the k drawn.
 */
export function regionsOf(e: SetExpr, k: number): Mask {
  checkK(k);
  const regions = 1 << k;
  const go = (x: SetExpr): Mask => {
    switch (x.kind) {
      case 'set':
        if (x.index >= k) throw new RangeError(`${SET_NAMES[x.index]} is not drawn in a ${k}-set diagram`);
        return setRegions(x.index, k);
      case 'empty':
        return 0;
      case 'universe':
        return complement(0, regions);
      case 'not':
        return complement(go(x.arg), regions);
      case 'bin':
        return applyOp(x.op, go(x.left), go(x.right));
    }
  };
  return go(e);
}

/** Evaluate an expression on actual sets (masks over the universe {0, …, n − 1}); sets[j] is set j. */
export function evaluate(e: SetExpr, sets: readonly Mask[], n: number): Mask {
  switch (e.kind) {
    case 'set': {
      const s = sets[e.index];
      if (s === undefined) throw new RangeError(`no value given for ${SET_NAMES[e.index]}`);
      return s;
    }
    case 'empty':
      return 0;
    case 'universe':
      return complement(0, n);
    case 'not':
      return complement(evaluate(e.arg, sets, n), n);
    case 'bin':
      return applyOp(e.op, evaluate(e.left, sets, n), evaluate(e.right, sets, n));
  }
}

/** The intermediate sets in building an expression, one operation at a time (just the set itself for a single letter). */
export function buildSteps(e: SetExpr): SetExpr[] {
  if (e.kind !== 'not' && e.kind !== 'bin') return [e];
  const out: SetExpr[] = [];
  const walk = (x: SetExpr) => {
    if (x.kind === 'not') {
      walk(x.arg);
      out.push(x);
    } else if (x.kind === 'bin') {
      walk(x.left);
      walk(x.right);
      out.push(x);
    }
  };
  walk(e);
  return out;
}

/** Whether two expressions are equal for all sets: they are exactly when they cover the same regions. */
export function equivalent(a: SetExpr, b: SetExpr): { equal: boolean; differing: Mask; k: number } {
  const k = Math.max(1, setsNeeded(a), setsNeeded(b));
  const differing = regionsOf(a, k) ^ regionsOf(b, k);
  return { equal: differing === 0, differing, k };
}

/**
 * When two expressions differ, the smallest example that shows it: a universe with one element
 * (element 0), placed in the first region where they differ. `sets[j]` is set j ({0} or ∅); `left`
 * and `right` are the two sides evaluated on those sets. Null when the expressions are equal.
 */
export function counterexample(
  a: SetExpr,
  b: SetExpr,
): { region: number; k: number; sets: Mask[]; left: Mask; right: Mask } | null {
  const { equal, differing, k } = equivalent(a, b);
  if (equal) return null;
  let region = 0;
  while (!(differing & (1 << region))) region++;
  const sets = Array.from({ length: k }, (_, j) => (region & (1 << j) ? 1 : 0));
  return { region, k, sets, left: evaluate(a, sets, 1), right: evaluate(b, sets, 1) };
}

/** The region as a membership pattern: "in A, not in B, in C". */
export function regionLabel(r: number, k: number): string {
  checkK(k);
  return SET_NAMES.slice(0, k)
    .map((name, j) => (r & (1 << j) ? `in ${name}` : `not in ${name}`))
    .join(', ');
}

/** The region as a compact code: "AB′C" for in A, not in B, in C. */
export function regionCode(r: number, k: number): string {
  checkK(k);
  return SET_NAMES.slice(0, k)
    .map((name, j) => (r & (1 << j) ? name : `${name}′`))
    .join('');
}

// ---------------------------------------------------------------------------------------------------
// The shortest expression for a collection of regions

const SEARCH_OPS: BinaryOp[] = ['union', 'inter', 'minus', 'xor'];
const tables = new Map<number, SetExpr[]>();

/**
 * Exact search: every collection of regions gets a shortest expression (fewest symbols, counting
 * each letter, ∅, U and each operation as one) built from A, B, C, ∅, U with ∪ ∩ ∖ △ ′, and among the
 * shortest, one with the fewest △. Expressions are grown in order of length; that is exact because what
 * an expression covers depends only on what its parts cover, so only the best part for each collection
 * of regions ever needs to be kept.
 */
function table(k: number): SetExpr[] {
  checkK(k);
  const cached = tables.get(k);
  if (cached) return cached;
  const full = (1 << (1 << k)) - 1;
  const best: (SetExpr | undefined)[] = new Array(full + 1);
  const xors: number[] = new Array(full + 1).fill(0);
  const lengthOf: number[] = new Array(full + 1).fill(0);
  const byLength: Mask[][] = [[], []];
  let found = 0;
  // Among expressions of the shortest length, keep one with the fewest △ (the least familiar operation).
  const add = (mask: Mask, e: SetExpr, len: number, x: number) => {
    const old = best[mask];
    if (old) {
      if (lengthOf[mask] === len && x < xors[mask]) {
        best[mask] = e;
        xors[mask] = x;
      }
      return;
    }
    best[mask] = e;
    xors[mask] = x;
    lengthOf[mask] = len;
    byLength[len].push(mask);
    found++;
  };
  for (let j = 0; j < k; j++) add(setRegions(j, k), { kind: 'set', index: j }, 1, 0);
  add(0, { kind: 'empty' }, 1, 0);
  add(full, { kind: 'universe' }, 1, 0);
  for (let len = 2; found <= full; len++) {
    byLength[len] = [];
    // Longer left parts first, so chains come out as A ∪ B ∪ C rather than A ∪ (B ∪ C).
    for (let a = len - 2; a >= 1; a--) {
      const b = len - 1 - a;
      for (const x of byLength[a]) {
        for (const y of byLength[b]) {
          for (const op of SEARCH_OPS) {
            const e: SetExpr = { kind: 'bin', op, left: best[x] as SetExpr, right: best[y] as SetExpr };
            add(applyOp(op, x, y) & full, e, len, xors[x] + xors[y] + (op === 'xor' ? 1 : 0));
          }
        }
      }
    }
    for (const x of byLength[len - 1]) add(full & ~x, { kind: 'not', arg: best[x] as SetExpr }, len, xors[x]);
  }
  const out = best as SetExpr[];
  tables.set(k, out);
  return out;
}

/** The shortest expression covering exactly the given regions of a k-set diagram. */
export function simplest(regions: Mask, k: number): SetExpr {
  const t = table(k);
  const e = t[regions];
  if (!e) throw new RangeError('regions outside the diagram');
  return e;
}

/**
 * The lesson's worked example: the numbers 1…12, element v stored at bit v − 1, with A the even
 * numbers, B the multiples of 3 and C the primes.
 */
export const EXAMPLE = {
  n: 12,
  names: Array.from({ length: 12 }, (_, i) => String(i + 1)),
  sets: [
    fromMembers([2, 4, 6, 8, 10, 12].map((v) => v - 1)),
    fromMembers([3, 6, 9, 12].map((v) => v - 1)),
    fromMembers([2, 3, 5, 7, 11].map((v) => v - 1)),
  ],
};

// ---------------------------------------------------------------------------------------------------
// Laws

export interface Law {
  id: string;
  name: string;
  left: string;
  right: string;
  /** False for a tempting identity that fails. */
  law: boolean;
}

export const LAWS: Law[] = [
  { id: 'demorgan-union', name: 'De Morgan: complement of a union', left: '(A ∪ B)′', right: 'A′ ∩ B′', law: true },
  { id: 'demorgan-inter', name: 'De Morgan: complement of an intersection', left: '(A ∩ B)′', right: 'A′ ∪ B′', law: true },
  { id: 'dist-inter', name: '∩ distributes over ∪', left: 'A ∩ (B ∪ C)', right: '(A ∩ B) ∪ (A ∩ C)', law: true },
  { id: 'dist-union', name: '∪ distributes over ∩', left: 'A ∪ (B ∩ C)', right: '(A ∪ B) ∩ (A ∪ C)', law: true },
  { id: 'absorb-union', name: 'Absorption', left: 'A ∪ (A ∩ B)', right: 'A', law: true },
  { id: 'absorb-inter', name: 'Absorption, the other way', left: 'A ∩ (A ∪ B)', right: 'A', law: true },
  { id: 'difference', name: 'Difference as intersection', left: 'A ∖ B', right: 'A ∩ B′', law: true },
  { id: 'symdiff', name: 'Symmetric difference', left: 'A △ B', right: '(A ∖ B) ∪ (B ∖ A)', law: true },
  { id: 'symdiff-assoc', name: '△ is associative', left: 'A △ (B △ C)', right: '(A △ B) △ C', law: true },
  { id: 'assoc-union', name: '∪ is associative', left: 'A ∪ (B ∪ C)', right: '(A ∪ B) ∪ C', law: true },
  { id: 'commute-inter', name: '∩ is commutative', left: 'A ∩ B', right: 'B ∩ A', law: true },
  { id: 'double-complement', name: 'Double complement', left: 'A′′', right: 'A', law: true },
  { id: 'excluded-middle', name: 'A set and its complement', left: 'A ∪ A′', right: 'U', law: true },
  { id: 'minus-assoc', name: 'Not a law: ∖ is not associative', left: 'A ∖ (B ∖ C)', right: '(A ∖ B) ∖ C', law: false },
  { id: 'minus-commute', name: 'Not a law: ∖ is not commutative', left: 'A ∖ B', right: 'B ∖ A', law: false },
  { id: 'bad-demorgan', name: 'Not a law: a misremembered De Morgan', left: '(A ∩ B)′', right: 'A′ ∩ B′', law: false },
  { id: 'bad-brackets', name: 'Not a law: moving the brackets', left: 'A ∪ (B ∩ C)', right: '(A ∪ B) ∩ C', law: false },
];

// ---------------------------------------------------------------------------------------------------
// Bit strings

/** A set as a binary number of n bits, the way a computer writes it: element n − 1 first, element 0 last. */
export function binary(m: Mask, n: number): string {
  let s = '';
  for (let i = n - 1; i >= 0; i--) s += has(m, i) ? '1' : '0';
  return s;
}

/** The same number in hexadecimal, padded to n/4 digits: "0xB4". */
export function hex(m: Mask, n: number): string {
  return `0x${m.toString(16).toUpperCase().padStart(Math.ceil(n / 4), '0')}`;
}

/**
 * Inclusion–exclusion for the union of the given sets: one term for each non-empty selection of the
 * sets, the size of their intersection with sign + for an odd selection and − for an even one.
 * `total` (the signed sum) always equals the size of the union.
 */
export function inclusionExclusion(sets: readonly Mask[]): { terms: { indices: number[]; sign: 1 | -1; size: number }[]; total: number } {
  const terms: { indices: number[]; sign: 1 | -1; size: number }[] = [];
  const k = sets.length;
  const selections: number[] = [];
  for (let s = 1; s < 1 << k; s++) selections.push(s);
  selections.sort((x, y) => size(x) - size(y) || x - y);
  let total = 0;
  for (const s of selections) {
    const indices: number[] = [];
    let inter = -1;
    for (let j = 0; j < k; j++) {
      if (s & (1 << j)) {
        indices.push(j);
        inter = inter === -1 ? sets[j] : intersection(inter, sets[j]);
      }
    }
    const sign: 1 | -1 = indices.length % 2 === 1 ? 1 : -1;
    const n = size(inter);
    terms.push({ indices, sign, size: n });
    total += sign * n;
  }
  return { terms, total };
}
