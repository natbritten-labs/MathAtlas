import { describe, expect, it } from 'vitest';
import { domainIntervals, rangeOf, readFormula, sampleCurve, type Fn } from '@/lib/functions/formula';
import { fixed, lineText, plus, polyText, show, superscript, times } from '@/lib/functions/format';

const read = (src: string): Fn => {
  const r = readFormula(src);
  if (!r.f) throw new Error(r.error);
  return r.f;
};

describe('typed formulas', () => {
  it('gives NaN wherever there is no finite real value', () => {
    for (const [src, x] of [['1/x', 0], ['sqrt(x)', -1], ['ln(x)', 0], ['ln(x)', -2], ['e^(x^3)', 100], ['x^(1/2)', -4], ['0^x', -1], ['asin(x)', 2]] as const) {
      expect(read(src)(x), src).toBeNaN();
    }
  });

  it('reads log as base ten and ln as natural', () => {
    expect(read('log(x)')(1000)).toBeCloseTo(3, 12);
    expect(read('log10(x)')(1000)).toBeCloseTo(3, 12);
    expect(read('ln(x)')(Math.E)).toBeCloseTo(1, 12);
  });

  it('reports bad input instead of throwing', () => {
    for (const src of ['', ' ', '(', ')', 'x +', 'x + y', '2 ** ', '||', 'sin', 'x^^2', '√x', 'x'.repeat(5000), '('.repeat(80)]) {
      const r = readFormula(src);
      expect(r.error, src.slice(0, 10)).toBeTruthy();
      expect(r.f).toBeNull();
    }
  });
});

describe('curve sampling', () => {
  it('breaks at a pole and runs both arms off the window', () => {
    for (const x0 of [-5, -5.013]) {
      const c = sampleCurve(read('1/x'), x0, 5, 10);
      expect(c.segments).toHaveLength(2);
      expect(c.breaks).toHaveLength(1);
      expect(c.breaks[0].kind).toBe('pole');
      expect(c.breaks[0].from).toBeCloseTo(0, 6);
      expect(c.segments[0].at(-1)![1]).toBeLessThan(-1e6);
      expect(c.segments[1][0][1]).toBeGreaterThan(1e6);
    }
  });

  it('finds every pole of tan x', () => {
    const c = sampleCurve(Math.tan, -10, 10, 10);
    const poles = c.breaks.filter((b) => b.kind === 'pole').map((b) => b.from);
    expect(poles).toHaveLength(6);
    poles.forEach((p, i) => expect(p).toBeCloseTo((i - 3) * Math.PI + Math.PI / 2, 6));
  });

  it('keeps steep continuous curves in one piece', () => {
    for (const src of ['x^9', '1000x^3', 'e^(5x)', 'atan(500x)', 'sin(20x)', '10^x', '|x|', 'cbrt(x)']) {
      const c = sampleCurve(read(src), -5, 5, 10);
      expect(c.segments, src).toHaveLength(1);
      expect(c.breaks, src).toHaveLength(0);
    }
  });

  it('breaks at a jump', () => {
    const c = sampleCurve(read('sign(x)'), -5.01, 5, 4);
    expect(c.breaks.map((b) => b.kind)).toContain('jump');
    const step = sampleCurve((x) => Math.floor(x), 0.5, 4.5, 2);
    expect(step.breaks.map((b) => b.kind)).toEqual(['jump', 'jump', 'jump', 'jump']);
    expect(domainIntervals(step)).toHaveLength(1);
  });

  it('follows the domain to its edge', () => {
    const c = sampleCurve(read('sqrt(4 - x^2)'), -5, 5, 4);
    expect(c.segments).toHaveLength(1);
    const [[a, b]] = domainIntervals(c);
    expect(a).toBeCloseTo(-2, 9);
    expect(b).toBeCloseTo(2, 9);
    expect(rangeOf(c, read('sqrt(4 - x^2)'))!.intervals[0][0]).toBeCloseTo(0, 4);
    expect(rangeOf(c, read('sqrt(4 - x^2)'))!.intervals[0][1]).toBeCloseTo(2, 4);
  });

  it('finds a hole that lands on a sample', () => {
    const c = sampleCurve(read('(x^2 - 1)/(x - 1)'), -5, 5, 10);
    expect(c.breaks.map((b) => b.kind)).toEqual(['hole']);
    expect(c.breaks[0].from).toBeCloseTo(1, 9);
  });

  it('survives functions with no values, huge values and empty windows', () => {
    expect(sampleCurve(() => NaN, -1, 1).segments).toEqual([]);
    expect(rangeOf(sampleCurve(() => NaN, -1, 1), () => NaN)).toBeNull();
    expect(sampleCurve((x) => x, 1, 1).segments).toEqual([]);
    expect(sampleCurve(read('x^99'), -100, 100, 10).segments).toHaveLength(1);
    expect(sampleCurve(() => 3, -1, 1).segments).toHaveLength(1);
  });

  it('reports the two-part range of 1/x + x', () => {
    const r = rangeOf(sampleCurve(read('x + 1/x'), -5, 5, 10, 2000), read('x + 1/x'))!;
    expect(r.intervals).toHaveLength(2);
    expect(r.intervals[0][1]).toBeCloseTo(-2, 4);
    expect(r.intervals[1][0]).toBeCloseTo(2, 4);
    expect(r.unboundedAbove && r.unboundedBelow).toBe(true);
  });
});

describe('number text', () => {
  it('never prints NaN, Infinity or a negative zero', () => {
    for (const v of [NaN, Infinity, -Infinity]) {
      expect(show(v)).toBe('no value');
      expect(fixed(v)).toBe('no value');
    }
    expect(show(-0)).toBe('0');
    expect(fixed(-0.001)).toBe('0.00');
    expect(show(-1.5)).toBe('−1.5');
    expect(show(1 / 3)).toBe('0.3333');
    expect(show(1.25e12)).toBe('1.25 × 10¹²');
    expect(show(1e-9)).toBe('10⁻⁹');
    expect(show(44332, 6)).toBe('44,332');
  });

  it('tidies formulas', () => {
    expect(lineText(2, -3)).toBe('2x − 3');
    expect(lineText(-1, 0)).toBe('−x');
    expect(lineText(0, 5)).toBe('5');
    expect(polyText([-1, 0, 1])).toBe('x² − 1');
    expect(polyText([0, -1, 0, -2])).toBe('−2x³ − x');
    expect(polyText([0, 0])).toBe('0');
    expect(plus(0) + times(1, 'x') + superscript(-12)).toBe('x⁻¹²');
  });
});
