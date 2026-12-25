/** Formulas typed by the reader: parsed once, evaluated fast, and enclosed when a claim must be certain. */
import { compile1, compile2, diff, parse, substitute, toText, num, type Expr } from '@/lib/calculus/expr';
import { compileInterval, type IntervalFn } from './interval';

const MAX_SOURCE = 160;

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

/** The derivative as a formula, or null if there is no formula for it. */
export function derivativeOf(f: RealFormula, v = 'x'): RealFormula | null {
  try {
    return formulaOf(diff(f.expr, v), v);
  } catch {
    return null;
  }
}
