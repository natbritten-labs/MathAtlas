/**
 * Formulas in z. The parser, the simplifier and the differentiation rules are the calculus modules'
 * (lib/calculus/expr.ts), read in their complex dialect: i is the imaginary unit and conj, Re, Im,
 * |·|, arg and gamma are understood. This file adds what only matters over the complex numbers:
 * whether a formula is analytic, and one straight-line program per formula that is run in
 * JavaScript or printed as GLSL (see glsl.ts), so the two evaluators cannot drift apart.
 */
import { diff, parse, toText, type Expr, type FnName } from '@/lib/calculus/expr';
import * as C from './arithmetic';
import { digamma, gamma } from './special';

export { toText, type Expr };
type Complex = C.Complex;

/** Functions that are not complex-differentiable. */
const NOT_ANALYTIC = new Set<FnName>(['conj', 'Re', 'Im', 'arg', 'abs', 'sign']);

/** One-argument instructions; each has a JavaScript and a GLSL implementation. */
export const UNARY = [
  'neg', 'exp', 'log', 'sqrt', 'sin', 'cos', 'tan', 'sinh', 'cosh', 'tanh', 'asin', 'acos', 'atan',
  'conj', 'Re', 'Im', 'abs', 'arg', 'gamma', 'psi',
] as const;
type Unary = (typeof UNARY)[number];
type Binary = 'add' | 'sub' | 'mul' | 'div';

export type Step =
  | { op: 'const'; value: Complex }
  | { op: 'z' }
  | { op: 'param'; index: number }
  | { op: Unary; a: number }
  | { op: Binary; a: number; b: number };

export interface Program {
  steps: Step[];
  /** The names after z, in the order their values are passed. */
  params: readonly string[];
}

/** Longest program we run: far more than a formula box can hold by hand, small enough to compile as a shader. */
export const MAX_STEPS = 240;
export const MAX_SOURCE = 400;

export interface Formula {
  /** What the reader typed. */
  source: string;
  expr: Expr;
  program: Program;
  /** How the formula was understood, for echoing back. */
  text: string;
  /** No conj, Re, Im, |·| or arg of anything that depends on z. */
  analytic: boolean;
  /** Evaluate at x + iy. Parameters, if any, follow. */
  at: (re: number, im: number, params?: readonly Complex[]) => Complex;
}

function mentions(e: Expr, name: string): boolean {
  if (e.k === 'var') return e.n === name;
  if (e.k === 'num' || e.k === 'const') return false;
  if (e.k === 'neg' || e.k === 'fn') return mentions(e.a, name);
  return mentions(e.a, name) || mentions(e.b, name);
}

export function isAnalytic(e: Expr): boolean {
  if (e.k === 'num' || e.k === 'const' || e.k === 'var') return true;
  if (e.k === 'fn') return (!NOT_ANALYTIC.has(e.f) || !mentions(e.a, 'z')) && isAnalytic(e.a);
  if (e.k === 'neg') return isAnalytic(e.a);
  return isAnalytic(e.a) && isAnalytic(e.b);
}

const JS: Record<Unary, (a: Complex) => Complex> = {
  neg: C.neg,
  exp: C.exp,
  log: C.log,
  sqrt: C.sqrt,
  sin: (a) => C.cx(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im)),
  cos: (a) => C.cx(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im)),
  tan: (a) => {
    const t = JS.tanh(C.cx(-a.im, a.re));
    return C.cx(t.im, -t.re);
  },
  sinh: (a) => C.cx(Math.sinh(a.re) * Math.cos(a.im), Math.cosh(a.re) * Math.sin(a.im)),
  cosh: (a) => C.cx(Math.cosh(a.re) * Math.cos(a.im), Math.sinh(a.re) * Math.sin(a.im)),
  tanh: (a) => {
    // tanh settles at ±1 long before sinh and cosh overflow
    if (Math.abs(a.re) > 20) return C.cx(Math.sign(a.re), 4 * Math.sin(a.im) * Math.cos(a.im) * Math.exp(-2 * Math.abs(a.re)));
    return C.div(JS.sinh(a), JS.cosh(a));
  },
  asin: (a) => {
    // −i log(iz + √(1 − z²)), with the root split so that the cuts are the usual ones
    const r = C.mul(C.sqrt(C.cx(1 - a.re, -a.im)), C.sqrt(C.cx(1 + a.re, a.im)));
    const l = C.log(C.cx(r.re - a.im, r.im + a.re));
    return C.cx(l.im, -l.re);
  },
  acos: (a) => {
    const s = JS.asin(a);
    return C.cx(Math.PI / 2 - s.re, -s.im);
  },
  atan: (a) => {
    // (i/2)·[log(1 − iz) − log(1 + iz)]
    const d = C.sub(C.log(C.cx(1 + a.im, -a.re)), C.log(C.cx(1 - a.im, a.re)));
    return C.cx(-d.im / 2, d.re / 2);
  },
  conj: C.conj,
  Re: (a) => C.cx(a.re),
  Im: (a) => C.cx(a.im),
  abs: (a) => C.cx(C.abs(a)),
  arg: (a) => C.cx(C.arg(a)),
  gamma,
  psi: digamma,
};
const JS2: Record<Binary, (a: Complex, b: Complex) => Complex> = { add: C.add, sub: C.sub, mul: C.mul, div: C.div };

/** One arithmetic step on its own. */
export const runStep = (op: Unary | Binary, a: Complex, b?: Complex): Complex => (b ? JS2[op as Binary](a, b) : JS[op as Unary](a));

/** Flatten a tree into a program: shared subexpressions become one step and constants are folded. */
export function compileProgram(e: Expr, params: readonly string[] = []): Program {
  const steps: Step[] = [];
  const seen = new Map<string, number>();
  const push = (s: Step): number => {
    if (s.op !== 'const' && s.op !== 'z' && s.op !== 'param') {
      const a = steps[s.a];
      if ('b' in s) {
        const b = steps[s.b];
        if (a.op === 'const' && b.op === 'const') return push({ op: 'const', value: JS2[s.op](a.value, b.value) });
      } else if (a.op === 'const') return push({ op: 'const', value: JS[s.op](a.value) });
    }
    const key = JSON.stringify(s.op === 'const' ? [s.op, String(s.value.re), String(s.value.im)] : s);
    const old = seen.get(key);
    if (old !== undefined) return old;
    if (steps.length >= MAX_STEPS) throw new Error('This formula is too long');
    steps.push(s);
    seen.set(key, steps.length - 1);
    return steps.length - 1;
  };
  const constant = (re: number, im = 0) => push({ op: 'const', value: C.cx(re, im) });
  const un = (op: Unary, a: number) => push({ op, a });
  const bin = (op: Binary, a: number, b: number) => push({ op, a, b });
  const power = (a: number, n: number): number => {
    if (n < 0) return bin('div', constant(1), power(a, -n));
    if (n === 0) return constant(1);
    if (n === 1) return a;
    const half = power(a, Math.floor(n / 2));
    const sq = bin('mul', half, half);
    return n % 2 ? bin('mul', sq, a) : sq;
  };
  /** A real constant value of a subtree, if it has one. */
  const realConst = (i: number) => {
    const s = steps[i];
    return s.op === 'const' && s.value.im === 0 ? s.value.re : null;
  };
  const visit = (n: Expr): number => {
    switch (n.k) {
      case 'num':
        return constant(n.v);
      case 'const':
        return n.n === 'i' ? constant(0, 1) : constant(n.n === 'π' ? Math.PI : Math.E);
      case 'var': {
        if (n.n === 'z') return push({ op: 'z' });
        const index = params.indexOf(n.n);
        if (index < 0) throw new Error(`Unknown name “${n.n}”`);
        return push({ op: 'param', index });
      }
      case 'neg':
        return un('neg', visit(n.a));
      case 'pow': {
        if (n.a.k === 'const' && n.a.n === 'e') return un('exp', visit(n.b));
        const a = visit(n.a);
        const b = visit(n.b);
        const p = realConst(b);
        if (p !== null && Number.isInteger(p) && Math.abs(p) <= 64) return power(a, p);
        if (p === 0.5) return un('sqrt', a);
        return un('exp', bin('mul', b, un('log', a)));
      }
      case 'fn': {
        const a = visit(n.a);
        switch (n.f) {
          case 'ln':
            return un('log', a);
          case 'log10':
            return bin('div', un('log', a), constant(Math.LN10));
          case 'cbrt':
            return un('exp', bin('div', un('log', a), constant(3)));
          case 'sec':
            return bin('div', constant(1), un('cos', a));
          case 'csc':
            return bin('div', constant(1), un('sin', a));
          case 'cot':
            return bin('div', un('cos', a), un('sin', a));
          case 'sign':
            return bin('div', a, un('abs', a));
          default:
            return un(n.f, a);
        }
      }
      default:
        return bin(n.k, visit(n.a), visit(n.b));
    }
  };
  const last = visit(e);
  return { steps: tidy(steps, last), params };
}

/** Keep only the steps the result depends on, in order, with the result last. */
function tidy(steps: Step[], root: number): Step[] {
  const index = new Map<number, number>();
  const out: Step[] = [];
  const keep = (i: number): number => {
    const old = index.get(i);
    if (old !== undefined) return old;
    const s = steps[i];
    let copy: Step = s;
    if ('b' in s) {
      const a = keep(s.a);
      copy = { op: s.op, a, b: keep(s.b) };
    } else if ('a' in s) copy = { op: s.op, a: keep(s.a) };
    out.push(copy);
    index.set(i, out.length - 1);
    return out.length - 1;
  };
  keep(root);
  return out;
}

/** The JavaScript evaluator: runs the steps in order. */
export function runProgram(p: Program): Formula['at'] {
  const n = p.steps.length;
  const slot: Complex[] = new Array(n);
  const fns = p.steps.map((s) => (s.op in JS ? JS[s.op as Unary] : null));
  const fns2 = p.steps.map((s) => (s.op in JS2 ? JS2[s.op as Binary] : null));
  return (re, im, params) => {
    for (let k = 0; k < n; k++) {
      const s = p.steps[k];
      if (s.op === 'z') slot[k] = { re, im };
      else if (s.op === 'const') slot[k] = s.value;
      else if (s.op === 'param') slot[k] = params?.[s.index] ?? C.ZERO;
      else if ('b' in s) slot[k] = fns2[k]!(slot[s.a], slot[s.b]);
      else slot[k] = fns[k]!(slot[s.a]);
    }
    return slot[n - 1];
  };
}

/** Build a Formula from a tree (a derivative, say). */
export function formulaOf(expr: Expr, params: readonly string[] = [], source = toText(expr)): Formula {
  const program = compileProgram(expr, params);
  return { source, expr, program, text: toText(expr), analytic: isAnalytic(expr), at: runProgram(program) };
}

/** Parse what the reader typed. Throws with a message fit to show. */
export function formula(source: string, params: readonly string[] = []): Formula {
  if (source.length > MAX_SOURCE) throw new Error('This formula is too long');
  return formulaOf(parse(source, ['z', ...params], { complex: true }), params, source);
}

export function tryFormula(source: string, params: readonly string[] = []): { value: Formula; error: null } | { value: null; error: string } {
  try {
    return { value: formula(source, params), error: null };
  } catch (err) {
    // Deep nesting overflows the recursive parser; the browser's own message would mean nothing to a reader.
    if (err instanceof RangeError) return { value: null, error: 'This formula is nested too deeply' };
    return { value: null, error: err instanceof Error ? err.message : String(err) };
  }
}

/** The symbolic derivative f′, or null when f is not analytic or the result is too long to be useful. */
export function derivative(f: Formula): Formula | null {
  if (!f.analytic) return null;
  try {
    return formulaOf(diff(f.expr, 'z'), f.program.params);
  } catch {
    return null;
  }
}
