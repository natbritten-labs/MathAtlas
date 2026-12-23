// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { derivative, formula, tryFormula, type Formula } from '@/lib/complex/formula';
import { GLSL_LIBRARY, programGlsl } from '@/lib/complex/glsl';
import { digamma, gamma } from '@/lib/complex/special';

const close = (a: Complex, b: Complex, tol = 1e-10) => expect(abs(sub(a, b))).toBeLessThan(tol * Math.max(1, abs(b)));
const at = (s: string, re: number, im = 0) => formula(s).at(re, im);

/**
 * Run the shader's own text as JavaScript. The library is written with scalar arithmetic only, so
 * dropping the types and naming the built-ins is a faithful translation; `single` rounds every
 * stored value to a 32-bit float, as the card does.
 */
function runGlsl(f: Formula, single = true): (re: number, im: number) => { value: Complex; exponent: number } {
  const js = (GLSL_LIBRARY + programGlsl(f.program))
    .replace(/^(float|vec3) (\w+)\(([^)]*)\) \{/gm, (_, _t, name, args) => `function ${name}(${args.replace(/\b(float|vec3) /g, '')}) {`)
    .replace(/\bconst float /g, 'const ')
    .replace(/\bfor \(int /g, 'for (let ')
    .replace(/\b(float|vec3) (\w+) = ([^;]*);/g, (_, t, name, rhs) => `let ${name} = ${t === 'float' && single ? `Math.fround(${rhs})` : rhs};`);
  const names = 'max,abs,floor,sqrt,exp,log,log2,sin,cos,min'.split(',');
  const make = new Function(
    'vec3', 'exp2', 'clamp', 'atan', ...names,
    `${js}\nreturn (x, y) => f_eval(nrm(x, y, 0));`,
  );
  const r = single ? Math.fround : (v: number) => v;
  const run = make(
    (x: number, y: number, z: number) => ({ x: r(x), y: r(y), z: r(z) }),
    (v: number) => 2 ** v,
    (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)),
    Math.atan2,
    ...names.map((n) => Math[n as 'max']),
  );
  return (re, im) => {
    const w = run(re, im);
    return { value: cx(w.x * 2 ** w.z, w.y * 2 ** w.z), exponent: w.z };
  };
}

describe('the parser', () => {
  it.each([
    ['i^2', 0, 0, cx(-1)],
    ['2i z', 1, 1, cx(-2, 2)],
    ['(z^2-1)/(z^2+1)', 0, 0, cx(-1)],
    ['e^(i pi)', 0, 0, cx(-1)],
    ['conj(z) z', 3, 4, cx(25)],
    ['|z|', 3, 4, cx(5)],
    ['Re(z) + i Im(z)', 3, 4, cx(3, 4)],
    ['sin^2 z + cos^2 z', 1.2, -0.7, cx(1)],
    ['sqrt(-4)', 0, 0, cx(0, 2)],
    ['log(-1)', 0, 0, cx(0, Math.PI)],
    ['(-8)^(1/3)', 0, 0, cx(1, Math.sqrt(3))],
    ['i^i', 0, 0, cx(Math.exp(-Math.PI / 2))],
    ['gamma(5)', 0, 0, cx(24)],
    ['2z^3', 0, 1, cx(0, -2)],
    ['tan(iz)', 1, 0, cx(0, Math.tanh(1))],
    ['sec(z)cos(z)+csc(z)sin(z)+cot(z)tan(z)', 0.4, 0.3, cx(3)],
    ['cbrt(z)^3 + log10(100)', 2, 1, cx(4, 1)],
  ])('%s', (s, re, im, want) => close(at(s, re, im), want));

  it('explains bad input', () => {
    expect(tryFormula('').error).toBe('Type a formula');
    expect(tryFormula('z +').error).toMatch(/Unexpected end/);
    expect(tryFormula('(z').error).toMatch(/Expected “\)”/);
    expect(tryFormula('q(z)').error).toMatch(/Unknown name/);
    expect(tryFormula('constructor').error).toMatch(/Unknown name/);
    expect(tryFormula('z#2').error).toMatch(/Unexpected “#”/);
    expect(tryFormula('z+'.repeat(300) + 'z').error).toBe('This formula is too long');
    expect(tryFormula('('.repeat(390)).error).toBeTruthy();
    expect(tryFormula(Array.from({ length: 45 }, (_, k) => `sin(${k}z)`).join('+')).error).toBeNull();
  });

  it('leaves the calculus dialect alone', async () => {
    const { tryParse } = await import('@/lib/calculus/expr');
    for (const s of ['i', 'conj(x)', 'gamma(x)', 'arg(x)', 'Re(x)']) expect(tryParse(s).error).toMatch(/Unknown name/);
  });

  it('knows which formulas are analytic', () => {
    for (const s of ['z^3', '1/z', 'e^z log(z)', 'z |2+i|', 'gamma(z)', 'conj(i) z']) expect(formula(s).analytic).toBe(true);
    for (const s of ['conj(z)', '|z|^2', 'Re(z)', 'z + i Im(z)', 'arg(z^2)', 'sign(z)']) expect(formula(s).analytic).toBe(false);
  });

  it('takes parameters', () => {
    const f = formula('(z-a)(z-b)', ['a', 'b']);
    close(f.at(3, 0, [cx(1), cx(0, 1)]), cx(6, -2));
  });
});

describe('derivatives', () => {
  const list = ['z^3-2z', '1/(1+z^2)', 'e^(1/z)', 'sin(z)/z', 'sqrt(z^2-1)', 'log(z+2)', 'z^z', 'tan(z)', 'atan(z)', 'asin(z/3)', 'acos(z/3)', 'gamma(z)', 'z^i', 'tanh(z)', 'cosh(z)^2', 'cbrt(z)', '2^z', 'sec(z)+csc(z)-cot(z)', 'e^z^2', '(z+1)^(2z)'];
  it.each(list)('%s agrees with a difference quotient', (s) => {
    const f = formula(s);
    const d = derivative(f)!;
    for (const [x, y] of [[0.7, 0.6], [1.4, -0.8], [0.3, 1.1]]) {
      const h = 1e-5;
      const [p, q, r, t] = [f.at(x + h, y), f.at(x - h, y), f.at(x, y + h), f.at(x, y - h)];
      const across = cx((p.re - q.re) / (2 * h), (p.im - q.im) / (2 * h));
      const upward = cx((r.im - t.im) / (2 * h), -(r.re - t.re) / (2 * h));
      close(d.at(x, y), across, 1e-7);
      close(d.at(x, y), upward, 1e-7);
    }
  });
  it('refuses functions that are not analytic', () => expect(derivative(formula('conj(z)'))).toBeNull());
});

describe('gamma and digamma', () => {
  it('match known values', () => {
    close(gamma(cx(0.5)), cx(Math.sqrt(Math.PI)), 1e-13);
    close(gamma(cx(-1.5)), cx((4 * Math.sqrt(Math.PI)) / 3), 1e-13);
    // DLMF 5.4.3: |Γ(iy)|² = π/(y sinh πy)
    expect(abs(gamma(cx(0, 2))) ** 2).toBeCloseTo(Math.PI / (2 * Math.sinh(2 * Math.PI)), 12);
    close(digamma(cx(1)), cx(-0.5772156649015329), 1e-12);
    close(digamma(cx(-0.5)), cx(0.03648997397857652), 1e-11);
  });
  it('satisfy Γ(z + 1) = zΓ(z) everywhere they are finite', () => {
    for (const [x, y] of [[-3.3, 0.2], [0.1, 5], [-10.5, 3], [6, -40], [-2.2, 250], [20, 1]]) {
      const g = gamma(cx(x, y));
      const h = gamma(cx(x + 1, y));
      const want = cx(x * g.re - y * g.im, x * g.im + y * g.re);
      expect(abs(sub(h, want))).toBeLessThanOrEqual(1e-9 * abs(want) + 1e-300);
    }
  });
});

const SAMPLES = [
  'z^3 - 1', '(z^2-1)/(z^2+1)', 'e^z', 'e^(e^z)', 'sin(z)', 'cos(z)/z', 'tan(z)', 'sinh(z) - cosh(z)', 'tanh(z)', 'log(z)', 'sqrt(z)', 'z^(1/3)', 'z^i',
  'asin(z)', 'acos(z)', 'atan(z)', 'conj(z)^2', '|z| - 1', 'Re(z) Im(z)', 'arg(z)', 'gamma(z)', 'psi(z)', 'e^(1/z)', 'sin(1/z)', '(z-2)^2 (z+1-2i)(z+2+2i)/z^3', 'sqrt(z^2-1)', 'z^12 - 1/z^5',
];

describe('the shader and the JavaScript evaluator agree', () => {
  it.each(SAMPLES)('%s', (s) => {
    const f = formula(s);
    const gl = runGlsl(f);
    const [cosA, sinA] = [Math.cos(0.3), Math.sin(0.3)];
    let compared = 0;
    for (let i = -10; i <= 10; i++)
      for (let j = -10; j <= 10; j++) {
        const [x, y] = [0.31 * (i * cosA - j * sinA) + 0.017, 0.31 * (i * sinA + j * cosA) + 0.013].map(Math.fround);
        const a = f.at(x, y);
        const { value: b, exponent } = gl(x, y);
        if (!Number.isFinite(abs(a)) || abs(a) > 1e150 || abs(a) < 1e-150 || Math.abs(exponent) > 1e5) continue;
        // sensitivity of f to a rounding of its input, as f changes across a relative step of 1e-6
        const near = f.at(x * (1 + 1e-6), y * (1 - 1e-6));
        const room = 4e-3 * abs(a) + 4 * abs(sub(near, a)) + 1e-5;
        expect(abs(sub(a, b)), `${s} at ${x} + ${y}i`).toBeLessThan(room);
        compared++;
      }
    expect(compared).toBeGreaterThan(300);
  });

  it('keeps its range where doubles overflow', () => {
    const gl = runGlsl(formula('e^(e^z)'));
    expect(formula('e^(e^z)').at(8, 0).re).toBe(Infinity);
    expect(gl(8, 0).exponent).toBeCloseTo(Math.exp(8) / Math.LN2, -1);
  });
});

describe('fuzzing', () => {
  it('any string either parses to something that evaluates or gives a message', () => {
    let seed = 12345;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const bits = ['z', 'i', 'e', 'pi', '2', '0', '.5', '1e9', '+', '-', '*', '/', '^', '(', ')', '|', 'sin', 'log', 'sqrt', 'conj', 'gamma', 'exp', 'tan', ' ', ',', 'atan', 'Re', 'arg', '²'];
    let good = 0;
    for (let k = 0; k < 6000; k++) {
      const s = Array.from({ length: 1 + Math.floor(rand() * 9) }, () => bits[Math.floor(rand() * bits.length)]).join('');
      const r = tryFormula(s);
      if (r.error !== null) {
        expect(r.error.length).toBeGreaterThan(3);
        expect(r.error).not.toMatch(/undefined|NaN|stack/);
        continue;
      }
      good++;
      const v = r.value.at(0.3, -0.8);
      expect(typeof v.re).toBe('number');
      expect(programGlsl(r.value.program)).not.toMatch(/NaN|Infinity|undefined/);
      runGlsl(r.value)(0.3, -0.8);
      derivative(r.value)?.at(0.3, -0.8);
    }
    expect(good).toBeGreaterThan(500);
  });
});
