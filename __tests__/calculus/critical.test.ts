import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/calculus/expr';
import {
  classify,
  derivativesOf,
  findCriticalPoints2,
  hessianEigen,
  probeShape,
  quadraticAt,
} from '@/lib/calculus/critical';

const crit = (src: string, L = 2, seeds = 14) =>
  findCriticalPoints2(derivativesOf(parse(src, ['x', 'y'])), { x0: -L, x1: L, y0: -L, y1: L }, { seeds }).sort(
    (a, b) => a.x - b.x || a.y - b.y
  );

describe('second-derivative test', () => {
  it('classifies by the sign of D and f_xx', () => {
    expect(classify(2, 1, 2)).toBe('min');
    expect(classify(2, -1, -2)).toBe('max');
    expect(classify(-1, 1, -1)).toBe('saddle');
    expect(classify(0, 1, 0)).toBe('degenerate');
  });

  it('x³ − 3x + y² has a minimum at (1, 0) and a saddle at (−1, 0)', () => {
    const pts = crit('x^3 - 3x + y^2');
    expect(pts).toHaveLength(2);
    const [saddle, min] = pts;
    expect(saddle.x).toBeCloseTo(-1, 9);
    expect(saddle.y).toBeCloseTo(0, 9);
    expect(saddle.kind).toBe('saddle');
    expect(saddle.D).toBeCloseTo(-12, 6); // f_xx = 6x = −6, f_yy = 2
    expect(min.x).toBeCloseTo(1, 9);
    expect(min.kind).toBe('min');
    expect(min.value).toBeCloseTo(-2, 9);
    expect(min.D).toBeCloseTo(12, 6);
  });

  it('the monkey saddle is degenerate (D = 0), yet a saddle when you look', () => {
    const pts = crit('x^3 - 3x y^2');
    expect(pts).toHaveLength(1);
    expect(Math.hypot(pts[0].x, pts[0].y)).toBeLessThan(1e-6);
    expect(pts[0].kind).toBe('degenerate');
    expect(pts[0].probe).toBe('saddle');
  });

  it('x⁴ + y⁴ is degenerate but a minimum; −x⁴ − y⁴ a maximum', () => {
    const [p] = crit('x^4 + y^4');
    expect(p.kind).toBe('degenerate');
    expect(p.probe).toBe('min');
    const [q] = crit('-x^4 - y^4');
    expect(q.kind).toBe('degenerate');
    expect(q.probe).toBe('max');
  });

  it('sin x sin y on (−π, π)² has four extrema and a saddle at the origin', () => {
    const L = 3.0;
    const pts = crit('sin(x) sin(y)', L, 16);
    const kinds = pts.map((p) => p.kind).sort();
    expect(kinds).toEqual(['max', 'max', 'min', 'min', 'saddle']);
    for (const p of pts) {
      if (p.kind === 'saddle') expect(Math.hypot(p.x, p.y)).toBeLessThan(1e-9);
      else {
        expect(Math.abs(p.x)).toBeCloseTo(Math.PI / 2, 9);
        expect(Math.abs(p.y)).toBeCloseTo(Math.PI / 2, 9);
        expect(Math.abs(p.value)).toBeCloseTo(1, 12);
      }
    }
  });

  it('the quadratic model agrees with f to second order', () => {
    const d = derivativesOf(parse('x^3 - 3x + y^2 + x y^2', ['x', 'y']));
    const [p] = findCriticalPoints2(d, { x0: 0.5, x1: 1.5, y0: -0.5, y1: 0.5 }, { seeds: 6 });
    const Q = quadraticAt(p);
    for (const h of [0.1, 0.05, 0.025]) {
      const err = Math.abs(d.f(p.x + h, p.y + h) - Q(p.x + h, p.y + h));
      expect(err / h ** 3).toBeLessThan(5); // cubic remainder
    }
  });

  it('Hessian eigenvalues are the principal curvatures', () => {
    expect(hessianEigen(2, 0, 3)).toEqual([3, 2]);
    const [a, b] = hessianEigen(1, 2, 1);
    expect(a).toBeCloseTo(3, 12);
    expect(b).toBeCloseTo(-1, 12);
  });

  it('probing a plane at a non-critical point sees a saddle-like split', () => {
    expect(probeShape((x, y) => x + y, 0, 0, 0.1)).toBe('saddle');
    expect(probeShape(() => 1, 0, 0, 0.1)).toBe('flat');
  });
});
