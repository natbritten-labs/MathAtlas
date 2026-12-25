import { describe, expect, it } from 'vitest';
import { compile1, parse } from '@/lib/calculus/expr';
import { bestCommonDelta, challenge, challengePairs, tailJudge } from '@/lib/real-analysis/duel';
import { definedOn, family, formula, gapOf, tryFormula } from '@/lib/real-analysis/formula';
import { about, compileInterval, rangeOf } from '@/lib/real-analysis/interval';
import { closesOn, settledAt, tailBounds } from '@/lib/real-analysis/sequences';
import { conclude, testSeries } from '@/lib/real-analysis/series-tests';
import { tailOf } from '@/lib/real-analysis/tail';

// Every case here once produced, or could produce, a certificate for something false.

const duel = (source: string, a: number, L: number, eps: number, d: number) => challenge({ f: compileInterval(parse(source), { zero: a }), a, limit: about(L) }, eps, d);
const judge = (source: string, N: number, L: number, eps: number) => {
  const e = parse(source, ['n']);
  return tailJudge(e, compile1(e, 'n')).judge(N, L, eps);
};

describe('numbers too large or too fine for a double', () => {
  it('does not take an overflow for an infinite value', () => {
    // the values are close to 1/1000, not 0
    expect(duel('1/ln(exp(1000+x))', 0, 0, 1e-4, 0.5).status).toBe('undecided');
    expect(duel('ln(cosh(1000+x))/1000', 0, 5, 1e9, 0.5).status).toBe('undecided');
    expect(judge('1/ln(exp(n+1000))', 1, 0, 1e-4).status).toBe('undecided');
    expect(judge('ln(exp(n))/n', 1, 1, 0.1).status).not.toBe('fails');
  });
  it('encloses typed decimals and rounded exponents', () => {
    const e = compileInterval(parse('0.1 + 0.2 - 0.3')).at(0)!;
    expect(e.lo).toBeLessThanOrEqual(0);
    expect(e.hi).toBeGreaterThanOrEqual(0);
    const slope = compileInterval(parse('0.3x - 0.1x - 0.2x')).on(-1, 1)!;
    expect(slope.lo).toBeLessThanOrEqual(0);
    expect(slope.hi).toBeGreaterThanOrEqual(0);
    // 10^(50/3) = 46415888336127788.92…
    const p = compileInterval(parse('x^(10/3)')).at(1e5)!;
    expect(BigInt(p.lo) <= BigInt('46415888336127788') && BigInt(p.hi) >= BigInt('46415888336127789')).toBe(true);
    expect(tryFormula('x + 1.00000000000000001').error).toContain('15 digits');
  });
  it('keeps the sign of high odd powers and of powers with a varying exponent', () => {
    expect(compileInterval(parse('x^201')).at(-1)!.hi).toBe(-1);
    const e = compileInterval(parse('x^x')).on(-0.5, 0.5)!;
    expect(e.lo).toBeLessThanOrEqual(-((1 / 3) ** (-1 / 3)));
    expect(e.def).toBe(false);
  });
});

describe('places without a value', () => {
  it('claims nothing about them', () => {
    expect(duel('ln(x)', -2, 5, 0.1, 0.5).status).toBe('empty');
    expect(duel('1/0', 0, 0, 1, 1).status).toBe('empty');
    expect(duel('sqrt(x)', 0, 0, 0.5, 0.1)).toEqual({ status: 'holds', everywhere: false });
    expect(duel('sin(x)/x', 0, 1, 0.1, 0.5)).toEqual({ status: 'holds', everywhere: true });
    expect(duel('(1-cos(x))/x^2', 0, 0.5, 0.1, 0.5)).toEqual({ status: 'holds', everywhere: true });
    expect(challengePairs(formula('ln(-1-x)').enclose, { lo: 0, hi: 1 }, 1, 0.1, formula('ln(-1-x)').f).status).toBe('empty');
  });
  it('does not overlook a term far out that has none', () => {
    for (const s of ['sqrt(10^12-n)/10^6', 'sqrt(10^12-n)/10^6 - sqrt(10^12-n)/10^6', '0*ln(10^12-n)']) {
      expect(judge(s, 1, 0, 2).status, s).toBe('undecided');
      expect(tailBounds(parse(s, ['n']), 1000), s).toBeNull();
    }
    expect(tailOf(parse('sqrt(n-3)', ['n'])).defined(5)).toBe(true);
    expect(tailOf(parse('sqrt(n-3)', ['n'])).defined(1)).toBe(false);
    expect(tailOf(parse('(-1)^n', ['n'])).defined(1)).toBe(true);
    expect(tailOf(parse('(-1)^n', ['n'])).defined(1, true)).toBe(false);
  });
  it('sees a hole that cancels in a difference', () => {
    const [f, g] = [family('x^2/x + 1/n'), formula('x')];
    expect(definedOn(gapOf(f, 5, g).typed, -1, 1)).toBe(false);
    expect(definedOn(gapOf(f, 5, g).typed, 0.5, 1)).toBe(true);
    expect(rangeOf(formula('1/x').enclose, 0, 1)!.def).toBe(false);
  });
});

describe('sequences that settle late, or only seem to', () => {
  it('sees through slow growth', () => {
    for (const s of ['ln(ln(n+9))', 'cos(ln(ln(n+9)))', 'sqrt(ln(n))']) {
      const f = formula(s, 'n');
      expect(closesOn(f.expr), s).toBeNull();
      expect(settledAt(f.f).sup, s).toBeNull();
      expect(judge(s, 1, Number(f.f(1e6).toPrecision(3)), 0.5).status, s).not.toBe('holds');
    }
    // every term stays inside a narrow strip and goes on jumping about in it
    expect(closesOn(parse('0.0001 sin(n)', ['n']))).toBeNull();
    expect(closesOn(parse('sin(n)/n', ['n']))).toBeCloseTo(0, 12);
    expect(closesOn(parse('(1+1/n)^n', ['n']))).toBeCloseTo(Math.E, 8);
  });
});

describe('series next to a borderline', () => {
  const says = (s: string) => conclude(testSeries(parse(s, ['n'])));
  it.each([
    ['1/n^1.0000000001', 'absolutely'],
    ['1/(n ln(n)^1.0000000001)', 'absolutely'],
    ['n^(-1.00000000000001)', 'silent'],
    ['0.99999999999999^n', 'silent'],
    ['2^(-n sign(n-20))', 'silent'],
    ['2^(n sign(20-n))', 'silent'],
    ['sqrt(10^12-n)/n^2', 'silent'],
    ['1/(n ln(n))', 'diverges'],
    ['(-1)^n sign(n-50)/n', 'converges'],
  ])('%s: %s', (s, verdict) => expect(says(s)).toBe(verdict));
});

it('one δ for an interval never exceeds the true one', () => {
  const f = formula('x^2');
  for (const eps of [0.1, 0.5, 1]) {
    // sup |x² − y²| for |x − y| < δ on [0, 1] is δ(2 − δ)
    const b = bestCommonDelta(f.enclose, { lo: 0, hi: 1 }, eps, f.f);
    if (b.works <= 1) expect(b.works).toBeLessThanOrEqual(1 - Math.sqrt(1 - eps) + 1e-15);
  }
});
