import { describe, expect, it } from 'vitest';
import {
  continuedFractionOfInterval,
  convergents,
  cycleBoundFromVerification,
  log2Of3,
  log2Of3ContinuedFraction,
  log2Of3Digits,
  powerGap,
  simplestBetween,
} from '@/lib/collatz/log2of3';
import { cycleFromPattern, isRepetition, parseRational, patternOf, patternOfCycle, stepOverDenominator } from '@/lib/collatz/cycles';
import { LOG2_3_CF_OEIS } from '@/lib/collatz/data/log2of3';

const B = (n: number | string) => BigInt(n);
const pow2 = (k: number) => B(2) ** B(k);

describe('log₂ 3 to high precision', () => {
  it('matches the known decimal expansion', () => {
    // log₂ 3 = 1.584962500721156181453738943947816508759814407692481060455… (OEIS A020857).
    expect(log2Of3Digits(57)).toBe('1.584962500721156181453738943947816508759814407692481060455');
    expect(Math.abs(Number(log2Of3Digits(16)) - Math.log2(3))).toBeLessThan(1e-15);
  });

  it('brackets log₂ 3 in an interval narrower than 2^−(bits − 8)', () => {
    const { lo, hi, bits } = log2Of3(600);
    expect(hi > lo).toBe(true);
    expect(hi - lo < B(256)).toBe(true);
    expect(Number(lo >> B(bits - 50)) / 2 ** 50).toBeCloseTo(Math.log2(3), 14);
  });

  it('gives the continued fraction published as OEIS A028507', () => {
    const cf = log2Of3ContinuedFraction(200).map(Number);
    expect(cf.slice(0, 15)).toEqual([1, 1, 1, 2, 2, 3, 1, 5, 2, 23, 2, 2, 1, 1, 55]);
    expect(cf).toEqual([...LOG2_3_CF_OEIS]);
  });

  it('gives the convergents used in the cycle literature', () => {
    const c = convergents(log2Of3ContinuedFraction(30));
    const pairs = c.map((x) => `${x.p}/${x.q}`);
    for (const f of ['8/5', '19/12', '65/41', '485/306', '24727/15601', '301994/190537', '17087915/10781274', '85137581/53715833', '217976794617/137528045312']) {
      expect(pairs).toContain(f);
    }
    // Simons and de Weger (2005) quote q₁₈ = 225 644 606 and q₁₉ = 397 573 379.
    expect(c.map((x) => x.q)).toEqual(expect.arrayContaining([B(225644606), B(397573379)]));
    // Convergents alternate around log₂ 3 and |p − q log₂ 3| shrinks.
    for (let k = 1; k < 14; k++) {
      expect(Math.sign(Number(c[k].p) - Number(c[k].q) * Math.log2(3))).not.toBe(Math.sign(Number(c[k - 1].p) - Number(c[k - 1].q) * Math.log2(3)));
    }
  });

  it('reads continued fractions only where both ends of an interval agree', () => {
    expect(continuedFractionOfInterval({ p: B(355), q: B(113) }, { p: B(355), q: B(113) }).map(Number)).toEqual([3, 7, 16]);
    expect(continuedFractionOfInterval({ p: B(3), q: B(1) }, { p: B(4), q: B(1) }).map(Number)).toEqual([]);
  });
});

describe('the simplest fraction in an interval', () => {
  it('finds the smallest denominator', () => {
    const f = (a: number, b: number, c: number, d: number) => {
      const r = simplestBetween({ p: B(a), q: B(b) }, { p: B(c), q: B(d) });
      return `${r.p}/${r.q}`;
    };
    expect(f(1, 3, 1, 2)).toBe('2/5');
    expect(f(3, 1, 4, 1)).toBe('7/2');
    expect(f(0, 1, 1, 1)).toBe('1/2');
    expect(f(31415, 10000, 31416, 10000)).toBe('333/106');
    expect(f(1, 1, 3, 1)).toBe('2/1');
    // Brute force against every denominator up to 400.
    for (const [a, b, c, d] of [
      [5, 17, 6, 19],
      [7, 3, 12, 5],
      [100, 41, 61, 25],
    ]) {
      const r = simplestBetween({ p: B(a), q: B(b) }, { p: B(c), q: B(d) });
      let best = '';
      for (let q = 1; q <= 400 && !best; q++) for (let p = 0; p <= 4 * q && !best; p++) if (p * b > a * q && p * d < c * q) best = `${p}/${q}`;
      expect(`${r.p}/${r.q}`).toBe(best);
    }
  });

  it('handles an unbounded interval', () => {
    const r = simplestBetween({ p: B(7), q: B(2) }, null);
    expect(`${r.p}/${r.q}`).toBe('4/1');
  });
});

describe('cycle lengths from verification bounds', () => {
  it('reproduces Eliahou (1993): with x_min > 2⁴⁰ a cycle has at least 17,087,915 T-steps', () => {
    const b = cycleBoundFromVerification(pow2(40));
    expect(b.tSteps).toBe(B(17087915));
    expect(b.oddSteps).toBe(B(10781274));
  });

  it('reproduces Hercher (2023): 695 × 2⁶⁰ gives K > 7.2 × 10¹⁰, and 3781 × 2⁶⁰ gives K > 1.375 × 10¹¹', () => {
    expect(cycleBoundFromVerification(B(695) * pow2(60)).oddSteps).toBe(B(72057431991));
    const b = cycleBoundFromVerification(B(3781) * pow2(60));
    expect(b.oddSteps).toBe(B(137528045312));
    // Barina (2025): "the length of a non-trivial cycle rises to 355 504 839 929".
    expect(b.collatzSteps).toBe(B(355504839929));
  });

  it('grows with the bound and stays finite for tiny and huge bounds', () => {
    let last = B(0);
    for (const k of [1, 5, 10, 20, 30, 50, 71, 100, 200]) {
      const b = cycleBoundFromVerification(pow2(k));
      expect(b.oddSteps >= last).toBe(true);
      expect(b.tSteps > b.oddSteps).toBe(true);
      expect(Number.isFinite(b.window) && b.window > 0).toBe(true);
      last = b.oddSteps;
    }
    expect(() => cycleBoundFromVerification(B(0))).toThrow();
  });

  it('measures 2^a against 3^b', () => {
    expect(powerGap(8, 5)).toBeGreaterThan(0);
    expect(powerGap(3, 2)).toBeLessThan(0);
    expect(powerGap(19, 12)).toBeCloseTo(19 * Math.LN2 - 12 * Math.log(3), 12);
  });
});

describe('the cycle equation n(2ᴺ − 3ᴷ) = S', () => {
  it('gives 1 for the pattern odd, even', () => {
    const c = cycleFromPattern([1, 0]);
    expect([c.num, c.den, c.S, c.gap]).toEqual([B(1), B(1), B(1), B(1)]);
    expect(c.orbit).toEqual([B(1), B(2)]);
  });

  it('gives the negative cycles through −1, −5 and −17', () => {
    expect(cycleFromPattern([1]).num).toBe(B(-1));
    const five = cycleFromPattern(patternOf(B(-5), B(1), 3));
    expect([five.num, five.den]).toEqual([B(-5), B(1)]);
    expect(five.orbit).toEqual([B(-5), B(-7), B(-10)]);
    // The −17 cycle has 11 T-steps (18 steps of 3n + 1) and 7 odd steps.
    const pat = patternOf(B(-17), B(1), 11);
    const c = cycleFromPattern(pat);
    expect([c.num, c.den, c.odd]).toEqual([B(-17), B(1), 7]);
  });

  it('gives fractions with odd denominators for other patterns, and their orbits really repeat', () => {
    for (const bits of [[1, 1, 0], [1, 0, 0], [1, 1, 0, 1, 0, 0, 0], [0, 1], [1, 1, 1, 0, 0]]) {
      const c = cycleFromPattern(bits);
      expect(c.den % B(2)).toBe(B(1));
      expect(patternOf(c.num, c.den, bits.length * 2)).toEqual([...bits, ...bits]);
      let x = c.num;
      for (let j = 0; j < bits.length; j++) x = stepOverDenominator(x, c.den);
      expect(x).toBe(c.num);
    }
    // 1/5: odd, odd, even, even: (3·1/5 + 1)/2 = 4/5 …
    const c = cycleFromPattern([1, 0, 0, 0]);
    expect(`${c.num}/${c.den}`).toBe('1/13');
  });

  it('detects repeated patterns and reads patterns off integer cycles', () => {
    expect(isRepetition([1, 0, 1, 0])).toBe(true);
    expect(isRepetition([1, 0, 0])).toBe(false);
    expect(patternOfCycle([B(1), B(2)])).toEqual([1, 0]);
  });
});

describe('parseRational', () => {
  it('reads integers and odd-denominator fractions in lowest terms, and rejects the rest', () => {
    expect(parseRational('-17')).toEqual({ ok: true, p: BigInt(-17), q: BigInt(1) });
    expect(parseRational('−10/15')).toEqual({ ok: true, p: BigInt(-2), q: BigInt(3) });
    expect(parseRational('3/4').ok).toBe(false);
    expect(parseRational('1/0').ok).toBe(false);
    expect(parseRational('1/2/3').ok).toBe(false);
    expect(parseRational('x').ok).toBe(false);
  });
});
