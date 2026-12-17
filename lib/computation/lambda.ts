/**
 * The untyped lambda calculus (Church 1936, "An unsolvable problem of elementary number theory";
 * Church 1932–33 for the calculus itself), with step-by-step β-reduction in normal order (leftmost
 * outermost) or applicative order (leftmost innermost), capture-avoiding substitution, Church
 * numerals and booleans, and translation to S, K and I combinators by bracket abstraction
 * (Schönfinkel 1924, Curry 1930).
 *
 * Syntax: λx.M or \x.M (λx y.M for several), application by juxtaposition (left-associative),
 * brackets. Variables are lower-case names (x, f, n2, x'); capitalised names (TRUE, PLUS, Y, …) are
 * definitions from DEFINITIONS, expanded when parsed; a number n is the Church numeral for n.
 * Every operation has a cap on steps or term size, so a term with no normal form, such as Ω,
 * returns instead of running for ever.
 */

export type Term = { k: 'var'; name: string } | { k: 'lam'; param: string; body: Term } | { k: 'app'; fn: Term; arg: Term };

export const v = (name: string): Term => ({ k: 'var', name });
const lam = (param: string, body: Term): Term => ({ k: 'lam', param, body });
export const app = (fn: Term, arg: Term): Term => ({ k: 'app', fn, arg });

export class LambdaError extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(message);
  }
}

/** Largest term (in nodes) any operation will build. */
const MAX_TERM_SIZE = 6000;
const MAX_SOURCE = 600;
const MAX_NUMERAL = 200;

/** Named terms the parser expands. Each is written in the same syntax. */
export const DEFINITIONS: Record<string, string> = {
  I: 'λx.x',
  K: 'λx y.x',
  S: 'λx y z.x z (y z)',
  TRUE: 'λx y.x',
  FALSE: 'λx y.y',
  NOT: 'λb.b FALSE TRUE',
  AND: 'λp q.p q p',
  OR: 'λp q.p p q',
  IF: 'λb t e.b t e',
  SUCC: 'λn f x.f (n f x)',
  PLUS: 'λm n f x.m f (n f x)',
  MULT: 'λm n f.m (n f)',
  POW: 'λb e.e b',
  PRED: 'λn f x.n (λg h.h (g f)) (λu.x) (λu.u)',
  SUB: 'λm n.n PRED m',
  ISZERO: 'λn.n (λx.FALSE) TRUE',
  PAIR: 'λa b f.f a b',
  FST: 'λp.p TRUE',
  SND: 'λp.p FALSE',
  Y: 'λf.(λx.f (x x)) (λx.f (x x))',
  OMEGA: '(λx.x x) (λx.x x)',
  FACT: 'Y (λr n.ISZERO n 1 (MULT n (r (PRED n))))',
};

/** Parse a term, expanding definitions and numerals. Throws LambdaError. */
export function parseLambda(text: string, defs: Record<string, string> = DEFINITIONS, depth = 0): Term {
  if (text.length > MAX_SOURCE) throw new LambdaError(`keep it to ${MAX_SOURCE} characters`, MAX_SOURCE);
  if (depth > 12) throw new LambdaError('definitions nest too deeply', 0);
  let i = 0;
  const src = text;
  const skip = () => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  const peek = () => {
    skip();
    return src[i];
  };
  const ident = (lower: boolean) => {
    skip();
    const re = lower ? /^[a-z][a-zA-Z0-9_']*/ : /^[A-Z][A-Z0-9_]*/;
    const m = re.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    return m[0];
  };
  const parseTerm = (): Term => {
    const c = peek();
    if (c === 'λ' || c === '\\') {
      i++;
      const params: string[] = [];
      for (;;) {
        const name = ident(true);
        if (!name) break;
        params.push(name);
      }
      if (params.length === 0) throw new LambdaError('λ needs a variable name (lower case)', i);
      if (peek() !== '.') throw new LambdaError('expected “.” after the λ variables', i);
      i++;
      const body = parseTerm();
      return params.reduceRight<Term>((b, p) => lam(p, b), body);
    }
    let t: Term | null = null;
    for (;;) {
      const d = peek();
      if (d === undefined || d === ')') break;
      if (d === 'λ' || d === '\\') {
        const l = parseTerm();
        t = t ? app(t, l) : l;
        break;
      }
      const a = parseAtom();
      t = t ? app(t, a) : a;
    }
    if (!t) throw new LambdaError(peek() === ')' ? 'empty brackets' : 'expected a term', i);
    return t;
  };
  const parseAtom = (): Term => {
    const c = peek();
    const at = i;
    if (c === '(') {
      i++;
      const t = parseTerm();
      if (peek() !== ')') throw new LambdaError('missing closing bracket', i);
      i++;
      return t;
    }
    if (c !== undefined && /[0-9]/.test(c)) {
      const m = /^[0-9]+/.exec(src.slice(i))!;
      i += m[0].length;
      const n = Number(m[0]);
      if (n > MAX_NUMERAL) throw new LambdaError(`numerals up to ${MAX_NUMERAL}`, at);
      return churchNumeral(n);
    }
    if (c !== undefined && /[A-Z]/.test(c)) {
      const name = ident(false)!;
      const def = defs[name];
      if (def === undefined) throw new LambdaError(`unknown name ${name}`, at);
      return parseLambda(def, defs, depth + 1);
    }
    const name = ident(true);
    if (name) return v(name);
    if (c === '.') throw new LambdaError('a “.” must follow λ and its variables', at);
    throw new LambdaError(c === undefined ? 'unexpected end' : `unexpected “${c}”`, at);
  };
  const t = parseTerm();
  if (peek() !== undefined) throw new LambdaError(peek() === ')' ? 'unmatched closing bracket' : `unexpected “${peek()}”`, i);
  if (size(t) > MAX_TERM_SIZE) throw new LambdaError('that term is too large', 0);
  return t;
}

/** The Church numeral λf.λx. fⁿ x. */
export function churchNumeral(n: number): Term {
  let body: Term = v('x');
  for (let k = 0; k < n; k++) body = app(v('f'), body);
  return lam('f', lam('x', body));
}

/** Number of nodes. */
export function size(t: Term): number {
  let n = 0;
  const stack = [t];
  while (stack.length) {
    const x = stack.pop()!;
    n++;
    if (x.k === 'lam') stack.push(x.body);
    else if (x.k === 'app') stack.push(x.fn, x.arg);
  }
  return n;
}

function freeVars(t: Term, out = new Set<string>(), bound: string[] = []): Set<string> {
  if (t.k === 'var') {
    if (!bound.includes(t.name)) out.add(t.name);
  } else if (t.k === 'lam') {
    bound.push(t.param);
    freeVars(t.body, out, bound);
    bound.pop();
  } else {
    freeVars(t.fn, out, bound);
    freeVars(t.arg, out, bound);
  }
  return out;
}

function occursFree(x: string, t: Term): boolean {
  if (t.k === 'var') return t.name === x;
  if (t.k === 'lam') return t.param !== x && occursFree(x, t.body);
  return occursFree(x, t.fn) || occursFree(x, t.arg);
}

function allNames(t: Term, out = new Set<string>()): Set<string> {
  if (t.k === 'var') out.add(t.name);
  else if (t.k === 'lam') {
    out.add(t.param);
    allNames(t.body, out);
  } else {
    allNames(t.fn, out);
    allNames(t.arg, out);
  }
  return out;
}

function freshName(base: string, avoid: Set<string>): string {
  const root = base.replace(/[0-9']+$/, '');
  for (let k = 1; ; k++) {
    const name = `${root}${k}`;
    if (!avoid.has(name)) return name;
  }
}

/** M[x := N], renaming bound variables of M that would capture free variables of N. */
export function substitute(m: Term, x: string, n: Term, fvN: Set<string> = freeVars(n)): Term {
  if (m.k === 'var') return m.name === x ? n : m;
  if (m.k === 'app') return app(substitute(m.fn, x, n, fvN), substitute(m.arg, x, n, fvN));
  if (m.param === x) return m;
  if (!occursFree(x, m.body)) return m;
  if (fvN.has(m.param)) {
    const avoid = new Set([...fvN, ...allNames(m.body), x]);
    const y = freshName(m.param, avoid);
    const renamed = substitute(m.body, m.param, v(y), new Set([y]));
    return lam(y, substitute(renamed, x, n, fvN));
  }
  return lam(m.param, substitute(m.body, x, n, fvN));
}

/** A path to a subterm: 'f' (function of an application), 'a' (argument), 'b' (body of a λ). */
export type Path = ('f' | 'a' | 'b')[];

export type Strategy = 'normal' | 'applicative';

const isRedex = (t: Term) => t.k === 'app' && t.fn.k === 'lam';

/** The path to the next redex under the strategy, or null if the term is in normal form. */
export function findRedex(t: Term, strategy: Strategy): Path | null {
  // The path is collected deepest step first and reversed once, so the cost is linear in depth.
  const rev: Path = [];
  const found = strategy === 'normal' ? normalRedex(t, rev) : applicativeRedex(t, rev);
  return found ? rev.reverse() : null;
}

/** Normal order: the leftmost, outermost redex. */
function normalRedex(t: Term, rev: Path): boolean {
  if (isRedex(t)) return true;
  if (t.k === 'lam') return normalRedex(t.body, rev) && rev.push('b') > 0;
  if (t.k === 'app') return (normalRedex(t.fn, rev) && rev.push('f') > 0) || (normalRedex(t.arg, rev) && rev.push('a') > 0);
  return false;
}

/** Applicative order: the leftmost redex none of whose subterms contains a redex. */
function applicativeRedex(t: Term, rev: Path): boolean {
  if (t.k === 'lam') return applicativeRedex(t.body, rev) && rev.push('b') > 0;
  if (t.k === 'app') return (applicativeRedex(t.fn, rev) && rev.push('f') > 0) || (applicativeRedex(t.arg, rev) && rev.push('a') > 0) || isRedex(t);
  return false;
}

function at(t: Term, path: Path): Term {
  let x = t;
  for (const s of path) x = s === 'b' ? (x as Extract<Term, { k: 'lam' }>).body : s === 'f' ? (x as Extract<Term, { k: 'app' }>).fn : (x as Extract<Term, { k: 'app' }>).arg;
  return x;
}

function replaceAt(t: Term, path: Path, by: Term, i = 0): Term {
  if (i === path.length) return by;
  if (t.k === 'lam') return lam(t.param, replaceAt(t.body, path, by, i + 1));
  if (t.k === 'app') return path[i] === 'f' ? app(replaceAt(t.fn, path, by, i + 1), t.arg) : app(t.fn, replaceAt(t.arg, path, by, i + 1));
  return t;
}

/** Contract the redex at a path: (λx.M) N → M[x := N]. */
function contract(t: Term, path: Path): Term {
  const r = at(t, path);
  if (r.k !== 'app' || r.fn.k !== 'lam') throw new Error('no redex at that path');
  return replaceAt(t, path, substitute(r.fn.body, r.fn.param, r.arg));
}

export interface StepResult {
  term: Term;
  /** Where the redex was, in the term before the step. */
  path: Path;
}

/** One β-step under the strategy, or null in normal form. */
export function betaStep(t: Term, strategy: Strategy): StepResult | null {
  const path = findRedex(t, strategy);
  if (!path) return null;
  return { term: contract(t, path), path };
}

export interface NormaliseResult {
  term: Term;
  steps: number;
  /** 'normal' (reached a normal form), 'steps' (step cap) or 'size' (term grew past the cap). */
  stop: 'normal' | 'steps' | 'size';
  /** Largest term size seen. */
  peak: number;
}

/** Reduce until normal form, a step cap or a size cap. */
export function normalise(t: Term, strategy: Strategy = 'normal', maxSteps = 10_000, maxSize = MAX_TERM_SIZE): NormaliseResult {
  let term = t;
  let peak = size(t);
  for (let steps = 0; ; steps++) {
    const path = findRedex(term, strategy);
    if (!path) return { term, steps, stop: 'normal', peak };
    if (steps >= maxSteps) return { term, steps, stop: 'steps', peak };
    term = contract(term, path);
    const s = size(term);
    peak = Math.max(peak, s);
    if (s > maxSize) return { term, steps: steps + 1, stop: 'size', peak };
  }
}

/** Print with the fewest brackets: application left-associative, λ bodies extend right. */
export function show(t: Term): string {
  return printParts(t, null).join('');
}

/**
 * The printed term split around the subterm at `path` (if given): [before, subterm, after], for
 * highlighting the redex about to be reduced.
 */
export function printParts(t: Term, path: Path | null): [string, string, string] {
  const OPEN = '\u0001';
  const CLOSE = '\u0002';
  const go = (x: Term, p: Path | null): string => {
    const mark = p !== null && p.length === 0;
    const inner = (s: 'f' | 'a' | 'b') => (p && p.length > 0 && p[0] === s ? p.slice(1) : null);
    let s: string;
    if (x.k === 'var') s = x.name;
    else if (x.k === 'lam') {
      // Merge λx.λy. into λx y. while no mark falls between them.
      const params = [x.param];
      let body = x.body;
      let bp = inner('b');
      while (body.k === 'lam' && !(bp !== null && bp.length === 0)) {
        params.push(body.param);
        bp = bp && bp.length > 0 && bp[0] === 'b' ? bp.slice(1) : null;
        body = body.body;
      }
      s = `λ${params.join(' ')}.${go(body, bp)}`;
    } else {
      const f = go(x.fn, inner('f'));
      const a = go(x.arg, inner('a'));
      s = `${x.fn.k === 'lam' ? `(${f})` : f} ${x.arg.k === 'var' ? a : `(${a})`}`;
    }
    return mark ? OPEN + s + CLOSE : s;
  };
  const text = go(t, path);
  const i = text.indexOf(OPEN);
  const j = text.indexOf(CLOSE);
  if (i < 0 || j < 0) return [text, '', ''];
  return [text.slice(0, i), text.slice(i + 1, j), text.slice(j + 1)];
}

/** A canonical form up to renaming of bound variables (de Bruijn indices; free names kept). */
function deBruijn(t: Term, env: string[] = []): string {
  if (t.k === 'var') {
    const i = env.lastIndexOf(t.name);
    return i < 0 ? t.name : `#${env.length - 1 - i}`;
  }
  if (t.k === 'lam') return `λ.${deBruijn(t.body, [...env, t.param])}`;
  return `(${deBruijn(t.fn, env)} ${deBruijn(t.arg, env)})`;
}

export const alphaEqual = (a: Term, b: Term) => deBruijn(a) === deBruijn(b);

/** The number a normal-form term stands for as a Church numeral, or null. */
export function readNumeral(t: Term): number | null {
  if (t.k !== 'lam') return null;
  const f = t.param;
  // λf.f is η-equivalent to 1, but only λf.λx.fⁿ x counts here.
  if (t.body.k !== 'lam') return null;
  const x = t.body.param;
  if (x === f) return null;
  let body = t.body.body;
  let n = 0;
  while (body.k === 'app' && body.fn.k === 'var' && body.fn.name === f) {
    body = body.arg;
    n++;
  }
  return body.k === 'var' && body.name === x ? n : null;
}

/** true or false for a normal-form Church boolean, else null. */
export function readBoolean(t: Term): boolean | null {
  if (t.k !== 'lam' || t.body.k !== 'lam' || t.param === t.body.param) return null;
  const b = t.body.body;
  if (b.k !== 'var') return null;
  if (b.name === t.param) return true;
  if (b.name === t.body.param) return false;
  return null;
}

/** A short reading of a normal form: "the numeral 6", "true", or null. */
export function describeValue(t: Term): string | null {
  const n = readNumeral(t);
  const b = readBoolean(t);
  if (n !== null && b !== null) return n === 0 ? 'the numeral 0 (which is also false)' : `the numeral ${n}`;
  if (n !== null) return `the numeral ${n}`;
  if (b !== null) return b ? 'true' : 'false';
  return null;
}

// ---------------------------------------------------------------------------------------------
// Combinators

export type Comb = { k: 'S' } | { k: 'K' } | { k: 'I' } | { k: 'var'; name: string } | { k: 'app'; fn: Comb; arg: Comb };

const S: Comb = { k: 'S' };
const K: Comb = { k: 'K' };
const I: Comb = { k: 'I' };
const capp = (fn: Comb, arg: Comb): Comb => ({ k: 'app', fn, arg });

function combHas(c: Comb, x: string): boolean {
  if (c.k === 'var') return c.name === x;
  if (c.k === 'app') return combHas(c.fn, x) || combHas(c.arg, x);
  return false;
}

/** Bracket abstraction [x]C, with the K and η optimisations. */
function abstract(x: string, c: Comb): Comb {
  if (c.k === 'var' && c.name === x) return I;
  if (!combHas(c, x)) return capp(K, c);
  if (c.k === 'app') {
    if (c.arg.k === 'var' && c.arg.name === x && !combHas(c.fn, x)) return c.fn;
    return capp(capp(S, abstract(x, c.fn)), abstract(x, c.arg));
  }
  return capp(K, c);
}

/** Translate a λ-term to S, K, I (free variables stay as variables). */
export function toSKI(t: Term): Comb {
  if (t.k === 'var') return { k: 'var', name: t.name };
  if (t.k === 'app') return capp(toSKI(t.fn), toSKI(t.arg));
  return abstract(t.param, toSKI(t.body));
}

export function combSize(c: Comb): number {
  return c.k === 'app' ? 1 + combSize(c.fn) + combSize(c.arg) : 1;
}

/** Print a combinator term: application left-associative, e.g. S(KS)K. */
export function showComb(c: Comb): string {
  if (c.k === 'app') {
    const f = showComb(c.fn);
    const a = showComb(c.arg);
    const arg = c.arg.k === 'app' ? `(${a})` : a;
    const sep = c.arg.k === 'var' || (c.fn.k === 'var' && c.arg.k !== 'app') ? ' ' : '';
    return f + sep + arg;
  }
  return c.k === 'var' ? c.name : c.k;
}

/** One leftmost-outermost combinator step: I x → x, K x y → x, S x y z → x z (y z). */
export function combStep(c: Comb): Comb | null {
  const args: Comb[] = [];
  let head = c;
  while (head.k === 'app') {
    args.unshift(head.arg);
    head = head.fn;
  }
  const rebuild = (h: Comb, rest: Comb[]) => rest.reduce(capp, h);
  if (head.k === 'I' && args.length >= 1) return rebuild(args[0], args.slice(1));
  if (head.k === 'K' && args.length >= 2) return rebuild(args[0], args.slice(2));
  if (head.k === 'S' && args.length >= 3) {
    const [x, y, z] = args;
    return rebuild(capp(capp(x, z), capp(y, z)), args.slice(3));
  }
  for (let i = 0; i < args.length; i++) {
    const r = combStep(args[i]);
    if (r) {
      const copy = [...args];
      copy[i] = r;
      return rebuild(head, copy);
    }
  }
  return null;
}

/** Reduce a combinator term to normal form, or until a cap. */
export function combNormalise(c: Comb, maxSteps = 10_000, maxSize = MAX_TERM_SIZE): { comb: Comb; steps: number; stop: 'normal' | 'steps' | 'size' } {
  let x = c;
  for (let steps = 0; ; steps++) {
    if (steps >= maxSteps) return { comb: x, steps, stop: 'steps' };
    const next = combStep(x);
    if (!next) return { comb: x, steps, stop: 'normal' };
    x = next;
    if (combSize(x) > maxSize) return { comb: x, steps: steps + 1, stop: 'size' };
  }
}

/** Back to λ: S, K and I become their λ-terms. */
export function fromSKI(c: Comb): Term {
  if (c.k === 'var') return v(c.name);
  if (c.k === 'app') return app(fromSKI(c.fn), fromSKI(c.arg));
  return parseLambda(DEFINITIONS[c.k]);
}
