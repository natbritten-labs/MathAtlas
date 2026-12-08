import { describe, expect, it } from 'vitest';
import {
  add,
  degree,
  derivative,
  distinctRoots,
  divmod,
  equal,
  format,
  fromInts,
  isNthPowerOverC,
  masonStothers,
  MAX_DEGREE,
  mul,
  numericRoots,
  parsePoly,
  polyGcd,
  pow,
  rootMultiplicities,
  squarefreeDecomposition,
  wronskianProof,
} from '@/lib/abc/poly';

const P = (s: string) => {
  const r = parsePoly(s);
  if (!r.ok) throw new Error(r.error);
  return r.poly;
};

describe('polynomial arithmetic', () => {
  it('parses and formats', () => {
    expect(format(P('(t^2+2)^3 - (t^3+3t)^2'))).toBe('3t² + 8');
    expect(format(P('2(t+1)(t−1)'))).toBe('2t² − 2');
    expect(format(P('t/2 + 1/3'))).toBe('(1/2)t + 1/3');
    expect(format(P('-t^2'))).toBe('−t²');
    expect(format(P('x²·x³'))).toBe('t⁵');
    expect(parsePoly('t^').ok).toBe(false);
    expect(parsePoly('(t+1').ok).toBe(false);
    expect(parsePoly('t^999999').ok).toBe(false);
    expect(parsePoly('').ok).toBe(false);
    expect(parsePoly('t ? 2').ok).toBe(false);
  });

  it('divides, differentiates and takes gcds exactly', () => {
    const f = P('(t-1)^3 (t+2)');
    const { quotient, remainder } = divmod(f, P('t-1'));
    expect(remainder).toEqual([]);
    expect(equal(quotient, P('(t-1)^2 (t+2)'))).toBe(true);
    expect(equal(derivative(P('t^3')), P('3t^2'))).toBe(true);
    expect(equal(polyGcd(P('(t-1)^2(t+3)'), P('(t-1)(t+5)')), P('t-1'))).toBe(true);
    expect(degree(polyGcd(P('t^2+1'), P('t+1')))).toBe(0);
  });

  it('counts distinct roots and multiplicities', () => {
    const f = P('(t-1)^3 (t+2)^2 (t^2+1)');
    expect(distinctRoots(f)).toBe(4);
    expect(rootMultiplicities(f)).toEqual([
      { multiplicity: 1, count: 2 },
      { multiplicity: 2, count: 1 },
      { multiplicity: 3, count: 1 },
    ]);
    expect(squarefreeDecomposition(P('t^4')).length).toBe(4);
    expect(isNthPowerOverC(P('(t^2+1)^3 (t-5)^6'), 3)).toBe(true);
    expect(isNthPowerOverC(P('(t^2+1)^3 (t-5)^4'), 3)).toBe(false);
  });

  it('refuses degrees that would hang the page', () => {
    expect(() => pow(fromInts([0, 1]), MAX_DEGREE + 1)).toThrow();
    expect(() => mul(pow(fromInts([0, 1]), 200), pow(fromInts([0, 1]), 100))).toThrow();
    // Two degree-100 inputs make abc too big: the demo catches this and shows a message.
    expect(() => masonStothers(P('(t+1)^100'), P('t^100'))).toThrow(RangeError);
    expect(masonStothers(P('(t+1)^60'), P('t^60')).holds).toBe(true);
  });
});

describe('Mason–Stothers', () => {
  it('is sharp for (t³ + 3t)² + (3t² + 8) = (t² + 2)³', () => {
    const m = masonStothers(P('(t^3+3t)^2'), P('3t^2+8'));
    expect(equal(m.c, P('(t^2+2)^3'))).toBe(true);
    expect(m.maxDeg).toBe(6);
    expect(m.n0abc).toBe(7);
    expect(m.coprime && m.holds && m.sharp).toBe(true);
  });

  it('holds on many random coprime triples', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed);
    for (let k = 0; k < 60; k++) {
      const a = fromInts(Array.from({ length: 1 + (rnd() % 5) }, () => (rnd() % 7) - 3));
      const b = mul(pow(fromInts([rnd() % 3, 1]), 1 + (rnd() % 3)), fromInts([1 + (rnd() % 4), 0, 1]));
      if (!a.length) continue;
      const m = masonStothers(a, b);
      if (m.coprime && !m.allConstant) expect(m.holds).toBe(true);
    }
  });

  it('reports non-coprime triples', () => {
    const m = masonStothers(P('t^3'), P('t^5'));
    expect(m.coprime).toBe(false);
    expect(m.holds).toBe(false); // the inequality fails without coprimality
  });

  it('runs the Wronskian proof step by step', () => {
    const w = wronskianProof(P('(t^3+3t)^2'), P('3t^2+8'));
    expect(equal(w.W, w.Wfromc)).toBe(true);
    expect(w.remainderIsZero).toBe(true);
    expect(w.degD).toBe(w.repeated);
    expect(w.degW).toBeLessThanOrEqual(w.degBound);
    expect(w.repeated).toBe(degree(mul(mul(P('(t^3+3t)^2'), P('3t^2+8')), P('(t^2+2)^3'))) - 7);
  });
});

describe('Fermat for polynomials', () => {
  it('works for n = 2 and fails for n ≥ 3', () => {
    const c2 = add(pow(P('t^2-1'), 2), pow(P('2t'), 2));
    expect(isNthPowerOverC(c2, 2)).toBe(true);
    for (let n = 3; n <= 8; n++) expect(isNthPowerOverC(add(pow(P('t^2-1'), n), pow(P('2t'), n)), n)).toBe(false);
  });
});

describe('numerical roots for drawing', () => {
  it('finds the roots of t² + 1 and of a cubic', () => {
    const r = numericRoots(P('t^2+1')).sort((u, v) => u.im - v.im);
    expect(r[0].im).toBeCloseTo(-1, 9);
    expect(r[1].im).toBeCloseTo(1, 9);
    const s = numericRoots(P('(t-1)(t-2)(t+3)')).map((z) => z.re).sort((x, y) => x - y);
    expect(s[0]).toBeCloseTo(-3, 8);
    expect(s[2]).toBeCloseTo(2, 8);
    expect(numericRoots(P('5'))).toEqual([]);
  });
});
