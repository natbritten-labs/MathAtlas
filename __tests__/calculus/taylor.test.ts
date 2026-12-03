import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/calculus/expr';
import {
  RADIUS_PRESETS,
  eulerPartialSums,
  jet,
  radiusFromCoefficients,
  radiusOfConvergence,
  taylorCoefficients,
  taylorEval,
  taylorEvalComplex,
} from '@/lib/calculus/taylor';

const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
const preset = (id: string) => RADIUS_PRESETS.find((p) => p.id === id)!;

describe('Taylor coefficients', () => {
  it('match the classic series about 0', () => {
    const sin = taylorCoefficients(parse('sin(x)'), 0, 15).c;
    for (let k = 0; k <= 15; k++) {
      const exact = k % 2 === 0 ? 0 : (k % 4 === 1 ? 1 : -1) / fact(k);
      expect(sin[k]).toBeCloseTo(exact, 14);
    }
    const ln = taylorCoefficients(parse('ln(1 + x)'), 0, 20).c;
    for (let k = 1; k <= 20; k++) expect(ln[k]).toBeCloseTo((k % 2 ? 1 : -1) / k, 12);
    const at = taylorCoefficients(parse('arctan(x)'), 0, 21).c;
    for (let k = 0; k <= 21; k++) expect(at[k]).toBeCloseTo(k % 2 ? (k % 4 === 1 ? 1 : -1) / k : 0, 10);
  });

  it('give the tangent numbers for tan x', () => {
    const t = taylorCoefficients(parse('tan(x)'), 0, 9).c;
    expect(t[1]).toBeCloseTo(1, 12);
    expect(t[3]).toBeCloseTo(1 / 3, 12);
    expect(t[5]).toBeCloseTo(2 / 15, 12);
    expect(t[7]).toBeCloseTo(17 / 315, 12);
    expect(t[9]).toBeCloseTo(62 / 2835, 12);
  });

  it('agree between symbolic derivatives and power-series arithmetic', () => {
    const e = parse('e^(sin(x)) / (2 + x^2) + sqrt(1 + x)');
    const sym = taylorCoefficients(e, 0.7, 5, 'x', 100_000);
    expect(sym.symbolic).toBe(6);
    const J = jet(e, 0.7, 5);
    for (let k = 0; k <= 5; k++) expect(sym.c[k]).toBeCloseTo(J[k], 10);
  });

  it('fall back to series arithmetic when a derivative tree explodes', () => {
    const r = taylorCoefficients(parse('tan(x)'), 0.3, 30, 'x', 400);
    expect(r.symbolic).toBeLessThan(31);
    expect(r.c.every(Number.isFinite)).toBe(true);
    // P₃₀ about 0.3 reproduces tan 0.6 (well inside the radius π/2 − 0.3)
    expect(taylorEval(r.c, 0.3, 30, 0.6)).toBeCloseTo(Math.tan(0.6), 8);
  });

  it('find every coefficient of the flat function e^(−1/x²) at 0 to be 0', () => {
    const r = taylorCoefficients(parse('e^(-1/x^2)'), 0, 20);
    expect(r.c.every((v) => v === 0)).toBe(true);
    // yet the function itself is positive away from 0
    expect(Math.exp(-1 / 0.25)).toBeGreaterThan(0.018);
  });

  it('give √(1 + x) the binomial coefficients', () => {
    const c = taylorCoefficients(parse('sqrt(1 + x)'), 0, 4).c;
    expect(c[0]).toBeCloseTo(1, 14);
    expect(c[1]).toBeCloseTo(1 / 2, 14);
    expect(c[2]).toBeCloseTo(-1 / 8, 12);
    expect(c[4]).toBeCloseTo(-5 / 128, 12);
  });
});

describe('radius of convergence', () => {
  it('is the distance to the nearest complex singularity', () => {
    expect(radiusOfConvergence(preset('runge'), 0).R).toBeCloseTo(1, 12);
    expect(radiusOfConvergence(preset('runge'), 2).R).toBeCloseTo(Math.sqrt(5), 12);
    expect(radiusOfConvergence(preset('geometric'), -1).R).toBeCloseTo(2, 12);
    expect(radiusOfConvergence(preset('log'), 0.5).R).toBeCloseTo(1.5, 12);
    expect(radiusOfConvergence(preset('tan'), 0).R).toBeCloseTo(Math.PI / 2, 12);
    expect(radiusOfConvergence(preset('tan'), 1).R).toBeCloseTo(Math.PI / 2 - 1, 12);
    expect(radiusOfConvergence(preset('exp'), 0).R).toBe(Infinity);
  });

  it('agrees with the growth of the coefficients', () => {
    for (const [id, a] of [['runge', 1], ['log', 0.4], ['tan', 0.5]] as const) {
      const c = taylorCoefficients(parse(preset(id).src), a, 40).c;
      const { R } = radiusOfConvergence(preset(id), a);
      expect(Math.abs(radiusFromCoefficients(c) / R - 1)).toBeLessThan(0.12);
    }
  });

  it('separates convergence from divergence for 1/(1 + x²) on the real line', () => {
    const c = taylorCoefficients(parse('1/(1 + x^2)'), 0, 60).c;
    expect(taylorEval(c, 0, 60, 0.9)).toBeCloseTo(1 / 1.81, 2);
    expect(Math.abs(taylorEval(c, 0, 60, 1.1))).toBeGreaterThan(100);
    // and off it, at the same distance: i·0.9 converges to 1/(1 − 0.81)
    const [re, im] = taylorEvalComplex(c, 0, 60, 0, 0.9);
    expect(re).toBeCloseTo(1 / 0.19, 1);
    expect(im).toBeCloseTo(0, 12);
  });
});

describe('Euler’s formula', () => {
  it('partial sums of ∑(iθ)ᵏ/k! approach (cos θ, sin θ)', () => {
    const s = eulerPartialSums(Math.PI, 30);
    expect(s[0]).toEqual([1, 0]);
    expect(s[1][0]).toBeCloseTo(1, 15);
    expect(s[1][1]).toBeCloseTo(Math.PI, 15);
    expect(s[30][0]).toBeCloseTo(-1, 12);
    expect(s[30][1]).toBeCloseTo(0, 12);
    const t = eulerPartialSums(1.2, 25)[25];
    expect(t[0]).toBeCloseTo(Math.cos(1.2), 14);
    expect(t[1]).toBeCloseTo(Math.sin(1.2), 14);
  });

  it('real parts are the cosine series and imaginary parts the sine series', () => {
    const th = 2;
    const s = eulerPartialSums(th, 6);
    expect(s[6][0]).toBeCloseTo(1 - th ** 2 / 2 + th ** 4 / 24 - th ** 6 / 720, 13);
    expect(s[6][1]).toBeCloseTo(th - th ** 3 / 6 + th ** 5 / 120, 13);
  });
});
