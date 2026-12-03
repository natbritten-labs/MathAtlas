import { describe, expect, it } from 'vitest';
import { LENS, TRIANGLE, UNIT_SQUARE, iterated, riemann2, sliceArea } from '@/lib/calculus/doubleIntegrals';
import { integrate2 } from '@/lib/calculus/numeric';

const rect = { x0: 0, x1: 1, y0: 0, y1: 1 };
// not harmonic: for harmonic f (Δf = 0) the midpoint rule’s h² error terms cancel
const f = (x: number, y: number) => Math.exp(x) * (1 + y * y);
const exact = ((Math.E - 1) * 4) / 3;

describe('Riemann sums of prisms', () => {
  it('integrate2 is exact to many digits', () => {
    expect(integrate2(f, 0, 1, 0, 1)).toBeCloseTo(exact, 12);
  });

  it('corner sums converge like 1/n, midpoint sums like 1/n²', () => {
    const err = (n: number, rule: 'corner' | 'midpoint') => Math.abs(riemann2(f, rect, n, rule) - exact);
    expect(err(20, 'corner') / err(40, 'corner')).toBeCloseTo(2, 1);
    expect(err(20, 'midpoint') / err(40, 'midpoint')).toBeCloseTo(4, 1);
    expect(err(40, 'midpoint')).toBeLessThan(err(40, 'corner') / 50);
  });

  it('random sample points still converge', () => {
    expect(Math.abs(riemann2(f, rect, 60, 'random', 7) - exact)).toBeLessThan(5e-3);
  });

  it('x² + y² over the unit square is 2/3', () => {
    expect(riemann2((x, y) => x * x + y * y, rect, 200, 'midpoint')).toBeCloseTo(2 / 3, 5);
  });
});

describe('Fubini: either order gives the same volume', () => {
  const g = (x: number, y: number) => 1 + x * y;
  it('over the square', () => {
    expect(iterated(g, UNIT_SQUARE, 'dy-dx')).toBeCloseTo(1.25, 10);
    expect(iterated(g, UNIT_SQUARE, 'dx-dy')).toBeCloseTo(1.25, 10);
  });
  it('over the triangle 0 ≤ y ≤ x ≤ 1: ∫∫ (1 + xy) = ½ + ⅛', () => {
    expect(iterated(g, TRIANGLE, 'dy-dx')).toBeCloseTo(0.625, 10);
    expect(iterated(g, TRIANGLE, 'dx-dy')).toBeCloseTo(0.625, 10);
    // A(x) = x + x³/2
    expect(sliceArea(g, TRIANGLE, 'dy-dx', 0.6)).toBeCloseTo(0.6 + 0.108, 10);
  });
  it('over the lens between x² and √x: area 1/3, ∫∫ xy = 1/12', () => {
    expect(iterated(() => 1, LENS, 'dy-dx')).toBeCloseTo(1 / 3, 8);
    expect(iterated(() => 1, LENS, 'dx-dy')).toBeCloseTo(1 / 3, 8);
    expect(iterated((x, y) => x * y, LENS, 'dy-dx')).toBeCloseTo(1 / 12, 8);
    expect(iterated((x, y) => x * y, LENS, 'dx-dy')).toBeCloseTo(1 / 12, 8);
  });
});
