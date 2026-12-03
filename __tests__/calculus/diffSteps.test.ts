import { describe, expect, it } from 'vitest';
import { diff, equal, parse, toText } from '@/lib/calculus/expr';
import { countSteps, diffSteps, type DiffStep } from '@/lib/calculus/diffSteps';

const FORMULAS = [
  'x^3 + 2x', 'x^2 sin(x)', 'sin(x^2)', 'e^(-x^2)', 'x/(1 + x^2)', 'ln(cos(x))', 'x^x', 'sqrt(1 + tan(x))',
  '3', 'x', '-x', '5x^4 - 3x + 7', '1/x', '2^x', 'e^x', 'exp(sin(x))', '(3x + 1)^5', 'sin(x)cos(x)',
  'atan(x)/x', 'x^(2/3)', '|x|', 'cbrt(x^2 + 1)', 'sinh(x) tanh(x)', 'log10(x)', 'x^2 e^x ln(x)', 'sec(x)^2',
  '(x^2 - 1)/(x^2 + 1)', 'x^sin(x)', 'asin(x) + acos(x)', 'cot(3x) csc(x)',
];

describe('diffSteps', () => {
  it('ends at exactly the derivative that diff produces', () => {
    for (const src of FORMULAS) {
      const e = parse(src);
      const tree = diffSteps(e);
      expect(equal(tree.output, diff(e)), src).toBe(true);
    }
  });

  it('every node’s output is the derivative of its input', () => {
    const check = (s: DiffStep) => {
      expect(equal(s.output, diff(s.input)), toText(s.input)).toBe(true);
      s.children.forEach(check);
    };
    for (const src of FORMULAS) check(diffSteps(parse(src)));
  });

  it('names the rules a calculus student would', () => {
    expect(diffSteps(parse('x^3 + 2x')).rule).toBe('sum');
    expect(diffSteps(parse('x^3 + 2x')).children.map((c) => c.rule)).toEqual(['power', 'constant-multiple']);
    expect(diffSteps(parse('x^2 sin(x)')).rule).toBe('product');
    const chain = diffSteps(parse('sin(x^2)'));
    expect(chain.rule).toBe('function');
    expect(chain.chain).toBe(true);
    expect(chain.name).toBe('Chain rule with sin');
    expect(chain.children[0].rule).toBe('power');
    expect(chain.children[0].chain).toBe(false);
    expect(diffSteps(parse('x/(1 + x^2)')).rule).toBe('quotient');
    expect(diffSteps(parse('1/x')).rule).toBe('reciprocal');
    expect(diffSteps(parse('x^x')).rule).toBe('logarithmic');
    expect(diffSteps(parse('2^x')).rule).toBe('exponential');
    expect(diffSteps(parse('e^(-x^2)')).chain).toBe(true);
    expect(diffSteps(parse('sin(x)')).chain).toBe(false);
    expect(diffSteps(parse('7')).rule).toBe('constant');
  });

  it('records the outer derivative and the inside for chain steps', () => {
    const s = diffSteps(parse('(3x + 1)^5'));
    expect(s.chain).toBe(true);
    expect(toText(s.inner!)).toBe('3x + 1');
    expect(toText(s.outer!)).toBe('5(3x + 1)⁴');
    expect(toText(s.output)).toBe(toText(diff(parse('(3x + 1)^5'))));
  });

  it('counts the steps of a derivation', () => {
    // sin(x²): chain → power
    expect(countSteps(diffSteps(parse('sin(x^2)')))).toBe(2);
    // √(1 + tan x): chain(sqrt) → sum → [constant, table tan]
    expect(countSteps(diffSteps(parse('sqrt(1 + tan(x))')))).toBe(4);
  });
});
