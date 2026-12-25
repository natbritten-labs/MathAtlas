/**
 * A counterexample to the Jacobian conjecture in three letters, announced by Levent Alpöge on 19–20 July 2026 and
 * credited to the language model Claude Fable 5. The conjecture said that a polynomial map whose Jacobian
 * determinant is a non-zero number has a polynomial inverse. This one sends three points to the same place.
 */
import { add, diff, mul, sub, type Poly } from './poly';
import { q, type Q } from './rational';

export const KELLER = ['(1 + x*y)^3*z + y^2*(1 + x*y)*(4 + 3x*y)', 'y + 3x*(1 + x*y)^2*z + 3x*y^2*(4 + 3x*y)', '2x - 3x^2*y - x^3*z'];
export const KELLER_POINTS: [Q, Q, Q][] = [[q(0), q(0), q(-1, 4)], [q(1), q(-3, 2), q(13, 2)], [q(-1), q(3, 2), q(13, 2)]];

/** The determinant of the table of partial derivatives of a map from three-space to itself. */
export function jacobian(F: readonly Poly[]): Poly {
  const m = F.map((f) => [0, 1, 2].map((i) => diff(f, i)));
  const minor = (a: number, b: number) => sub(mul(m[1][a], m[2][b]), mul(m[1][b], m[2][a]));
  return add(sub(mul(m[0][0], minor(1, 2)), mul(m[0][1], minor(0, 2))), mul(m[0][2], minor(0, 1)));
}
/** The determinant for a map of the plane. */
export const jacobian2 = (u: Poly, v: Poly): Poly => sub(mul(diff(u, 0), diff(v, 1)), mul(diff(u, 1), diff(v, 0)));
