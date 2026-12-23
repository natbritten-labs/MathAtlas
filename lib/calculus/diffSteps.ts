/**
 * Symbolic differentiation that shows its working. `diffSteps(e)` walks the
 * same recursion as `diff` in expr.ts, but records which rule was applied at
 * each node and what it produced, so a demo can print the whole derivation
 * as a tree: sum rule → product rule → chain rule → table entry.
 *
 * Every output is built with the same smart constructors in the same order
 * as `diff`, so the root's output is structurally equal to `diff(e)`.
 */

import {
  add,
  dependsOn,
  div,
  fn,
  fnDerivative,
  mul,
  neg,
  num,
  pow,
  sub,
  type Expr,
  type FnName,
  type RealFnName,
} from './expr';

type DiffRule =
  | 'constant'
  | 'variable'
  | 'constant-multiple'
  | 'negation'
  | 'sum'
  | 'difference'
  | 'product'
  | 'quotient'
  | 'reciprocal'
  | 'power'
  | 'exponential'
  | 'logarithmic'
  | 'function';

export interface DiffStep {
  rule: DiffRule;
  /** whether the chain rule wraps this step (the inside is not just the variable) */
  chain: boolean;
  /** a short human name: "Product rule", "Chain rule with sin" */
  name: string;
  /** the rule in general form, e.g. "(uv)′ = u′v + uv′" */
  law: string;
  input: Expr;
  output: Expr;
  /** for chain-rule steps: the outer derivative f′(u), written in terms of the inside u */
  outer?: Expr;
  /** for chain-rule steps: the inside function u */
  inner?: Expr;
  children: DiffStep[];
}

const ZERO = num(0);
const ONE = num(1);
const TWO = num(2);

/** The table entry for each built-in function, as (f(u))′ = f′(u)·u′ or with x. */
const TABLE: Record<RealFnName, [string, string]> = {
  sin: ['(sin x)′ = cos x', '(sin u)′ = cos u · u′'],
  cos: ['(cos x)′ = −sin x', '(cos u)′ = −sin u · u′'],
  tan: ['(tan x)′ = sec² x', '(tan u)′ = sec² u · u′'],
  sec: ['(sec x)′ = sec x tan x', '(sec u)′ = sec u tan u · u′'],
  csc: ['(csc x)′ = −csc x cot x', '(csc u)′ = −csc u cot u · u′'],
  cot: ['(cot x)′ = −csc² x', '(cot u)′ = −csc² u · u′'],
  asin: ['(arcsin x)′ = 1/√(1 − x²)', '(arcsin u)′ = u′/√(1 − u²)'],
  acos: ['(arccos x)′ = −1/√(1 − x²)', '(arccos u)′ = −u′/√(1 − u²)'],
  atan: ['(arctan x)′ = 1/(1 + x²)', '(arctan u)′ = u′/(1 + u²)'],
  sinh: ['(sinh x)′ = cosh x', '(sinh u)′ = cosh u · u′'],
  cosh: ['(cosh x)′ = sinh x', '(cosh u)′ = sinh u · u′'],
  tanh: ['(tanh x)′ = 1 − tanh² x', '(tanh u)′ = (1 − tanh² u) · u′'],
  exp: ['(eˣ)′ = eˣ', '(eᵘ)′ = eᵘ · u′'],
  ln: ['(ln x)′ = 1/x', '(ln u)′ = u′/u'],
  log10: ['(log₁₀ x)′ = 1/(x ln 10)', '(log₁₀ u)′ = u′/(u ln 10)'],
  sqrt: ['(√x)′ = 1/(2√x)', '(√u)′ = u′/(2√u)'],
  cbrt: ['(∛x)′ = 1/(3∛x²)', '(∛u)′ = u′/(3∛u²)'],
  abs: ['|x|′ = sign x (x ≠ 0)', '|u|′ = sign u · u′ (u ≠ 0)'],
  sign: ['(sign x)′ = 0 (x ≠ 0)', '(sign u)′ = 0 (u ≠ 0)'],
};

const FN_NAMES: Partial<Record<FnName, string>> = {
  asin: 'arcsin', acos: 'arccos', atan: 'arctan', log10: 'log₁₀', sqrt: 'square root', cbrt: 'cube root', abs: 'absolute value',
};

/** The whole derivation of d/dv e, as a tree of rule applications. */
export function diffSteps(e: Expr, v = 'x'): DiffStep {
  const step = (rule: DiffRule, name: string, law: string, output: Expr, children: DiffStep[] = [], chain = false): DiffStep => ({
    rule, chain, name, law, input: e, output, children,
  });
  const isV = (u: Expr) => u.k === 'var' && u.n === v;

  if (!dependsOn(e, v)) return step('constant', 'Constant rule', '(c)′ = 0', ZERO);
  switch (e.k) {
    case 'num':
    case 'const':
      return step('constant', 'Constant rule', '(c)′ = 0', ZERO);
    case 'var':
      return step('variable', 'Variable', `(${v})′ = 1`, ONE);
    case 'neg': {
      const a = diffSteps(e.a, v);
      return step('negation', 'Constant multiple (−1)', '(−u)′ = −u′', neg(a.output), [a]);
    }
    case 'add': {
      const a = diffSteps(e.a, v);
      const b = diffSteps(e.b, v);
      return step('sum', 'Sum rule', '(u + w)′ = u′ + w′', add(a.output, b.output), [a, b]);
    }
    case 'sub': {
      const a = diffSteps(e.a, v);
      const b = diffSteps(e.b, v);
      return step('difference', 'Difference rule', '(u − w)′ = u′ − w′', sub(a.output, b.output), [a, b]);
    }
    case 'mul': {
      if (!dependsOn(e.a, v)) {
        const b = diffSteps(e.b, v);
        return step('constant-multiple', 'Constant multiple', '(c·u)′ = c·u′', mul(e.a, b.output), [b]);
      }
      if (!dependsOn(e.b, v)) {
        const a = diffSteps(e.a, v);
        return step('constant-multiple', 'Constant multiple', '(u·c)′ = u′·c', mul(a.output, e.b), [a]);
      }
      const a = diffSteps(e.a, v);
      const b = diffSteps(e.b, v);
      return step('product', 'Product rule', '(uw)′ = u′w + uw′', add(mul(a.output, e.b), mul(e.a, b.output)), [a, b]);
    }
    case 'div': {
      if (!dependsOn(e.b, v)) {
        const a = diffSteps(e.a, v);
        return step('constant-multiple', 'Constant multiple', '(u/c)′ = u′/c', div(a.output, e.b), [a]);
      }
      if (!dependsOn(e.a, v)) {
        const b = diffSteps(e.b, v);
        return step('reciprocal', 'Reciprocal rule', '(c/w)′ = −c·w′/w²', neg(div(mul(e.a, b.output), pow(e.b, TWO))), [b]);
      }
      const a = diffSteps(e.a, v);
      const b = diffSteps(e.b, v);
      return step(
        'quotient', 'Quotient rule', '(u/w)′ = (u′w − uw′)/w²',
        div(sub(mul(a.output, e.b), mul(e.a, b.output)), pow(e.b, TWO)), [a, b]
      );
    }
    case 'pow': {
      const { a: base, b: exponent } = e;
      if (!dependsOn(exponent, v)) {
        const inner = diffSteps(base, v);
        const outer = mul(exponent, pow(base, sub(exponent, ONE)));
        const chain = !isV(base);
        const s = step(
          'power', chain ? 'Chain rule with the power rule' : 'Power rule',
          chain ? '(uⁿ)′ = n uⁿ⁻¹ · u′' : '(xⁿ)′ = n xⁿ⁻¹',
          mul(outer, inner.output), chain ? [inner] : [], chain
        );
        return chain ? { ...s, outer, inner: base } : s;
      }
      if (!dependsOn(base, v)) {
        const inner = diffSteps(exponent, v);
        const isE = base.k === 'const' && base.n === 'e';
        const lnA = isE ? ONE : fn('ln', base);
        const outer = mul(e, lnA);
        const chain = !isV(exponent);
        const law = isE ? (chain ? '(eᵘ)′ = eᵘ · u′' : '(eˣ)′ = eˣ') : chain ? '(aᵘ)′ = aᵘ ln a · u′' : '(aˣ)′ = aˣ ln a';
        const s = step(
          'exponential', chain ? 'Chain rule with the exponential rule' : 'Exponential rule', law,
          mul(outer, inner.output), chain ? [inner] : [], chain
        );
        return chain ? { ...s, outer, inner: exponent } : s;
      }
      // u^w = e^(w ln u): differentiate the exponent w ln u
      const inner = diffSteps(mul(exponent, fn('ln', base)), v);
      return step(
        'logarithmic', 'Logarithmic differentiation', '(uʷ)′ = uʷ · (w ln u)′',
        mul(e, inner.output), [inner]
      );
    }
    case 'fn': {
      const u = e.a;
      const inner = diffSteps(u, v);
      const outer = fnDerivative(e.f, u);
      const chain = !isV(u);
      const label = FN_NAMES[e.f] ?? e.f;
      const [plain, chained] = TABLE[e.f as RealFnName];
      const s = step(
        'function', chain ? `Chain rule with ${label}` : `Table: ${label}`, chain ? chained : plain,
        mul(outer, inner.output), chain ? [inner] : [], chain
      );
      return chain ? { ...s, outer, inner: u } : s;
    }
  }
}

/** Number of rule applications in a derivation (for a "this took n steps" readout). */
export function countSteps(s: DiffStep): number {
  return 1 + s.children.reduce((n, c) => n + countSteps(c), 0);
}
