/** Arms and linkages as systems of polynomial equations. */
import { groebner } from './groebner';
import { add, constant, make, mul, pow, scale, sub, terms, variable, type Poly } from './poly';
import { q, qadd, qmul, qneg, qnum, Q1, type Q } from './rational';

/** The elbow (u, v) of an arm with links a and b whose hand is at (X, Y). */
export const armEquations = (a: Q, b: Q, X: Q, Y: Q): Poly[] => {
  const [u, v] = [variable(2, 0), variable(2, 1)];
  return [
    sub(add(pow(u, 2), pow(v, 2)), constant(2, qmul(a, a))),
    sub(add(pow(sub(u, constant(2, X)), 2), pow(sub(v, constant(2, Y)), 2)), constant(2, qmul(b, b))),
  ];
};

export interface Linkage {
  /** Distance between the fixed pivots, then the crank, the coupler and the rocker. */
  ground: Q;
  crank: Q;
  coupler: Q;
  rocker: Q;
  /** The pen, measured along the coupler from the crank pin and across it. */
  along: Q;
  across: Q;
}
/**
 * The curve the pen draws. With (p, q) the direction of the coupler, "the crank pin is on its circle" and
 * "the rocker pin is on its circle" are linear in p and q, and p² + q² = 1. Eliminating p and q leaves
 * one equation in the pen's position.
 */
export function couplerSystem(L: Linkage): Poly[] {
  const [p, r, x, y] = [0, 1, 2, 3].map((i) => variable(4, i));
  const C = (v: Q) => constant(4, v);
  // from the pen to a pin: −h·(p, r) − k·(−r, p)
  const pin = (h: Q, k: Q) => [add(add(x, scale(p, qneg(h))), scale(r, k)), add(add(y, scale(r, qneg(h))), scale(p, qneg(k)))];
  const [ax, ay] = pin(L.along, L.across);
  const [bx, by] = pin(qadd(L.along, qneg(L.coupler)), L.across);
  const unit = sub(add(mul(p, p), mul(r, r)), C(Q1));
  const onCircle = (u: Poly, v: Poly, R: Q, h: Q) => {
    const g = sub(add(mul(u, u), mul(v, v)), C(qmul(R, R)));
    // use p² + r² = 1 to make it linear in p and r
    const size = qadd(qmul(h, h), qmul(L.across, L.across));
    return sub(g, scale(unit, size));
  };
  return [onCircle(ax, ay, L.crank, L.along), onCircle(sub(bx, C(L.ground)), by, L.rocker, qadd(L.along, qneg(L.coupler))), unit];
}
export function couplerCurve(L: Linkage): Poly | null {
  const { basis, complete } = groebner(couplerSystem(L), 2, { pairs: 400 });
  if (!complete) return null;
  const free = basis.filter((b) => terms(b).every((t) => t.e[0] === 0 && t.e[1] === 0));
  if (free.length !== 1) return null;
  return make(2, terms(free[0]).map((t) => ({ e: [t.e[2], t.e[3]], c: t.c })));
}

/** Pins and pen for a crank angle. `way` picks one of the two ways to close the linkage. Null when it cannot close. */
export function pose(L: Linkage, angle: number, way: 1 | -1) {
  const [g, a, b, c, h, k] = [L.ground, L.crank, L.coupler, L.rocker, L.along, L.across].map(qnum);
  const A: [number, number] = [a * Math.cos(angle), a * Math.sin(angle)];
  const [dx, dy] = [g - A[0], -A[1]];
  const d = Math.hypot(dx, dy);
  const m = (b * b - c * c + d * d) / (2 * d);
  const s = b * b - m * m;
  if (!(d > 1e-9) || s < 0) return null;
  const n = way * Math.sqrt(s);
  const B: [number, number] = [A[0] + (m * dx - n * dy) / d, A[1] + (m * dy + n * dx) / d];
  const [ux, uy] = [(B[0] - A[0]) / b, (B[1] - A[1]) / b];
  return { A, B, pen: [A[0] + h * ux - k * uy, A[1] + h * uy + k * ux] as [number, number], ground: [g, 0] as [number, number] };
}
export const rat = (v: number, steps = 10) => q(Math.round(v * steps), steps);
