import { describe, expect, it } from 'vitest';
import { DEG } from '@/lib/geometry/core';
import {
  type Operation,
  FERMAT_PRIMES,
  bisectionTrisection,
  gauss17Cosine,
  gaussWantzel,
  lengthFigure,
  rulerAt,
  solveNeusis,
} from '@/lib/geometry/constructible';

describe('arithmetic with straightedge and compass', () => {
  const values = [0.2, 0.35, 0.5, 1, 1.7, 2.25, 3];
  it('the figures for + − × ÷ and √ measure the arithmetic answer', () => {
    const ops: Operation[] = ['add', 'subtract', 'multiply', 'divide', 'sqrt'];
    for (const op of ops)
      for (const a of values)
        for (const b of values) {
          const f = lengthFigure(op, a, b);
          expect(f.measured, `${op} ${a} ${b}`).not.toBeNull();
          expect(Math.abs((f.measured as number) - f.answer)).toBeLessThan(1e-12 * Math.max(1, Math.abs(f.answer)));
          for (const p of Object.values(f.points)) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        }
  });

  it('the answers are the arithmetic ones, and a − b is negative when b > a', () => {
    expect(lengthFigure('multiply', 1.5, 2).answer).toBe(3);
    expect(lengthFigure('divide', 3, 2).answer).toBe(1.5);
    expect(lengthFigure('sqrt', 2.25, 1).measured).toBeCloseTo(1.5, 12);
    expect(lengthFigure('subtract', 1, 2.5).measured).toBeCloseTo(-1.5, 12);
    expect(lengthFigure('subtract', 2, 2).measured).toBeCloseTo(0, 12);
  });

  it('the √ figure is a right angle at D (Thales), so CD² = CX · CY', () => {
    const f = lengthFigure('sqrt', 2, 1);
    const { X, Y, D } = f.points;
    const dot = (X.x - D.x) * (Y.x - D.x) + (X.y - D.y) * (Y.y - D.y);
    expect(Math.abs(dot)).toBeLessThan(1e-12);
  });
});

describe('trisection by repeated bisection', () => {
  it('after k terms (2k bisections) the error is exactly (θ/3)·4^(−k), never zero', () => {
    for (const thetaDeg of [5, 30, 60, 90, 137, 175]) {
      const theta = thetaDeg * DEG;
      for (let k = 0; k <= 12; k++) {
        const r = bisectionTrisection(theta, k);
        expect(r.bisections).toBe(2 * k);
        expect(r.pieces).toHaveLength(k);
        expect(Math.abs(r.error - (theta / 3) * 4 ** -k)).toBeLessThan(1e-15);
        expect(r.error).toBeGreaterThan(0);
      }
    }
  });

  it('the pieces are θ/4, θ/16, θ/64, …', () => {
    const r = bisectionTrisection(1, 3);
    expect(r.pieces).toEqual([1 / 4, 1 / 16, 1 / 64]);
  });
});

describe('Archimedes’ trisection with a marked ruler', () => {
  it('the neusis solution trisects exactly for angles from 5° to 175°', () => {
    for (let d = 5; d <= 175; d += 2.5) {
      const theta = d * DEG;
      for (const r of [1, 2.5]) {
        const p = solveNeusis(theta, r);
        expect(p).not.toBeNull();
        const pos = rulerAt(p as number, theta, r);
        expect(Math.abs(pos.gap as number)).toBeLessThan(1e-10 * r);
        expect(Math.abs(pos.angleAtP - theta / 3)).toBeLessThan(1e-9);
        // The pivot sits at distance 2r·cos(θ/3) from the centre (isosceles triangle PQO).
        expect(Math.abs((p as number) - 2 * r * Math.cos(theta / 3))).toBeLessThan(1e-9 * r);
      }
    }
  });

  it('the gap changes sign across the solution and the ruler is well defined at the ends of its slot', () => {
    const theta = 60 * DEG;
    const p = solveNeusis(theta) as number;
    expect(rulerAt(p - 0.05, theta).gap as number).toBeLessThan(0);
    expect(rulerAt(p + 0.05, theta).gap as number).toBeGreaterThan(0);
    for (const q of [1, 3]) {
      const pos = rulerAt(q, theta);
      expect(Number.isFinite(pos.angleAtP)).toBe(true);
      expect(pos.gap === null || Number.isFinite(pos.gap)).toBe(true);
    }
    expect(solveNeusis(0)).toBeNull();
    expect(solveNeusis(Math.PI)).toBeNull();
  });
});

describe('regular polygons', () => {
  it('the Gauss–Wantzel list up to 100 matches the known list', () => {
    const list = [];
    for (let n = 3; n <= 100; n++) if (gaussWantzel(n).constructible) list.push(n);
    expect(list).toEqual([3, 4, 5, 6, 8, 10, 12, 15, 16, 17, 20, 24, 30, 32, 34, 40, 48, 51, 60, 64, 68, 80, 85, 96]);
  });

  it('the Fermat primes are 2^(2^k) + 1 and prime', () => {
    FERMAT_PRIMES.forEach((p, k) => {
      expect(p).toBe(2 ** (2 ** k) + 1);
      for (let d = 2; d * d <= p; d++) expect(p % d).not.toBe(0);
    });
  });

  it('gives a reason for each verdict', () => {
    expect(gaussWantzel(7).why).toMatch(/7, which is not a Fermat prime/);
    expect(gaussWantzel(9).why).toMatch(/3 appears more than once/);
    expect(gaussWantzel(17).why).toMatch(/Fermat prime 17/);
    expect(gaussWantzel(64).why).toMatch(/power of 2/);
    expect(gaussWantzel(60).why).toMatch(/2\^2 × 3 × 5/);
    expect(gaussWantzel(2).constructible).toBe(false);
  });

  it('Gauss’s square-root expression is cos(360°/17)', () => {
    expect(Math.abs(gauss17Cosine() - Math.cos((2 * Math.PI) / 17))).toBeLessThan(1e-14);
  });
});
