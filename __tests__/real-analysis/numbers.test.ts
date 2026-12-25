import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/calculus/expr';
import { compare, enclose, encloseWell, sureContinued, sureDigits, tryNumber } from '@/lib/real-analysis/digits';
import { bitLength, cmpQ, continuedQ, convergents, decimalQ, exact, fractionsBetween, q, repeating, simplestBetween, textQ, toNumber } from '@/lib/real-analysis/rational';

const digits = (s: string, places: number, bits = Math.ceil(places * 3.33) + 20) => sureDigits(enclose(parse(s, []), bits), places)!.text;

describe('fractions', () => {
  it('keeps the exact value of a double and of a decimal', () => {
    for (const v of [0.1, 1e-300, 3e200, -7.25, 5e-324]) expect(toNumber(exact(v))).toBe(v);
    expect(textQ(exact('0.1'))).toBe('1/10');
    expect(textQ(exact(0.1))).not.toBe('1/10');
    expect(bitLength(BigInt(255))).toBe(8);
    expect(bitLength(BigInt(256))).toBe(9);
    expect(bitLength(BigInt(1))).toBe(1);
  });
  it('finds repeating decimals', () => {
    expect(repeating(q(1, 7))).toEqual({ whole: '0', start: '', cycle: '142857' });
    expect(repeating(q(5, 12))).toEqual({ whole: '0', start: '41', cycle: '6' });
    expect(repeating(q(-3, 8))).toEqual({ whole: '−0', start: '375', cycle: '' });
    expect(decimalQ(q(-22, 7), 5)).toBe('−3.14285');
  });
  it('finds the simplest fraction between two others, as a search through all denominators does', () => {
    let s = 3;
    const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let t = 0; t < 300; t++) {
      const lo = -2 + 4 * r();
      const hi = lo + 10 ** (-3 * r()) * r() + 1e-4;
      const f = simplestBetween(exact(lo), exact(hi));
      expect(toNumber(f)).toBeGreaterThan(lo);
      expect(toNumber(f)).toBeLessThan(hi);
      let d = 1;
      while (!(Math.floor(lo * d) + 1 < hi * d)) d++;
      expect(Number(f.d)).toBe(d);
    }
    expect(textQ(simplestBetween(q(1, 3), q(1, 2)))).toBe('2/5');
    expect(textQ(simplestBetween(q(0), q(1)))).toBe('1/2');
    expect(textQ(simplestBetween(q(-7, 2), q(-1, 2)))).toBe('−1');
  });
  it('lists all fractions in a window up to a denominator', () => {
    const { list, complete } = fractionsBetween(q(1, 5), q(4, 5), BigInt(30));
    const all = new Set<string>();
    for (let d = 1; d <= 30; d++) for (let n = Math.ceil(d / 5 - 1e-12); n <= (4 * d) / 5 + 1e-12; n++) all.add(textQ(q(n, d)));
    expect(complete).toBe(true);
    expect(new Set(list.map(textQ))).toEqual(all);
    expect(list.length).toBe(all.size);
    for (let k = 1; k < list.length; k++) expect(cmpQ(list[k - 1], list[k])).toBe(-1);
    // a very narrow window, far down the tree
    const c = exact('0.70710678118654752440084436210484903928');
    const w = q(1, BigInt(10) ** BigInt(30));
    const deep = fractionsBetween({ n: c.n * w.d - c.d, d: c.d * w.d }, { n: c.n * w.d + c.d, d: c.d * w.d }, BigInt(10) ** BigInt(16));
    expect(deep.complete).toBe(true);
    expect(deep.list.length).toBeGreaterThan(20);
  });
  it('writes continued fractions and their convergents', () => {
    expect(continuedQ(q(355, 113)).map(Number)).toEqual([3, 7, 16]);
    expect(continuedQ(q(-7, 3)).map(Number)).toEqual([-3, 1, 2]);
    expect(convergents([3, 7, 15, 1].map(BigInt)).map(textQ)).toEqual(['3', '22/7', '333/106', '355/113']);
  });
});

describe('digits of real numbers', () => {
  it('gives known digits', () => {
    expect(digits('pi', 50)).toBe('3.14159265358979323846264338327950288419716939937510');
    expect(digits('e', 50)).toBe('2.71828182845904523536028747135266249775724709369995');
    expect(digits('sqrt(2)', 50)).toBe('1.41421356237309504880168872420969807856967187537694');
    expect(digits('ln(2)', 40)).toBe('0.6931471805599453094172321214581765680755');
    expect(digits('exp(pi) - pi', 20)).toBe('19.99909997918947576726');
    expect(digits('-pi', 5)).toBe('−3.14159');
  });
  it('agrees with double arithmetic on many formulas', () => {
    for (const [s, v] of [['sin(1)', Math.sin(1)], ['cos(100)', Math.cos(100)], ['tan(1)', Math.tan(1)], ['atan(3)', Math.atan(3)], ['atan(0.2)', Math.atan(0.2)], ['asin(0.3)', Math.asin(0.3)], ['acos(-0.3)', Math.acos(-0.3)], ['ln(0.001)', Math.log(0.001)], ['cbrt(5)', Math.cbrt(5)], ['cbrt(-5)', Math.cbrt(-5)], ['2^0.5', Math.SQRT2], ['3^(-4)', 1 / 81], ['sinh(1)', Math.sinh(1)], ['tanh(0.4)', Math.tanh(0.4)], ['exp(-20)', Math.exp(-20)], ['log10(7)', Math.log10(7)], ['exp(50)', Math.exp(50)], ['pi^e', Math.PI ** Math.E]] as const) {
      const r = enclose(parse(s, []), 120);
      expect(r.hi - r.lo < BigInt(1) << BigInt(40), s).toBe(true);
      const mid = toNumber({ n: r.lo + r.hi, d: BigInt(1) << BigInt(121) });
      expect(Math.abs(mid / v - 1), s).toBeLessThan(1e-14);
    }
  });
  it('encloses the same number at every precision', () => {
    for (const s of ['sqrt(2) + sqrt(3)', 'exp(sin(3))/7', 'atan(1/7) ln(5)', '(1+1/1000)^1000']) {
      const fine = enclose(parse(s, []), 1200);
      for (const bits of [20, 53, 200, 700]) {
        const c = enclose(parse(s, []), bits);
        const k = BigInt(1200 - bits);
        expect(c.lo << k <= fine.lo && c.hi << k >= fine.hi, `${s} ${bits}`).toBe(true);
      }
    }
  });
  it('only gives terms of a continued fraction that are certain', () => {
    // large numbers on the way cost no digits: e^(π√163) = 262537412640768743.99999999999925…
    const near = encloseWell(parse('e^(pi sqrt(163))', []), 60);
    expect(near.hi - near.lo <= BigInt(2)).toBe(true);
    expect(sureDigits(near, 15)!.text).toBe('262537412640768743.999999999999250');
    expect(sureContinued(enclose(parse('pi', []), 200), 12).map(Number)).toEqual([3, 7, 15, 1, 292, 1, 1, 1, 2, 1, 3, 1]);
    expect(sureContinued(enclose(parse('sqrt(2)', []), 60), 90).every((t, i) => Number(t) === (i ? 2 : 1))).toBe(true);
    expect(sureContinued(enclose(parse('e', []), 300), 11).map(Number)).toEqual([2, 1, 2, 1, 1, 4, 1, 1, 6, 1, 1]);
  });
  it('compares numbers, and admits it when it cannot', () => {
    expect(compare(parse('355/113', []), parse('pi', []))).toMatchObject({ order: 1 });
    expect(compare(parse('sqrt(2)+sqrt(3)', []), parse('sqrt(5+2 sqrt(6))', []), 1024)).toEqual({ order: 0, exact: false, bits: 1024 });
    expect(compare(parse('1/2', []), parse('0.5', []))).toEqual({ order: 0, exact: true });
    // equal to 12 decimal places but not to 13
    expect(compare(tryNumber('e^(pi sqrt(163))').expr!, tryNumber('262537412640768744').expr!)).toMatchObject({ order: -1 });
  });
  it('refuses what is not a real number, in words', () => {
    for (const s of ['', 'sqrt(-1)', '1/0', 'ln(0)', 'x', '1/(sqrt(2)^2-2)', 'e^(e^(e^9))', '9^9^9', '(', 'gamma(3)']) {
      const r = tryNumber(s);
      expect(r.expr, s).toBeNull();
      expect(r.error!.length).toBeGreaterThan(3);
    }
    const long = '3.14159265358979323846264338327950288419716939937510';
    expect(sureDigits(enclose(tryNumber(long).expr!, 400), 50)!.text.slice(0, 48)).toBe(long.slice(0, 48));
    expect(tryNumber('0.1').expr).not.toBeNull();
  });
});
