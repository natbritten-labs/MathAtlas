import { expect, it } from 'vitest';
import { jacobian, KELLER, KELLER_POINTS } from '@/lib/algebraic-geometry/keller';
import { evaluate } from '@/lib/algebraic-geometry/parametric';
import { poly, text } from '@/lib/algebraic-geometry/poly';
import { qtext } from '@/lib/algebraic-geometry/rational';

it('has determinant −2 everywhere, yet sends three points to one', () => {
  const F = KELLER.map((s) => poly(s, 'xyz'));
  expect(text(jacobian(F), 'xyz')).toBe('−2');
  const images = KELLER_POINTS.map((p) => F.map((f) => qtext(evaluate(f, p))).join());
  expect(images).toEqual(Array(3).fill('−1/4,0,0'));
});
