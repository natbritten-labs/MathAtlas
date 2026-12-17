/**
 * μ-recursive functions (Gödel 1931 for primitive recursion; Herbrand and Gödel 1934 for general
 * recursion; Kleene 1936, "General recursive functions of natural numbers", for the μ-operator and
 * the normal form). Every function is built from
 *
 *     Z        zero, of any arity
 *     S        successor, S(x) = x + 1
 *     P(i,n)   projection, the i-th of n arguments
 *     Cn[f, g1, …, gm]   composition, f(g1(x…), …, gm(x…))
 *     Pr[f, g]           primitive recursion, h(x…, 0) = f(x…), h(x…, y+1) = g(x…, y, h(x…, y))
 *     Mn[f]              minimisation, the least y with f(x…, y) = 0 (undefined if there is none)
 *
 * Readers write definitions as equations, which compile to these terms:
 *
 *     add(x, 0) = x
 *     add(x, y+1) = S(add(x, y))
 *     isqrt(x) = μy[ monus(S(x), mult(S(y), S(y))) ]
 *
 * An equation with no 0 / y+1 pattern is an explicit definition (projections and composition);
 * a pair of 0 and y+1 equations is primitive recursion (the recursive call must be exactly
 * f(x…, y)); μy[ e ] is minimisation. Evaluation counts every use of Z, S and a projection as a
 * step and stops at a cap, so an undefined μ returns instead of searching for ever.
 */

export type Rec =
  | { k: 'Z'; arity: number }
  | { k: 'S' }
  | { k: 'P'; i: number; n: number }
  | { k: 'Cn'; f: Rec; gs: Rec[]; arity: number }
  | { k: 'Pr'; f: Rec; g: Rec; arity: number }
  | { k: 'Mn'; f: Rec; arity: number }
  /** A named function, defined earlier. */
  | { k: 'name'; name: string; body: Rec; arity: number };

const arity = (r: Rec): number => (r.k === 'S' ? 1 : r.k === 'P' ? r.n : r.arity);

export class RecError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

/** The formal term, e.g. Pr[P(1,1), Cn[S, P(3,3)]]. Named functions print by name. */
export function showRec(r: Rec): string {
  switch (r.k) {
    case 'Z':
      return r.arity === 1 ? 'Z' : `Z${r.arity}`;
    case 'S':
      return 'S';
    case 'P':
      return `P(${r.i},${r.n})`;
    case 'Cn':
      return `Cn[${showRec(r.f)}, ${r.gs.map(showRec).join(', ')}]`;
    case 'Pr':
      return `Pr[${showRec(r.f)}, ${showRec(r.g)}]`;
    case 'Mn':
      return `Mn[${showRec(r.f)}]`;
    case 'name':
      return r.name;
  }
}

/** Does the term use μ anywhere, including inside the functions it calls? */
export function usesMu(r: Rec): boolean {
  // Named functions are shared between uses, so each is visited once.
  const seen = new Set<Rec>();
  const go = (x: Rec): boolean => {
    if (seen.has(x)) return false;
    seen.add(x);
    switch (x.k) {
      case 'Mn':
        return true;
      case 'Cn':
        return go(x.f) || x.gs.some(go);
      case 'Pr':
        return go(x.f) || go(x.g);
      case 'name':
        return go(x.body);
      default:
        return false;
    }
  };
  return go(r);
}

// ---------------------------------------------------------------------------------------------
// Parsing equations

type Ex = { k: 'var'; name: string } | { k: 'zero' } | { k: 'num'; v: number } | { k: 'succ'; a: Ex } | { k: 'call'; name: string; args: Ex[] } | { k: 'mu'; v: string; body: Ex };

interface Equation {
  name: string;
  params: string[];
  /** 'base' for f(x…, 0), 'step' for f(x…, y+1), 'plain' otherwise. */
  kind: 'plain' | 'base' | 'step';
  rhs: Ex;
  line: number;
}

function parseExpr(src: string, line: number): Ex {
  let i = 0;
  const skip = () => {
    while (i < src.length && src[i] === ' ') i++;
  };
  const name = () => {
    skip();
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    return m[0];
  };
  const expect = (c: string) => {
    skip();
    if (src[i] !== c) throw new RecError(`expected “${c}”`, line);
    i++;
  };
  const term = (): Ex => {
    skip();
    let e: Ex;
    if (src[i] === 'μ' || /^mu\s*[a-z][A-Za-z0-9_]*\s*\[/.test(src.slice(i))) {
      i += src[i] === 'μ' ? 1 : 2;
      const v = name();
      if (!v) throw new RecError('μ needs a variable: μy[ … ]', line);
      expect('[');
      const body = term();
      expect(']');
      e = { k: 'mu', v, body };
    } else if (/[0-9]/.test(src[i] ?? '')) {
      const m = /^[0-9]+/.exec(src.slice(i))!;
      i += m[0].length;
      const v = Number(m[0]);
      if (v > 1000) throw new RecError('constants up to 1000', line);
      e = v === 0 ? { k: 'zero' } : { k: 'num', v };
    } else if (src[i] === '(') {
      i++;
      e = term();
      expect(')');
    } else {
      const n = name();
      if (!n) throw new RecError(i >= src.length ? 'the right-hand side stops too soon' : `unexpected “${src[i]}”`, line);
      skip();
      if (src[i] === '(') {
        i++;
        const args: Ex[] = [];
        skip();
        if (src[i] !== ')') {
          for (;;) {
            args.push(term());
            skip();
            if (src[i] === ',') i++;
            else break;
          }
        }
        expect(')');
        if (n === 'S' && args.length !== 1) throw new RecError('S takes one argument', line);
        e = n === 'S' ? { k: 'succ', a: args[0] } : { k: 'call', name: n, args };
      } else e = { k: 'var', name: n };
    }
    skip();
    while (src[i] === '+') {
      i++;
      skip();
      if (src[i] !== '1') throw new RecError('only “+1” is allowed: write add(x, y) for sums', line);
      i++;
      e = { k: 'succ', a: e };
      skip();
    }
    return e;
  };
  const e = term();
  skip();
  if (i < src.length) throw new RecError(`unexpected “${src[i]}”`, line);
  return e;
}

function parseEquation(raw: string, line: number): Equation {
  const eq = raw.indexOf('=');
  if (eq < 0) throw new RecError('each line is an equation: f(x, y) = …', line);
  const lhs = raw.slice(0, eq).trim();
  const m = /^([a-z][A-Za-z0-9_]*)\s*\((.*)\)$/.exec(lhs);
  if (!m) throw new RecError('the left side looks like f(x, y), with a lower-case name', line);
  const args = m[2].trim() === '' ? [] : m[2].split(',').map((s) => s.trim());
  let kind: Equation['kind'] = 'plain';
  const params = args.map((a, j) => {
    const last = j === args.length - 1;
    if (last && a === '0') {
      kind = 'base';
      return '';
    }
    const step = /^([a-z][A-Za-z0-9_]*)\s*\+\s*1$/.exec(a);
    if (last && step) {
      kind = 'step';
      return step[1];
    }
    if (!/^[a-z][A-Za-z0-9_]*$/.test(a)) throw new RecError(`“${a}” should be a variable (or 0 or y+1 in the last place)`, line);
    return a;
  });
  const vars = params.filter(Boolean);
  if (new Set(vars).size !== vars.length) throw new RecError('the variables on the left must be different', line);
  return { name: m[1], params, kind, rhs: parseExpr(raw.slice(eq + 1).trim(), line), line };
}

export interface RecProgram {
  /** Functions in definition order. */
  functions: { name: string; term: Rec; arity: number; line: number }[];
  byName: Map<string, Rec>;
}

/** Parse a list of definitions. Throws RecError with a line number. */
export function parseRecursive(text: string): RecProgram {
  const lines = text.split('\n');
  if (text.length > 3000) throw new RecError('keep the definitions under 3000 characters', 1);
  const eqs: Equation[] = [];
  lines.forEach((l, k) => {
    const s = l.replace(/#.*$/, '').trim();
    if (s) eqs.push(parseEquation(s, k + 1));
  });
  if (eqs.length === 0) throw new RecError('write at least one definition', 1);
  const byName = new Map<string, Rec>();
  const functions: RecProgram['functions'] = [];
  for (let j = 0; j < eqs.length; j++) {
    const e = eqs[j];
    if (byName.has(e.name)) throw new RecError(`${e.name} is already defined`, e.line);
    if (e.name === 'S') throw new RecError('S is the successor function', e.line);
    let term: Rec;
    if (e.kind === 'plain') {
      term = compile(e.rhs, e.params, byName, e.line, null);
    } else {
      const other = eqs[j + 1];
      const base = e.kind === 'base' ? e : other;
      const step = e.kind === 'step' ? e : other;
      if (!other || other.name !== e.name || base?.kind !== 'base' || step?.kind !== 'step') {
        throw new RecError(`${e.name} needs two equations, for ${e.name}(…, 0) and ${e.name}(…, y+1), on consecutive lines`, e.line);
      }
      if (base.params.length !== step.params.length) throw new RecError('the two equations need the same number of arguments', other.line);
      const xs = step.params.slice(0, -1);
      const y = step.params[step.params.length - 1];
      const baseXs = base.params.slice(0, -1);
      if (baseXs.join(',') !== xs.join(',')) throw new RecError('use the same variable names in both equations', other.line);
      const f = compile(base.rhs, xs, byName, base.line, null);
      const recVar = '\u0000rec';
      const g = compile(step.rhs, [...xs, y, recVar], byName, step.line, { name: e.name, args: [...xs, y], recVar });
      term = { k: 'Pr', f, g, arity: xs.length + 1 };
      j++;
    }
    const named: Rec = { k: 'name', name: e.name, body: term, arity: arity(term) };
    byName.set(e.name, named);
    functions.push({ name: e.name, term, arity: arity(term), line: e.line });
  }
  return { functions, byName };
}

function compile(e: Ex, params: string[], defs: Map<string, Rec>, line: number, rec: { name: string; args: string[]; recVar: string } | null): Rec {
  const n = params.length;
  const go = (x: Ex): Rec => {
    switch (x.k) {
      case 'var': {
        const i = params.indexOf(x.name);
        if (i < 0) throw new RecError(`${x.name} is not one of the variables on the left`, line);
        return { k: 'P', i: i + 1, n };
      }
      case 'zero':
        return { k: 'Z', arity: n };
      case 'num': {
        let r: Rec = { k: 'Z', arity: n };
        for (let k = 0; k < x.v; k++) r = { k: 'Cn', f: { k: 'S' }, gs: [r], arity: n };
        return r;
      }
      case 'succ':
        return { k: 'Cn', f: { k: 'S' }, gs: [go(x.a)], arity: n };
      case 'call': {
        if (rec && x.name === rec.name) {
          const ok = x.args.length === rec.args.length && x.args.every((a, j) => a.k === 'var' && a.name === rec.args[j]);
          if (!ok) throw new RecError(`the recursive call must be exactly ${rec.name}(${rec.args.join(', ')})`, line);
          return go({ k: 'var', name: rec.recVar });
        }
        const f = defs.get(x.name);
        if (!f) throw new RecError(`${x.name} is not defined above`, line);
        if (arity(f) !== x.args.length) throw new RecError(`${x.name} takes ${arity(f)} argument${arity(f) === 1 ? '' : 's'}`, line);
        return { k: 'Cn', f, gs: x.args.map(go), arity: n };
      }
      case 'mu': {
        if (params.includes(x.v)) throw new RecError(`μ${x.v} needs a new variable`, line);
        const inner = compile(x.body, [...params, x.v], defs, line, rec);
        return { k: 'Mn', f: inner, arity: n };
      }
    }
  };
  return go(e);
}

// ---------------------------------------------------------------------------------------------
// Evaluation

class StepLimit extends Error {}

export interface RecEval {
  value: number | null;
  steps: number;
  /** Calls of each named function. */
  calls: Record<string, number>;
  stop: 'done' | 'steps';
}

/** Evaluate a term on arguments, counting steps, up to a cap. */
export function evalRec(r: Rec, args: readonly number[], maxSteps = 2_000_000): RecEval {
  if (args.length !== arity(r)) throw new Error(`expected ${arity(r)} arguments`);
  let steps = 0;
  const calls: Record<string, number> = {};
  const tick = () => {
    if (++steps > maxSteps) throw new StepLimit();
  };
  const ev = (t: Rec, xs: readonly number[]): number => {
    switch (t.k) {
      case 'Z':
        tick();
        return 0;
      case 'S':
        tick();
        return xs[0] + 1;
      case 'P':
        tick();
        return xs[t.i - 1];
      case 'name':
        calls[t.name] = (calls[t.name] ?? 0) + 1;
        return ev(t.body, xs);
      case 'Cn': {
        const vals = t.gs.map((g) => ev(g, xs));
        return ev(t.f, vals);
      }
      case 'Pr': {
        const xsr = xs.slice(0, -1);
        const y = xs[xs.length - 1];
        let acc = ev(t.f, xsr);
        for (let k = 0; k < y; k++) acc = ev(t.g, [...xsr, k, acc]);
        return acc;
      }
      case 'Mn': {
        for (let y = 0; ; y++) {
          tick();
          if (ev(t.f, [...xs, y]) === 0) return y;
        }
      }
    }
  };
  try {
    return { value: ev(r, args), steps, calls, stop: 'done' };
  } catch (e) {
    if (e instanceof StepLimit) return { value: null, steps: maxSteps, calls, stop: 'steps' };
    throw e;
  }
}

/** Definitions of the usual functions, building up from S. */
export const RECURSIVE_PRESET = `# Each function is built from zero, successor, projections,
# composition, primitive recursion (0 and y+1) and μ.
add(x, 0) = x
add(x, y+1) = S(add(x, y))
mult(x, 0) = 0
mult(x, y+1) = add(mult(x, y), x)
pred(0) = 0
pred(y+1) = y
monus(x, 0) = x
monus(x, y+1) = pred(monus(x, y))
fact(0) = 1
fact(y+1) = mult(fact(y), S(y))
# the integer square root: the least y with (y+1)² > x
isqrt(x) = μy[ monus(S(x), mult(S(y), S(y))) ]
# μ that never succeeds: undefined everywhere
never(x) = μy[ S(y) ]`;
