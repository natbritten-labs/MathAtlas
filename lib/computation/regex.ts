/**
 * Regular expressions in the textbook sense (Kleene 1951, published 1956): union, concatenation
 * and star over single-character symbols, with + and ? as shorthands. Includes Thompson's
 * construction of an ε-NFA (Thompson, "Regular expression search algorithm", CACM 1968) and the
 * reverse direction, automaton to expression, by state elimination (Brzozowski and McCluskey 1963).
 *
 * Syntax: letters and digits are symbols; | is union; juxtaposition is concatenation; *, + and ?
 * are postfix; parentheses group; ε (or an empty alternative such as "(a|)") is the empty word and
 * ∅ the empty language. Spaces are ignored.
 */

import { EPSILON, type Automaton, type Edge } from './automata';

export type Regex =
  | { type: 'empty' }
  | { type: 'eps' }
  | { type: 'sym'; symbol: string }
  | { type: 'cat'; left: Regex; right: Regex }
  | { type: 'alt'; left: Regex; right: Regex }
  | { type: 'star'; inner: Regex };

const EMPTY: Regex = { type: 'empty' };
const EPS: Regex = { type: 'eps' };
const sym = (symbol: string): Regex => ({ type: 'sym', symbol });

/** Concatenation, simplified: ∅ absorbs, ε is the identity. */
function cat(left: Regex, right: Regex): Regex {
  if (left.type === 'empty' || right.type === 'empty') return EMPTY;
  if (left.type === 'eps') return right;
  if (right.type === 'eps') return left;
  return { type: 'cat', left, right };
}

/** Union, simplified: ∅ is the identity, and r | r = r. */
function alt(left: Regex, right: Regex): Regex {
  if (left.type === 'empty') return right;
  if (right.type === 'empty') return left;
  if (regexToString(left) === regexToString(right)) return left;
  // ε | r* = r*, and ε | ε r = … keep it simple: ε absorbed by a star.
  if (left.type === 'eps' && right.type === 'star') return right;
  if (right.type === 'eps' && left.type === 'star') return left;
  return { type: 'alt', left, right };
}

/** Star, simplified: ∅* = ε* = ε, (r*)* = r*. */
function star(inner: Regex): Regex {
  if (inner.type === 'empty' || inner.type === 'eps') return EPS;
  if (inner.type === 'star') return inner;
  return { type: 'star', inner };
}

export class RegexError extends Error {
  constructor(
    message: string,
    /** Position in the input where the problem was found. */
    readonly position: number,
  ) {
    super(message);
  }
}

/** The longest regex text accepted, to keep Thompson NFAs small enough to draw and determinise. */
export const MAX_REGEX_LENGTH = 80;

/**
 * The most nodes a parsed expression may have. r+ is stored as r r*, which copies r, so nested
 * pluses double the size each time ("a++++…" would otherwise grow exponentially).
 */
export const MAX_REGEX_NODES = 240;

/** Parse a regular expression. Throws RegexError with a position on malformed input. */
export function parseRegex(text: string): Regex {
  if (text.length > MAX_REGEX_LENGTH) throw new RegexError(`keep it to ${MAX_REGEX_LENGTH} characters`, MAX_REGEX_LENGTH);
  const src = text;
  let i = 0;
  // Node counts, cached so that the shared halves of r r* are not counted twice over.
  const sizes = new WeakMap<Regex, number>();
  const sizeOf = (r: Regex): number => {
    const hit = sizes.get(r);
    if (hit !== undefined) return hit;
    const n = r.type === 'cat' || r.type === 'alt' ? 1 + sizeOf(r.left) + sizeOf(r.right) : r.type === 'star' ? 1 + sizeOf(r.inner) : 1;
    sizes.set(r, n);
    return n;
  };
  const skip = () => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  const peek = () => {
    skip();
    return src[i];
  };
  const parseAlt = (): Regex => {
    let r = parseCat();
    while (peek() === '|') {
      i++;
      r = { type: 'alt', left: r, right: parseCat() };
    }
    return r;
  };
  const parseCat = (): Regex => {
    let r: Regex | null = null;
    for (;;) {
      const c = peek();
      if (c === undefined || c === '|' || c === ')') break;
      const f = parsePostfix();
      r = r ? { type: 'cat', left: r, right: f } : f;
    }
    return r ?? EPS;
  };
  const parsePostfix = (): Regex => {
    let r = parseAtom();
    for (;;) {
      const c = peek();
      if (c === '*') {
        i++;
        r = { type: 'star', inner: r };
      } else if (c === '+') {
        i++;
        r = { type: 'cat', left: r, right: { type: 'star', inner: r } };
        if (sizeOf(r) > MAX_REGEX_NODES) throw new RegexError('too many nested + signs: each one copies what it repeats', i - 1);
      } else if (c === '?') {
        i++;
        r = { type: 'alt', left: r, right: EPS };
      } else break;
    }
    return r;
  };
  const parseAtom = (): Regex => {
    const c = peek();
    const at = i;
    if (c === '(') {
      i++;
      const r = parseAlt();
      if (peek() !== ')') throw new RegexError('missing closing bracket', i);
      i++;
      return r;
    }
    if (c === 'ε') {
      i++;
      return EPS;
    }
    if (c === '∅') {
      i++;
      return EMPTY;
    }
    if (c !== undefined && /[a-zA-Z0-9]/.test(c)) {
      i++;
      return sym(c);
    }
    if (c === '*' || c === '+' || c === '?') throw new RegexError(`${c} needs something before it to repeat`, at);
    if (c === ')') throw new RegexError('unmatched closing bracket', at);
    throw new RegexError(c === undefined ? 'unexpected end' : `unexpected character “${c}”`, at);
  };
  const r = parseAlt();
  if (peek() !== undefined) throw new RegexError(peek() === ')' ? 'unmatched closing bracket' : `unexpected “${peek()}”`, i);
  return r;
}

const PRECEDENCE = { alt: 0, cat: 1, star: 2, sym: 3, eps: 3, empty: 3 } as const;

/** Print with as few brackets as the precedence of |, concatenation and * allows. */
export function regexToString(r: Regex): string {
  const wrap = (child: Regex, min: number) => {
    const s = regexToString(child);
    return PRECEDENCE[child.type] < min ? `(${s})` : s;
  };
  switch (r.type) {
    case 'empty':
      return '∅';
    case 'eps':
      return 'ε';
    case 'sym':
      return r.symbol;
    case 'cat':
      return wrap(r.left, 1) + wrap(r.right, 1);
    case 'alt':
      return `${wrap(r.left, 0)}|${wrap(r.right, 0)}`;
    case 'star': {
      const s = regexToString(r.inner);
      return (PRECEDENCE[r.inner.type] < 2 || s.length > 1 ? `(${s})` : s) + '*';
    }
  }
}

/** The symbols a regex uses, sorted. */
function regexAlphabet(r: Regex): string[] {
  const out = new Set<string>();
  const walk = (x: Regex) => {
    if (x.type === 'sym') out.add(x.symbol);
    else if (x.type === 'cat' || x.type === 'alt') {
      walk(x.left);
      walk(x.right);
    } else if (x.type === 'star') walk(x.inner);
  };
  walk(r);
  return [...out].sort();
}

/** Count the nodes of a regex, a measure of its size. */
export function regexSize(r: Regex): number {
  if (r.type === 'cat' || r.type === 'alt') return 1 + regexSize(r.left) + regexSize(r.right);
  if (r.type === 'star') return 1 + regexSize(r.inner);
  return 1;
}

/**
 * Thompson's construction: one start and one accepting state per piece, glued with ε-moves. The
 * NFA has at most twice as many states as the expression has symbols and operators.
 */
export function thompson(r: Regex, alphabet?: string[]): Automaton {
  const edges: Edge[] = [];
  let n = 0;
  const fresh = () => n++;
  const build = (x: Regex): [number, number] => {
    if (x.type === 'cat') {
      // No new states: the left piece's accepting state is joined to the right piece's start.
      const [ls, lf] = build(x.left);
      const [rs, rf] = build(x.right);
      edges.push({ from: lf, to: rs, symbol: EPSILON });
      return [ls, rf];
    }
    const s = fresh();
    switch (x.type) {
      case 'empty': {
        const f = fresh();
        return [s, f];
      }
      case 'eps': {
        const f = fresh();
        edges.push({ from: s, to: f, symbol: EPSILON });
        return [s, f];
      }
      case 'sym': {
        const f = fresh();
        edges.push({ from: s, to: f, symbol: x.symbol });
        return [s, f];
      }
      case 'alt': {
        const [ls, lf] = build(x.left);
        const [rs, rf] = build(x.right);
        const f = fresh();
        edges.push({ from: s, to: ls, symbol: EPSILON }, { from: s, to: rs, symbol: EPSILON });
        edges.push({ from: lf, to: f, symbol: EPSILON }, { from: rf, to: f, symbol: EPSILON });
        return [s, f];
      }
      case 'star': {
        const [is, iff] = build(x.inner);
        const f = fresh();
        edges.push({ from: s, to: is, symbol: EPSILON }, { from: s, to: f, symbol: EPSILON });
        edges.push({ from: iff, to: is, symbol: EPSILON }, { from: iff, to: f, symbol: EPSILON });
        return [s, f];
      }
    }
  };
  const [start, finish] = build(r);
  return {
    states: n,
    alphabet: alphabet ?? regexAlphabet(r),
    start,
    accepting: Array.from({ length: n }, (_, q) => q === finish),
    edges,
  };
}

/** Does the regex match the whole word? (Runs its Thompson NFA.) */
export function regexMatches(r: Regex, word: string): boolean {
  const a = thompson(r);
  let live = closure(a, [a.start]);
  for (const c of word) {
    const next = new Set<number>();
    for (const q of live) for (const e of a.edges) if (e.from === q && e.symbol === c) next.add(e.to);
    live = closure(a, next);
    if (live.size === 0) return false;
  }
  return [...live].some((q) => a.accepting[q]);
}

function closure(a: Automaton, set: Iterable<number>): Set<number> {
  const out = new Set(set);
  const stack = [...out];
  while (stack.length) {
    const q = stack.pop()!;
    for (const e of a.edges) if (e.from === q && e.symbol === EPSILON && !out.has(e.to)) {
      out.add(e.to);
      stack.push(e.to);
    }
  }
  return out;
}

export interface EliminationStep {
  /** The state removed at this step (in the input's numbering). */
  removed: number;
  /** The regex labels on the remaining edges after the removal, as "from>to" → text. */
  labels: Record<string, string>;
}

/**
 * Convert an automaton (DFA or NFA) to a regular expression by state elimination: add a fresh
 * start and a fresh accepting state, then remove the original states one by one, relabelling
 * the paths through each with R(p,q) | R(p,k) R(k,k)* R(k,q). `order` chooses the elimination
 * order (default 0, 1, 2, …); the expression depends on it but the language does not.
 */
export function stateElimination(a: Automaton, order?: number[]): { regex: Regex; steps: EliminationStep[] } {
  const n = a.states;
  const S = n;
  const F = n + 1;
  const R = new Map<string, Regex>();
  const key = (p: number, q: number) => `${p}>${q}`;
  const get = (p: number, q: number) => R.get(key(p, q)) ?? EMPTY;
  const add = (p: number, q: number, r: Regex) => R.set(key(p, q), alt(get(p, q), r));
  for (const e of a.edges) add(e.from, e.to, e.symbol === EPSILON ? EPS : sym(e.symbol));
  add(S, a.start, EPS);
  for (let q = 0; q < n; q++) if (a.accepting[q]) add(q, F, EPS);
  const live = new Set(Array.from({ length: n + 2 }, (_, q) => q));
  const steps: EliminationStep[] = [];
  const seq = order ?? Array.from({ length: n }, (_, q) => q);
  for (const k of seq) {
    if (!live.has(k) || k >= n) continue;
    live.delete(k);
    const loop = star(get(k, k));
    for (const p of live) {
      const pk = get(p, k);
      if (pk.type === 'empty') continue;
      for (const q of live) {
        const kq = get(k, q);
        if (kq.type === 'empty') continue;
        add(p, q, cat(pk, cat(loop, kq)));
      }
    }
    for (const x of [...R.keys()]) {
      const [p, q] = x.split('>').map(Number);
      if (p === k || q === k) R.delete(x);
    }
    const labels: Record<string, string> = {};
    for (const [x, r] of R) if (r.type !== 'empty') labels[x] = regexToString(r);
    steps.push({ removed: k, labels });
  }
  return { regex: get(S, F), steps };
}
