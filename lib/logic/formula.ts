/**
 * Formulas of propositional, modal and first-order logic: one type, one parser, one printer.
 *
 * Loosest binding first:  ↔  then  → (to the right)  then  ∨  then  ∧  then  ¬ □ ◇ ∀x ∃x.
 * A quantifier binds tightly, like ¬, unless a dot follows its variable: "∀x. P(x) → Q(x)" reaches as far as it can.
 */
export type Term = { t: 'var'; name: string } | { t: 'fn'; name: string; args: Term[] };
export type Unary = 'not' | 'box' | 'dia';
export type Binary = 'and' | 'or' | 'imp' | 'iff';
export type Quantifier = 'all' | 'ex';
export type Formula =
  | { k: 'atom'; p: string; args: Term[] }
  | { k: 'top' }
  | { k: 'bot' }
  | { k: Unary; a: Formula }
  | { k: Binary; a: Formula; b: Formula }
  | { k: Quantifier; v: string; a: Formula };

export const atom = (p: string, ...args: Term[]): Formula => ({ k: 'atom', p, args });
export const v = (name: string): Term => ({ t: 'var', name });
export const fn = (name: string, ...args: Term[]): Term => ({ t: 'fn', name, args });
export const TOP: Formula = { k: 'top' };
export const BOT: Formula = { k: 'bot' };
export const not = (a: Formula): Formula => ({ k: 'not', a });
export const and = (a: Formula, b: Formula): Formula => ({ k: 'and', a, b });
export const or = (a: Formula, b: Formula): Formula => ({ k: 'or', a, b });
export const imp = (a: Formula, b: Formula): Formula => ({ k: 'imp', a, b });
export const iff = (a: Formula, b: Formula): Formula => ({ k: 'iff', a, b });
export const all = (x: string, a: Formula): Formula => ({ k: 'all', v: x, a });
export const ex = (x: string, a: Formula): Formula => ({ k: 'ex', v: x, a });
export const conj = (fs: readonly Formula[]): Formula => (fs.length ? fs.reduce(and) : TOP);
export const disj = (fs: readonly Formula[]): Formula => (fs.length ? fs.reduce(or) : BOT);

export const isBinary = (f: Formula): f is { k: Binary; a: Formula; b: Formula } => f.k === 'and' || f.k === 'or' || f.k === 'imp' || f.k === 'iff';
export const isUnary = (f: Formula): f is { k: Unary; a: Formula } => f.k === 'not' || f.k === 'box' || f.k === 'dia';
export const isQuantified = (f: Formula): f is { k: Quantifier; v: string; a: Formula } => f.k === 'all' || f.k === 'ex';

/* ------------------------------------------------------------ parsing */

export type Language = 'propositional' | 'modal' | 'first-order';
export type Parsed = { ok: true; formula: Formula } | { ok: false; error: string };
const MAX_LENGTH = 240;

const SYMBOLS: readonly (readonly [string, string])[] = [
  ['<->', '↔'], ['<=>', '↔'], ['->', '→'], ['=>', '→'], ['/\\', '∧'], ['\\/', '∨'], ['[]', '□'], ['<>', '◇'], ['!=', '≠'], ['<=', '≤'], ['>=', '≥'],
  ['⇔', '↔'], ['⇒', '→'], ['⊃', '→'], ['&&', '∧'], ['||', '∨'], ['&', '∧'], ['|', '∨'], ['~', '¬'], ['!', '¬'], ['◻', '□'], ['◊', '◇'], ['*', '·'], ['×', '·'], ['⋅', '·'], ['[', '('], [']', ')'],
  ...'↔→∨∧¬□◇∀∃⊤⊥()=≠<>≤≥+·,.'.split('').map((c) => [c, c] as const),
];
const WORDS: Record<string, string> = {
  not: '¬', and: '∧', or: '∨', implies: '→', iff: '↔', true: '⊤', false: '⊥', forall: '∀', all: '∀', exists: '∃', some: '∃', box: '□', diamond: '◇',
};

class SyntaxProblem extends Error {}
const fail = (message: string): never => {
  throw new SyntaxProblem(message);
};

function tokenize(src: string): string[] {
  const out: string[] = [];
  let i = 0;
  outer: while (i < src.length) {
    if (/\s/.test(src[i])) {
      i++;
      continue;
    }
    for (const [from, to] of SYMBOLS)
      if (src.startsWith(from, i)) {
        out.push(to);
        i += from.length;
        continue outer;
      }
    const word = /^(?:[A-Za-z][A-Za-z0-9_]*′*|\d+)/.exec(src.slice(i))?.[0] ?? fail(`“${[...src.slice(i)][0]}” is not a symbol this reads`);
    out.push(WORDS[word.toLowerCase()] ?? word);
    i += word.length;
  }
  return out;
}

const isName = (t: string | undefined): t is string => t !== undefined && /^[A-Za-z]/.test(t);
const COMPARE = new Set(['=', '≠', '<', '>', '≤', '≥']);
/** Letters from r to z, with or without digits, are variables; other small-letter names are constants. */
const VARIABLE = /^[r-z]\d*′*$/;

export function parse(src: string, language: Language = 'propositional', maxLength = MAX_LENGTH, maxDigits = 6): Parsed {
  try {
    if (!src.trim()) fail('type a formula');
    if (src.length > maxLength) fail(`that is longer than the ${maxLength} characters read here`);
    const ts = tokenize(src);
    let i = 0;
    const bound: string[] = [];
    const expect = (t: string) => {
      if (ts[i] !== t) fail(ts[i] === undefined ? `a “${t}” is missing at the end` : `expected “${t}” but found “${ts[i]}”`);
      i++;
    };
    const chain = (op: string, k: Binary, next: () => Formula) => {
      let a = next();
      while (ts[i] === op) {
        i++;
        a = { k, a, b: next() };
      }
      return a;
    };
    const top = (): Formula => chain('↔', 'iff', implication);
    const implication = (): Formula => {
      const a = chain('∨', 'or', () => chain('∧', 'and', unary));
      if (ts[i] !== '→') return a;
      i++;
      return imp(a, implication());
    };
    const unary = (): Formula => {
      const t = ts[i];
      if (t === '¬') {
        i++;
        return not(unary());
      }
      if (t === '□' || t === '◇') {
        if (language !== 'modal') fail(`“${t}” belongs to modal logic`);
        i++;
        return { k: t === '□' ? 'box' : 'dia', a: unary() };
      }
      if (t === '∀' || t === '∃') {
        if (language !== 'first-order') fail(`“${t}” belongs to first-order logic`);
        i++;
        const name = ts[i++];
        if (!isName(name) || !/^[a-z]/.test(name)) return fail(`a small letter must follow “${t}”`);
        bound.push(name);
        let body: Formula;
        if (ts[i] === '.') {
          i++;
          body = top();
        } else body = unary();
        bound.pop();
        return { k: t === '∀' ? 'all' : 'ex', v: name, a: body };
      }
      return primary();
    };
    const term = (): Term => {
      let a = product();
      while (ts[i] === '+') {
        i++;
        a = fn('+', a, product());
      }
      return a;
    };
    const product = (): Term => {
      let a = factor();
      while (ts[i] === '·') {
        i++;
        a = fn('·', a, factor());
      }
      return a;
    };
    const factor = (): Term => {
      const t = ts[i];
      if (t === '(') {
        i++;
        const a = term();
        expect(')');
        return a;
      }
      if (t !== undefined && /^\d/.test(t)) {
        i++;
        if (t.length > maxDigits) fail('that number is too long');
        return fn(t.replace(/^0+(?=\d)/, ''));
      }
      if (!isName(t)) return fail(t === undefined ? 'something is missing at the end' : `expected a name but found “${t}”`);
      i++;
      if (ts[i] === '(') return { t: 'fn', name: t, args: list() };
      return bound.includes(t) || VARIABLE.test(t) ? v(t) : fn(t);
    };
    const list = (): Term[] => {
      expect('(');
      const out = [term()];
      while (ts[i] === ',') {
        i++;
        out.push(term());
      }
      expect(')');
      return out;
    };
    const comparison = (a: Term): Formula => {
      const op = ts[i];
      if (!COMPARE.has(op)) return fail(op === undefined ? 'a comparison such as “=” is missing at the end' : `expected a comparison but found “${op}”`);
      i++;
      const b = term();
      if (op === '≠') return not(atom('=', a, b));
      if (op === '>') return atom('<', b, a);
      if (op === '≥') return atom('≤', b, a);
      return atom(op, a, b);
    };
    const primary = (): Formula => {
      const t = ts[i];
      if (t === undefined) return fail('something is missing at the end');
      if (t === '⊤' || t === '⊥') {
        i++;
        return t === '⊤' ? TOP : BOT;
      }
      if (language !== 'first-order') {
        if (t === '(') {
          i++;
          const a = top();
          expect(')');
          return a;
        }
        if (!isName(t)) return fail(`expected a letter but found “${t}”`);
        i++;
        if (ts[i] === '(' ) return fail(`put a connective between “${t}” and “(”`);
        return atom(t);
      }
      if (t === '(') {
        // Either a formula in brackets or a bracketed term that starts a comparison: try the formula first.
        const at = i;
        let first: unknown;
        try {
          i++;
          const a = top();
          expect(')');
          if (!COMPARE.has(ts[i]) && ts[i] !== '+' && ts[i] !== '·') return a;
        } catch (e) {
          if (!(e instanceof SyntaxProblem)) throw e;
          first = e;
        }
        i = at;
        try {
          return comparison(term());
        } catch (e) {
          throw first ?? e;
        }
      }
      // A capital letter starts a predicate, unless a comparison or an operation shows that it is a term.
      if (isName(t) && /^[A-Z]/.test(t)) {
        const at = i;
        i++;
        const args = ts[i] === '(' ? list() : [];
        if (!COMPARE.has(ts[i]) && ts[i] !== '+' && ts[i] !== '·') return atom(t, ...args);
        i = at;
      }
      const start = i;
      const a = term();
      if (COMPARE.has(ts[i])) return comparison(a);
      // A small-letter word applied to terms, standing alone, is a predicate too: near(x, y).
      if (a.t === 'fn' && a.args.length && /^[a-z]/.test(a.name) && a.name.length > 1) return atom(a.name, ...a.args);
      if (a.t === 'fn' && !a.args.length && /^[a-z]/.test(a.name)) return atom(a.name);
      i = start;
      return fail(`“${t}” stands for a thing, not a claim; write a predicate such as P(${t}) or a comparison`);
    };
    const formula = top();
    if (i < ts.length) fail(ts[i] === ')' ? 'there is one closing bracket too many' : `“${ts[i]}” was not expected there; is a connective missing?`);
    return { ok: true, formula };
  } catch (e) {
    if (e instanceof SyntaxProblem) return { ok: false, error: e.message };
    throw e;
  }
}

/** Parse a formula that is known to be well formed. */
export function read(src: string, language: Language = 'first-order'): Formula {
  const r = parse(src, language, 4000);
  if (!r.ok) throw new Error(`${src}: ${r.error}`);
  return r.formula;
}

/* ------------------------------------------------------------ printing */

export function showTerm(t: Term, level = 0): string {
  if (t.t === 'var') return t.name;
  if (t.name === '+' && t.args.length === 2) {
    const s = `${showTerm(t.args[0], 0)} + ${showTerm(t.args[1], 1)}`;
    return level > 0 ? `(${s})` : s;
  }
  if (t.name === '·' && t.args.length === 2) {
    const s = `${showTerm(t.args[0], 1)} · ${showTerm(t.args[1], 2)}`;
    return level > 1 ? `(${s})` : s;
  }
  return t.args.length ? `${t.name}(${t.args.map((a) => showTerm(a)).join(', ')})` : t.name;
}

export const SIGN: Record<Unary | Binary | Quantifier | 'top' | 'bot', string> = { not: '¬', box: '□', dia: '◇', and: '∧', or: '∨', imp: '→', iff: '↔', all: '∀', ex: '∃', top: '⊤', bot: '⊥' };
const RANK: Record<Binary, number> = { iff: 0, imp: 1, or: 2, and: 3 };

/** Where a subformula sits: each step takes the first ("a") or second ("b") part. */
export type Path = string;
export interface Piece {
  text: string;
  /** The subformula this piece of text belongs to. */
  path: Path;
}

/** The formula as text in pieces, each knowing the subformula whose sign, name or bracket it is. */
export function pieces(f: Formula): Piece[] {
  const out: Piece[] = [];
  const go = (g: Formula, path: Path, min: number) => {
    const put = (text: string) => out.push({ text, path });
    if (g.k === 'atom') {
      if (COMPARE.has(g.p) && g.args.length === 2) put(`${showTerm(g.args[0])} ${g.p} ${showTerm(g.args[1])}`);
      else put(g.args.length ? `${g.p}(${g.args.map((a) => showTerm(a)).join(', ')})` : g.p);
    } else if (g.k === 'top' || g.k === 'bot') put(SIGN[g.k]);
    else if (isUnary(g)) {
      if (g.k === 'not' && g.a.k === 'atom' && g.a.p === '=') {
        put(`${showTerm(g.a.args[0])} ≠ ${showTerm(g.a.args[1])}`);
        return;
      }
      put(SIGN[g.k]);
      go(g.a, `${path}a`, 4);
    } else if (isQuantified(g)) {
      put(`${SIGN[g.k]}${g.v}${g.a.k === 'atom' || (g.a.k === 'not' && g.a.a.k === 'atom' && g.a.a.p === '=') ? ' ' : ''}`);
      go(g.a, `${path}a`, 4);
    } else {
      const r = RANK[g.k];
      const wrap = r < min;
      if (wrap) put('(');
      go(g.a, `${path}a`, g.k === 'imp' || g.k === 'iff' ? r + 1 : r);
      put(` ${SIGN[g.k]} `);
      go(g.b, `${path}b`, g.k === 'imp' ? r : r + 1);
      if (wrap) put(')');
    }
  };
  go(f, '', 0);
  return out;
}

export const show = (f: Formula): string => pieces(f).map((p) => p.text).join('');

/* ------------------------------------------------------------ structure */

export function at(f: Formula, path: Path): Formula {
  let g = f;
  for (const c of path) {
    if (c === 'a' && 'a' in g) g = g.a;
    else if (c === 'b' && 'b' in g) g = g.b;
    else throw new Error('no such place in the formula');
  }
  return g;
}

export function replaceAt(f: Formula, path: Path, by: Formula): Formula {
  if (!path) return by;
  if (path[0] === 'a' && 'a' in f) return { ...f, a: replaceAt(f.a, path.slice(1), by) };
  if (path[0] === 'b' && 'b' in f) return { ...f, b: replaceAt(f.b, path.slice(1), by) };
  throw new Error('no such place in the formula');
}

export function walk(f: Formula, visit: (g: Formula, path: Path) => void, path: Path = ''): void {
  visit(f, path);
  if ('a' in f) walk(f.a, visit, `${path}a`);
  if ('b' in f) walk(f.b, visit, `${path}b`);
}

/** Connectives, quantifiers and atoms, all counted once per use. */
export function size(f: Formula): number {
  let n = 0;
  walk(f, () => n++);
  return n;
}

/** Propositional letters in the order they first appear in the alphabet. */
export function letters(...fs: readonly Formula[]): string[] {
  const out = new Set<string>();
  for (const f of fs) walk(f, (g) => g.k === 'atom' && out.add(g.p));
  return [...out].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

export const sameTerm = (a: Term, b: Term): boolean => a.t === b.t && a.name === b.name && (a.t === 'var' || (b.t === 'fn' && a.args.length === b.args.length && a.args.every((x, i) => sameTerm(x, b.args[i]))));

/** The same formula up to the names of bound variables. */
export function same(f: Formula, g: Formula): boolean {
  const terms = (a: Term, b: Term, l: readonly (readonly [string, string])[]): boolean => {
    if (a.t === 'var' && b.t === 'var') {
      for (let i = l.length - 1; i >= 0; i--) if (l[i][0] === a.name || l[i][1] === b.name) return l[i][0] === a.name && l[i][1] === b.name;
      return a.name === b.name;
    }
    return a.t === 'fn' && b.t === 'fn' && a.name === b.name && a.args.length === b.args.length && a.args.every((x, i) => terms(x, b.args[i], l));
  };
  const go = (a: Formula, b: Formula, l: readonly (readonly [string, string])[]): boolean => {
    if (a.k !== b.k) return false;
    if (a.k === 'atom' && b.k === 'atom') return a.p === b.p && a.args.length === b.args.length && a.args.every((x, i) => terms(x, b.args[i], l));
    if (isQuantified(a) && isQuantified(b)) return go(a.a, b.a, [...l, [a.v, b.v]]);
    if ('b' in a && 'b' in b) return go(a.a, b.a, l) && go(a.b, b.b, l);
    if ('a' in a && 'a' in b) return go(a.a, b.a, l);
    return true;
  };
  return go(f, g, []);
}

/** A text that two formulas share exactly when they are the same up to bound names. */
export function key(f: Formula): string {
  const term = (t: Term, l: readonly string[]): string => {
    if (t.t === 'var') {
      const i = l.lastIndexOf(t.name);
      return i < 0 ? `?${t.name}` : `#${l.length - i}`;
    }
    return t.args.length ? `${t.name}(${t.args.map((a) => term(a, l)).join()})` : t.name;
  };
  const go = (g: Formula, l: readonly string[]): string => {
    if (g.k === 'atom') return `${g.p}(${g.args.map((a) => term(a, l)).join()})`;
    if (isQuantified(g)) return `${SIGN[g.k]}${go(g.a, [...l, g.v])}`;
    if (isBinary(g)) return `(${go(g.a, l)}${SIGN[g.k]}${go(g.b, l)})`;
    if (isUnary(g)) return `${SIGN[g.k]}${go(g.a, l)}`;
    return SIGN[g.k];
  };
  return go(f, []);
}

/* ------------------------------------------------------------ variables and substitution */

export function termVars(t: Term, out = new Set<string>()): Set<string> {
  if (t.t === 'var') out.add(t.name);
  else t.args.forEach((a) => termVars(a, out));
  return out;
}

export function freeVars(f: Formula): Set<string> {
  const out = new Set<string>();
  const go = (g: Formula, bound: readonly string[]) => {
    if (g.k === 'atom') g.args.forEach((a) => termVars(a).forEach((x) => bound.includes(x) || out.add(x)));
    else if (isQuantified(g)) go(g.a, [...bound, g.v]);
    else {
      if ('a' in g) go(g.a, bound);
      if ('b' in g) go(g.b, bound);
    }
  };
  go(f, []);
  return out;
}

export function allNames(f: Formula): Set<string> {
  const out = new Set<string>();
  const term = (t: Term) => {
    out.add(t.name);
    if (t.t === 'fn') t.args.forEach(term);
  };
  walk(f, (g) => {
    if (g.k === 'atom') g.args.forEach(term);
    else if (isQuantified(g)) out.add(g.v);
  });
  return out;
}

export const substTerm = (t: Term, x: string, by: Term): Term => (t.t === 'var' ? (t.name === x ? by : t) : { ...t, args: t.args.map((a) => substTerm(a, x, by)) });

export function freshName(base: string, avoid: ReadonlySet<string>): string {
  if (!avoid.has(base)) return base;
  const stem = base.replace(/\d+$/, '');
  for (let i = 1; ; i++) if (!avoid.has(`${stem}${i}`)) return `${stem}${i}`;
}

/** Every name in a term, constants included: a bound variable with the name of a constant would look as if it had caught it. */
function termNames(t: Term, out = new Set<string>()): Set<string> {
  out.add(t.name);
  if (t.t === 'fn') t.args.forEach((a) => termNames(a, out));
  return out;
}
/** Put a term for a free variable, renaming bound variables that would capture it. */
export function subst(f: Formula, x: string, by: Term): Formula {
  if (f.k === 'atom') return { ...f, args: f.args.map((a) => substTerm(a, x, by)) };
  if (isQuantified(f)) {
    if (f.v === x || !freeVars(f.a).has(x)) return f;
    const danger = termNames(by);
    if (!danger.has(f.v)) return { ...f, a: subst(f.a, x, by) };
    const w = freshName(f.v, new Set([...danger, ...allNames(f.a), x]));
    return { ...f, v: w, a: subst(subst(f.a, f.v, v(w)), x, by) };
  }
  if (isBinary(f)) return { ...f, a: subst(f.a, x, by), b: subst(f.b, x, by) };
  if (isUnary(f)) return { ...f, a: subst(f.a, x, by) };
  return f;
}

/** The careless version, which lets bound variables capture the newcomer. For showing what goes wrong. */
export function substCarelessly(f: Formula, x: string, by: Term): Formula {
  if (f.k === 'atom') return { ...f, args: f.args.map((a) => substTerm(a, x, by)) };
  if (isQuantified(f)) return f.v === x ? f : { ...f, a: substCarelessly(f.a, x, by) };
  if (isBinary(f)) return { ...f, a: substCarelessly(f.a, x, by), b: substCarelessly(f.b, x, by) };
  if (isUnary(f)) return { ...f, a: substCarelessly(f.a, x, by) };
  return f;
}

export interface Signature {
  predicates: Map<string, number>;
  functions: Map<string, number>;
}
/** The names used and how many places each has. Reports a name used in two ways. */
export function signature(fs: readonly Formula[]): Signature | { error: string } {
  const predicates = new Map<string, number>();
  const functions = new Map<string, number>();
  let error = '';
  const note = (m: Map<string, number>, name: string, n: number) => {
    if ((m.get(name) ?? n) !== n) error ||= `${name} is used with ${m.get(name)} and with ${n} places`;
    m.set(name, n);
  };
  const term = (t: Term) => {
    if (t.t === 'var') return;
    note(functions, t.name, t.args.length);
    t.args.forEach(term);
  };
  for (const f of fs)
    walk(f, (g) => {
      if (g.k !== 'atom') return;
      note(predicates, g.p, g.args.length);
      g.args.forEach(term);
    });
  return error ? { error } : { predicates, functions };
}
