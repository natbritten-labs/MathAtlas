/** Formulas typed by the reader: parsed once, evaluated fast, and enclosed when a claim must be certain. */
import { compile1, compile2, diff, parse, simplify, substitute, toText, num, type Expr } from '@/lib/calculus/expr';
import { compileInterval, nameDecimals, type IntervalFn } from './interval';

const MAX_SOURCE = 160;
/** More digits than a double can tell apart. A typed number is enclosed from its double, so it must not have more. */
const LONG_NUMBER = /\d[\d.]{15,}/g;
const tooFine = (source: string) => (source.match(LONG_NUMBER) ?? []).some((s) => s.replace('.', '').replace(/^0+/, '').length > 15);

export interface RealFormula {
  source: string;
  expr: Expr;
  text: string;
  f: (x: number) => number;
  enclose: IntervalFn;
}

export type Attempt<T> = { value: T; error: null } | { value: null; error: string };

function attempt<T>(source: string, make: () => T): Attempt<T> {
  if (!source.trim()) return { value: null, error: 'Type a formula' };
  if (source.length > MAX_SOURCE) return { value: null, error: 'This formula is too long' };
  if (tooFine(source)) return { value: null, error: 'Numbers can have at most 15 digits here' };
  try {
    return { value: make(), error: null };
  } catch (err) {
    if (err instanceof RangeError) return { value: null, error: 'This formula is nested too deeply' };
    return { value: null, error: err instanceof Error ? err.message : String(err) };
  }
}

export function formulaOf(expr: Expr, v = 'x', source = toText(expr)): RealFormula {
  return { source, expr, text: toText(expr), f: compile1(expr, v), enclose: compileInterval(expr, { v }) };
}

/** A formula in one variable. */
export const tryFormula = (source: string, v = 'x'): Attempt<RealFormula> => attempt(source, () => formulaOf(parse(source, [v]), v, source));

/** A formula known to be good: a preset written in the code. */
export function formula(source: string, v = 'x'): RealFormula {
  const r = tryFormula(source, v);
  if (!r.value) throw new Error(`${source}: ${r.error}`);
  return r.value;
}

export interface FamilyFormula {
  source: string;
  expr: Expr;
  text: string;
  f: (x: number, n: number) => number;
  /** The member with this parameter, as a formula of its own. */
  member: (n: number) => RealFormula;
}

/** A formula in two variables, such as fₙ(x) or f(t, y). */
export const tryFamily = (source: string, v = 'x', n = 'n'): Attempt<FamilyFormula> =>
  attempt(source, () => {
    const expr = parse(source, [v, n]);
    return { source, expr, text: toText(expr), f: compile2(expr, v, n), member: (k) => formulaOf(substitute(expr, n, num(k)), v) };
  });

export function family(source: string, v = 'x', n = 'n'): FamilyFormula {
  const r = tryFamily(source, v, n);
  if (!r.value) throw new Error(`${source}: ${r.error}`);
  return r.value;
}

/** Put a whole number in for a variable and change nothing else, so that no hole is simplified away. */
function plug(e: Expr, v: string, k: number): Expr {
  switch (e.k) {
    case 'num':
    case 'const':
      return e;
    case 'var':
      return e.n === v ? num(k) : e;
    case 'neg':
      return { k: 'neg', a: plug(e.a, v, k) };
    case 'fn':
      return { k: 'fn', f: e.f, a: plug(e.a, v, k) };
    default:
      return { k: e.k, a: plug(e.a, v, k), b: plug(e.b, v, k) };
  }
}

/** The kth member minus another formula: sharp bounds from the simplified difference, holes from the one as typed. */
export function gapOf(f: FamilyFormula, k: number, g: RealFormula, n = 'n'): { enclose: IntervalFn; typed: IntervalFn } {
  const raw: Expr = { k: 'sub', a: plug(nameDecimals(f.expr), n, k), b: nameDecimals(g.expr) };
  return { enclose: compileInterval(simplify(raw)), typed: compileInterval(raw) };
}

/** Does the formula certainly have a value at every point of [lo, hi]? */
export function definedOn(f: IntervalFn, lo: number, hi: number, budget = 200): boolean {
  const stack: [number, number][] = [[lo, hi]];
  for (let left = budget; stack.length; left--) {
    const [a, b] = stack.pop()!;
    if (f.on(a, b)?.def) continue;
    const m = (a + b) / 2;
    if (left <= 0 || !(m > a && m < b)) return false;
    stack.push([a, m], [m, b]);
  }
  return true;
}

/** The derivative as a formula, or null if there is no formula for it. */
export function derivativeOf(f: RealFormula, v = 'x'): RealFormula | null {
  try {
    return formulaOf(diff(f.expr, v), v);
  } catch {
    return null;
  }
}
