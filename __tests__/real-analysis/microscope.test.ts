import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/calculus/expr';
import { base13, conway, readFraction, scatter, solveConway } from '@/lib/real-analysis/conway';
import { BITS, TAKAGI, WEIERSTRASS, formulaStrip, popcorn, roughStrip, roughValue, roughness, shift, spot, spotNumber, spotOf, straightness, type RoughSum } from '@/lib/real-analysis/microscope';
import { absBig, exact, powBig, q, subQ, textQ, toNumber } from '@/lib/real-analysis/rational';

const HALF = exact(0.5);

describe('rough sums under the microscope', () => {
  it('agrees with adding the series in the ordinary way where that still works', () => {
    for (const m of [WEIERSTRASS, TAKAGI, { a: 0.6, b: 4, wave: 'cosine' } as RoughSum, { a: 0.45, b: 3, wave: 'tent' } as RoughSum]) {
      for (const [c, h] of [[0.3, 0.7], [0.5, 0.1], [0.123, 1e-3], [-1.7, 0.02]]) {
        const s = roughStrip(m, spotOf(c), h, 41);
        for (let i = 0; i < 41; i++) expect(s.y[i], `${m.wave} ${c} ${h}`).toBeCloseTo(roughValue(m, c + h * s.t[i]) - roughValue(m, c), 4);
      }
    }
  });
  it('obeys f(x) = wave(x) + a·f(bx) sixty places down, where doubles see nothing', () => {
    const half = 1e-60;
    const third = q(1, 3);
    for (const m of [WEIERSTRASS, TAKAGI]) {
      const one = roughStrip(m, spot(third), half, 61);
      // Magnify about c: f(c + d) − f(c) = [wave(c + d) − wave(c)] + a[f(bc + bd) − f(bc)]
      const next = roughStrip(m, spot(q(m.b, 3)), half * m.b, 61);
      for (let i = 0; i < 61; i++) {
        const d = one.t[i] * half;
        const first = m.wave === 'tent' ? d : -Math.PI * d * Math.sin(Math.PI / 3);
        expect(Math.abs(one.y[i] - (first + m.a * next.y[i]))).toBeLessThan(1e-4 * half ** roughness(m));
      }
    }
  });
  it('sees Takagi’s kinks exactly at a fraction with a power of 2 underneath', () => {
    // T(h) for tiny h = 2^−k is k·2^−k
    for (const k of [30, 200, 400]) {
      const h = 2 ** -k;
      const s = roughStrip(TAKAGI, spotOf(0), h, 3);
      expect(s.y[2] / (k * h)).toBeCloseTo(1, 4);
      expect(s.y[0] / (k * h)).toBeCloseTo(1, 4);
    }
  });
  it('stays as bent at every depth, while a smooth curve straightens', () => {
    const c = spotOf(0.3);
    for (const p of [0, 20, 80, 140]) expect(straightness(roughStrip(WEIERSTRASS, c, 10 ** -p, 301)).bend).toBeGreaterThan(0.1);
    const sin = parse('sin(x)');
    const s = straightness(formulaStrip(sin, c, 1e-40, 41));
    expect(s.bend).toBeLessThan(1e-12);
    expect(s.slope / 1e-40).toBeCloseTo(Math.cos(0.3), 10);
  });
  it('handles a typed formula with holes', () => {
    const s = formulaStrip(parse('1/x'), spotOf(0), 0.5, 11);
    expect(Number.isNaN(s.y[5])).toBe(true);
    expect(s.y[10]).toBeCloseTo(2, 10);
    expect(formulaStrip(parse('sqrt(x)'), spotOf(0), 1e-20, 5).y[4]).toBeCloseTo(1e-10, 18);
  });
  it('moves by distances far below double precision', () => {
    const c = shift(spotOf(1), 1e-100);
    expect(spotNumber(c - spotOf(1))).toBe(1e-100);
    expect(BITS).toBeGreaterThan(3.33 * 200);
  });
});

describe('Thomae’s function', () => {
  it('has the known peaks in an ordinary window', () => {
    const p = popcorn(spotOf(0.5), 0.3, 20);
    expect(textQ(p.tallest!)).toBe('1/2');
    expect(p.peaks.find((k) => textQ(k.x) === '1/3')!.h).toBeCloseTo(2 / 3, 12);
    expect(p.peaks.find((k) => textQ(k.x) === '1/3')!.t).toBeCloseTo((1 / 3 - 0.5) / 0.3, 12);
  });
  it('still has peaks fifty places down, all of them tiny', () => {
    const c = spot(readFraction('0.41421356237309504880168872420969807856967187537694807317667973799')!);
    const p = popcorn(c, 1e-50, 12);
    expect(p.complete).toBe(true);
    expect(p.peaks.length).toBeGreaterThan(5);
    expect(p.tallest!.d > powBig(10, 23)).toBe(true);
    expect(p.peaks.every((k) => Math.abs(k.t) <= 1 && k.h <= 1)).toBe(true);
  });
});

describe('Conway’s function', () => {
  it('reads the number spelled by the last sign and point', () => {
    // digits ⊕ 3 ⊙ 1 4: +3.14
    const x = q([10, 3, 12, 1, 4].reduce((n, d) => n * 13 + d, 0), 13 ** 5);
    expect(textQ(conway(x)!)).toBe('157/50');
    // a repeating tail of ordinary digits: + ⊙ 333… = 1/3
    const y = { n: BigInt(10 * 13 + 12) * BigInt(4) + BigInt(1), d: BigInt(169 * 4) };
    expect(base13(y)!.cycle).toEqual([3]);
    expect(textQ(conway(y)!)).toBe('1/3');
    expect(textQ(conway(q(1, 2))!)).toBe('0');
    expect(conway(q(12, 13))!.n).toBe(BigInt(0));
  });
  it('reaches any height inside any window, however small', () => {
    for (const target of ['3.14159', '-2', '0', '1000.5', '-0.001']) for (const depth of [1, 5, 60]) {
      const half = q(1, powBig(10, depth));
      const { x } = solveConway(HALF, half, exact(target));
      expect(textQ(conway(x)!)).toBe(textQ(exact(target)));
      const d = subQ(x, HALF);
      expect(absBig(d.n) * half.d < half.n * d.d).toBe(true);
    }
  });
  it('scatters over the whole height of any window', () => {
    let s = 9;
    const pts = scatter(HALF, q(1, powBig(10, 40)), 400, () => (s = (s * 48271) % 2147483647) / 2147483647);
    expect(pts.length).toBeGreaterThan(300);
    expect(pts.every((p) => Math.abs(p.t) <= 1.01)).toBe(true);
    expect(pts.some((p) => p.y > 3) && pts.some((p) => p.y < -3)).toBe(true);
    expect(toNumber(q(1, 3))).toBeCloseTo(1 / 3, 15);
  });
  it('reads fractions and refuses the rest', () => {
    expect(textQ(readFraction('3/7')!)).toBe('3/7');
    for (const s of ['', '1/0', 'x', '1/2/3']) expect(readFraction(s)).toBeNull();
  });
});
