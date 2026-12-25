import { describe, expect, it } from 'vitest';
import { compile1, parse } from '@/lib/calculus/expr';
import { compileInterval, iv, rangeOf } from '@/lib/real-analysis/interval';
import { bestCommonDelta, bestDelta, challenge, challengePairs, tailJudge } from '@/lib/real-analysis/duel';
import { formula } from '@/lib/real-analysis/formula';

const FORMULAS = [
  'x^2', 'x^3 - 2x', 'sin(x)', 'cos(3x)', 'tan(x)', 'exp(x)', 'exp(-x^2)', 'ln(x)', 'sqrt(x)', 'cbrt(x)', 'x^(1/3)', 'x^(2/3)', 'abs(x)', 'sign(x)',
  '1/x', 'sin(1/x)', 'x sin(1/x)', 'x^2 sin(1/x)', '1/(1+25x^2)', 'atan(1/x)', 'asin(x/3)', 'acos(x/4)', 'sinh(x)', 'cosh(x)', 'tanh(2x)', 'x^x', '2^x', 'sec(x)', 'csc(x)', 'cot(x)', 'log10(x+5)', 'x^(-2)', '(x^2-1)/(x-1)', 'x^7 - x^5', 'exp(-1/x^2)',
];
let seed = 7;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

describe('interval arithmetic', () => {
  it.each(FORMULAS)('encloses every sampled value of %s', (source) => {
    const e = parse(source);
    const F = compileInterval(e);
    const f = compile1(e);
    for (let t = 0; t < 400; t++) {
      const lo = -4 + 8 * random();
      const hi = lo + 10 ** (-4 + 4.5 * random());
      const E = F.on(lo, hi);
      for (let k = 0; k < 12; k++) {
        const x = lo + (hi - lo) * random();
        const y = f(x);
        if (!Number.isFinite(y)) continue;
        expect(E, `${source} on [${lo}, ${hi}]`).not.toBeNull();
        expect(y >= E!.lo - 4e-16 * Math.abs(y) && y <= E!.hi + 4e-16 * Math.abs(y), `${source} at ${x}: ${y} in [${E!.lo}, ${E!.hi}]`).toBe(true);
      }
    }
  });

  it('knows where a formula is certainly continuous, and does not claim it across a jump', () => {
    expect(compileInterval(parse('1/x')).on(1, 2)!.cont).toBe(true);
    for (const s of ['1/x', 'sign(x)', 'atan(1/x)', 'sin(1/x)', 'ln(x)', 'sqrt(x)', 'tan(x+pi/2)']) expect(compileInterval(parse(s)).on(-1, 1)!.cont, s).toBe(false);
    // the simplified derivative of atan(1/x) is bounded, but the function jumps at 0
    const j = compileInterval(parse('atan(1/x)')).on(-0.01, 0.01)!;
    expect(j.lo).toBeLessThan(-1.5);
    expect(j.hi).toBeGreaterThan(1.5);
  });

  it('says a formula is undefined, not infinite, where it has no value', () => {
    expect(compileInterval(parse('sqrt(x)')).on(-2, -1)).toBeNull();
    expect(compileInterval(parse('1/x')).at(0)).toBeNull();
    expect(compileInterval(parse('ln(x)')).at(0)).toBeNull();
  });

  it('encloses 0/0 through the mean value theorem', () => {
    for (const [s, a, L] of [['sin(x)/x', 0, 1], ['(1-cos(x))/x^2', 0, 0.5], ['(x^2-1)/(x-1)', 1, 2], ['(exp(x)-1)/x', 0, 1], ['ln(1+x)/x', 0, 1]] as const) {
      const E = compileInterval(parse(s), { zero: a }).on(a - 1e-3, a + 1e-3)!;
      expect(E.lo, s).toBeLessThanOrEqual(L);
      expect(E.hi, s).toBeGreaterThanOrEqual(L);
      expect(E.hi - E.lo, s).toBeLessThan(0.02);
    }
  });

  it('finds certified greatest and least values', () => {
    const r = rangeOf(formula('x^3 - 3x').enclose, -2, 2, 1e-6)!;
    expect(r.maxLo).toBeLessThanOrEqual(2);
    expect(r.maxHi).toBeGreaterThanOrEqual(2);
    expect(r.maxHi - r.maxLo).toBeLessThan(1e-5);
    expect(Math.abs(r.minLo + 2)).toBeLessThan(1e-5);
    const s = rangeOf(formula('sin(10x) exp(-x)').enclose, 0, 3, 1e-6)!;
    const x = Math.atan(10) / 10;
    expect(s.maxLo).toBeCloseTo(Math.sin(10 * x) * Math.exp(-x), 5);
  });
});

const claim = (source: string, a: number, L: number) => ({ f: compileInterval(parse(source), { zero: a }), a, limit: iv(L) });

describe('the ε–δ adversary', () => {
  it('finds the best δ for functions where it is known', () => {
    // |x² − 4| < ε near 2: δ = √(4 + ε) − 2
    for (const eps of [1, 0.1, 0.001]) {
      const b = bestDelta(claim('x^2', 2, 4), eps, 2);
      const exact = Math.sqrt(4 + eps) - 2;
      expect(b.works / exact).toBeGreaterThan(0.99999);
      expect(b.works).toBeLessThanOrEqual(exact * (1 + 1e-12));
      expect(b.fails).toBeGreaterThanOrEqual(exact * (1 - 1e-12));
    }
    const s = bestDelta(claim('sqrt(x)', 0, 0), 0.1, 2);
    expect(s.works).toBeCloseTo(0.01, 5);
  });

  it('certifies hard cases and refutes false ones with a real counterexample', () => {
    expect(challenge(claim('x sin(1/x)', 0, 0), 0.1, 0.1).status).toBe('holds');
    expect(challenge(claim('sin(x)/x', 0, 1), 0.01, 0.2).status).toBe('holds');
    const v = challenge(claim('sin(1/x)', 0, 0), 0.5, 1e-9);
    expect(v.status).toBe('fails');
    if (v.status === 'fails') expect(Math.abs(Math.sin(1 / v.x))).toBeGreaterThanOrEqual(0.5);
    expect(bestDelta(claim('sign(x)', 0, 0), 0.5, 1).works).toBe(0);
    expect(bestDelta(claim('x + 1', 0, 0), 0.5, 1).works).toBe(0);
    expect(bestDelta(claim('3', 0, 3), 0.5, 1).works).toBe(1);
  });

  it('plays the same game with one δ for a whole interval', () => {
    const sq = formula('x^2');
    // sup |x² − y²| for |x − y| < δ on [0, 1] is δ(2 − δ)
    const b = bestCommonDelta(sq.enclose, { lo: 0, hi: 1 }, 0.5, sq.f);
    const exact = 1 - Math.sqrt(0.5);
    expect(b.works).toBeLessThanOrEqual(exact);
    expect(b.works).toBeGreaterThan(exact * 0.85);
    const inv = formula('1/x');
    for (const d of [0.5, 0.01, 1e-4]) expect(challengePairs(inv.enclose, { lo: 0, hi: 1, openLo: true }, 0.5, d, inv.f).status).toBe('fails');
    const root = formula('sqrt(x)');
    expect(challengePairs(root.enclose, { lo: 0, hi: 1 }, 0.3, 0.05, root.f).status).toBe('holds');
  });
});

describe('the ε–N adversary', () => {
  const judge = (s: string) => {
    const e = parse(s, ['n']);
    return tailJudge(e, compile1(e, 'n'));
  };
  it('proves a whole tail, not a sample of it', () => {
    expect(judge('1/n').judge(11, 0, 0.1).status).toBe('holds');
    expect(judge('sin(n)/n').judge(101, 0, 0.01).status).toBe('holds');
    expect(judge('(-1)^n/n').judge(101, 0, 0.01).status).toBe('holds');
    expect(judge('(1+1/n)^n').judge(2000, Math.E, 0.001).status).toBe('holds');
    expect(judge('n/(n+1)').judge(100, 1, 0.01).status).toBe('holds');
    expect(judge('sqrt(n^2+n) - n').judge(5, 0.5, 0.1).status).not.toBe('fails');
    expect(judge('0.5^n').judge(8, 0, 0.01).status).toBe('holds');
  });
  it('names a term that breaks the promise', () => {
    expect(judge('1/n').judge(5, 0, 0.1)).toMatchObject({ status: 'fails', n: 5 });
    expect(judge('(-1)^n').judge(50, 1, 0.5)).toMatchObject({ status: 'fails', n: 51 });
    expect(judge('ln(n)').judge(10, 3, 0.5).status).toBe('fails');
  });
});
