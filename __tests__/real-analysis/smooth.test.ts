import { describe, expect, it } from 'vitest';
import { nthDiff, evaluate, parse } from '@/lib/calculus/expr';
import { bothWays, readLimit, showEnd, staircase } from '@/lib/real-analysis/limits';
import { flat, flatLog, glueJet, jet, logSize, overtakes, polyAt, radiusGuess, smoothSwitch, switchJet } from '@/lib/real-analysis/taylor';

const fact = (k: number) => Array.from({ length: k }, (_, i) => i + 1).reduce((a, b) => a * b, 1);

describe('Taylor coefficients', () => {
  it.each(['x^3 - 2x + 1', 'sin(x)', 'exp(-x^2)', '1/(1+x^2)', 'ln(2+x)', 'sqrt(1+x)', 'cbrt(x-3)', 'tan(x)', 'atan(x)', 'asin(x/2)', 'acos(x/2)', 'tanh(x)', 'x^x', '(1+x)^(-2.5)', 'sinh(x) cosh(x)', 'sec(x)', 'abs(x-5)', '2^x', 'log10(3+x)'])('of %s agree with repeated differentiation', (s) => {
    const e = parse(s);
    const c = jet(e, 0.3, 6);
    for (let k = 0; k <= 6; k++) {
      const want = evaluate(nthDiff(e, k), { x: 0.3 }) / fact(k);
      expect(Math.abs(c[k] - want), `${s} ${k}`).toBeLessThan(1e-9 * Math.max(1, Math.abs(want)));
    }
  });
  it('know when there is no series, and cancel a removable 0/0', () => {
    expect(Number.isFinite(jet(parse('abs(x)'), 0, 3)[1])).toBe(false);
    expect(Number.isFinite(jet(parse('1/x'), 0, 3)[0])).toBe(false);
    expect(jet(parse('sin(x)/x'), 0, 6)[2]).toBeCloseTo(-1 / 6, 14);
    expect(Number.isFinite(jet(parse('ln(x)'), -1, 2)[0])).toBe(false);
  });
  it('suggest the distance to the nearest singular point', () => {
    for (const [s, c, r] of [['1/(1+x^2)', 0, 1], ['1/(1+x^2)', 2, Math.sqrt(5)], ['ln(1+x)', 1, 2], ['tan(x)', 0, Math.PI / 2]] as const) expect(radiusGuess(jet(parse(s), c, 200)) / r).toBeCloseTo(1, 1);
    expect(radiusGuess(jet(parse('exp(x)'), 0, 100))).toBeGreaterThan(15);
    expect(polyAt([1, 2, 3], 2, 2)).toBe(17);
  });
});

describe('smooth but not analytic', () => {
  it('e^(−1/x²) is flatter at 0 than every power', () => {
    for (const n of [1, 5, 6, 20, 100, 1000]) {
      const x = overtakes(n);
      for (let k = 1; k <= 50; k++) expect(flat((x * k) / 50)).toBeLessThanOrEqual(((x * k) / 50) ** n * (1 + 1e-9));
      if (x < 1) expect(-1 / (x * 1.01) ** 2).toBeGreaterThan(n * Math.log(x * 1.01));
    }
    expect(overtakes(5)).toBe(1);
    expect(overtakes(100)).toBeLessThan(0.2);
    expect(flatLog(1)).toBeCloseTo(Math.log10(flat(0.1)), 9);
    // sizes far below the smallest double
    const size = (f: string, x: number) => logSize(parse(f), x) / Math.LN10;
    expect(size('e^(-1/x^2)', 1e-3)).toBeCloseTo(flatLog(3), 6);
    expect(size('exp(-1/x^2)/x^3', 0.01)).toBeCloseTo(flatLog(2) + 6, 8);
    expect(size('x^60/1000', 1e-9)).toBeCloseTo(-543, 8);
    expect(size('-3x^2 sin(x)', 0.5)).toBeCloseTo(Math.log10(0.75 * Math.sin(0.5)), 12);
    expect(size('0x', 0.5)).toBe(-Infinity);
    expect(size('sqrt(x)', -1)).toBeNaN();
  });
  it('the switch runs smoothly from 0 to 1', () => {
    expect(smoothSwitch(0.5)).toBe(0.5);
    for (let k = 1; k < 100; k++) {
      expect(smoothSwitch(k / 100)).toBeGreaterThanOrEqual(smoothSwitch((k - 1) / 100));
      expect(smoothSwitch(k / 100) + smoothSwitch(1 - k / 100)).toBeCloseTo(1, 14);
    }
    const j = switchJet(0.4, 5);
    const h = 0.01;
    expect(polyAt(j, 5, h)).toBeCloseTo(smoothSwitch(0.4 + h), 8);
    for (const t of [0.012, 0.988]) switchJet(t, 5).slice(1).forEach((c) => expect(Math.abs(c)).toBeLessThan(1e-15));
  });
  it('glues two functions with no trace at the joins', () => {
    const [f, g] = [parse('sin(3x)'), parse('x^2 - 1')];
    for (const [x, e] of [[0.00001, f], [0.99999, g]] as const) {
      const [a, b] = [glueJet(f, g, 0, 1, x, 5), jet(e, x, 5)];
      a.forEach((c, k) => expect(c).toBeCloseTo(b[k], 9));
    }
    expect(polyAt(glueJet(f, g, 0, 1, 0.5, 8), 8, 0.02)).toBeCloseTo(glueJet(f, g, 0, 1, 0.52, 0)[0], 7);
  });
});

describe('two limits', () => {
  it('come out differently in the two orders, or not', () => {
    const go = (f: (m: number, n: number) => number) => {
      const r = bothWays(f);
      return [showEnd(r.mFirst), showEnd(r.nFirst)];
    };
    expect(go((m, n) => m / (m + n))).toEqual(['1', '0']);
    expect(go((m, n) => 1 / (m + n))).toEqual(['0', '0']);
    expect(go((m, n) => (m - n) / (m + n))).toEqual(['1', '−1']);
    expect(go((m, n) => (1 + 1 / m) ** n)).toEqual(['1', '∞']);
    expect(go((m, n) => ((m % 2 ? -1 : 1) / n) * 1)).toEqual(['none seen', '0']);
    expect(go((m, n) => (m * n) / (m * m + n * n))).toEqual(['0', '0']);
    expect(go((m, n) => Math.atan(n / m))).toEqual(['0', '1.571']);
    expect(readLimit((n) => Math.sin(n)).kind).toBe('none');
    expect(readLimit((n) => n).kind).toBe('infinite');
  });
  it('keeps a staircase as long as ever', () => {
    for (const n of [1, 10, 1000]) {
      const x = Array.from({ length: n + 1 }, (_, k) => k / n);
      expect(staircase(x, x).length).toBeCloseTo(2, 10);
    }
  });
});
