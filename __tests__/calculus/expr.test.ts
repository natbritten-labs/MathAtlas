import { describe, expect, it } from 'vitest';
import {
  compile1,
  compile2,
  diff,
  evaluate,
  nthDiff,
  parse,
  simplify,
  toText,
  tryParse,
} from '@/lib/calculus/expr';
import { derivative } from '@/lib/calculus/numeric';

const f = (src: string, vars = ['x']) => parse(src, vars);
const at = (src: string, x: number) => compile1(parse(src))(x);

describe('parse and evaluate', () => {
  it('follows the usual precedence', () => {
    expect(at('2 + 3*4', 0)).toBe(14);
    expect(at('-x^2', 3)).toBe(-9);
    expect(at('2^3^2', 0)).toBe(512);
    expect(at('8/2/2', 0)).toBe(2);
    expect(at('x - 1 - 1', 5)).toBe(3);
  });

  it('reads implicit multiplication and run-together names', () => {
    expect(at('2x', 3)).toBe(6);
    expect(at('3sin(x)', Math.PI / 2)).toBeCloseTo(3);
    expect(at('xsin(x)', Math.PI / 2)).toBeCloseTo(Math.PI / 2);
    expect(at('(x+1)(x-1)', 3)).toBe(8);
    expect(at('2pi', 0)).toBeCloseTo(2 * Math.PI);
    expect(at('e^x', 1)).toBeCloseTo(Math.E);
    expect(at('sin^2(x) + cos^2(x)', 0.7)).toBeCloseTo(1);
    expect(at('sin 2x', 0.3)).toBeCloseTo(Math.sin(0.6));
    expect(at('|x - 3|', 1)).toBe(2);
    expect(at('x²', 4)).toBe(16);
  });

  it('takes odd roots of negatives', () => {
    expect(at('x^(1/3)', -8)).toBeCloseTo(-2);
    expect(at('x^(2/3)', -8)).toBeCloseTo(4);
    expect(Number.isNaN(at('x^(1/2)', -4))).toBe(true);
  });

  it('handles several variables', () => {
    const g = compile2(parse('x y / (x^2 + y^2)', ['x', 'y']));
    expect(g(1, 1)).toBeCloseTo(0.5);
    expect(evaluate(parse('r cos(theta)', ['r', 'θ']), { r: 2, θ: 0 })).toBe(2);
  });

  it('reports errors with a message', () => {
    expect(tryParse('x +').error).toMatch(/end/);
    expect(tryParse('foo(x)').error).toMatch(/Unknown/);
    expect(tryParse('y', ['x']).error).toMatch(/Unknown/);
    expect(tryParse('(x').error).toMatch(/\)/);
  });
});

describe('symbolic derivatives', () => {
  const cases = [
    'x^3 - 2x + 1',
    'sin(x) cos(x)',
    'e^(-x^2)',
    'ln(x^2 + 1)',
    'x^x',
    'tan(x)',
    'sqrt(1 + x^2)',
    'atan(x)/x',
    'asin(x/2)',
    'sec(x) + csc(x) + cot(x)',
    'sinh(x) tanh(x)',
    '2^x',
    'x / (1 + x^2)',
    'cbrt(x) + log10(x)',
  ];
  for (const src of cases) {
    it(`matches a numerical derivative for ${src}`, () => {
      const d = compile1(diff(f(src)));
      const g = compile1(f(src));
      for (const x of [0.3, 0.9, 1.4]) expect(d(x)).toBeCloseTo(derivative(g, x, 1e-4), 5);
    });
  }

  it('simplifies as it goes', () => {
    expect(toText(diff(f('x^3')))).toBe('3x²');
    expect(toText(diff(f('5x')))).toBe('5');
    expect(toText(diff(f('sin(x)')))).toBe('cos(x)');
    expect(toText(diff(f('x^2 + 3x + 7')))).toBe('2x + 3');
    expect(toText(nthDiff(f('x^4'), 2))).toBe('12x²');
    expect(toText(diff(f('ln(x)')))).toBe('1/x');
  });

  it('takes partial derivatives', () => {
    const g = f('x^2 y + sin(y)', ['x', 'y']);
    expect(toText(diff(g, 'x'))).toBe('2xy');
    expect(evaluate(diff(g, 'y'), { x: 2, y: 0 })).toBeCloseTo(5);
  });
});

describe('printing', () => {
  it('prints readably', () => {
    expect(toText(simplify(f('2*x^2 - 3*x')))).toBe('2x² − 3x');
    expect(toText(f('e^(-x^2)'))).toBe('e^(−x²)');
    expect(toText(f('(x+1)/(x-1)'))).toBe('(x + 1)/(x − 1)');
    expect(toText(f('x - (y - 1)', ['x', 'y']))).toBe('x − (y − 1)');
    expect(toText(f('sqrt(x)'))).toBe('√(x)');
  });

  it('round-trips through the parser', () => {
    for (const src of ['3x² − 2cos(x)', 'e^(−x²)', '(x + 1)/(x − 1)', 'x sin(x)', '2^x', '|x|', 'x⁻¹']) {
      const once = toText(parse(src.replace(/−/g, '-').replace('⁻¹', '^(-1)')));
      const g = compile1(parse(once.replace(/−/g, '-').replace('⁻¹', '^(-1)').replace(/√/g, 'sqrt')));
      const h = compile1(parse(src.replace(/−/g, '-').replace('⁻¹', '^(-1)')));
      expect(g(0.7)).toBeCloseTo(h(0.7));
    }
  });
});

describe('products and quotients stay tidy', () => {
  const size = (e: object): number =>
    1 + Object.values(e).reduce((s: number, v) => s + (v && typeof v === 'object' ? size(v) : 0), 0);

  it('merges repeated factors in any order', () => {
    expect(toText(simplify(f('x*(x*sin(x))')))).toBe('x² sin(x)');
    expect(toText(simplify(f('y*x', ['x', 'y'])))).toBe('xy');
    expect(toText(simplify(f('x*x^(-1)')))).toBe('1');
  });

  it('lets like terms with reordered factors cancel', () => {
    const P = f('-y*e^(-(x^2+y^2))', ['x', 'y']);
    const Q = f('x*e^(-(x^2+y^2))', ['x', 'y']);
    expect(toText(diff(P, 'x'))).toBe('2xy e^(−(x² + y²))');
    expect(toText(diff(Q, 'y'))).toBe('−2xy e^(−(x² + y²))');
  });

  it('cancels powers across a fraction instead of squaring denominators', () => {
    expect(toText(nthDiff(f('ln(1+x)'), 10))).toBe('−362880/(1 + x)¹⁰');
    const d8 = nthDiff(f('1/(1+x^2)'), 8);
    expect(size(d8)).toBeLessThan(20000);
    // f⁽⁸⁾(0) = (−1)⁴ · 8! for 1/(1 + x²) = Σ (−1)ᵏ x²ᵏ
    expect(compile1(d8)(0)).toBeCloseTo(40320, 6);
    const d7 = compile1(nthDiff(f('1/(1+x^2)'), 7));
    expect(compile1(d8)(0.6) / derivative(d7, 0.6)).toBeCloseTo(1, 5);
  });
});

describe('toText after a bare exponent', () => {
  it('separates the next factor with a dot, so x^y·y cannot be read as x^yy', () => {
    const xy = parse('x^y x', ['x', 'y']);
    expect(toText(xy)).toBe('x^y·x');
    expect(toText(simplify(diff(xy, 'x')))).toBe('x^y·y + x^y');
  });
});

describe('the complex dialect stays out of the calculus parser', () => {
  it.each(['Γ', 'x + Γ(x)', 'i', 'conj(x)', 'gamma(x)', 'arg(x)'])('rejects %s', (s) => {
    expect(() => parse(s)).toThrow(s.includes('Γ') ? /Unexpected “Γ”/ : /Unknown name/);
  });
});
